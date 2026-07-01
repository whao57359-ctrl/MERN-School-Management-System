#!/usr/bin/env python3
"""
Project OS canonical sync kernel.

Runtime truth contract:
Git -> Event Stream -> CanonicalReducer -> Snapshot DB/latest.json -> UI/AI

Only `canonical_reduce(events)` creates state. Obsidian and UI must render the
snapshot only; they must not read Git or event logs.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sqlite3
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterable, List, Tuple


REPO_ROOT = Path(__file__).resolve().parent
OBSIDIAN_PROJECT_DIR = Path(
    os.environ.get(
        "OBSIDIAN_PROJECT_DIR",
        "/Users/wanghao/Documents/knowledge/10-projects",
    )
)
SNAPSHOT_DIR = OBSIDIAN_PROJECT_DIR / "git-snapshots"
CONTROL_CENTER = OBSIDIAN_PROJECT_DIR / "舞蹈老师教务系统-总控台.md"
MINDMAP = OBSIDIAN_PROJECT_DIR / "舞蹈老师教务系统-完整思维导图.md"
PROGRESS_DASHBOARD = OBSIDIAN_PROJECT_DIR / "舞蹈老师教务系统-项目进展仪表盘.md"

EVENT_SCHEMA_VERSION = "1.0"
SNAPSHOT_SCHEMA_VERSION = "1.0"
GENERATED_BY = "CanonicalReducer"
ALLOWED_EVENT_TYPES = {
    "GIT_COMMIT",
    "GIT_TAG",
    "GIT_BRANCH_CHANGE",
    "WORKSPACE_DIRTY_STATE",
    "SNAPSHOT_GENERATED",
}

SNAPSHOT_BLOCK_START = "<!-- BEGIN GIT_TRUTH_SNAPSHOT -->"
SNAPSHOT_BLOCK_END = "<!-- END GIT_TRUTH_SNAPSHOT -->"
PHASE_BLOCK_START = "<!-- BEGIN GIT_PHASE_HISTORY -->"
PHASE_BLOCK_END = "<!-- END GIT_PHASE_HISTORY -->"


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def run_git(args: List[str]) -> str:
    result = subprocess.run(
        ["git"] + args,
        cwd=str(REPO_ROOT),
        check=True,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    return result.stdout.strip()


def run_git_lines(args: List[str]) -> List[str]:
    output = run_git(args)
    return output.splitlines() if output else []


def extract_phase(tag: str) -> str | None:
    match = re.search(r"p1cb(\d+)", tag, flags=re.IGNORECASE)
    if not match:
        return None
    return f"P1-C-B-{int(match.group(1))}"


def event_id(event: Dict[str, Any]) -> str:
    payload = json.dumps(
        {
            "schema_version": event["schema_version"],
            "type": event["type"],
            "timestamp": event["timestamp"],
            "payload": event["payload"],
        },
        ensure_ascii=False,
        sort_keys=True,
    )
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:24]


def make_event(event_type: str, timestamp: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    event = {
        "schema_version": EVENT_SCHEMA_VERSION,
        "type": event_type,
        "timestamp": timestamp,
        "source": "git" if event_type != "SNAPSHOT_GENERATED" else GENERATED_BY,
        "payload": payload,
    }
    event["event_id"] = event_id(event)
    validate_event(event)
    return event


def validate_event(event: Dict[str, Any]) -> None:
    event_type = event.get("type")
    if event.get("schema_version") != EVENT_SCHEMA_VERSION:
        raise ValueError(f"unsupported event schema: {event.get('schema_version')}")
    if event_type not in ALLOWED_EVENT_TYPES:
        raise ValueError(f"event type is not allowed by schema v{EVENT_SCHEMA_VERSION}: {event_type}")
    if not isinstance(event.get("timestamp"), str):
        raise ValueError("event timestamp must be a string")
    if not isinstance(event.get("payload"), dict):
        raise ValueError("event payload must be an object")


def collect_tag_snapshot() -> List[Dict[str, Any]]:
    tags = run_git_lines(["tag", "--list", "v0.2-phase2*accepted"])
    snapshot = []
    for tag in tags:
        commit = run_git(["rev-list", "-n", "1", tag])
        subject = run_git(["log", "-1", "--format=%s", tag])
        commit_timestamp = int(run_git(["log", "-1", "--format=%ct", tag]))
        snapshot.append(
            {
                "tag": tag,
                "commit": commit,
                "commit_short": commit[:7],
                "subject": subject,
                "commit_timestamp": commit_timestamp,
                "accepted_phase": extract_phase(tag),
            }
        )
    return sorted(snapshot, key=lambda item: (item["commit_timestamp"], item["tag"]))


def collect_git_events() -> List[Dict[str, Any]]:
    timestamp = utc_now()
    status_short = run_git_lines(["status", "--short"])
    head = run_git(["rev-parse", "HEAD"])
    branch = run_git(["branch", "--show-current"])
    commit_message = run_git(["log", "-1", "--format=%s"])
    decorated_oneline = run_git(["log", "-1", "--oneline", "--decorate"])
    tags_at_head = run_git_lines(["tag", "--points-at", "HEAD"])
    tag_snapshot = collect_tag_snapshot()

    events = [
        make_event(
            "GIT_BRANCH_CHANGE",
            timestamp,
            {
                "branch": branch,
                "repo_path": str(REPO_ROOT),
            },
        ),
        make_event(
            "GIT_COMMIT",
            timestamp,
            {
                "hash": head,
                "head_short": head[:7],
                "branch": branch,
                "commit_message": commit_message,
                "decorated_oneline": decorated_oneline,
                "repo_path": str(REPO_ROOT),
            },
        ),
    ]

    for item in tag_snapshot:
        events.append(
            make_event(
                "GIT_TAG",
                timestamp,
                {
                    "tag": item["tag"],
                    "commit": item["commit"],
                    "commit_short": item["commit_short"],
                    "subject": item["subject"],
                    "commit_timestamp": item["commit_timestamp"],
                    "accepted_phase": item["accepted_phase"],
                    "at_head": item["tag"] in tags_at_head,
                },
            )
        )

    events.append(
        make_event(
            "WORKSPACE_DIRTY_STATE",
            timestamp,
            {
                "dirty": bool(status_short),
                "status_short": status_short,
            },
        )
    )
    return events


def canonical_reduce(events: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Pure reducer: no IO, deterministic state from event stream only."""
    for event in events:
        validate_event(event)

    branch = ""
    commit: Dict[str, Any] = {}
    workspace = {"dirty": False, "status_short": []}
    tags_by_name: Dict[str, Dict[str, Any]] = {}
    reducer_timestamp = ""

    for event in events:
        event_type = event["type"]
        payload = event["payload"]
        if event_type != "SNAPSHOT_GENERATED":
            reducer_timestamp = max(reducer_timestamp, event["timestamp"])

        if event_type == "GIT_BRANCH_CHANGE":
            branch = payload["branch"]
        elif event_type == "GIT_COMMIT":
            commit = payload
            branch = payload.get("branch", branch)
        elif event_type == "GIT_TAG":
            tags_by_name[payload["tag"]] = payload
        elif event_type == "WORKSPACE_DIRTY_STATE":
            workspace = {
                "dirty": bool(payload["dirty"]),
                "status_short": list(payload.get("status_short", [])),
            }

    accepted_tags = sorted(
        tags_by_name.values(),
        key=lambda item: (int(item.get("commit_timestamp", 0)), item["tag"]),
    )
    accepted_phases = [
        item["accepted_phase"]
        for item in accepted_tags
        if item.get("accepted_phase")
    ]
    tags_at_head = [item["tag"] for item in accepted_tags if item.get("at_head")]
    current_phase = accepted_phases[-1] if accepted_phases else None
    dirty = bool(workspace["dirty"])
    human_view = build_human_view(current_phase, workspace, dirty)

    return {
        "schema_version": SNAPSHOT_SCHEMA_VERSION,
        "generated_by": GENERATED_BY,
        "timestamp": reducer_timestamp,
        "event_schema_version": EVENT_SCHEMA_VERSION,
        "kernel": {
            "contract": "Event is the fact source; State is the only runtime truth.",
            "data_flow": "Git -> Event Stream -> CanonicalReducer -> Snapshot DB -> UI Layers",
            "allowed_event_types": sorted(ALLOWED_EVENT_TYPES),
            "state_source": "event-stream.jsonl",
            "runtime_truth": "SnapshotDB.latest.json",
            "reducer_is_pure": True,
        },
        "git": {
            "repo_path": commit.get("repo_path", str(REPO_ROOT)),
            "branch": branch,
            "head": commit.get("hash", ""),
            "head_short": commit.get("head_short", ""),
            "commit_message": commit.get("commit_message", ""),
            "decorated_oneline": commit.get("decorated_oneline", ""),
            "tags": tags_at_head,
        },
        "workspace": workspace,
        "phase": {
            "current": current_phase,
            "accepted": accepted_phases,
            "accepted_tags": accepted_tags,
        },
        "system_health": {
            "status": "dirty" if dirty else "clean",
            "reason": "workspace has uncommitted/untracked files" if dirty else "workspace is clean",
        },
        "human_view": human_view,
        "boundaries": {
            "obsidian_role": "Canonical State Viewer",
            "obsidian_allowed_input": "SnapshotDB.latest.json",
            "tauri_role": "render(snapshot)",
            "tauri_allowed_input": "SnapshotDB.latest.json",
            "ai_role": "read-only reasoner",
            "ai_allowed_input": "SnapshotDB.latest.json",
            "forbidden": [
                "Obsidian reads Git or event stream",
                "UI reads Git or event stream",
                "AI reads Git or event stream",
                "AI writes accepted state",
                "Event stream stores UI or AI interpretation events",
            ],
        },
    }


