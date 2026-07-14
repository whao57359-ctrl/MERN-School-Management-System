const getEntityId = (value) => String(value?._id || value?.id || value || "");

const parseLessonStart = ({ lessonDate, startTime } = {}) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lessonDate || "") || !/^\d{2}:\d{2}$/.test(startTime || "")) return NaN;
  return Date.parse(`${lessonDate}T${startTime}:00+08:00`);
};

const formatLessonTime = (value) => {
  const time = Date.parse(value || "");
  if (Number.isNaN(time)) return "历史课次";
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${month}月${day}日 ${hours}:${minutes}`;
};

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
    const recordTime = Date.parse(record?.courseTime || "");
    return String(record?.classId || "") === String(classId || "")
      && getEntityId(record?.classLessonRecordId)
      && !Number.isNaN(recordTime)
      && recordTime < currentTime
      && ["saved", "confirmed"].includes(record?.saveStatus || "saved");
  })
);

const findLatestRecord = (records) => {
  const sorted = [...records].sort((left, right) => Date.parse(right.courseTime) - Date.parse(left.courseTime));
  const latest = sorted[0];
  if (!latest) return { state: "empty", record: null };
  const latestTime = Date.parse(latest.courseTime);
  const latestLessonIds = new Set(sorted
    .filter((record) => Date.parse(record.courseTime) === latestTime)
    .map((record) => getEntityId(record.classLessonRecordId)));
  if (latestLessonIds.size !== 1) return { state: "ambiguous", record: null };
  return { state: "ready", record: latest };
};

const buildClassMemory = (eligibleRecords) => {
  const byLesson = new Map();
  eligibleRecords.forEach((record) => {
    const lessonId = getEntityId(record.classLessonRecordId);
    const records = byLesson.get(lessonId) || [];
    records.push(record);
    byLesson.set(lessonId, records);
  });

  for (const records of byLesson.values()) {
    const times = new Set(records.map((record) => Date.parse(record.courseTime)));
    const snapshots = new Set(records.map((record) => snapshotSignature(normalizeSnapshot(record))));
    if (times.size !== 1 || snapshots.size !== 1) {
      return { state: "ambiguous", memory: null };
    }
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
  return {
    state: "ready",
    memory: {
      lessonId: latest.lessonId,
      dateText: formatLessonTime(latest.records[0].courseTime),
      trainingContent: uniqueText([
        ...snapshot.danceTypes,
        ...snapshot.actions,
        snapshot.trainingFocus,
        ...snapshot.fitnessItems
      ]).join("、") || "上节课未填写训练内容",
      classObservation: snapshot.classObservationText || "上节课未填写班级共性观察",
      musicSpeed: snapshot.musicSpeed
    }
  };
};

const buildStudentMemories = (eligibleRecords, students) => (
  (Array.isArray(students) ? students : []).map((student) => {
    const studentId = getEntityId(student);
    const latest = findLatestRecord(eligibleRecords.filter((record) => getEntityId(record?.student) === studentId));
    if (latest.state !== "ready") {
      return { studentId, studentName: student.name || "未命名学生", state: latest.state };
    }
    const record = latest.record;
    return {
      studentId,
      studentName: student.name || record?.student?.name || "未命名学生",
      state: "ready",
      dateText: formatLessonTime(record.courseTime),
      observation: String(record.teacherObservationText
        || record.internalAdviceCard?.lessonObservation
        || record.growthFeedback?.observedChange
        || "上次未填写个人观察"),
      nextLessonFocus: String(record.internalAdviceCard?.nextLessonFocus
        || record.growthFeedback?.nextGoal
        || "上次未填写下节课教学提醒")
    };
  })
);

const buildPreclassMemory = ({ records, students, lessonContext, isComplete = true } = {}) => {
  const currentTime = parseLessonStart(lessonContext);
  if (!lessonContext?.classId || Number.isNaN(currentTime)) {
    return { state: "ambiguous", classMemory: null, studentMemories: [] };
  }
  if (!isComplete) {
    return { state: "ambiguous", classMemory: null, studentMemories: [] };
  }
  const eligibleRecords = getEligibleRecords(records, { classId: lessonContext.classId, currentTime });
  const classResult = buildClassMemory(eligibleRecords);
  return {
    state: classResult.state,
    classMemory: classResult.memory,
    studentMemories: buildStudentMemories(eligibleRecords, students),
    eligibleRecordCount: eligibleRecords.length
  };
};

module.exports = {
  buildPreclassMemory,
  parseLessonStart
};
