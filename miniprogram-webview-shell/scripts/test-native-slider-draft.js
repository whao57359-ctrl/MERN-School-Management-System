#!/usr/bin/env node

const assert = require("assert");
const path = require("path");

const storage = new Map();
const calls = [];
let savedRecord = null;
const exactClassReport = {
  _id: "class-report-a",
  danceClass: "class-a",
  lessonKey: "native-v1|class-a|2026-07-15|10:00|11:00",
  scheduleText: "2026-07-15 10:00-11:00",
  actions: [{ name: "时间步", danceType: "恰恰", category: "基本步" }],
  danceTypes: ["恰恰"],
  trainingFocus: "节奏与重心"
};
global.wx = {
  getStorageSync: (key) => storage.get(key),
  setStorageSync: (key, value) => storage.set(key, value),
  removeStorageSync: (key) => storage.delete(key)
};
const requestModulePath = require.resolve(path.join(__dirname, "..", "utils", "teacher-request.js"));
require.cache[requestModulePath] = {
  id: requestModulePath,
  filename: requestModulePath,
  loaded: true,
  exports: {
    ERROR_CODES: { SESSION_EXPIRED: "SESSION_EXPIRED", FORBIDDEN: "FORBIDDEN", NETWORK_ERROR: "NETWORK_ERROR" },
    getTeacherSession: () => ({ token: "test-only", teacher: { id: "teacher-a", name: "测试老师" } }),
    getMatchingLessonContext: () => null,
    teacherRequest: async (options) => {
      const requestPath = typeof options.path === "function"
        ? options.path({ teacher: { id: "teacher-a" } })
        : options.path;
      calls.push({ ...options, path: requestPath });
      if (requestPath === "/Teacher/StudentProgress" && options.method === "POST") {
        savedRecord = {
          id: "progress-a",
          student: { id: "student-a", name: "小安" },
          teacher: { id: "teacher-a", name: "测试老师" },
          classId: "class-a",
          lessonKey: options.data.lessonKey,
          courseTime: options.data.courseTime,
          classLessonRecordId: "class-report-a",
          attendance: options.data.attendance,
          scores: options.data.scores,
          scoreEvidence: options.data.scoreEvidence,
          actionAssessments: options.data.actionAssessments,
          growthFeedback: options.data.growthFeedback,
          teacherObservationText: options.data.teacherObservationText,
          parentWechatCopy: options.data.parentWechatCopy,
          internalAdviceCard: {
            ...options.data.internalAdviceCard,
            source: "rule_based",
            confirmedAt: "2026-07-15T03:00:00.000Z"
          }
        };
        return { data: savedRecord };
      }
      if (requestPath.startsWith("/Teacher/StudentProgress?")) return { data: { records: savedRecord ? [savedRecord] : [] } };
      if (requestPath.startsWith("/Teacher/ClassSessionReports/teacher-a?")) return { data: { data: [exactClassReport] } };
      throw new Error(`unexpected request: ${options.method || "GET"} ${requestPath}`);
    }
  }
};
let page = null;
global.Page = (definition) => { page = definition; };
require(path.join(__dirname, "..", "pages", "training-record", "index.js"));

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
const makeContext = () => {
  const context = {
    ...page,
    data: {
      ...clone(page.data),
      loading: false,
      classId: "class-a",
      studentId: "student-a",
      lessonDate: "2026-07-15",
      startTime: "10:00",
      endTime: "11:00",
      teacherObservationText: "稳定完成",
      visibleChange: "节奏更稳",
      currentBlocker: "转身控制",
      nextLessonFocus: "继续巩固",
      parentSupportSuggestion: "听音乐数拍"
    },
    setData(update, callback) {
      Object.entries(update).forEach(([key, value]) => setByPath(this.data, key, value));
      if (callback) callback();
    }
  };
  Object.keys(page).filter((key) => typeof page[key] === "function").forEach((key) => { context[key] = page[key].bind(context); });
  return context;
};

