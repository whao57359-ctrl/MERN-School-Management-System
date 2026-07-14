const cleanFact = (value, maxLength = 220) => String(value || "")
  .replace(/\s+/g, " ")
  .trim()
  .slice(0, maxLength);

const buildDraftContextKey = ({ classId, studentId, lessonDate, startTime, endTime } = {}) => (
  [classId, studentId, lessonDate, startTime, endTime]
    .map((value) => cleanFact(value, 80))
    .join("|")
);

const normalizeDraftFacts = (input = {}) => ({
  studentName: cleanFact(input.studentName, 80) || "孩子",
  trainingContent: cleanFact(input.trainingContent),
  observation: cleanFact(input.observation),
  nextGoal: cleanFact(input.nextGoal),
  parentSupport: cleanFact(input.parentSupport)
});

const validateDraftFacts = (input = {}) => {
  const facts = normalizeDraftFacts(input);
  if (!facts.trainingContent) return "请先填写并保存本节课班级共性内容。";
  if (!facts.observation) return "请先填写学生个人观察。";
  return "";
};

const buildBasicDraft = (input = {}, generationIndex = 0) => {
  const facts = normalizeDraftFacts(input);
  const variant = Math.abs(Number(generationIndex) || 0) % 2;
  const goalText = facts.nextGoal
    ? (variant === 0 ? `接下来建议继续巩固${facts.nextGoal}。` : `后续可以重点加强${facts.nextGoal}。`)
    : "";
  const supportText = facts.parentSupport
    ? (variant === 0 ? `家里可以配合${facts.parentSupport}。` : `家庭配合建议是${facts.parentSupport}。`)
    : "";

  if (variant === 0) {
    return [
      `这节课班级围绕${facts.trainingContent}练习。`,
      `${facts.studentName}在课堂上的具体表现是：${facts.observation}。`,
      goalText,
      supportText
    ].filter(Boolean).join("");
  }
  return [
    `关于${facts.studentName}这节课，老师记录到：${facts.observation}。`,
    `本节班级重点是${facts.trainingContent}。`,
    goalText,
    supportText
  ].filter(Boolean).join("");
};

module.exports = {
  buildBasicDraft,
  buildDraftContextKey,
  normalizeDraftFacts,
  validateDraftFacts
};
