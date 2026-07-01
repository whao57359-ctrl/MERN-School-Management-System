import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import "./styles.css";

const state = {
  snapshot: null,
  loading: true,
  error: "",
  mode: "human",
  showWorkspace: false,
};

const app = document.querySelector("#app");

function human(snapshot) {
  return snapshot?.human_view || {
    title: "舞蹈老师教务系统 · Project OS",
    subtitle: "人类决策仪表盘",
    status: {
      version: "读取中",
      runtime: "读取中",
      health: "读取中",
      health_tone: "yellow",
    },
    progress: [],
    risks: [],
    empty_risk_text: "暂无问题，系统稳定",
    next_actions: [],
    quick_actions: [],
    workspace_status: { dirty: false, lines: [] },
  };
}

function render() {
  const snapshot = state.snapshot;
  const view = human(snapshot);
  const isEngineering = state.mode === "engineering";

  app.innerHTML = `
    <main class="shell">
      <section class="hero">
        <div>
          <p class="eyebrow">${escapeHtml(view.subtitle)}</p>
          <h1>${escapeHtml(view.title)}</h1>
        </div>
        <button class="mode-button" id="toggleMode">${isEngineering ? "人类模式" : "工程模式"}</button>
      </section>

      ${state.error ? `<p class="error">${escapeHtml(state.error)}</p>` : ""}

      ${isEngineering ? renderEngineering(snapshot) : renderHuman(view)}
    </main>
  `;

  document.querySelector("#toggleMode")?.addEventListener("click", () => {
    state.mode = state.mode === "human" ? "engineering" : "human";
    render();
  });
  document.querySelector("#refreshSystem")?.addEventListener("click", loadSnapshot);
  document.querySelector("#openControl")?.addEventListener("click", () => openPage("control"));
  document.querySelector("#openMindmap")?.addEventListener("click", () => openPage("mindmap"));
  document.querySelector("#showWorkspace")?.addEventListener("click", () => {
    state.showWorkspace = !state.showWorkspace;
    render();
  });
}

function renderHuman(view) {
  return `
    <section class="status-grid">
      ${statusItem("版本状态", view.status?.version)}
      ${statusItem("运行状态", view.status?.runtime)}
      ${statusItem("系统健康", `${toneIcon(view.status?.health_tone)} ${view.status?.health || "未知"}`)}
    </section>

    <section class="panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">项目进度（人工评估）</p>
          <h2>做到哪一步</h2>
        </div>
      </div>
      <div class="progress-list">
        ${(view.progress || []).map(item => progressBar(item)).join("")}
      </div>
    </section>

    <section class="panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">当前问题</p>
          <h2>有没有风险</h2>
        </div>
      </div>
      ${renderRisks(view)}
    </section>

    <section class="panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">下一步</p>
          <h2>建议行动</h2>
        </div>
      </div>
      <ol class="next-list">
        ${(view.next_actions || []).map(action => `<li>${escapeHtml(action.label)}</li>`).join("")}
      </ol>
    </section>

    <section class="panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">快捷操作</p>
          <h2>常用入口</h2>
        </div>
      </div>
      <div class="actions">
        <button id="openControl">打开总控台</button>
        <button id="openMindmap">打开思维导图</button>
        <button id="showWorkspace">查看状态</button>
        <button id="refreshSystem" ${state.loading ? "disabled" : ""}>刷新系统</button>
      </div>
      ${state.showWorkspace ? renderWorkspace(view.workspace_status) : ""}
    </section>
  `;
}

function renderEngineering(snapshot) {
  return `
    <section class="panel engineering-panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">Canonical State</p>
          <h2>工程模式</h2>
        </div>
        <button id="refreshSystem" ${state.loading ? "disabled" : ""}>刷新显示</button>
      </div>
      <pre>${escapeHtml(JSON.stringify(engineeringSummary(snapshot), null, 2))}</pre>
    </section>
  `;
}

function engineeringSummary(snapshot) {
  if (!snapshot) return {};
  return {
    schema_version: snapshot.schema_version,
    generated_by: snapshot.generated_by,
    timestamp: snapshot.timestamp,
    kernel: snapshot.kernel,
    git: snapshot.git,
    workspace: snapshot.workspace,
    phase: {
      current: snapshot.phase?.current,
      accepted: snapshot.phase?.accepted,
    },
    human_view: snapshot.human_view,
    storage_state: snapshot.storage_state,
    boundaries: snapshot.boundaries,
  };
}

function statusItem(label, value) {
  return `
    <article class="status-card">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value || "未知")}</strong>
    </article>
  `;
}

function progressBar(item) {
  const value = Math.max(0, Math.min(100, Number(item.value || 0)));
  return `
    <div class="progress-row">
      <div class="progress-label">
        <strong>${escapeHtml(item.label)}</strong>
        <span>${value}%</span>
      </div>
      <div class="bar"><span style="width: ${value}%"></span></div>
    </div>
  `;
}

function renderRisks(view) {
  const risks = view.risks || [];
  if (!risks.length) {
    return `<p class="stable">${escapeHtml(view.empty_risk_text || "暂无问题，系统稳定")}</p>`;
  }
  return `
    <ul class="risk-list">
      ${risks.map(risk => `
        <li>
          <strong>${escapeHtml(risk.label)}</strong>
          <span>${escapeHtml(risk.detail)}</span>
        </li>
      `).join("")}
    </ul>
  `;
}

function renderWorkspace(workspace) {
  const lines = workspace?.lines || [];
  return `
    <div class="workspace-box">
      <strong>${workspace?.dirty ? "当前有未收口文件" : "当前工作区稳定"}</strong>
      ${lines.length ? `<ul>${lines.map(line => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : "<p>暂无状态项。</p>"}
    </div>
  `;
}

function toneIcon(tone) {
  return tone === "green" ? "🟢" : "🟡";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function loadSnapshot() {
  state.loading = true;
  state.error = "";
  render();
  try {
    state.snapshot = await invoke("read_snapshot");
  } catch (error) {
    state.error = String(error);
  } finally {
    state.loading = false;
    render();
  }
}

async function openPage(page) {
  try {
    await invoke("open_obsidian_page", { page });
  } catch (error) {
    state.error = String(error);
    render();
  }
}

listen("snapshot-updated", (event) => {
  state.snapshot = event.payload.snapshot;
  render();
});

listen("snapshot-watcher-error", (event) => {
  state.error = event.payload;
  render();
});

loadSnapshot();
