#!/usr/bin/env node

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const {
  normalizeClassMemory,
  normalizePrivateMemory,
  selectLatestTeachingMemory,
  buildPreclassBrief,
  buildClassGroupDraft
} = require("../utils/teaching-memory");

const classRecord = ({
  id,
  studentId,
  classId = "class-a",
  lessonId,
  courseTime,
  status = "saved",
  focus = "",
  trainingFocus = "基础练习"
}) => ({
  id,
  student: { id: studentId },
  classId,
  classLessonRecordId: lessonId,
  courseTime,
  saveStatus: status,
  teacherObservationText: `${studentId} 教师观察`,
  growthFeedback: { observedChange: `${studentId} 可见变化` },
  internalAdviceCard: {
    currentBlocker: `${studentId} 当前卡点`,
    nextLessonFocus: focus,
    parentSupportSuggestion: `${studentId} 家长建议`
  },
  inheritedLessonContent: {
    source: "classLessonRecord",
    danceTypes: ["伦巴"],
    actions: [{ name: "古巴断步" }],
    trainingFocus,
    fitnessItems: ["平衡"]
  }
});

const currentLessonAt = "2026-07-20T20:00:00+08:00";
const classItems = [
  classRecord({ id: "a-old", studentId: "student-a", lessonId: "lesson-old", courseTime: "2026-07-15T18:00:00+08:00", focus: "A 旧重点" }),
  classRecord({ id: "a-latest", studentId: "student-a", lessonId: "lesson-a", courseTime: "2026-07-19T18:00:00+08:00", focus: "A 最新重点" }),
  classRecord({ id: "b-latest", studentId: "student-b", lessonId: "lesson-b", courseTime: "2026-07-19T19:00:00+08:00", focus: "B 最新重点" }),
  classRecord({ id: "a-other", studentId: "student-a", classId: "class-b", lessonId: "lesson-other", courseTime: "2026-07-19T19:30:00+08:00", focus: "其他班重点" }),
  classRecord({ id: "a-future", studentId: "student-a", lessonId: "lesson-future", courseTime: "2026-07-21T18:00:00+08:00", focus: "未来重点" }),
  classRecord({ id: "a-draft", studentId: "student-a", lessonId: "lesson-draft", courseTime: "2026-07-19T19:45:00+08:00", status: "draft", focus: "草稿重点" })
].map(normalizeClassMemory);

const classSelection = selectLatestTeachingMemory(classItems, {
  sourceType: "class",
  studentId: "student-a",
  classId: "class-a",
  currentLessonAt
});
assert.strictEqual(classSelection.state, "ready");
assert.strictEqual(classSelection.item.recordId, "a-latest", "student A must only inherit student A's latest valid record");
assert.strictEqual(classSelection.item.nextLessonFocus, "A 最新重点");
assert(!JSON.stringify(classSelection).includes("B 最新重点"), "student B facts must never cross into student A memory");
assert(!JSON.stringify(classSelection).includes("其他班重点"), "other classes must remain isolated");
assert(!JSON.stringify(classSelection).includes("未来重点"), "future lessons must remain excluded");
assert(!JSON.stringify(classSelection).includes("草稿重点"), "non-durable class records must remain excluded");

const classBrief = buildPreclassBrief(classSelection);
assert.strictEqual(classBrief.confirmedNextFocus, "A 最新重点");
assert.match(classBrief.startSuggestion, /A 最新重点/);

const ambiguousClass = [
  classRecord({ id: "tie-a", studentId: "student-a", lessonId: "lesson-tie-a", courseTime: "2026-07-19T18:30:00+08:00" }),
  classRecord({ id: "tie-b", studentId: "student-a", lessonId: "lesson-tie-b", courseTime: "2026-07-19T18:30:00+08:00" })
].map(normalizeClassMemory);
assert.strictEqual(selectLatestTeachingMemory(ambiguousClass, {
  sourceType: "class",
  studentId: "student-a",
  classId: "class-a",
  currentLessonAt
}).state, "ambiguous", "competing lesson identities at the same latest time must not be guessed");

const privateReport = ({
  id,
  scheduleId,
  lessonDate,
  lessonTime,
  status = "ready",
  nextGoal = "",
  parentSummary = "家长文案"
}) => ({
  id,
  schedule: { id: scheduleId },
  student: "student-a",
  danceClass: "class-a",
  lessonDate,
  lessonTime,
  status,
  professionalObservation: "老师确认的私教观察",
  nextGoal,
  parentSummary,
  lessonContent: {
    danceTypes: ["恰恰"],
    actions: [{ name: "锁步" }],
    trainingFocus: "节奏稳定",
    fitnessItems: []
  },
  actionAssessments: [
    { actionKey: "snapshot-v1|%E6%81%B0%E6%81%B0|%E5%9F%BA%E7%A1%80|%E9%94%81%E6%AD%A5", status: "achieved", hasIssue: true, needsReview: true }
  ]
});

