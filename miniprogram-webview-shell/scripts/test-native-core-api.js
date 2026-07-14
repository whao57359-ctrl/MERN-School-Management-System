#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const backendRoot = path.resolve(process.argv[2] || "");
const envPath = path.join(backendRoot, "backend/.env.authz.local");
const baseUrl = "http://127.0.0.1:5102";
const selectedContext = {
  lessonDate: "2026-07-13",
  startTime: "10:00",
  endTime: "11:00"
};

if (!backendRoot || !fs.existsSync(envPath)) {
  throw new Error("backend authz worktree with backend/.env.authz.local is required");
}

const parseEnv = (source) => Object.fromEntries(source
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#") && line.includes("="))
  .map((line) => {
    const separator = line.indexOf("=");
    const key = line.slice(0, separator).trim();
    const raw = line.slice(separator + 1).trim();
    const value = (/^(["']).*\1$/.test(raw) ? raw.slice(1, -1) : raw);
    return [key, value];
  }));

const localEnv = parseEnv(fs.readFileSync(envPath, "utf8"));
const password = String(localEnv.AUTHZ_SANDBOX_TEST_PASSWORD || "");
if (password.length < 16) throw new Error("synthetic password is unavailable");

const results = [];

const request = async (method, route, { token, body } = {}) => {
  const response = await fetch(`${baseUrl}${route}`, {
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
  if (response.status !== expected) {
    throw new Error(`${name}: expected ${expected}, received ${response.status}`);
  }
  results.push({ name, status: response.status });
  return response;
};

const entityId = (value) => String(value?._id || value?.id || value || "");
const buildLessonKey = (classId) => (
  ["native-v1", classId, selectedContext.lessonDate, selectedContext.startTime, selectedContext.endTime].join("|")
);

const loginTeacher = async (email) => {
  const response = await expectStatus(`login ${email.split("@")[0]}`, 200, () => request("POST", "/TeacherLogin", {
    body: { email, password }
  }));
  if (response.data?.role !== "Teacher" || !response.data?.token || !entityId(response.data)) {
    throw new Error("teacher login did not return a trusted teacher token");
  }
  return response.data;
};

const getOwnClass = async (login) => {
  const teacherId = entityId(login);
  const response = await expectStatus(`own classes ${teacherId.slice(-6)}`, 200, () => request(
    "GET",
    `/Teacher/DanceClasses/${teacherId}`,
    { token: login.token }
  ));
  if (!Array.isArray(response.data) || response.data.length === 0) throw new Error("teacher has no synthetic class");
  return response.data[0];
};

const main = async () => {
  const health = await expectStatus("synthetic health", 200, () => request("GET", "/health"));
  if (health.data?.environment !== "authz-sandbox") throw new Error("backend is not the authz sandbox");

  const wrongPassword = await expectStatus("wrong password", 200, () => request("POST", "/TeacherLogin", {
    body: { email: "authz-teacher-a1@example.invalid", password: `${password}-wrong` }
  }));
  if (wrongPassword.data?.token) throw new Error("wrong password unexpectedly received a token");

  const loginA = await loginTeacher("authz-teacher-a1@example.invalid");
  const loginB = await loginTeacher("authz-teacher-b1@example.invalid");
  const classA = await getOwnClass(loginA);
  const classB = await getOwnClass(loginB);
  const teacherAId = entityId(loginA);
  const teacherBId = entityId(loginB);
  const classAId = entityId(classA);
  const classBId = entityId(classB);
  const schoolAId = entityId(classA.school);

  const slot = (Array.isArray(classA.weeklyScheduleSlots) ? classA.weeklyScheduleSlots : [])
    .find((item) => item?.dayOfWeek === "周一" && item?.startTime === selectedContext.startTime);
  const scheduleEndTime = slot?.endTime || (
    Array.isArray(classA.scheduleDays)
    && classA.scheduleDays.includes("周一")
    && classA.startTime === selectedContext.startTime
      ? classA.endTime
      : ""
  );
  if (scheduleEndTime !== selectedContext.endTime) throw new Error("synthetic fixed schedule does not match selected lesson context");

  await expectStatus("no token teacher profile", 401, () => request("GET", "/Teacher/Profile"));
  await expectStatus("teacher A profile", 200, () => request("GET", "/Teacher/Profile", { token: loginA.token }));
  await expectStatus("teacher A with teacher B path", 403, () => request(
    "GET", `/Teacher/DanceClasses/${teacherBId}`, { token: loginA.token }
  ));
  await expectStatus("teacher A with school B class", 403, () => request(
    "GET", `/DanceClass/Students/${classBId}`, { token: loginA.token }
  ));

  const adminLogin = await expectStatus("synthetic admin login", 200, () => request("POST", "/AdminLogin", {
    body: { email: "authz-admin-a@example.invalid", password }
  }));
  if (!adminLogin.data?.token) throw new Error("synthetic admin login did not return a token");
  await expectStatus("non-teacher profile access", 403, () => request(
    "GET", "/Teacher/Profile", { token: adminLogin.data.token }
  ));

  const studentsResponse = await expectStatus("teacher A class students", 200, () => request(
    "GET", `/DanceClass/Students/${classAId}`, { token: loginA.token }
  ));
  if (!Array.isArray(studentsResponse.data) || studentsResponse.data.length === 0) {
    throw new Error("synthetic class has no students");
  }
  if (studentsResponse.data.some((student) => Object.prototype.hasOwnProperty.call(student, "password"))) {
    throw new Error("student response exposed a password field");
  }
  const student = studentsResponse.data[0];
  const studentId = entityId(student);

  await expectStatus("retired student progress route", 410, () => request(
    "GET", `/Progress/Student/${studentId}`, { token: loginA.token }
  ));
  await expectStatus("blocked lesson snapshots", 503, () => request(
    "GET", "/Teacher/LessonSnapshots", { token: loginA.token }
  ));
  await expectStatus("blocked private lesson schedules", 503, () => request(
    "GET", `/Teacher/PrivateLessonSchedules/${teacherAId}`, { token: loginA.token }
  ));

  const before = await expectStatus("progress read before save", 200, () => request(
    "GET", `/Teacher/StudentProgress?studentId=${studentId}&page=1&limit=50`, { token: loginA.token }
  ));
  const beforeRecords = Array.isArray(before.data?.records) ? before.data.records : [];
  const marker = `AUTHZ_SYNTHETIC_NATIVE_CORE_${Date.now()}`;
  const visibleChange = `${marker}_VISIBLE_CHANGE`;
  const currentBlocker = `${marker}_CURRENT_BLOCKER`;
  const nextLessonFocus = `${marker}_NEXT_LESSON_FOCUS`;
  const parentSupportSuggestion = `${marker}_PARENT_SUPPORT`;
  const courseTime = `${selectedContext.lessonDate}T${selectedContext.startTime}:00+08:00`;
  const lessonKey = buildLessonKey(classAId);
  const scheduleText = `${selectedContext.lessonDate} ${selectedContext.startTime}-${selectedContext.endTime}`;
  const classContext = await expectStatus("save selected lesson backend context", 200, () => request(
    "PUT",
    "/Teacher/ClassSessionReport",
    {
      token: loginA.token,
      body: {
        classId: classAId,
        reportDate: selectedContext.lessonDate,
        className: classA.danceClassName,
        lessonKey,
        scheduleText,
        danceTypes: ["拉丁舞"],
        actions: [{ name: "Synthetic Action" }],
        trainingFocus: `${marker}_CLASS_FOCUS`,
        classObservationText: marker
      }
    }
  ));
  const classLessonRecordId = entityId(classContext.data?.data);
  if (!classLessonRecordId
    || classContext.data?.data?.lessonKey !== lessonKey
    || classContext.data?.data?.scheduleText !== scheduleText) {
    throw new Error("class lesson context was not persisted with start and end time");
  }
  const created = await expectStatus("save selected lesson feedback", 200, () => request(
    "POST",
    "/Teacher/StudentProgress",
    {
      token: loginA.token,
      body: {
        student: studentId,
        danceClass: classAId,
        studentName: student.name,
        className: classA.danceClassName,
        classLessonRecordId,
        courseTime,
        attendance: { status: "present" },
        scores: { physical: 71, flexibility: 72, coordination: 73, technique: 74, performance: 75 },
        teacherObservationText: marker,
        internalAdviceCard: {
          lessonObservation: visibleChange,
          currentBlocker,
          nextLessonFocus,
          parentSupportSuggestion
        },
        growthFeedback: {
          observedChange: visibleChange,
          nextGoal: nextLessonFocus,
          parentSupport: parentSupportSuggestion
        },
        saveStatus: "saved"
      }
    }
  ));
  if (entityId(created.data.teacher) !== teacherAId || entityId(created.data.school) !== schoolAId) {
    throw new Error("saved feedback did not use token teacher and class school ownership");
  }
  if (Date.parse(created.data.courseTime) !== Date.parse(courseTime)
    || Date.parse(created.data.date) !== Date.parse(courseTime)) {
    throw new Error("saved feedback did not preserve selected lesson date and start time");
  }
  if (entityId(created.data.classLessonRecordId) !== classLessonRecordId) {
    throw new Error("saved feedback was not linked to the backend lesson context");
  }

  const after = await expectStatus("growth readback after save", 200, () => request(
    "GET", `/Teacher/StudentProgress?studentId=${studentId}&page=1&limit=50`, { token: loginA.token }
  ));
  const afterRecords = Array.isArray(after.data?.records) ? after.data.records : [];
  const matching = afterRecords.find((record) => record.teacherObservationText === marker);
  if (afterRecords.length !== beforeRecords.length + 1) throw new Error("feedback save created an unexpected record count");
  if (!matching
    || matching.student?.id !== studentId
    || matching.classId !== classAId
    || matching.teacher?.id !== teacherAId
    || entityId(matching.classLessonRecordId) !== classLessonRecordId
    || Date.parse(matching.courseTime) !== Date.parse(courseTime)
    || matching.inheritedLessonContent?.source !== "classLessonRecord"
    || matching.inheritedLessonContent?.trainingFocus !== `${marker}_CLASS_FOCUS`
    || matching.inheritedLessonContent?.classObservationText !== marker
    || matching.growthFeedback?.observedChange !== visibleChange
    || matching.internalAdviceCard?.currentBlocker !== currentBlocker
    || matching.internalAdviceCard?.nextLessonFocus !== nextLessonFocus
    || matching.internalAdviceCard?.parentSupportSuggestion !== parentSupportSuggestion) {
    throw new Error("growth readback did not preserve the selected student, class, teacher, and lesson time");
  }
  const classContextReadBack = await expectStatus("lesson context readback after save", 200, () => request(
    "GET",
    `/Teacher/ClassSessionReports/${teacherAId}?reportDate=${selectedContext.lessonDate}`,
    { token: loginA.token }
  ));
  const matchingContext = (Array.isArray(classContextReadBack.data?.data) ? classContextReadBack.data.data : [])
    .find((record) => entityId(record) === classLessonRecordId);
  if (matchingContext?.lessonKey !== lessonKey || matchingContext?.scheduleText !== scheduleText) {
    throw new Error("growth readback could not recover the selected lesson end time from backend data");
  }

  console.log(JSON.stringify({
    pass: true,
    selectedContext: { classId: classAId, studentId, ...selectedContext },
    classLessonRecordId,
    statuses: results,
    recordCount: `${beforeRecords.length}->${afterRecords.length}`
  }, null, 2));
};

main().catch((error) => {
  console.error(`Native core API integration failed: ${error.message}`);
  process.exitCode = 1;
});
