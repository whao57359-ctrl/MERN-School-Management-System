const STATUS_OPTIONS = Object.freeze([
  { value: "not_started", label: "未完成" },
  { value: "learning", label: "需提示" },
  { value: "achieved", label: "可独立" }
]);

const STATUS_VALUES = STATUS_OPTIONS.map((item) => item.value);

const clean = (value, limit = 120) => String(value || "").trim().slice(0, limit);

const buildActionKey = (action = {}) => [
  "snapshot-v1",
  clean(action.danceType, 80),
  clean(action.category, 80),
  clean(action.name, 120)
].map((part) => encodeURIComponent(part)).join("|");

const normalizeAssessment = (action = {}, existing = {}) => ({
  actionKey: clean(existing.actionKey, 360) || buildActionKey(action),
  actionId: clean(action.actionId || action.id, 80),
  name: clean(action.name, 120),
  danceType: clean(action.danceType, 80),
  category: clean(action.category, 80),
  status: STATUS_VALUES.includes(existing.status) ? existing.status : "",
  hasIssue: existing.hasIssue === true,
  needsReview: existing.needsReview === true,
  note: clean(existing.note, 240)
});

const buildActionAssessments = (actions = [], stored = []) => {
  const storedByKey = new Map((Array.isArray(stored) ? stored : []).map((item) => [
    clean(item.actionKey, 360) || buildActionKey(item),
    item
  ]));
  return (Array.isArray(actions) ? actions : [])
    .map((action) => normalizeAssessment(action, storedByKey.get(buildActionKey(action)) || {}))
    .filter((item) => item.name);
};

const buildAssessmentPayload = (assessments = []) => (
  (Array.isArray(assessments) ? assessments : [])
    .filter((item) => STATUS_VALUES.includes(item.status))
    .map((item) => ({
      actionKey: clean(item.actionKey, 360),
      status: item.status,
      hasIssue: item.hasIssue === true,
      needsReview: item.needsReview === true,
      note: clean(item.note, 240)
    }))
);

const joinNames = (items, fallback = "") => {
  const names = items.map((item) => item.name).filter(Boolean);
  return names.length ? names.join("、") : fallback;
};

const buildGuidedSummary = ({ studentName = "孩子", assessments = [] } = {}) => {
  const evaluated = buildAssessmentPayload(assessments).map((payload) => {
    const source = assessments.find((item) => item.actionKey === payload.actionKey) || {};
    return { ...source, ...payload };
  });
  if (!evaluated.length) return null;
  const achieved = evaluated.filter((item) => item.status === "achieved");
  const learning = evaluated.filter((item) => item.status === "learning");
  const notStarted = evaluated.filter((item) => item.status === "not_started");
  const issues = evaluated.filter((item) => item.hasIssue);
  const reviews = evaluated.filter((item) => item.needsReview);
  const observationParts = [];
  if (achieved.length) observationParts.push(`可独立完成：${joinNames(achieved)}`);
  if (learning.length) observationParts.push(`仍需提示：${joinNames(learning)}`);
  if (notStarted.length) observationParts.push(`本节未完成：${joinNames(notStarted)}`);
  const visibleChange = achieved.length
    ? `${joinNames(achieved)}已能独立完成。`
    : learning.length
      ? `${joinNames(learning)}当前仍需老师提示，未判定为已稳定。`
      : `${joinNames(notStarted)}本节尚未完成，未形成表现结论。`;
  const currentBlocker = issues.length
    ? `${joinNames(issues)}仍有卡点，需要老师继续现场确认。`
    : "本节点选未标记明显卡点。";
  const nextTargets = reviews.length ? reviews : (learning.length ? learning : notStarted);
  const nextLessonFocus = nextTargets.length
    ? `下节课优先复习${joinNames(nextTargets)}，由老师根据现场表现调整。`
    : `保持${joinNames(achieved, "本节动作")}，下节课继续观察稳定性。`;
  const parentSupportSuggestion = reviews.length
    ? `请家长鼓励${studentName}回顾${joinNames(reviews)}，不要求自行纠正动作，下节课由老师继续确认。`
    : `请家长肯定${studentName}本节课的投入，动作细节由老师在课堂继续指导。`;
  return {
    teacherObservationText: observationParts.join("；") + "。",
    visibleChange,
    currentBlocker,
    nextLessonFocus,
    parentSupportSuggestion,
    parentWechatCopy: `${studentName}本节课${visibleChange}${nextLessonFocus}${parentSupportSuggestion}`,
    evaluatedCount: evaluated.length,
    reviewCount: reviews.length
  };
};

module.exports = {
  STATUS_OPTIONS,
  buildActionAssessments,
  buildActionKey,
  buildAssessmentPayload,
  buildGuidedSummary
};