const first = makeContext();
assert.deepStrictEqual(first.data.scores, { physical: "", flexibility: "", coordination: "", technique: "", performance: "" }, "new class evaluation must begin unscored even though sliders render at the visual midpoint");
first.updateScore({ currentTarget: { dataset: { key: "physical" } }, detail: { value: 120 } });
assert.strictEqual(first.data.scores.physical, 100, "slider score must clamp to 100");
first.updateScore({ currentTarget: { dataset: { key: "flexibility" } }, detail: { value: 0 } });
assert.strictEqual(first.data.scores.flexibility, 0, "slider must preserve zero rather than empty string");
first.persistEvaluationDraft();
assert.strictEqual(storage.size, 1, "one context-scoped draft should be stored");
const [draftKey, draft] = [...storage.entries()][0];
assert(draftKey.includes("class-a:student-a:2026-07-15:10:00:11:00"), "draft key must bind class, student and exact lesson");
assert.strictEqual(draft.scores.physical, 100);
assert.strictEqual(draft.scores.flexibility, 0);
first.data.saved = true;
first.updateScore({ currentTarget: { dataset: { key: "physical" } }, detail: { value: 30 } });
assert.strictEqual(first.data.scores.physical, 100, "saved evaluation must remain read-only");
first.clearEvaluationDraft();
assert.strictEqual(storage.size, 0, "server save should clear only the matching local draft");

const savedContext = makeContext();
savedContext.setData({
  danceClass: { _id: "class-a", danceClassName: "恰恰 A 班" },
  student: { _id: "student-a", name: "小安" },
  classLessonRecord: exactClassReport,
  scores: { physical: 0, flexibility: 50, coordination: "", technique: "", performance: "" },
  actionAssessments: [{
    actionKey: "snapshot-v1|%E6%81%B0%E6%81%B0|%E5%9F%BA%E6%9C%AC%E6%AD%A5|%E6%97%B6%E9%97%B4%E6%AD%A5",
    name: "时间步",
    danceType: "恰恰",
    category: "基本步",
    status: "learning",
    hasIssue: true,
    needsReview: true,
    note: ""
  }]
});

(async () => {
  await savedContext.submitRecord();
  const saveCall = calls.find((call) => call.path === "/Teacher/StudentProgress" && call.method === "POST");
  assert(saveCall, "guided class evaluation should use the secured progress endpoint");
  assert.strictEqual(saveCall.data.lessonKey, exactClassReport.lessonKey, "payload must bind the exact lesson key");
  assert.strictEqual(saveCall.data.scoreEvidence.presence.physical, true, "explicit zero must carry score evidence");
  assert.strictEqual(saveCall.data.scores.physical, 0, "explicit zero must remain zero in the payload");
  assert.strictEqual(saveCall.data.scoreEvidence.presence.flexibility, true, "explicit midpoint 50 must carry score evidence");
  assert.strictEqual(saveCall.data.scores.flexibility, 50, "explicit midpoint must remain 50 in the payload");
  assert.strictEqual(saveCall.data.scoreEvidence.presence.coordination, false, "untouched visual midpoint must remain missing");
  assert.strictEqual(saveCall.data.scores.coordination, 0, "class schema compatibility may store zero only when evidence stays false");
  assert.strictEqual(saveCall.data.actionAssessments.length, 1, "structured action assessment should be submitted");
  assert.strictEqual(saveCall.data.internalAdviceCard.status, "confirmed", "teacher save must confirm the next-lesson decision");
  assert.strictEqual(savedContext.data.readBackVerified, true, "saved record must be read back with matching lesson and evidence");
  savedRecord.scores.flexibility = 51;
  await assert.rejects(
    () => savedContext.verifySavedRecord("progress-a", savedRecord.courseTime),
    /同一完整课程上下文/,
    "readback must reject a server score that differs from the teacher-confirmed value"
  );
  savedRecord.scores.flexibility = 50;
  await savedContext.submitRecord();
  assert.strictEqual(calls.filter((call) => call.path === "/Teacher/StudentProgress" && call.method === "POST").length, 1, "saved page should block a duplicate client submit");
  console.log("Native slider, lesson-bound draft and guided readback checks passed.");
})().catch((error) => {
  console.error(error.stack || error.message || error);
  process.exitCode = 1;
});