def build_human_view(current_phase: str | None, workspace: Dict[str, Any], dirty: bool) -> Dict[str, Any]:
    """Pure human decision view derived from canonical state fields."""
    status_short = list(workspace.get("status_short", []))
    risks = build_human_risks(status_short)
    health_label = "稳定" if not risks else "需处理"

    return {
        "generated_from": "canonical_state",
        "generated_by": GENERATED_BY,
        "progress_source": "manual_assessment",
        "risk_source": "workspace_state",
        "next_actions_source": "static_policy",
        "title": "舞蹈老师教务系统 · Project OS",
        "subtitle": "人类决策仪表盘",
        "status": {
            "version": f"{current_phase or '未知阶段'} 已验收冻结" if current_phase else "阶段未确认",
            "runtime": "正常运行",
            "health": health_label,
            "health_tone": "green" if not risks else "yellow",
        },
        "progress": [
            {"label": "主线课堂反馈闭环", "value": 100},
            {"label": "学员管理入口", "value": 70},
            {"label": "数据系统升级", "value": 100},
            {"label": "桌面驾驶舱", "value": 100},
        ],
        "risks": risks,
        "empty_risk_text": "暂无问题，系统稳定",
        "next_actions": [
            {"label": "清理未跟踪文件", "kind": "candidate"},
            {"label": "归档当前长上下文，开启新对话接力", "kind": "candidate"},
            {"label": "是否 commit Project OS 交付物，等待人工确认", "kind": "candidate"},
        ],
        "quick_actions": [
            {"id": "control", "label": "打开总控台"},
            {"id": "mindmap", "label": "打开思维导图"},
            {"id": "workspace", "label": "查看状态"},
            {"id": "refresh", "label": "刷新系统"},
        ],
        "notes": [
            "下一步均为候选建议，不是已发生事实。",
            "刷新系统只重新读取 snapshot，不触发 Git sync。",
        ],
        "workspace_status": {
            "dirty": dirty,
            "lines": status_short,
        },
    }


