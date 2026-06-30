const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

const WEEKDAY_ALIASES = {
  sunday: "sunday",
  sun: "sunday",
  "0": "sunday",
  "7": "sunday",
  "周日": "sunday",
  "星期日": "sunday",
  "周天": "sunday",
  "星期天": "sunday",
  monday: "monday",
  mon: "monday",
  "1": "monday",
  "周一": "monday",
  "星期一": "monday",
  tuesday: "tuesday",
  tue: "tuesday",
  tues: "tuesday",
  "2": "tuesday",
  "周二": "tuesday",
  "星期二": "tuesday",
  wednesday: "wednesday",
  wed: "wednesday",
  "3": "wednesday",
  "周三": "wednesday",
  "星期三": "wednesday",
  thursday: "thursday",
  thu: "thursday",
  thur: "thursday",
  thurs: "thursday",
  "4": "thursday",
  "周四": "thursday",
  "星期四": "thursday",
  friday: "friday",
  fri: "friday",
  "5": "friday",
  "周五": "friday",
  "星期五": "friday",
  saturday: "saturday",
  sat: "saturday",
  "6": "saturday",
  "周六": "saturday",
  "星期六": "saturday",
};

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const createEmptySkippedSummary = () => ({
  missing_class: 0,
  inactive_class: 0,
  invalid_schedule: 0,
  outside_effective_range: 0,
  missing_student: 0,
  inactive_student: 0,
  inactive_enrollment: 0,
});

const increment = (summary, key) => {
  summary.skipped[key] = (summary.skipped[key] || 0) + 1;
};

const cleanText = (value) => (
  typeof value === "string" ? value.trim() : ""
);

const cleanStatus = (value) => cleanText(value).toLowerCase();

const normalizeWeekday = (value) => {
  const raw = cleanText(String(value === undefined || value === null ? "" : value)).toLowerCase();
  return WEEKDAY_ALIASES[raw] || "";
};

const isValidTime = (value) => TIME_PATTERN.test(cleanText(value));

const cloneLocalDate = (date) => (
  new Date(date.getFullYear(), date.getMonth(), date.getDate())
);

const parseLocalDate = (value) => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return cloneLocalDate(value);
  }

  const match = cleanText(value).match(DATE_PATTERN);
  if (!match) return null;

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, monthIndex, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== monthIndex ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
};

const formatLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const addDays = (date, days) => (
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
);

const getWeekStartMonday = (date) => {
  const localDate = cloneLocalDate(date);
  const day = localDate.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  return addDays(localDate, offset);
};

const getDatesInRange = (startDate, endDate) => {
  const dates = [];
  let cursor = cloneLocalDate(startDate);
  const end = cloneLocalDate(endDate);

  while (cursor.getTime() <= end.getTime()) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }

  return dates;
};

const isDateWithinEffectiveRange = (date, schedule) => {
  const effectiveFrom = cleanText(schedule.effectiveFrom);
  const effectiveTo = cleanText(schedule.effectiveTo);

  if (effectiveFrom) {
    const fromDate = parseLocalDate(effectiveFrom);
    if (!fromDate || date.getTime() < fromDate.getTime()) return false;
  }

  if (effectiveTo) {
    const toDate = parseLocalDate(effectiveTo);
    if (!toDate || date.getTime() > toDate.getTime()) return false;
  }

  return true;
};

const isActiveClass = (courseClass) => cleanStatus(courseClass.classStatus) === "active";
const isActiveStudent = (student) => ["active", "trial"].includes(cleanStatus(student.status));
const isActiveEnrollment = (enrollment) => ["active", "trial"].includes(cleanStatus(enrollment.enrollmentStatus));

const createIndexes = (facts, summary) => {
  const classById = new Map();
  const activeStudentById = new Map();
  const activeEnrollmentsByClassId = new Map();

  (facts.classes || []).forEach((courseClass) => {
    if (!cleanText(courseClass.classId) || !cleanText(courseClass.className)) {
      increment(summary, "missing_class");
      return;
    }
    if (!isActiveClass(courseClass)) {
      increment(summary, "inactive_class");
      return;
    }
    classById.set(cleanText(courseClass.classId), courseClass);
  });

  (facts.students || []).forEach((student) => {
    if (!cleanText(student.studentId) || !cleanText(student.studentName)) {
      increment(summary, "missing_student");
      return;
    }
    if (!isActiveStudent(student)) {
      increment(summary, "inactive_student");
      return;
    }
    activeStudentById.set(cleanText(student.studentId), student);
  });

  (facts.enrollments || []).forEach((enrollment) => {
    const classId = cleanText(enrollment.classId);
    const studentId = cleanText(enrollment.studentId);

    if (!classId || !studentId) {
      increment(summary, "inactive_enrollment");
      return;
    }
    if (!isActiveEnrollment(enrollment)) {
      increment(summary, "inactive_enrollment");
      return;
    }
    if (!activeStudentById.has(studentId)) {
      increment(summary, "missing_student");
      return;
    }

    const existing = activeEnrollmentsByClassId.get(classId) || [];
    existing.push(enrollment);
    activeEnrollmentsByClassId.set(classId, existing);
  });

  activeEnrollmentsByClassId.forEach((enrollments) => {
    enrollments.sort((a, b) => {
      const aOrder = typeof a.displayOrder === "number" ? a.displayOrder : Number.MAX_SAFE_INTEGER;
      const bOrder = typeof b.displayOrder === "number" ? b.displayOrder : Number.MAX_SAFE_INTEGER;
      if (aOrder !== bOrder) return aOrder - bOrder;
      return cleanText(a.studentId).localeCompare(cleanText(b.studentId));
    });
  });

  return {
    classById,
    activeStudentById,
    activeEnrollmentsByClassId,
  };
};