const privateItems = [
  privateReport({ id: "morning", scheduleId: "schedule-morning", lessonDate: "2026-07-15", lessonTime: "09:00-10:00", nextGoal: "上午旧重点" }),
  privateReport({ id: "evening", scheduleId: "schedule-evening", lessonDate: "2026-07-15", lessonTime: "18:30-19:30", nextGoal: "晚间最新重点" }),
  privateReport({ id: "draft", scheduleId: "schedule-draft", lessonDate: "2026-07-15", lessonTime: "19:30-20:00", status: "draft", nextGoal: "草稿重点" }),
  privateReport({ id: "foreign", scheduleId: "schedule-foreign", lessonDate: "2026-07-15", lessonTime: "19:45-20:00", nextGoal: "非本人课表重点" })
].map(normalizePrivateMemory);

const privateSelection = selectLatestTeachingMemory(privateItems, {
  sourceType: "private",
  studentId: "student-a",
  currentLessonAt: "2026-07-15T20:00:00+08:00",
  ownedScheduleIds: ["schedule-morning", "schedule-evening", "schedule-draft"]
});
assert.strictEqual(privateSelection.state, "ready");
assert.strictEqual(privateSelection.item.recordId, "evening", "same-day private memory must use the latest earlier precise start time");
assert.strictEqual(privateSelection.item.nextLessonFocus, "晚间最新重点");
assert.strictEqual(privateSelection.item.visibleChange, "已可独立完成：锁步");
assert.strictEqual(privateSelection.item.currentBlocker, "已标记卡点：锁步");

const parentOnly = normalizePrivateMemory(privateReport({
  id: "parent-only",
  scheduleId: "schedule-parent",
  lessonDate: "2026-07-14",
  lessonTime: "18:00-19:00",
  parentSummary: "只属于家长输出的文案"
}));
assert.strictEqual(parentOnly.parentCopy, "只属于家长输出的文案");
assert(![parentOnly.teacherObservation, parentOnly.visibleChange, parentOnly.currentBlocker, parentOnly.nextLessonFocus, parentOnly.trainingContent]
  .some((value) => String(value).includes("只属于家长输出的文案")), "parent output must never become a teaching fact");

const insufficientItem = normalizePrivateMemory({
  id: "empty-private",
  schedule: "schedule-empty",
  student: "student-a",
  lessonDate: "2026-07-14",
  lessonTime: "10:00-11:00",
  status: "ready"
});
assert.strictEqual(buildPreclassBrief({ state: "ready", item: insufficientItem }).state, "insufficient");
assert.strictEqual(selectLatestTeachingMemory([normalizePrivateMemory({
  ...privateReport({ id: "legacy", scheduleId: "schedule-legacy", lessonDate: "2026-07-13", lessonTime: "10:00-11:00" }),
  status: ""
})], {
  sourceType: "private",
  studentId: "student-a",
  currentLessonAt: "2026-07-15T20:00:00+08:00",
  ownedScheduleIds: ["schedule-legacy"]
}).state, "empty", "private records without a durable status must be treated as insufficient history");

const classGroupDraft = buildClassGroupDraft({
  className: "拉丁 A 班",
  danceTypes: ["伦巴"],
  actions: [{ name: "古巴断步" }],
  trainingFocus: "重心转换",
  classObservationText: "整体节奏更稳定",
  parentSummary: "不得进入草稿",
  parentWechatCopy: "不得进入草稿"
});
assert.match(classGroupDraft, /拉丁 A 班/);
assert.match(classGroupDraft, /古巴断步/);
assert.match(classGroupDraft, /整体节奏更稳定/);
assert(!classGroupDraft.includes("不得进入草稿"));

const source = fs.readFileSync(path.join(__dirname, "../utils/teaching-memory.js"), "utf8");
assert(!/teacherRequest|fetch\(|\/AI\//.test(source), "teaching memory must remain deterministic and independent of AI or network calls");
const trainingSource = fs.readFileSync(path.join(__dirname, "../pages/training-record/index.js"), "utf8");
assert(trainingSource.includes("getPreviousTeachingMemory(progressRecords, { studentId, classId, courseTime })"), "TrainingRecord must bind previous memory to the current student");
assert(trainingSource.includes("selectLatestTeachingMemory"), "TrainingRecord must use the shared deterministic selector");
const classSource = fs.readFileSync(path.join(__dirname, "../pages/class-detail/index.js"), "utf8");
assert(classSource.includes("buildClassGroupDraft"), "class detail must derive the group draft from the shared fact adapter");
const privateSource = fs.readFileSync(path.join(__dirname, "../pages/private-lessons/index.js"), "utf8");
assert(privateSource.includes("previousBrief"), "private lesson detail must expose the shared preclass brief");
assert(privateSource.includes("ownedScheduleIds: this.data.schedules.map"), "private memory must stay inside the current teacher's loaded schedules");
const growthSource = fs.readFileSync(path.join(__dirname, "../pages/growth/index.js"), "utf8");
assert(growthSource.includes("visibleChange: memory.visibleChange"), "private growth cards must use normalized teaching facts");
assert(!growthSource.includes("visibleChange: report?.parentSummary"), "parent summary must not become a visible-change fact");

console.log("Native teaching memory deterministic checks passed.");
