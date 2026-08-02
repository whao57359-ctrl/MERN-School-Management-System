#!/usr/bin/env node

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const source = fs.readFileSync(path.join(__dirname, "../pages/private-lessons/index.js"), "utf8");
assert(source.includes("loadData({ throwOnError = false } = {})"), "private reload must be able to propagate a failed stable readback");
assert(source.includes("persistedReport"), "private save must verify the GET result before clearing its draft");

const storage = new Map();
const calls = [];
let reportSaved = false;
let reportReadbackMode = "ok";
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
  teacher: "teacher-a",
  student: "student-a",
  danceClass: "class-a",
  studentName: "小安",
  className: "拉丁 A 班",
  lessonDate: "2026-07-15",
  lessonTime: "18:00-19:00",
  status: "ready",
  professionalObservation: "重心控制更稳定",
  nextGoal: "继续巩固转身",
  parentSummary: "今天动作更连贯",
  scores: { physical: 0, flexibility: 20, coordination: 40, technique: 60, performance: 80 },
  scoreEvidence: { version: "v1", source: "teacher_explicit", presence: { physical: true, flexibility: true, coordination: true, technique: true, performance: true } },
  lessonContent: { danceTypes: ["伦巴"], actions: [{ actionId: "a", name: "原地律动", danceType: "伦巴", category: "基本元素" }], trainingFocus: "稳定重心", fitnessItems: [] }
};
const applyReportPayload = (data) => {
  savedReport.lessonContent = data.lessonContent;
  savedReport.actionAssessments = data.actionAssessments;
  savedReport.professionalObservation = data.professionalObservation;
  savedReport.nextGoal = data.nextGoal;
  savedReport.parentSummary = data.parentSummary;
  if (data.scores) savedReport.scores = data.scores;
  if (data.scoreEvidence) savedReport.scoreEvidence = { ...data.scoreEvidence, source: "teacher_explicit" };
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
        applyReportPayload(options.data);
        return { statusCode: 201, data: { success: true, data: savedReport } };
      }
      if (requestPath === "/Teacher/PrivateLessonReport/report-a" && options.method === "PUT") {
        applyReportPayload(options.data);
        return { statusCode: 200, data: { success: true, data: savedReport } };
      }
      if (requestPath === "/Teacher/PrivateLessonSchedule" && options.method === "POST") {
        return { statusCode: 201, data: { success: true, data: schedule } };
      }
      if (requestPath === "/Teacher/PrivateLessonSchedules/teacher-a") return { data: { data: [schedule] } };
      if (requestPath === "/Teacher/PrivateLessonReports/teacher-a") {
        if (reportReadbackMode === "fail") {
          const error = new Error("offline readback");
          error.code = "NETWORK_ERROR";
          throw error;
        }
        return { data: { data: reportSaved && reportReadbackMode !== "omit" ? [savedReport] : [] } };
      }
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
  assert.deepStrictEqual(context.data.reportForm.scores, { physical: "", flexibility: "", coordination: "", technique: "", performance: "" }, "new private report must begin unscored while sliders render at midpoint");
  context.selectContentBranch({ currentTarget: { dataset: { branch: "dance" } } });
  assert.strictEqual(context.data.selectedContentSecondary, "", "selecting a primary menu must not auto-expand a third-level group");
  context.selectContentSecondary({ currentTarget: { dataset: { secondary: "rumba" } } });
  assert.strictEqual(context.data.selectedContentPath, "舞步 › 伦巴", "second-level selection must expose the matching third-level group");
  const firstAction = context.data.visibleCourseItems[0];
  assert(firstAction?.id, "formal lesson action should be available");
  context.toggleCourseItem({ currentTarget: { dataset: { itemId: firstAction.id } } });
  context.selectContentBranch({ currentTarget: { dataset: { branch: "body" } } });
  context.selectContentSecondary({ currentTarget: { dataset: { secondary: "hips" } } });
  assert.strictEqual(context.data.selectedCourseItems.length, 1, "switching menus must retain the already selected third-level item");
  context.selectContentBranch({ currentTarget: { dataset: { branch: "dance" } } });
  context.selectContentSecondary({ currentTarget: { dataset: { secondary: "rumba" } } });
  assert.strictEqual(context.data.visibleCourseItems.find((item) => item.id === firstAction.id)?.selected, true, "returning to a menu must restore its selected state");
  context.selectActionStatus({ currentTarget: { dataset: { actionKey: context.data.actionAssessments[0].actionKey, status: "learning" } } });
  context.toggleActionFlag({ currentTarget: { dataset: { actionKey: context.data.actionAssessments[0].actionKey, field: "needsReview" } } });
  context.updateReportField({ currentTarget: { dataset: { field: "professionalObservation" } }, detail: { value: "重心控制更稳定" } });
  await context.saveReport();
  assert.strictEqual(calls.some((call) => call.path === "/Teacher/PrivateLessonReport" && call.method === "POST"), false, "untouched midpoint sliders must not save default 50 values");
  assert(source.includes("legacyScoreLocked"), "legacy private scores must be read-only and protected from overwrite");
  assert(source.includes("...(!this.data.legacyScoreLocked ?"), "legacy text-only updates must omit scores and evidence");
  assert.match(source, /\.\.\.\(!this\.data\.legacyScoreLocked \? \{\s*ratings:/, "legacy text-only updates must also omit derived ratings");
  assert.match(context.data.notice, /全部五维评分/);
  [0, 50, 40, 60, 80].forEach((value, index) => context.updateScore({ currentTarget: { dataset: { key: context.data.scoreFields[index].key } }, detail: { value } }));
  context.updateReportField({ currentTarget: { dataset: { field: "trainingFocus" } }, detail: { value: "稳定重心" } });
  context.updateReportField({ currentTarget: { dataset: { field: "professionalObservation" } }, detail: { value: "重心控制更稳定" } });
  context.persistReportDraft();
  assert([...storage.keys()][0].includes("schedule-a"), "draft key must bind the exact private schedule");
  await context.saveReport();
  const reportCall = calls.find((call) => call.path === "/Teacher/PrivateLessonReport" && call.method === "POST");
  assert(reportCall, "private report should use the Teacher report endpoint");
  assert.strictEqual(reportCall.data.scheduleId, "schedule-a", "report must bind the selected owned schedule");
  assert.strictEqual(reportCall.data.scores.physical, 0, "five-dimension score must preserve zero");
  assert.strictEqual(reportCall.data.scores.flexibility, 50, "explicit midpoint must remain a real score");
  assert.strictEqual(reportCall.data.scoreEvidence.version, "v1");
  assert.strictEqual(reportCall.data.scoreEvidence.presence.physical, true, "explicit private zero must carry evidence");
  assert.strictEqual(reportCall.data.scoreEvidence.presence.flexibility, true, "every confirmed private dimension must carry evidence");
  assert(reportCall.data.lessonContent.actions.length > 0, "selected formal action must be persisted");
  assert.strictEqual(reportCall.data.actionAssessments.length, 1, "evaluated action should be persisted as structured data");
  assert.strictEqual(reportCall.data.actionAssessments[0].status, "learning");
  assert.strictEqual(reportCall.data.actionAssessments[0].needsReview, true);
  assert(!calls.some((call) => String(call.path).includes("StudentProgress")), "private save must not write ordinary class progress");
  assert.strictEqual(storage.size, 0, "successful server save should clear only the matching private draft");

  await context.saveReport();
  const updateCall = calls.find((call) => call.path === "/Teacher/PrivateLessonReport/report-a" && call.method === "PUT");
  assert(updateCall, "repeated save should update the same private report instead of creating another report");
  assert.strictEqual(calls.filter((call) => call.path === "/Teacher/PrivateLessonReport" && call.method === "POST").length, 1);

  context.persistReportDraft();
  reportReadbackMode = "omit";
  await context.saveReport();
  assert(storage.has("nativePrivateLessonDraft:v1:schedule-a"), "missing GET readback must retain the matching private draft");
  assert.match(context.data.notice, /安全回读未找到同一条完整记录/);
  reportReadbackMode = "fail";
  await context.saveReport();
  assert(storage.has("nativePrivateLessonDraft:v1:schedule-a"), "failed GET readback must retain the matching private draft");
  assert.match(context.data.notice, /网络连接失败/);
  reportReadbackMode = "ok";

  const sameDaySelected = {
    ...context.data.schedules[0],
    id: "schedule-evening",
    report: null,
    startTime: "20:00",
    endTime: "21:00"
  };
  context.setData({
    schedules: [
      ...context.data.schedules,
      { id: "schedule-morning" },
      { id: "schedule-late" },
      { id: "schedule-evening" }
    ],
    reports: [
      { _id: "report-morning", schedule: "schedule-morning", student: "student-a", lessonDate: "2026-07-15", lessonTime: "09:00-10:00", status: "ready", professionalObservation: "上午观察", nextGoal: "上午目标" },
      { _id: "report-late", schedule: "schedule-late", student: "student-a", lessonDate: "2026-07-15", lessonTime: "18:30-19:30", status: "ready", professionalObservation: "晚间观察", nextGoal: "晚间目标" }
    ]
  });
  context.openScheduleByValue(sameDaySelected);
  assert.strictEqual(
    context.data.previousReport?._id,
    "report-late",
    "same-day pre-class memory must use the latest earlier lesson start time"
  );
  assert.strictEqual(context.data.previousBrief?.confirmedNextFocus, "晚间目标", "private brief must inherit the latest confirmed next goal");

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
