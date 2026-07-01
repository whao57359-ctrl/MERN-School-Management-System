# Dance Project OS Dashboard

This is an isolated Tauri desktop shell for the dance-school Project OS.

Runtime state is locked to one semantic kernel:

```text
Git -> Event Stream -> CanonicalReducer -> Snapshot DB -> UI Layers
```

Git creates facts. The event stream records facts. Only `CanonicalReducer`
creates runtime state. The desktop UI renders `git-snapshots/latest.json` and
does not read Git, event logs, Obsidian notes, or AI state.

## Commands

```bash
cd project-os-dashboard
npm install
npm run dev
```

Useful checks:

```bash
npm run doctor
npm run preview
npm run smoke:preview
npm run verify
npm run install:hooks
```

`npm run preview` starts a zero-dependency browser cockpit backed only by
`git-snapshots/latest.json`. It is the fallback verification path when Rust is
not installed yet. The production desktop shell remains Tauri.

`npm run smoke:preview` starts the preview server, checks the rendered cockpit,
verifies that no sync/event controls are exposed, and shuts the server down.

## Runtime Contract

- `git-snapshots/event-stream.jsonl` is the append-only event stream.
- `sync_git_to_obsidian.py` contains `canonical_reduce(events)`.
- `git-snapshots/latest.json` is the canonical state snapshot.
- `git-snapshots/snapshot.db` stores reducer output only.
- `git-snapshots/agent-context.json` allows AI to read only the snapshot.
- Tauri and preview render snapshot data only.
- AI suggestions are candidate analysis, never accepted state.

## Local Prerequisites

Tauri requires Rust. If `rustc --version` fails, install Rust before running `npm run dev`.

Check local readiness:

```bash
npm run doctor
```
