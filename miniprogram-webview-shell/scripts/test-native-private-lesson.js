#!/usr/bin/env node

const assert = require("assert");
const path = require("path");

const storage = new Map();
const calls = [];
let reportSaved = false;
const schedule = {
  _id: "schedule-a",
  student: { _id: "student-a", name: "小安" },
  studentName: "小安",
  danceClass: { _id: "class-a", danceClassName: "拉丁 A 班" },
  className: "拉丁 A 班",
  school: { _id: "school-a", schoolName: "测试校区" },
  lessonDate: "2026-07-15",
  startTime: "18:00",
  endTime: "19:00",
  status: "scheduled"
};
const savedReport = {
  _id: "report-a",
  schedule: { _id: "schedule-a", lessonDate: "2026-07-15", startTime: "18:00", endTime: "19:00" },
  student: "student-a",
  studentName: "小安",
  className: "拉丁 A 班",
  lessonDate: "2026-07-15",
  lessonTime: "18:00-19:00",
  professionalObservation: "重心控制更稳定",
  nextGoal: "继续巩固转身",
  parentSummary: "今天动作更连贯",
  scores: { physical: 0, flexibility: 20, coordination: 40, technique: 60, performance: 80 },
  lessonContent: { danceTypes: ["伦巴"], actions: [{ actionId: "a", name: "原地律动", danceType: "伦巴", category: "基本元素" }], trainingFocus: "稳定重心", fitnessItems: [] }
};

global.wx = {
  getStorageSync: (key) => storage.get(key),
  setStorageSync: (key, value) => storage.set(key, value),
  removeStorageSync: (key) => storage.delete(key),
  setNavigationBarTitle: () => {},
  showModal: ({ success }) => success({ confirm: true })
};

const requestModulePath = require.resolve(path.join(__dirname, "..", "utils", "teacher-request.js"));
require.cache[requestModulePath] = {
  id: requestModulePath,
  filename: requestModulePath,
  loaded: true,
  exports: {
    ERROR_CODES: { SESSION_EXPIRED: "SESSION_EXPIRED", FORBIDDEN: "FORBIDDEN", NETWORK_ERROR: "NETWORK_ERROR" },
    getTeacherSession: () => ({ token: "test-only", teacher: { id: "teacher-a", name: "测试老师" }, school: { id: "school-a" } }),
    teacherRequest: async (options) => {
      const requestPath = typeof options.path === "function"
        ? options.path({ teacher: { id: "teacher-a" }, school: { id: "school-a" } })
        : options.path;
      calls.push({ ...options, path: requestPath });
      if (requestPath === "/Teacher/PrivateLessonReport" && options.method === "POST") {
        reportSaved = true;
        return { statusCode: 201, data: { success: true, data: savedReport } };
      }
      if (requestPath === "/Teacher/PrivateLessonSchedule" && options.method === "POST") {
        return { statusCode: 201, data: { success: true, data: schedule } };
      }
      if (requestPath === "/Teacher/PrivateLessonSchedules/teacher-a") return { data: { data: [schedule] } };
      if (requestPath === "/Teacher/PrivateLessonReports/teacher-a") return { data: { data: reportSaved ? [savedReport] : [] } };
      if (requestPath === "/Teacher/DanceClasses/teacher-a") return { data: [] };
      throw new Error(`unexpected request: ${options.method || "GET"} ${requestPath}`);
    }
  }
};

let page = null;
global.Page = (definition) => { page = definition; };
require(path.join(__dirname, "..", "pages", "private-lessons", "index.js"));

const clone = (value) => JSON.parse(JSON.stringify(value));
const setByPath = (target, pathText, value) => {
  const parts = pathText.split(".");
  let cursor = target;
  parts.slice(0, -1).forEach((part) => {
    if (!cursor[part] || typeof cursor[part] !== "object") cursor[part] = {};
    cursor = cursor[part];
  });
  cursor[parts[parts.length - 1]] = value;
};
const context = {
  ...page,
  data: { ...clone(page.data), loading: false },
  setData(update, callback) {
    Object.entries(update).forEach(([key, value]) => setByPath(this.data, key, value));
    if (callback) callback();
  }
};
Object.keys(page).filter((key) => typeof page[key] === "function").forEach((key) => { context[key] = page[key].bind(context); });

(async () => {
  await context.loadData();
  assert.strictEqual(context.data.schedules.length, 1, "owned private schedule should load");
  context.openScheduleByValue(context.data.schedules[0]);
  const firstAction = context.data.visibleCourseItems[0];
  assert(firstAction?.id, "formal lesson action should be available");
  context.toggleCourseItem({ currentTarget: { dataset: { itemId: firstAction.id } } });
  [0, 20, 40, 60, 80].forEach((value, index) => context.updateScore({ currentTarget: { dataset: { key: context.data.scoreFields[index].key } }, detail: { value } }));
  context.updateReportField({ currentTarget: { dataset: { field: "trainingFocus" } }, detail: { value: "稳定重心" } });
  context.updateReportField({ currentTarget: { dataset: { field: "professionalObservation" } }, detail: { value: "重心控制更稳定" } });
  context.persistReportDraft();
  assert([...storage.keys()][0].includes("schedule-a"), "draft key must bind the exact private schedule");
  await context.saveReport();
  const reportCall = calls.find((call) => call.path === "/Teacher/PrivateLessonReport" && call.method === "POST");
  assert(reportCall, "private report should use the Teacher report endpoint");
  assert.strictEqual(reportCall.data.scheduleId, "schedule-a", "report must bind the selected owned schedule");
  assert.strictEqual(reportCall.data.scores.physical, 0, "five-dimension score must preserve zero");
  assert(reportCall.data.lessonContent.actions.length > 0, "selected formal action must be persisted");
  assert(!calls.some((call) => String(call.path).includes("StudentProgress")), "private save must not write ordinary class progress");
  assert.strictEqual(storage.size, 0, "successful server save should clear only the matching private draft");

  context.setData({ students: [{ id: "student-a", name: "小安", classId: "class-a", className: "拉丁 A 班" }] });
  context.openCreateSchedule();
  context.setData({ "scheduleForm.startTime": "18:00", "scheduleForm.endTime": "19:00" });
  await context.saveSchedule();
  const scheduleCall = calls.find((call) => call.path === "/Teacher/PrivateLessonSchedule" && call.method === "POST");
  assert(scheduleCall, "teacher should be able to create an owned-student private schedule");
  assert.strictEqual(scheduleCall.data.student, "student-a");
  console.log("Native private lesson schedule, report and draft checks passed.");
})().catch((error) => {
  console.error(error.stack || error.message || error);
  process.exitCode = 1;
});
