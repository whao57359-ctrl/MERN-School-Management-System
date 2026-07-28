const {
  normalizeClassMemory,
  selectLatestTeachingMemory,
  buildPreclassBrief,
  parseLessonStart,
  formatLessonTime
} = require("./teaching-memory");

const getEntityId = (value) => String(value?._id || value?.id || value || "");
const uniqueText = (values) => [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))];

const normalizeSnapshot = (record = {}) => {
  const snapshot = record.inheritedLessonContent || {};
  return {
    source: String(snapshot.source || ""),
    lessonDate: String(snapshot.lessonDate || ""),
    danceTypes: uniqueText(Array.isArray(snapshot.danceTypes) ? snapshot.danceTypes : []),
    actions: uniqueText((Array.isArray(snapshot.actions) ? snapshot.actions : []).map((item) => item?.name)),
    trainingFocus: String(snapshot.trainingFocus || "").trim(),
    musicSpeed: String(snapshot.musicSpeed || "").trim(),
    fitnessItems: uniqueText(Array.isArray(snapshot.fitnessItems) ? snapshot.fitnessItems : []),
    classObservationText: String(snapshot.classObservationText || "").trim()
  };
};

const snapshotSignature = (snapshot) => JSON.stringify(snapshot);

const getEligibleRecords = (records, { classId, currentTime } = {}) => (
  (Array.isArray(records) ? records : []).filter((record) => {
    const normalized = normalizeClassMemory(record);
    return normalized.classId === String(classId || "")
      && normalized.lessonId
      && Number.isFinite(normalized.lessonTimeValue)
      && normalized.lessonTimeValue < currentTime
      && ["saved", "confirmed"].includes(normalized.status);
  })
);

const buildClassMemory = (eligibleRecords) => {
  const byLesson = new Map();
  eligibleRecords.forEach((record) => {
    const lessonId = getEntityId(record.classLessonRecordId) || String(record.lessonKey || "");
    const records = byLesson.get(lessonId) || [];
    records.push(record);
    byLesson.set(lessonId, records);
  });

  for (const records of byLesson.values()) {
    const times = new Set(records.map((record) => Date.parse(record.courseTime)));
    const snapshots = new Set(records.map((record) => snapshotSignature(normalizeSnapshot(record))));
    if (times.size !== 1 || snapshots.size !== 1) return { state: "ambiguous", memory: null };
  }

  const lessonGroups = [...byLesson.entries()].map(([lessonId, records]) => ({
    lessonId,
    records,
    time: Date.parse(records[0].courseTime)
  })).sort((left, right) => right.time - left.time);
  if (lessonGroups.length === 0) return { state: "empty", memory: null };
  if (lessonGroups.length > 1 && lessonGroups[0].time === lessonGroups[1].time) {
    return { state: "ambiguous", memory: null };
  }

  const latest = lessonGroups[0];
  const snapshot = normalizeSnapshot(latest.records[0]);
  const trainingContent = uniqueText([
    ...snapshot.danceTypes,
    ...snapshot.actions,
    snapshot.trainingFocus,
    ...snapshot.fitnessItems
  ]).join("、");
  return {
    state: "ready",
    memory: {
      lessonId: latest.lessonId,
      dateText: formatLessonTime(latest.time),
      trainingContent,
      classObservation: snapshot.classObservationText,
      musicSpeed: snapshot.musicSpeed,
      startSuggestion: trainingContent ? `先简短复习上次班级练习：${trainingContent}` : ""
    }
  };
};

const buildStudentMemories = (records, students, lessonContext, currentTime) => {
  const normalizedRecords = (Array.isArray(records) ? records : []).map(normalizeClassMemory);
  return (Array.isArray(students) ? students : []).map((student) => {
    const studentId = getEntityId(student);
    const selection = selectLatestTeachingMemory(normalizedRecords, {
      sourceType: "class",
      studentId,
      classId: lessonContext.classId,
      currentLessonAt: currentTime
    });
    const brief = buildPreclassBrief(selection);
    return {
      studentId,
      studentName: student.name || selection.item?.studentName || "未命名学生",
      ...brief,
      observation: brief.teacherObservation || brief.visibleChange,
      nextLessonFocus: brief.confirmedNextFocus,
      absenceReminder: brief.absenceReminder || ""
    };
  });
};

const buildPreclassMemory = ({ records, students, lessonContext, isComplete = true } = {}) => {
  const currentTime = parseLessonStart(lessonContext);
  if (!lessonContext?.classId || Number.isNaN(currentTime) || !isComplete) {
    return {
      state: "ambiguous",
      classMemory: null,
      studentMemories: [],
      briefStudents: [],
      studentMemoryRemainingCount: 0
    };
  }
  const eligibleRecords = getEligibleRecords(records, { classId: lessonContext.classId, currentTime });
  const classResult = buildClassMemory(eligibleRecords);
  const studentMemories = buildStudentMemories(records, students, lessonContext, currentTime);
  const briefCandidates = studentMemories.filter((item) => ["ready", "insufficient"].includes(item.state));
  return {
    state: classResult.state,
    classMemory: classResult.memory,
    studentMemories,
    briefStudents: briefCandidates.slice(0, 3),
    studentMemoryRemainingCount: Math.max(briefCandidates.length - 3, 0),
    eligibleRecordCount: eligibleRecords.length
  };
};

module.exports = {
  buildPreclassMemory,
  parseLessonStart
};
