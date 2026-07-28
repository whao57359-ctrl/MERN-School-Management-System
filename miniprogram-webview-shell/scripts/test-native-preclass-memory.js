#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { buildPreclassMemory } = require("../utils/preclass-memory");

const failures = [];
let total = 0;
const check = (name, condition) => {
  total += 1;
  if (!condition) failures.push(name);
};

const parseEnv = (source) => Object.fromEntries(source
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#") && line.includes("="))
  .map((line) => {
    const separator = line.indexOf("=");
    const raw = line.slice(separator + 1).trim();
    return [line.slice(0, separator).trim(), /^(\"|').*\1$/.test(raw) ? raw.slice(1, -1) : raw];
  }));

const request = async (method, route, { token, body } = {}) => {
  const response = await fetch(`http://127.0.0.1:5102${route}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  let data = null;
  try {
    data = await response.json();
  } catch (_error) {
    data = null;
  }
  return { status: response.status, data };
};

const expectStatus = async (name, expected, action) => {
  const response = await action();
  check(name, response.status === expected);
  if (response.status !== expected) throw new Error(`${name}: expected ${expected}, received ${response.status}`);
  return response;
};

const entityId = (value) => String(value?._id || value?.id || value || "");

const lessonContext = {
  classId: "class-a",
  lessonDate: "2026-07-20",
  startTime: "10:00",
  endTime: "11:00"
};
const students = [
  { id: "student-a", name: "学生 A" },
  { id: "student-b", name: "学生 B" },
  { id: "student-c", name: "学生 C" }
];
const record = ({ id, studentId, classId = "class-a", time, lessonId, focus, blocker, observation, snapshotFocus = "基本步连接", attendanceStatus = "present", makeupStatus = "none" }) => ({
  id,
  classId,
  student: { id: studentId, name: studentId },
  courseTime: time,
  classLessonRecordId: lessonId,
  saveStatus: "saved",
  attendanceStatus,
  makeup: { status: makeupStatus },
  teacherObservationText: observation,
  internalAdviceCard: { currentBlocker: blocker, nextLessonFocus: focus },
  inheritedLessonContent: {
    source: "classLessonRecord",
    lessonDate: time.slice(0, 10),
    danceTypes: ["拉丁舞"],
    actions: [{ name: "古巴断步" }],
    trainingFocus: snapshotFocus,
    musicSpeed: "慢速",
    fitnessItems: ["平衡"],
    classObservationText: "全班重心转换仍需放慢"
  }
});

const records = [
  record({ id: "a-old", studentId: "student-a", time: "2026-07-13T10:00:00+08:00", lessonId: "lesson-1", focus: "A 旧提醒", observation: "A 旧观察" }),
  record({ id: "a-latest", studentId: "student-a", time: "2026-07-19T10:00:00+08:00", lessonId: "lesson-2", focus: "A 下节课提醒", observation: "A 上次观察" }),
  record({ id: "b-latest", studentId: "student-b", time: "2026-07-19T10:00:00+08:00", lessonId: "lesson-2", focus: "B 下节课提醒", observation: "B 上次观察" }),
  record({ id: "future", studentId: "student-a", time: "2026-07-27T10:00:00+08:00", lessonId: "lesson-future", focus: "未来提醒", observation: "未来观察" }),
  record({ id: "other-class", studentId: "student-a", classId: "class-b", time: "2026-07-19T11:00:00+08:00", lessonId: "lesson-other", focus: "其他班提醒", observation: "其他班观察" })
];

const result = buildPreclassMemory({ records, students, lessonContext });
check("linked backend history becomes ready", result.state === "ready");
check("latest prior class lesson selected", result.classMemory?.lessonId === "lesson-2");
check("class training snapshot returned", /基本步连接/.test(result.classMemory?.trainingContent || ""));
check("class common observation returned", result.classMemory?.classObservation === "全班重心转换仍需放慢");
check("student A reminder returned", result.studentMemories[0]?.nextLessonFocus === "A 下节课提醒");
check("student B reminder stays distinct", result.studentMemories[1]?.nextLessonFocus === "B 下节课提醒");
check("student C has explicit empty state", result.studentMemories[2]?.state === "empty");
check("brief only includes students with durable history", result.briefStudents.length === 2);
check("brief exposes the remaining durable-memory count", result.studentMemoryRemainingCount === 0);
check("future record excluded", !JSON.stringify(result).includes("未来提醒"));
check("other class record excluded", !JSON.stringify(result).includes("其他班提醒"));

const absenceReminder = buildPreclassMemory({
  records: [record({ id: "absence", studentId: "student-a", time: "2026-07-19T10:00:00+08:00", lessonId: "lesson-absence", focus: "", blocker: "", observation: "", attendanceStatus: "absent", makeupStatus: "pending" })],
  students,
  lessonContext
});
check("pending absence becomes a next-lesson reminder", absenceReminder.studentMemories[0]?.absenceReminder.includes("尚未补课"));
check("completed makeup clears the pending absence reminder", !buildPreclassMemory({
  records: [record({ id: "makeup", studentId: "student-a", time: "2026-07-19T10:00:00+08:00", lessonId: "lesson-makeup", focus: "", blocker: "", observation: "", attendanceStatus: "absent", makeupStatus: "completed" })],
  students,
  lessonContext
}).studentMemories[0]?.absenceReminder);

const cappedStudents = ["student-a", "student-b", "student-c", "student-d"].map((id) => ({ id, name: id }));
const capped = buildPreclassMemory({
  records: cappedStudents.map((student) => record({
    id: `${student.id}-record`,
    studentId: student.id,
    time: "2026-07-19T10:00:00+08:00",
    lessonId: "lesson-capped",
    focus: `${student.id} 重点`
  })),
  students: cappedStudents,
  lessonContext
});
check("class brief caps individual reminders at three", capped.briefStudents.length === 3);
check("class brief reports additional students", capped.studentMemoryRemainingCount === 1);

const incomplete = buildPreclassMemory({ records, students, lessonContext, isComplete: false });
check("incomplete API window is ambiguous", incomplete.state === "ambiguous" && !incomplete.classMemory);

const reusedLessonId = buildPreclassMemory({
  records: [
    record({ id: "same-1", studentId: "student-a", time: "2026-07-19T09:00:00+08:00", lessonId: "lesson-reused", focus: "不应显示" }),
    record({ id: "same-2", studentId: "student-b", time: "2026-07-19T10:00:00+08:00", lessonId: "lesson-reused", focus: "不应显示" })
  ],
  students,
  lessonContext
});
check("one lesson id across two times is ambiguous", reusedLessonId.state === "ambiguous" && !reusedLessonId.classMemory);

const simultaneousLessons = buildPreclassMemory({
  records: [
    record({ id: "sim-1", studentId: "student-a", time: "2026-07-19T10:00:00+08:00", lessonId: "lesson-a", focus: "不应显示" }),
    record({ id: "sim-2", studentId: "student-b", time: "2026-07-19T10:00:00+08:00", lessonId: "lesson-b", focus: "不应显示" })
  ],
  students,
  lessonContext
});
check("same-time competing lessons are ambiguous", simultaneousLessons.state === "ambiguous" && !simultaneousLessons.classMemory);

const projectRoot = path.resolve(__dirname, "..");
const classSource = fs.readFileSync(path.join(projectRoot, "pages/class-detail/index.js"), "utf8");
const classWxml = fs.readFileSync(path.join(projectRoot, "pages/class-detail/index.wxml"), "utf8");
check("preclass data uses secure teacher progress endpoint", classSource.includes('/Teacher/StudentProgress?page=1&limit=200'));
check("401 403 410 503 network states remain distinct", ["SESSION_EXPIRED", "FORBIDDEN", "RETIRED", "MIGRATING", "NETWORK_ERROR"]
  .every((code) => classSource.includes(`ERROR_CODES.${code}`)));
check("current lesson context drives training entry", ["lessonDate", "startTime", "endTime"]
  .every((field) => classSource.includes(`${field}: lessonContext.${field}`)));
check("returning to class revalidates lesson context", classSource.includes("onShow()")
  && classSource.includes("getMatchingLessonContext(this.data.lessonContext)"));
check("preclass UI exposes the one-minute brief and individual memory", /课前一分钟 Brief/.test(classWxml)
  && /班级共性问题/.test(classWxml)
  && /本节先做什么/.test(classWxml)
  && /preclassStudentMemories/.test(classWxml));
check("empty and ambiguous are explicit", /暂无历史记录/.test(classWxml) && /暂时无法确定关联课次/.test(classWxml));
check("current lesson action remains available", /下一步：点评学员/.test(classWxml));

const runSyntheticIntegration = async (backendRoot) => {
  if (!backendRoot) return;
  const envPath = path.join(backendRoot, "backend/.env.authz.local");
  if (!fs.existsSync(envPath)) throw new Error("synthetic backend env is unavailable");
  const localEnv = parseEnv(fs.readFileSync(envPath, "utf8"));
  const password = String(localEnv.AUTHZ_SANDBOX_TEST_PASSWORD || "");
  if (password.length < 16) throw new Error("synthetic password is unavailable");

  const health = await expectStatus("synthetic health", 200, () => request("GET", "/health"));
  check("authz sandbox environment", health.data?.environment === "authz-sandbox");
  const login = async (email) => {
    const response = await expectStatus(`login ${email}`, 200, () => request("POST", "/TeacherLogin", {
      body: { email, password }
    }));
    if (!response.data?.token) throw new Error(`login ${email} did not return a token`);
    return response.data;
  };
  const teacherA = await login("authz-teacher-a1@example.invalid");
  const teacherA2 = await login("authz-teacher-a2@example.invalid");
  const teacherB = await login("authz-teacher-b1@example.invalid");
  const teacherAId = entityId(teacherA);
  const teacherA2Id = entityId(teacherA2);
  const teacherBId = entityId(teacherB);
  const classesA = await expectStatus("teacher A classes", 200, () => request(
    "GET", `/Teacher/DanceClasses/${teacherAId}`, { token: teacherA.token }
  ));
  const classesB = await expectStatus("teacher B classes", 200, () => request(
    "GET", `/Teacher/DanceClasses/${teacherBId}`, { token: teacherB.token }
  ));
  const classA = classesA.data[0];
  const classB = classesB.data[0];
  const classAId = entityId(classA);
  const classBId = entityId(classB);

  await expectStatus("no token history is 401", 401, () => request("GET", "/Teacher/StudentProgress?page=1&limit=200"));
  await expectStatus("same-school other teacher is 403", 403, () => request(
    "GET", `/Teacher/DanceClasses/${teacherAId}`, { token: teacherA2.token }
  ));
  await expectStatus("cross-school class is 403", 403, () => request(
    "GET", `/DanceClass/Students/${classBId}`, { token: teacherA.token }
  ));
  await expectStatus("retired history stays 410", 410, () => request(
    "GET", "/Progress/Student/000000000000000000000000", { token: teacherA.token }
  ));
  await expectStatus("blocked lesson snapshots stay 503", 503, () => request(
    "GET", "/Teacher/LessonSnapshots", { token: teacherA.token }
  ));

  const roster = await expectStatus("class roster", 200, () => request(
    "GET", `/DanceClass/Students/${classAId}`, { token: teacherA.token }
  ));
  const studentA = roster.data[0];
  const studentB = roster.data[1];
  await expectStatus("blocked teacher student creation stays 503", 503, () => request(
    "POST", `/Teacher/DanceClass/Students/${classAId}`, {
      token: teacherA.token,
      body: { name: `AUTHZ_SYNTHETIC_PRECLASS_EMPTY_${Date.now()}`, project: "拉丁舞", status: "active" }
    }
  ));
  const backendMongoose = require(path.join(backendRoot, "backend/node_modules/mongoose"));
  const Student = require(path.join(backendRoot, "backend/models/studentSchema.js"));
  await backendMongoose.connect(localEnv.MONGO_URL, { serverSelectionTimeoutMS: 3000 });
  if (backendMongoose.connection.name !== "dance-school-authz-sandbox") {
    throw new Error("temporary student refused outside the synthetic database");
  }
  const studentCRecord = await Student.create({
    name: `AUTHZ_SYNTHETIC_PRECLASS_EMPTY_${Date.now()}`,
    danceClass: classAId,
    school: entityId(classA.school),
    project: "拉丁舞",
    status: "active"
  });
  const studentC = studentCRecord.toObject();
  await backendMongoose.disconnect();
  if (!entityId(studentA) || !entityId(studentB) || !entityId(studentC)) throw new Error("synthetic student setup is incomplete");

  const marker = `AUTHZ_SYNTHETIC_PRECLASS_${Date.now()}`;
  const saveLesson = async ({ date, startTime, endTime, suffix }) => {
    const lessonKey = ["native-v1", classAId, date, startTime, endTime].join("|");
    const response = await expectStatus(`save ${suffix} class lesson`, 200, () => request(
      "PUT", "/Teacher/ClassSessionReport", {
        token: teacherA.token,
        body: {
          classId: classAId,
          reportDate: date,
          className: classA.danceClassName,
          lessonKey,
          scheduleText: `${date} ${startTime}-${endTime}`,
          danceTypes: ["拉丁舞"],
          actions: [{ name: `${marker}_${suffix}_ACTION` }],
          trainingFocus: `${marker}_${suffix}_CLASS_FOCUS`,
          musicSpeed: "慢速",
          fitnessItems: ["平衡"],
          classObservationText: `${marker}_${suffix}_CLASS_BLOCKER`
        }
      }
    ));
    return entityId(response.data?.data);
  };
  const saveProgress = async ({ student, lessonId, courseTime, suffix }) => {
    const response = await expectStatus(`save ${suffix} student reminder`, 200, () => request(
      "POST", "/Teacher/StudentProgress", {
        token: teacherA.token,
        body: {
          student: entityId(student),
          danceClass: classAId,
          studentName: student.name,
          className: classA.danceClassName,
          classLessonRecordId: lessonId,
          courseTime,
          attendance: { status: "present" },
          scores: { physical: 70, flexibility: 70, coordination: 70, technique: 70, performance: 70 },
          teacherObservationText: `${marker}_${suffix}_OBSERVATION`,
          internalAdviceCard: {
            lessonObservation: `${marker}_${suffix}_OBSERVATION`,
            currentBlocker: `${marker}_${suffix}_BLOCKER`,
            nextLessonFocus: `${marker}_${suffix}_NEXT_FOCUS`
          },
          growthFeedback: {
            observedChange: `${marker}_${suffix}_OBSERVATION`,
            nextGoal: `${marker}_${suffix}_NEXT_FOCUS`
          },
          saveStatus: "saved"
        }
      }
    ));
    return response.data;
  };

  const previousLessonId = await saveLesson({ date: "2026-07-13", startTime: "10:00", endTime: "11:00", suffix: "PREVIOUS" });
  await saveProgress({ student: studentA, lessonId: previousLessonId, courseTime: "2026-07-13T10:00:00+08:00", suffix: "STUDENT_A" });
  await saveProgress({ student: studentB, lessonId: previousLessonId, courseTime: "2026-07-13T10:00:00+08:00", suffix: "STUDENT_B" });
  const futureLessonId = await saveLesson({ date: "2026-07-27", startTime: "10:00", endTime: "11:00", suffix: "FUTURE" });
  await saveProgress({ student: studentA, lessonId: futureLessonId, courseTime: "2026-07-27T10:00:00+08:00", suffix: "FUTURE" });

  const readBack = await expectStatus("read backend teaching memory", 200, () => request(
    "GET", "/Teacher/StudentProgress?page=1&limit=200", { token: teacherA.token }
  ));
  const apiRecords = Array.isArray(readBack.data?.records) ? readBack.data.records : [];
  const apiMemory = buildPreclassMemory({
    records: apiRecords,
    students: [studentA, studentB, studentC],
    lessonContext: { classId: classAId, lessonDate: "2026-07-20", startTime: "10:00", endTime: "11:00" },
    isComplete: Number(readBack.data?.total || apiRecords.length) <= apiRecords.length
  });
  check("API class memory comes from previous backend snapshot", apiMemory.classMemory?.lessonId === previousLessonId
    && apiMemory.classMemory?.trainingContent.includes(`${marker}_PREVIOUS_CLASS_FOCUS`));
  check("API student A reminder returned", apiMemory.studentMemories[0]?.nextLessonFocus === `${marker}_STUDENT_A_NEXT_FOCUS`);
  check("API student B reminder stays distinct", apiMemory.studentMemories[1]?.nextLessonFocus === `${marker}_STUDENT_B_NEXT_FOCUS`);
  check("API no-history student stays empty", apiMemory.studentMemories[2]?.state === "empty");
  check("API future reminder excluded", !JSON.stringify(apiMemory).includes(`${marker}_FUTURE_NEXT_FOCUS`));
  check("API readback is not page memory", apiRecords.some((item) => entityId(item.classLessonRecordId) === previousLessonId));

  await saveProgress({ student: studentB, lessonId: previousLessonId, courseTime: "2026-07-13T11:00:00+08:00", suffix: "AMBIGUOUS" });
  const conflictReadBack = await expectStatus("read ambiguous backend history", 200, () => request(
    "GET", "/Teacher/StudentProgress?page=1&limit=200", { token: teacherA.token }
  ));
  const conflictRecords = Array.isArray(conflictReadBack.data?.records) ? conflictReadBack.data.records : [];
  const ambiguousMemory = buildPreclassMemory({
    records: conflictRecords,
    students: [studentA, studentB, studentC],
    lessonContext: { classId: classAId, lessonDate: "2026-07-20", startTime: "12:00", endTime: "13:00" },
    isComplete: Number(conflictReadBack.data?.total || conflictRecords.length) <= conflictRecords.length
  });
  check("API same-day conflicting lesson association is hidden", ambiguousMemory.state === "ambiguous" && !ambiguousMemory.classMemory);
  check("teacher identity stayed scoped", teacherAId !== teacherA2Id && teacherAId !== teacherBId);
};

const main = async () => {
  await runSyntheticIntegration(process.argv[2] ? path.resolve(process.argv[2]) : "");
  if (failures.length > 0) {
    console.error(`原生课前教学记忆专项失败：${total - failures.length}/${total}`);
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exitCode = 1;
    return;
  }
  console.log(`原生课前教学记忆专项通过：${total}/${total}`);
};

main().catch((error) => {
  console.error(`原生课前教学记忆专项执行失败：${error.message}`);
  process.exitCode = 1;
});
