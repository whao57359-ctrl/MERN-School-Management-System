import { createServer } from "node:http";
import { readFileSync, statSync, watch } from "node:fs";

const snapshotPath = "/Users/wanghao/Documents/knowledge/10-projects/git-snapshots/latest.json";
const storageStatePath = "/Users/wanghao/Documents/knowledge/10-projects/git-snapshots/storage-state.json";
const port = Number(process.env.PROJECT_OS_PREVIEW_PORT || 5188);
const clients = new Set();

function readSnapshot() {
  const snapshot = JSON.parse(readFileSync(snapshotPath, "utf8"));
  try {
    snapshot.storage_state = JSON.parse(readFileSync(storageStatePath, "utf8"));
  } catch {
    snapshot.storage_state = null;
  }
  return snapshot;
}

function sendEvent(type, payload) {
  const encoded = `event: ${type}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const response of clients) {
    response.write(encoded);
  }
}

function renderPage(snapshot) {
  const view = snapshot.human_view;
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Project OS Preview</title>
  <style>
    body { margin: 0; background: #f5f6f4; color: #1f2933; font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    main { max-width: 1120px; margin: 0 auto; padding: 28px; }
    header { display: flex; justify-content: space-between; gap: 20px; align-items: center; border-bottom: 1px solid #d9ded7; margin-bottom: 22px; padding-bottom: 20px; }
    h1, h2 { margin: 0; letter-spacing: 0; }
    h1 { font-size: 30px; }
    h2 { font-size: 18px; }
    .eyebrow { margin: 0 0 6px; color: #667085; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0; }
    .mode { border: 1px solid #1f2933; border-radius: 6px; padding: 9px 12px; background: #fff; font-weight: 800; }
    .status { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    .card, .panel { background: #fff; border: 1px solid #d9ded7; border-radius: 8px; box-shadow: 0 12px 30px rgba(31, 41, 51, .06); }
    .card { min-height: 112px; padding: 18px; }
    .card span { display: block; color: #667085; font-size: 12px; font-weight: 800; margin-bottom: 14px; }
    .card strong { display: block; font-size: 20px; overflow-wrap: anywhere; }
    .panel { margin-top: 14px; padding: 18px; }
    .progress { margin-top: 18px; display: grid; gap: 16px; }
    .row div { display: flex; justify-content: space-between; margin-bottom: 8px; }
    .bar { background: #e5e7eb; height: 12px; border-radius: 999px; overflow: hidden; }
    .bar span { display: block; height: 100%; background: #14747a; }
    .risk, .next { line-height: 1.8; margin: 16px 0 0; padding-left: 20px; }
    .stable { color: #027a48; font-weight: 800; margin: 16px 0 0; }
    @media (max-width: 860px) { main { padding: 18px; } header, .status { display: block; } .card { margin-bottom: 12px; } }
  </style>
</head>
<body>
  <main>
    <header>
      <div><p class="eyebrow">${escapeHtml(view.subtitle)}</p><h1>${escapeHtml(view.title)}</h1></div>
      <div class="mode">工程模式</div>
    </header>
    <section class="status">
      ${card("版本状态", view.status.version)}
      ${card("运行状态", view.status.runtime)}
      ${card("系统健康", `${view.status.health_tone === "green" ? "🟢" : "🟡"} ${view.status.health}`)}
    </section>
    <section class="panel">
      <p class="eyebrow">项目进度（人工评估）</p>
      <h2>做到哪一步</h2>
      <div class="progress">${view.progress.map(progress).join("")}</div>
    </section>
    <section class="panel">
      <p class="eyebrow">当前问题</p>
      <h2>有没有风险</h2>
      ${risks(view)}
    </section>
    <section class="panel">
      <p class="eyebrow">下一步</p>
      <h2>建议行动</h2>
      <ol class="next">${view.next_actions.map(action => `<li>${escapeHtml(action.label)}</li>`).join("")}</ol>
    </section>
  </main>
  <script>
    const events = new EventSource("/events");
    events.addEventListener("snapshot", () => location.reload());
  </script>
</body>
</html>`;
}

function card(label, value) {
  return `<article class="card"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></article>`;
}

function progress(item) {
  const value = Math.max(0, Math.min(100, Number(item.value || 0)));
  return `<div class="row"><div><strong>${escapeHtml(item.label)}</strong><span>${value}%</span></div><p class="bar"><span style="width:${value}%"></span></p></div>`;
}

function risks(view) {
  if (!view.risks.length) return `<p class="stable">${escapeHtml(view.empty_risk_text)}</p>`;
  return `<ul class="risk">${view.risks.map(risk => `<li><strong>${escapeHtml(risk.label)}</strong><br><span>${escapeHtml(risk.detail)}</span></li>`).join("")}</ul>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

const server = createServer((request, response) => {
  if (request.url === "/events") {
    response.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    clients.add(response);
    request.on("close", () => clients.delete(response));
    return;
  }

  response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  response.end(renderPage(readSnapshot()));
});

let lastMtime = statSync(snapshotPath).mtimeMs;
watch(snapshotPath, () => {
  const nextMtime = statSync(snapshotPath).mtimeMs;
  if (nextMtime !== lastMtime) {
    lastMtime = nextMtime;
    sendEvent("snapshot", readSnapshot());
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Project OS preview: http://127.0.0.1:${port}`);
});