def build_human_risks(status_short: List[str]) -> List[Dict[str, str]]:
    risks: List[Dict[str, str]] = []
    untracked = [line[3:] for line in status_short if line.startswith("?? ")]
    tracked_changes = [line for line in status_short if not line.startswith("?? ")]

    if status_short:
        risks.append(
            {
                "level": "warning",
                "label": "存在未提交代码（git未commit）",
                "detail": f"{len(status_short)} 项工作区内容尚未收口",
            }
        )
    if tracked_changes:
        risks.append(
            {
                "level": "warning",
                "label": "存在未提交代码变更",
                "detail": f"{len(tracked_changes)} 项已跟踪文件变化尚未 commit",
            }
        )
    if untracked:
        risks.append(
            {
                "level": "warning",
                "label": "存在未跟踪文件",
                "detail": "、".join(untracked[:4]) + (" 等" if len(untracked) > 4 else ""),
            }
        )
    if any(path == "PROJECT-BRAIN.md" for path in untracked):
        risks.append(
            {
                "level": "warning",
                "label": "PROJECT-BRAIN.md 尚未纳入版本控制",
                "detail": "不要把未跟踪文件当作冻结事实源",
            }
        )

    return risks


def event_stream_path() -> Path:
    return SNAPSHOT_DIR / "event-stream.jsonl"


