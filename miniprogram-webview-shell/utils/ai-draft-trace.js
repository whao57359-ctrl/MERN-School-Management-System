const AI_DRAFT_LABEL = "AI 草稿（内部合成规则，未确认）";

const getEntityId = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return String(value._id || value.id || "");
  return String(value);
};

const normalizeAiDraftTrace = (payload = {}) => {
  const trace = payload?.data || payload || {};
  return {
    id: getEntityId(trace),
    taskType: String(trace.taskType || ""),
    aiDraft: String(trace.aiDraft || trace.draftText || ""),
    teacherEditedDraft: String(trace.teacherEditedDraft || ""),
    confirmedDraft: String(trace.confirmedDraft || ""),
    status: String(trace.status || "DRAFT"),
    contextLevel: String(trace.contextLevel || "LOW_CONTEXT"),
    label: AI_DRAFT_LABEL
  };
};

const isPendingAiDraft = (trace = {}) => Boolean(trace.id && trace.status === "DRAFT");

module.exports = {
  AI_DRAFT_LABEL,
  getEntityId,
  normalizeAiDraftTrace,
  isPendingAiDraft
};