const validateScheduleForDate = (schedule, date, summary) => {
  const classId = cleanText(schedule.classId);
  const dayOfWeek = normalizeWeekday(schedule.weekday);
  const repeatRule = cleanStatus(schedule.repeatRule || "weekly");

  if (
    !classId ||
    !dayOfWeek ||
    !isValidTime(schedule.startTime) ||
    !isValidTime(schedule.endTime) ||
    repeatRule !== "weekly"
  ) {
    increment(summary, "invalid_schedule");
    return null;
  }

  if (WEEKDAYS[date.getDay()] !== dayOfWeek) {
    return null;
  }

  if (!isDateWithinEffectiveRange(date, schedule)) {
    increment(summary, "outside_effective_range");
    return null;
  }

  return {
    classId,
    dayOfWeek,
  };
};

const buildStudentLists = (classId, indexes) => {
  const enrollments = indexes.activeEnrollmentsByClassId.get(classId) || [];
  const studentIds = [];
  const studentNames = [];

  enrollments.forEach((enrollment) => {
    const studentId = cleanText(enrollment.studentId);
    const student = indexes.activeStudentById.get(studentId);

    if (!student) return;
    studentIds.push(studentId);
    studentNames.push(cleanText(student.studentName));
  });

  return {
    studentIds,
    studentNames,
  };
};

const generateLessonSnapshotsForDateRange = (facts = {}, startDateInput, endDateInput) => {
  const startDate = parseLocalDate(startDateInput);
  const endDate = parseLocalDate(endDateInput);
  const summary = {
    generatedCount: 0,
    skipped: createEmptySkippedSummary(),
  };

  if (!startDate || !endDate || startDate.getTime() > endDate.getTime()) {
    increment(summary, "invalid_schedule");
    return {
      snapshots: [],
      summary,
    };
  }

  const indexes = createIndexes(facts, summary);
  const snapshots = [];
  const dates = getDatesInRange(startDate, endDate);

  dates.forEach((date) => {
    (facts.classSchedule || []).forEach((schedule) => {
      const scheduleMatch = validateScheduleForDate(schedule, date, summary);
      if (!scheduleMatch) return;

      const courseClass = indexes.classById.get(scheduleMatch.classId);
      if (!courseClass) {
        increment(summary, "missing_class");
        return;
      }

      const studentLists = buildStudentLists(scheduleMatch.classId, indexes);

      snapshots.push({
        lessonDate: formatLocalDate(date),
        classId: scheduleMatch.classId,
        className: cleanText(courseClass.className),
        startTime: cleanText(schedule.startTime),
        endTime: cleanText(schedule.endTime),
        studentIds: studentLists.studentIds,
        studentNames: studentLists.studentNames,
        teacherName: cleanText(courseClass.teacherName),
        lessonStatus: "scheduled",
        scheduleId: cleanText(schedule.scheduleId),
        dayOfWeek: scheduleMatch.dayOfWeek,
        source: "feishu_fact_source",
      });
    });
  });

  summary.generatedCount = snapshots.length;

  return {
    snapshots,
    summary,
  };
};

const getTargetDate = (options = {}) => parseLocalDate(options.targetDate || new Date());

const generateTodayLessonSnapshots = (facts = {}, options = {}) => {
  const targetDate = getTargetDate(options);
  return generateLessonSnapshotsForDateRange(facts, targetDate, targetDate);
};

const generateWeekLessonSnapshots = (facts = {}, options = {}) => {
  const targetDate = getTargetDate(options);
  if (!targetDate) {
    return generateLessonSnapshotsForDateRange(facts, null, null);
  }

  const weekStart = getWeekStartMonday(targetDate);
  const weekEnd = addDays(weekStart, 6);
  return generateLessonSnapshotsForDateRange(facts, weekStart, weekEnd);
};

module.exports = {
  generateTodayLessonSnapshots,
  generateWeekLessonSnapshots,
  generateLessonSnapshotsForDateRange,
  normalizeWeekday,
  formatLocalDate,
  getWeekStartMonday,
};