def append_events(path: Path, events: Iterable[Dict[str, Any]]) -> None:
    SNAPSHOT_DIR.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as handle:
        for event in events:
            validate_event(event)
            handle.write(json.dumps(event, ensure_ascii=False, sort_keys=True) + "\n")


def read_event_stream(path: Path) -> List[Dict[str, Any]]:
    if not path.exists():
        return []
    events = []
    for line_number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        if not line.strip():
            continue
        event = json.loads(line)
        try:
            validate_event(event)
        except Exception as exc:
            raise ValueError(f"{path}:{line_number}: invalid event: {exc}") from exc
        events.append(event)
    return events


def write_event_schema() -> Path:
    path = SNAPSHOT_DIR / "event-schema-v1.json"
    schema = {
        "schema_version": EVENT_SCHEMA_VERSION,
        "allowed_event_types": sorted(ALLOWED_EVENT_TYPES),
        "forbidden_event_types": [
            "UI_STATE_CHANGE",
            "OBSIDIAN_RENDER",
            "AI_INTERPRETATION",
        ],
        "event_stream_contract": "append-only log; no runtime state",
        "reducer_contract": "canonical_reduce(events) -> canonical_state; no IO",
    }
    path.write_text(json.dumps(schema, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return path


def validate_canonical_state(state: Dict[str, Any]) -> None:
    if state.get("schema_version") != SNAPSHOT_SCHEMA_VERSION:
        raise ValueError("snapshot schema_version must be 1.0")
    if state.get("generated_by") != GENERATED_BY:
        raise ValueError("snapshot must be generated by CanonicalReducer")
    if not state.get("timestamp"):
        raise ValueError("snapshot timestamp is required")
    if state["kernel"]["runtime_truth"] != "SnapshotDB.latest.json":
        raise ValueError("runtime truth must be SnapshotDB.latest.json")


def write_snapshot_files(state: Dict[str, Any]) -> Dict[str, Path]:
    validate_canonical_state(state)
    SNAPSHOT_DIR.mkdir(parents=True, exist_ok=True)
    snapshot_date = datetime.fromisoformat(state["timestamp"].replace("Z", "+00:00")).astimezone().date().isoformat()
    dated = SNAPSHOT_DIR / f"{snapshot_date}.json"
    latest = SNAPSHOT_DIR / "latest.json"
    agent_context_path = SNAPSHOT_DIR / "agent-context.json"
    snapshot_db_path = SNAPSHOT_DIR / "snapshot.db"
    storage_state_path = SNAPSHOT_DIR / "storage-state.json"
    schema_path = write_event_schema()

    payload = json.dumps(state, ensure_ascii=False, indent=2) + "\n"
    dated.write_text(payload, encoding="utf-8")
    latest.write_text(payload, encoding="utf-8")

    write_snapshot_db(snapshot_db_path, state)
    storage_state = build_storage_state(snapshot_db_path, state)
    storage_state_path.write_text(json.dumps(storage_state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    agent_context = {
        "schema_version": SNAPSHOT_SCHEMA_VERSION,
        "generated_by": GENERATED_BY,
        "source": "git-snapshots/latest.json",
        "role": "AI read-only reasoner",
        "allowed_inputs": ["SnapshotDB.latest.json"],
        "forbidden_inputs": ["Git CLI", "event-stream.jsonl", "Obsidian inferred state", "UI state"],
        "allowed_agent_actions": [
            "read snapshot",
            "analyze current state",
            "propose candidate changes",
        ],
        "forbidden_agent_actions": [
            "invent commits",
            "invent tags",
            "invent phase numbers",
            "write accepted history",
            "generate future state",
        ],
        "snapshot_ref": {
            "branch": state["git"]["branch"],
            "head": state["git"]["head"],
            "head_short": state["git"]["head_short"],
            "tags": state["git"]["tags"],
            "health": state["system_health"]["status"],
        },
    }
    agent_context_path.write_text(json.dumps(agent_context, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    return {
        "dated": dated,
        "latest": latest,
        "event_stream": event_stream_path(),
        "event_schema": schema_path,
        "agent_context": agent_context_path,
        "snapshot_db": snapshot_db_path,
        "storage_state": storage_state_path,
    }


def write_snapshot_db(db_path: Path, state: Dict[str, Any]) -> None:
    connection = sqlite3.connect(str(db_path))
    try:
        connection.execute("PRAGMA journal_mode=WAL")
        for table in ["events", "tag_history", "snapshots", "metadata", "accepted_tags"]:
            connection.execute(f"DROP TABLE IF EXISTS {table}")
        connection.execute(
            """
            CREATE TABLE snapshots (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                schema_version TEXT NOT NULL,
                generated_by TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                branch TEXT NOT NULL,
                head TEXT NOT NULL,
                head_short TEXT NOT NULL,
                dirty INTEGER NOT NULL,
                state_json TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE accepted_tags (
                tag TEXT PRIMARY KEY,
                phase TEXT,
                commit_hash TEXT NOT NULL,
                commit_short TEXT NOT NULL,
                subject TEXT NOT NULL,
                commit_timestamp INTEGER NOT NULL,
                at_head INTEGER NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE metadata (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            INSERT INTO snapshots (
                id,
                schema_version,
                generated_by,
                timestamp,
                branch,
                head,
                head_short,
                dirty,
                state_json
            )
            VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                state["schema_version"],
                state["generated_by"],
                state["timestamp"],
                state["git"]["branch"],
                state["git"]["head"],
                state["git"]["head_short"],
                int(state["workspace"]["dirty"]),
                json.dumps(state, ensure_ascii=False, sort_keys=True),
            ),
        )
        connection.executemany(
            """
            INSERT INTO accepted_tags (
                tag,
                phase,
                commit_hash,
                commit_short,
                subject,
                commit_timestamp,
                at_head
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    item["tag"],
                    item.get("accepted_phase"),
                    item["commit"],
                    item["commit_short"],
                    item["subject"],
                    int(item["commit_timestamp"]),
                    int(bool(item.get("at_head"))),
                )
                for item in state["phase"]["accepted_tags"]
            ],
        )
        connection.executemany(
            "INSERT INTO metadata (key, value) VALUES (?, ?)",
            [
                ("schema_version", SNAPSHOT_SCHEMA_VERSION),
                ("generated_by", GENERATED_BY),
                ("runtime_truth", "SnapshotDB.latest.json"),
                ("event_schema_version", EVENT_SCHEMA_VERSION),
            ],
        )
        connection.commit()
    finally:
        connection.close()


def build_storage_state(db_path: Path, state: Dict[str, Any]) -> Dict[str, Any]:
    connection = sqlite3.connect(str(db_path))
    try:
        counts = {
            table: connection.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
            for table in ["snapshots", "accepted_tags", "metadata"]
        }
        latest = connection.execute(
            "SELECT timestamp, head, branch, dirty, generated_by FROM snapshots WHERE id = 1"
        ).fetchone()
        if latest is None:
            raise ValueError("Snapshot DB has no canonical snapshot")
        return {
            "schema_version": SNAPSHOT_SCHEMA_VERSION,
            "generated_by": GENERATED_BY,
            "source": "git-snapshots/snapshot.db",
            "truth_level": "Snapshot DB metadata derived from canonical reducer output",
            "timestamp": state["timestamp"],
            "db_path": str(db_path),
            "table_counts": counts,
            "latest_snapshot": {
                "timestamp": latest[0],
                "head": latest[1],
                "branch": latest[2],
                "dirty": bool(latest[3]),
                "generated_by": latest[4],
            },
        }
    finally:
        connection.close()


def replace_block(text: str, start: str, end: str, block: str) -> str:
    replacement = f"{start}\n{block.rstrip()}\n{end}"
    if start in text and end in text:
        pattern = re.compile(re.escape(start) + r".*?" + re.escape(end), re.DOTALL)
        return pattern.sub(replacement, text, count=1)
    return text.rstrip() + "\n\n" + replacement + "\n"


def update_markdown(state: Dict[str, Any], files: Dict[str, Path]) -> None:
    for path, phase_limit in [(CONTROL_CENTER, 12), (MINDMAP, 40), (PROGRESS_DASHBOARD, 0)]:
        if not path.exists():
            continue
        text = path.read_text(encoding="utf-8")
        text = replace_block(text, SNAPSHOT_BLOCK_START, SNAPSHOT_BLOCK_END, render_truth_snapshot(state, files))
        if phase_limit:
            text = replace_block(text, PHASE_BLOCK_START, PHASE_BLOCK_END, render_phase_history(state, phase_limit))
        path.write_text(text, encoding="utf-8")


def render_truth_snapshot(state: Dict[str, Any], files: Dict[str, Path]) -> str:
    tags = ", ".join(f"`{tag}`" for tag in state["git"]["tags"]) or "none"
    status_lines = "; ".join(f"`{line}`" for line in state["workspace"]["status_short"]) or "none"
    return f"""## Canonical State Snapshot

Source: [[git-snapshots/latest.json]]

| Field | Value |
|---|---|
| Schema | `{state['schema_version']}` |
| Generated by | `{state['generated_by']}` |
| Timestamp | `{state['timestamp']}` |
| Branch | `{state['git']['branch']}` |
| HEAD | `{state['git']['head_short']} {state['git']['commit_message']}` |
| HEAD tags | {tags} |
| System health | `{state['system_health']['status']}` |
| Status lines | {status_lines} |
| Snapshot DB | [[git-snapshots/{files['snapshot_db'].name}]] |
| Event schema | [[git-snapshots/{files['event_schema'].name}]] |

Obsidian is only a Canonical State Viewer. This block is rendered from `git-snapshots/latest.json`; it does not parse Git, event stream, UI state, or AI interpretation."""


def render_phase_history(state: Dict[str, Any], limit: int) -> str:
    tags = state["phase"]["accepted_tags"][-limit:]
    lines = [
        "## Accepted Phase History From Canonical Snapshot",
        "",
        "Only reducer output is rendered here. Obsidian does not infer phase state.",
        "",
        "| Tag | Phase | Commit | Subject |",
        "|---|---|---|---|",
    ]
    for item in tags:
        lines.append(
            f"| `{item['tag']}` | `{item.get('accepted_phase') or 'n/a'}` | `{item['commit_short']}` | {item['subject']} |"
        )
    return "\n".join(lines)


def reduce_event_stream() -> Dict[str, Any]:
    events = read_event_stream(event_stream_path())
    if not events:
        raise ValueError("event stream is empty; run without --rebuild first")
    return canonical_reduce(events)


def sync_from_git() -> Tuple[Dict[str, Any], Dict[str, Path]]:
    SNAPSHOT_DIR.mkdir(parents=True, exist_ok=True)
    stream_path = event_stream_path()
    append_events(stream_path, collect_git_events())
    state = canonical_reduce(read_event_stream(stream_path))
    files = write_snapshot_files(state)
    append_events(
        stream_path,
        [
            make_event(
                "SNAPSHOT_GENERATED",
                utc_now(),
                {
                    "snapshot": "latest.json",
                    "snapshot_db": "snapshot.db",
                    "generated_by": GENERATED_BY,
                    "state_timestamp": state["timestamp"],
                },
            )
        ],
    )
    update_markdown(state, files)
    return state, files


def rebuild_from_events() -> Tuple[Dict[str, Any], Dict[str, Path]]:
    state = reduce_event_stream()
    files = write_snapshot_files(state)
    update_markdown(state, files)
    return state, files


def verify_replay() -> None:
    state = reduce_event_stream()
    latest_path = SNAPSHOT_DIR / "latest.json"
    latest = json.loads(latest_path.read_text(encoding="utf-8"))
    if json.dumps(state, ensure_ascii=False, sort_keys=True) != json.dumps(latest, ensure_ascii=False, sort_keys=True):
        raise AssertionError("reducer replay does not match latest.json")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--rebuild", action="store_true", help="rebuild Snapshot DB/latest.json from event-stream.jsonl only")
    parser.add_argument("--verify-replay", action="store_true", help="assert event stream replay matches latest.json")
    args = parser.parse_args()

    if args.verify_replay:
        verify_replay()
        print(json.dumps({"ok": True, "verified": "event stream replay matches latest.json"}, ensure_ascii=False))
        return

    state, files = rebuild_from_events() if args.rebuild else sync_from_git()
    print(
        json.dumps(
            {
                "ok": True,
                "generated_by": state["generated_by"],
                "latest": str(files["latest"]),
                "dated": str(files["dated"]),
                "event_stream": str(files["event_stream"]),
                "snapshot_db": str(files["snapshot_db"]),
                "storage_state": str(files["storage_state"]),
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
