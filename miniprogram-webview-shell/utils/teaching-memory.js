const CLASS_READY_STATES = new Set(["saved", "confirmed"]);
const PRIVATE_READY_STATES = new Set(["ready", "review_pending", "approved"]);

const getEntityId = (value) => String(value?._id || value?.id || value || "").trim();
const clean = (value) => String(value || "").trim();
const uniqueText = (values) => [...new Set((Array.isArray(values) ? values : [])
  .map((value) => clean(value))
  .filter(Boolean))];

const parseLessonStart = ({ lessonDate, startTime } = {}) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lessonDate || "") || !/^\d{2}:\d{2}$/.test(startTime || "")) return NaN;
  return Date.parse(`${lessonDate}T${startTime}:00+08:00`);
};

const formatLessonTime = (value) => {
  const time = typeof value === "number" ? value : Date.parse(value || "");
  if (Number.isNaN(time)) return "时间待确认";
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${month}月${day}日 ${hours}:${minutes}`;
};

const buildTrainingContent = ({ danceTypes, actions, trainingFocus, fitnessItems, fallback } = {}) => uniqueText([
  ...(Array.isArray(danceTypes) ? danceTypes : []),
  ...(Array.isArray(actions) ? actions.map((item) => item?.name || item) : []),
  trainingFocus,
  ...(Array.isArray(fitnessItems) ? fitnessItems : []),
  fallback
]).join("、");

const getAssessmentName = (assessment = {}) => {
  if (clean(assessment.name)) return clean(assessment.name);
  const encoded = clean(assessment.actionKey).split("|").pop() || "";
  if (!encoded) return "";
  try {
    return clean(decodeURIComponent(encoded));
  } catch (_error) {
    return "";
  }
};

const buildAssessmentFact = (assessments, predicate, label) => {
  const names = uniqueText((Array.isArray(assessments) ? assessments : [])
    .filter(predicate)
    .map(getAssessmentName));
  return names.length ? `${label}${names.join("、")}` : "";
};

const normalizeClassMemory = (record = {}) => {
  const snapshot = record.inheritedLessonContent || {};
  const lessonAt = clean(record.courseTime);
  const lessonTimeValue = Date.parse(lessonAt);
  const lessonId = getEntityId(record.classLessonRecordId) || clean(record.lessonKey);
  const actions = uniqueText((Array.isArray(snapshot.actions) ? snapshot.actions : []).map((item) => item?.name));
  return {
    sourceType: "class",
    recordId: getEntityId(record),
    studentId: getEntityId(record.student),
    classId: getEntityId(record.classId) || getEntityId(record.danceClass),
    lessonId,
    scheduleId: "",
    lessonAt,
    lessonTimeValue,
    status: clean(record.saveStatus),
    attendanceStatus: clean(record.attendanceStatus || record.attendance?.status),
    makeupStatus: clean(record.makeup?.status) || "none",
    trainingContent: buildTrainingContent({
      danceTypes: snapshot.danceTypes,
      actions: snapshot.actions,
      trainingFocus: snapshot.trainingFocus,
      fitnessItems: snapshot.fitnessItems
    }),
    actions,
    teacherObservation: clean(record.teacherObservationText || record.teacherComment),
    visibleChange: clean(record.growthFeedback?.observedChange || record.internalAdviceCard?.lessonObservation),
    currentBlocker: clean(record.internalAdviceCard?.currentBlocker),
    nextLessonFocus: clean(record.internalAdviceCard?.nextLessonFocus || record.growthFeedback?.nextGoal),
    parentSupportSuggestion: clean(record.internalAdviceCard?.parentSupportSuggestion || record.growthFeedback?.parentSupport),
    parentCopy: clean(record.parentWechatCopy || record.growthFeedback?.parentMessage),
    classObservation: clean(snapshot.classObservationText),
    sourceText: "班课后端确认记录"
  };
};

const normalizePrivateMemory = (report = {}) => {
  const lessonContent = report.lessonContent || {};
  const lessonDate = clean(report.lessonDate || report.schedule?.lessonDate);
  const lessonTime = clean(report.lessonTime || report.schedule?.startTime);
  const startTime = lessonTime.match(/^(\d{2}:\d{2})/)?.[1] || "";
  const lessonTimeValue = parseLessonStart({ lessonDate, startTime });
  const lessonAt = Number.isNaN(lessonTimeValue) ? "" : `${lessonDate}T${startTime}:00+08:00`;
  const assessments = Array.isArray(report.actionAssessments) ? report.actionAssessments : [];
  const actions = uniqueText((Array.isArray(lessonContent.actions) ? lessonContent.actions : []).map((item) => item?.name));
  const visibleChange = buildAssessmentFact(
    assessments,
    (item) => item?.status === "achieved",
    "已可独立完成："
  );
  const currentBlocker = buildAssessmentFact(
    assessments,
    (item) => item?.hasIssue === true,
    "已标记卡点："
  );
  const reviewFocus = buildAssessmentFact(
    assessments,
    (item) => item?.needsReview === true,
    "下节课优先复习："
  );
  return {
    sourceType: "private",
    recordId: getEntityId(report),
    studentId: getEntityId(report.student),
    classId: getEntityId(report.danceClass),
    lessonId: "",
    scheduleId: getEntityId(report.schedule),
    lessonAt,
    lessonTimeValue,
    status: clean(report.status),
    trainingContent: buildTrainingContent({
      danceTypes: lessonContent.danceTypes,
      actions: lessonContent.actions,
      trainingFocus: lessonContent.trainingFocus,
      fitnessItems: lessonContent.fitnessItems,
      fallback: lessonContent.trainingFocus ? "" : report.focusArea
    }),
    actions,
    teacherObservation: clean(report.professionalObservation),
    visibleChange,
    currentBlocker,
    nextLessonFocus: clean(report.nextGoal) || reviewFocus,
    parentSupportSuggestion: "",
    parentCopy: clean(report.parentSummary),
    classObservation: "",
    sourceText: "私教后端确认记录"
  };
};

const getCurrentTimeValue = (value) => {
  if (typeof value === "number") return value;
  return Date.parse(value || "");
};

const selectLatestTeachingMemory = (items, context = {}) => {
  const sourceType = clean(context.sourceType);
  const studentId = clean(context.studentId);
  const classId = clean(context.classId);
  const currentTime = getCurrentTimeValue(context.currentLessonAt);
  if (!["class", "private"].includes(sourceType) || !studentId || Number.isNaN(currentTime)) {
    return { state: "ambiguous", item: null };
  }

  const ownedScheduleIds = new Set((Array.isArray(context.ownedScheduleIds) ? context.ownedScheduleIds : [])
    .map((value) => getEntityId(value))
    .filter(Boolean));
  if (sourceType === "class" && !classId) return { state: "ambiguous", item: null };
  if (sourceType === "private" && ownedScheduleIds.size === 0) return { state: "ambiguous", item: null };

  const eligible = (Array.isArray(items) ? items : []).filter((item) => {
    if (item?.sourceType !== sourceType || item.studentId !== studentId) return false;
    if (!Number.isFinite(item.lessonTimeValue) || item.lessonTimeValue >= currentTime) return false;
    if (sourceType === "class") {
      return item.classId === classId && Boolean(item.lessonId) && CLASS_READY_STATES.has(item.status);
    }
    return Boolean(item.scheduleId)
      && ownedScheduleIds.has(item.scheduleId)
      && PRIVATE_READY_STATES.has(item.status);
  }).sort((left, right) => right.lessonTimeValue - left.lessonTimeValue);

  const latest = eligible[0];
  if (!latest) return { state: "empty", item: null };
  const latestItems = eligible.filter((item) => item.lessonTimeValue === latest.lessonTimeValue);
  const identities = new Set(latestItems.map((item) => (
    sourceType === "class" ? item.lessonId : item.scheduleId
  )));
  if (identities.size !== 1) return { state: "ambiguous", item: null };
  return { state: "ready", item: latest };
};

const buildPreclassBrief = (selection = {}) => {
  if (selection.state !== "ready" || !selection.item) {
    return {
      state: selection.state || "empty",
      dateText: "",
      lastPractice: "",
      teacherObservation: "",
      visibleChange: "",
      currentBlocker: "",
      confirmedNextFocus: "",
      parentSupportSuggestion: "",
      startSuggestion: "",
      sourceText: ""
    };
  }
  const item = selection.item;
  const absenceReminder = item.attendanceStatus === "absent" && item.makeupStatus !== "completed"
    ? "上节课缺勤，尚未补课。请关注本节课内容衔接或安排补课。"
    : "";
  const hasFacts = Boolean(item.trainingContent
    || item.teacherObservation
    || item.visibleChange
    || item.currentBlocker
    || item.nextLessonFocus
    || absenceReminder);
  return {
    state: hasFacts ? "ready" : "insufficient",
    sourceType: item.sourceType,
    recordId: item.recordId,
    dateText: formatLessonTime(item.lessonTimeValue),
    lastPractice: item.trainingContent,
    teacherObservation: item.teacherObservation,
    visibleChange: item.visibleChange,
    currentBlocker: item.currentBlocker,
    confirmedNextFocus: item.nextLessonFocus,
    parentSupportSuggestion: item.parentSupportSuggestion,
    absenceReminder,
    startSuggestion: absenceReminder || (item.nextLessonFocus
      ? `先从上次确认的重点开始：${item.nextLessonFocus}`
      : item.trainingContent
        ? `先简短复习上次练习：${item.trainingContent}`
        : ""),
    sourceText: item.sourceText
  };
};

const buildClassGroupDraft = (facts = {}) => {
  const className = clean(facts.className);
  const danceTypes = uniqueText(facts.danceTypes);
  const actionNames = uniqueText((Array.isArray(facts.actions) ? facts.actions : []).map((item) => item?.name || item));
  const fitnessItems = uniqueText(facts.fitnessItems);
  const trainingFocus = clean(facts.trainingFocus);
  const classObservationText = clean(facts.classObservationText);
  const practice = uniqueText([...danceTypes, ...actionNames, ...fitnessItems]);
  if (!practice.length && !trainingFocus && !classObservationText) return "";
  return [
    className ? `${className}本节课堂记录：` : "本节课堂记录：",
    practice.length ? `练习内容为${practice.join("、")}。` : "",
    trainingFocus ? `本节训练重点：${trainingFocus}。` : "",
    classObservationText ? `班级整体观察：${classObservationText}。` : ""
  ].filter(Boolean).join("");
};

module.exports = {
  normalizeClassMemory,
  normalizePrivateMemory,
  selectLatestTeachingMemory,
  buildPreclassBrief,
  buildClassGroupDraft,
  parseLessonStart,
  formatLessonTime
};
