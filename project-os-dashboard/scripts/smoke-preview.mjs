import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const port = 5199;
const baseUrl = `http://127.0.0.1:${port}`;
const appRoot = fileURLToPath(new URL("..", import.meta.url));

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitForServer(child) {
  for (let index = 0; index < 40; index += 1) {
    if (child.exitCode !== null) {
      throw new Error(`preview exited early with ${child.exitCode}`);
    }
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      await wait(200);
    }
  }
  throw new Error("preview server did not start");
}

const child = spawn(process.execPath, ["scripts/live-preview.mjs"], {
  cwd: appRoot,
  env: { ...process.env, PROJECT_OS_PREVIEW_PORT: String(port) },
  stdio: ["ignore", "pipe", "pipe"],
});

try {
  await waitForServer(child);
  const html = await (await fetch(baseUrl)).text();
  for (const token of [
    "舞蹈老师教务系统 · Project OS",
    "版本状态",
    "P1-C-B-67 已验收冻结",
    "系统健康",
    "项目进度（人工评估）",
    "主线课堂反馈闭环",
    "当前问题",
    "建议行动",
    "清理未跟踪文件",
    "是否 commit Project OS 交付物，等待人工确认",
    "工程模式",
  ]) {
    if (!html.includes(token)) {
      throw new Error(`preview html missing ${token}`);
    }
  }

  for (const forbidden of ["Canonical State Cockpit", "Reducer Output Snapshot", "Event Stream", "Snapshot DB", "schema_version", "kernel", "核心教学闭环", "P1-C-B-67 已完成"]) {
    if (html.includes(forbidden)) {
      throw new Error(`default preview html must hide ${forbidden}`);
    }
  }

  const forbiddenRoute = "/" + "sync";
  const forbiddenEventLog = "event-" + "bus.jsonl";
  if (html.includes(forbiddenRoute) || html.includes(forbiddenEventLog)) {
    throw new Error("preview must not expose sync or event log controls");
  }

  console.log("project-os-dashboard preview smoke passed");
} finally {
  child.kill("SIGTERM");
}
