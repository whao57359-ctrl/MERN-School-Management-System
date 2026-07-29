const CLASSROOM_FACT_CONTRACT_VERSION = "classroom-fact-v1";

const clean = (value) => (typeof value === "string" ? value.trim() : "");
const uniqueText = (values, limit = 20) => [...new Set((Array.isArray(values) ? values : [])
  .map(clean)
  .filter(Boolean))].slice(0, limit);

const normalizeActions = (values) => (Array.isArray(values) ? values : [])
  .map((action = {}) => ({
    actionId: clean(action.actionId || action.id),
    name: clean(action.name),
    danceType: clean(action.danceType),
    category: clean(action.category)
  }))
  .filter((action) => action.name)
  .slice(0, 30);

const buildClassroomFactPayload = (input = {}) => ({
  danceTypes: uniqueText(input.danceTypes, 20),
  actions: normalizeActions(input.actions),
  trainingFocus: clean(input.trainingFocus),
  musicSpeed: clean(input.musicSpeed),
  fitnessItems: uniqueText(input.fitnessItems, 20),
  classObservationText: clean(input.classObservationText)
});

const hasClassroomFact = (facts = {}) => Boolean(
  facts.danceTypes?.length
  || facts.actions?.length
  || facts.trainingFocus
  || facts.musicSpeed
  || facts.fitnessItems?.length
  || facts.classObservationText
);

const buildVisibleInheritedFacts = (record = {}) => ({
  _id: record._id || record.id || "",
  id: record.id || record._id || "",
  danceClass: record.danceClass || record.classId || null,
  teacher: record.teacher || null,
  school: record.school || null,
  reportDate: clean(record.reportDate),
  lessonKey: clean(record.lessonKey),
  scheduleText: clean(record.scheduleText),
  ...buildClassroomFactPayload(record),
  classroomFactContract: record.classroomFactContract || null
});

const buildVisibleInheritedFactSummary = (record = {}) => {
  const facts = buildClassroomFactPayload(record);
  return uniqueText([
    ...facts.danceTypes,
    ...facts.actions.map((item) => item.name),
    facts.trainingFocus,
    ...facts.fitnessItems,
    facts.classObservationText
  ], 50).join(" · ") || "本节班级事实尚未完整确认";
};

const PERSONAL_PAYLOAD_FIELDS = Object.freeze([
  "student",
  "danceClass",
  "studentName",
  "className",
  "classLessonRecordId",
  "lessonKey",
  "courseTime",
  "attendance",
  "scores",
  "scoreEvidence",
  "actions",
  "actionAssessments",
  "teacherComment",
  "teacherObservationText",
  "internalAdviceCard",
  "parentWechatCopy",
  "growthFeedback",
  "saveStatus",
  "expectedUpdatedAt"
]);

const buildPersonalFactPayload = (payload = {}) => PERSONAL_PAYLOAD_FIELDS.reduce((result, field) => {
  if (Object.prototype.hasOwnProperty.call(payload, field)) result[field] = payload[field];
  return result;
}, {});

module.exports = {
  CLASSROOM_FACT_CONTRACT_VERSION,
  buildClassroomFactPayload,
  hasClassroomFact,
  buildVisibleInheritedFacts,
  buildVisibleInheritedFactSummary,
  buildPersonalFactPayload
};
