const getRecordFields = (record) => (
  record && typeof record === "object" && record.fields && typeof record.fields === "object"
    ? record.fields
    : {}
);

const firstPresent = (fields, names) => {
  for (const name of names) {
    if (fields[name] !== undefined && fields[name] !== null && fields[name] !== "") {
      return fields[name];
    }
  }
  return "";
};

const getTextFromValue = (value) => {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return value.map(getTextFromValue).filter(Boolean).join(", ");
  }
  if (typeof value === "object") {
    if (typeof value.text === "string") return value.text.trim();
    if (typeof value.name === "string") return value.name.trim();
    if (typeof value.value === "string") return value.value.trim();
    if (typeof value.link === "string") return value.link.trim();
    if (typeof value.en_us === "string") return value.en_us.trim();
    if (typeof value.zh_cn === "string") return value.zh_cn.trim();
  }
  return "";
};

const getNumberFromValue = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const text = getTextFromValue(value);
  if (!text) return "";
  const number = Number(text);
  return Number.isFinite(number) ? number : "";
};

const getFieldText = (fields, names) => getTextFromValue(firstPresent(fields, names));
const getFieldNumber = (fields, names) => getNumberFromValue(firstPresent(fields, names));

const getRecordId = (record) => (
  getTextFromValue(record && (record.record_id || record.recordId || record.id))
);

const normalizeStudents = (records = []) => records.map((record) => {
  const fields = getRecordFields(record);

  return {
    studentId: getFieldText(fields, ["studentId", "Student ID", "学生ID"]) || getRecordId(record),
    studentName: getFieldText(fields, ["studentName", "Student Name", "学生姓名", "姓名"]),
    nickname: getFieldText(fields, ["nickname", "Nickname", "昵称"]),
    parentName: getFieldText(fields, ["parentName", "Parent Name", "家长姓名"]),
    status: getFieldText(fields, ["status", "Status", "学生状态"]),
    level: getFieldText(fields, ["level", "Level", "级别"]),
    notes: getFieldText(fields, ["notes", "Notes", "备注"]),
  };
});

const normalizeClasses = (records = []) => records.map((record) => {
  const fields = getRecordFields(record);

  return {
    classId: getFieldText(fields, ["classId", "Class ID", "班级ID"]) || getRecordId(record),
    className: getFieldText(fields, ["className", "Class Name", "班级名称", "班级名"]),
    courseType: getFieldText(fields, ["courseType", "Course Type", "课程类型"]),
    teacherName: getFieldText(fields, ["teacherName", "Teacher Name", "老师姓名", "任课老师"]),
    location: getFieldText(fields, ["location", "Location", "地点", "校区"]),
    classStatus: getFieldText(fields, ["classStatus", "Class Status", "班级状态"]),
  };
});

const normalizeEnrollments = (records = []) => records.map((record) => {
  const fields = getRecordFields(record);

  return {
    enrollmentId: getFieldText(fields, ["enrollmentId", "Enrollment ID", "关系ID"]) || getRecordId(record),
    classId: getFieldText(fields, ["classId", "Class ID", "班级ID"]),
    studentId: getFieldText(fields, ["studentId", "Student ID", "学生ID"]),
    enrollmentStatus: getFieldText(fields, ["enrollmentStatus", "Enrollment Status", "报名状态", "关系状态"]),
    displayOrder: getFieldNumber(fields, ["displayOrder", "Display Order", "排序"]),
  };
});

const normalizeClassSchedule = (records = []) => records.map((record) => {
  const fields = getRecordFields(record);

  return {
    scheduleId: getFieldText(fields, ["scheduleId", "Schedule ID", "课表ID"]) || getRecordId(record),
    classId: getFieldText(fields, ["classId", "Class ID", "班级ID"]),
    weekday: getFieldText(fields, ["weekday", "Weekday", "星期"]),
    startTime: getFieldText(fields, ["startTime", "Start Time", "开始时间"]),
    endTime: getFieldText(fields, ["endTime", "End Time", "结束时间"]),
    repeatRule: getFieldText(fields, ["repeatRule", "Repeat Rule", "重复规则"]),
    effectiveFrom: getFieldText(fields, ["effectiveFrom", "Effective From", "生效开始"]),
    effectiveTo: getFieldText(fields, ["effectiveTo", "Effective To", "生效结束"]),
  };
});

const normalizeFeishuFactSource = (recordsByTable = {}) => ({
  students: normalizeStudents(recordsByTable.students),
  classes: normalizeClasses(recordsByTable.classes),
  enrollments: normalizeEnrollments(recordsByTable.enrollments),
  classSchedule: normalizeClassSchedule(recordsByTable.classSchedule),
});

module.exports = {
  normalizeStudents,
  normalizeClasses,
  normalizeEnrollments,
  normalizeClassSchedule,
  normalizeFeishuFactSource,
};
