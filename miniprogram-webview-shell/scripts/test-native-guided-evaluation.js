#!/usr/bin/env node

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const {
  STATUS_OPTIONS,
  buildActionAssessments,
  buildActionKey,
  buildAssessmentPayload,
  buildGuidedSummary
} = require("../utils/guided-evaluation");

const actions = [
  { name: "时间步", danceType: "恰恰", category: "基本步" },
  { name: "前进锁步", danceType: "恰恰", category: "基本步" }
];
const timeStepKey = buildActionKey(actions[0]);
const assessments = buildActionAssessments(actions, [{
  actionKey: timeStepKey,
  status: "achieved",
  needsReview: true
}]);

assert.equal(STATUS_OPTIONS.length, 3);
const trainingRecordWxml = fs.readFileSync(
  path.join(__dirname, "../pages/training-record/index.wxml"),
  "utf8"
);
assert(!trainingRecordWxml.includes("action-flag-grid"));
assert(!trainingRecordWxml.includes('data-field="hasIssue"'));
assert(!trainingRecordWxml.includes('data-field="needsReview"'));
assert.equal(assessments.length, 2);
assert.equal(assessments[0].status, "achieved");
assert.equal(assessments[1].status, "");

assessments[1].status = "learning";
assessments[1].hasIssue = true;
const payload = buildAssessmentPayload(assessments);
assert.equal(payload.length, 2);
assert.equal(payload[0].actionKey, timeStepKey);
assert.equal(payload[1].hasIssue, true);

const summary = buildGuidedSummary({ studentName: "小安", assessments });
assert(summary.teacherObservationText.includes("可独立完成：时间步"));
assert(summary.currentBlocker.includes("前进锁步"));
assert(summary.nextLessonFocus.includes("时间步"));
assert(summary.parentSupportSuggestion.includes("不要求自行纠正动作"));
assert.equal(summary.evaluatedCount, 2);

const notStartedOnly = buildGuidedSummary({
  studentName: "小安",
  assessments: [{ ...assessments[0], status: "not_started", needsReview: false }]
});
assert(notStartedOnly.visibleChange.includes("尚未完成"));
assert(!notStartedOnly.visibleChange.includes("稳定表现"), "unfinished action must not be described as stable progress");

assert.equal(buildGuidedSummary({ assessments: [] }), null);
assert.equal(buildAssessmentPayload([{ ...assessments[0], status: "", needsReview: false, hasIssue: false, note: "" }]).length, 0);
assert.equal(
  buildAssessmentPayload([{ ...assessments[0], status: "", needsReview: true, hasIssue: true, note: "有卡点" }]).length,
  0,
  "flags and notes without an explicit mastery status must not be inferred as learning"
);
assert.equal(
  buildGuidedSummary({ studentName: "小安", assessments: [{ ...assessments[0], status: "", needsReview: true }] }),
  null,
  "flag-only input must not generate teacher or parent conclusions"
);

console.log("Native guided evaluation rules passed.");
