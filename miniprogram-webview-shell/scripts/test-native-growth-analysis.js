#!/usr/bin/env node

const assert = require("assert");
const {
  buildGrowthAnalysis,
  buildRecordScopedAnalysis,
  buildTrendRows,
  getValidScore,
  getHistoryIdentity,
  hasValidTrendScore
} = require("../utils/growth-analysis");

const classRecords = [
  {
    id: "class-1",
    courseTime: "2026-07-01T18:00:00+08:00",
    scores: { physical: 88, flexibility: 40, coordination: 50, technique: 60, performance: 70 },
    scoreEvidence: { presence: { physical: false, flexibility: true, coordination: true, technique: true, performance: true } },
    actionAssessments: [{ actionKey: "a", name: "原地律动", status: "learning", needsReview: true }]
  },
  {
    id: "class-2",
    courseTime: "2026-07-08T18:00:00+08:00",
    scores: { physical: 0, flexibility: 47, coordination: 50, technique: 54, performance: 72 },
    scoreEvidence: { presence: { physical: true, flexibility: true, coordination: true, technique: true, performance: true } },
    actionAssessments: [{ actionKey: "a", name: "原地律动", status: "learning", needsReview: true }]
  }
];

assert.strictEqual(getValidScore(classRecords[0], "physical", "class"), null, "class score without explicit evidence must stay missing");
assert.strictEqual(getValidScore(classRecords[1], "physical", "class"), 0, "explicit class zero must remain a real score");

const classRows = buildTrendRows(classRecords, "class", (record) => record.id);
assert.strictEqual(classRows[0].scores[0].value, null, "missing score must not be backfilled with zero");
assert.strictEqual(classRows[0].scores[0].displayValue, "—");
assert.strictEqual(classRows[1].scores[0].value, 0);

const classAnalysis = buildGrowthAnalysis(classRecords, "class");
assert.strictEqual(classAnalysis.dimensionTrends.find((item) => item.field === "flexibility").status, "improvement");
assert.strictEqual(classAnalysis.dimensionTrends.find((item) => item.field === "technique").status, "decline");
assert.strictEqual(classAnalysis.dimensionTrends.find((item) => item.field === "coordination").status, "stable");
assert.strictEqual(classAnalysis.repeatedReviews[0].count, 2, "two consecutive review flags should be transparent rule evidence");
assert(classAnalysis.suggestion.includes("原地律动"), "consecutive review should take suggestion priority");
assert(classAnalysis.disclaimer.includes("不是专业诊断"));
const olderCardAnalysis = buildRecordScopedAnalysis(classRecords, classRecords[0], "class");
assert.strictEqual(
  olderCardAnalysis.latestScores.find((item) => item.field === "flexibility").value,
  40,
  "a historical card radar must use that lesson instead of the student's newest lesson"
);

assert.notStrictEqual(
  getHistoryIdentity({ id: "legacy-a", student: { name: "同名学生" } }, "class"),
  getHistoryIdentity({ id: "legacy-b", student: { name: "同名学生" } }, "class"),
  "same-name legacy records without student ids must not be merged"
);
assert.strictEqual(
  getHistoryIdentity({ id: "new-a", student: { id: "student-1", name: "学生" } }, "class"),
  getHistoryIdentity({ id: "new-b", student: { id: "student-1", name: "学生" } }, "class"),
  "records with the same stable student id must share one history"
);

const privateRecords = [
  {
    lessonDate: "2026-07-10",
    scores: { physical: null, flexibility: 30, coordination: 40, technique: 50, performance: 60 },
    actionAssessments: [{ actionKey: "legacy-action", name: "历史动作", needsReview: true }]
  },
  {
    lessonDate: "2026-07-05",
    scores: { physical: null, flexibility: 30, coordination: 40, technique: 50, performance: 60 },
    scoreEvidence: { version: "v1", source: "teacher_explicit", presence: { physical: false, flexibility: true, coordination: true, technique: true, performance: true } }
  },
  {
    lessonDate: "2026-07-09",
    scores: { physical: 0, flexibility: 30, coordination: 44, technique: 50, performance: 60 },
    scoreEvidence: { version: "v1", source: "teacher_explicit", presence: { physical: true, flexibility: true, coordination: true, technique: true, performance: true } }
  }
];
assert.strictEqual(getValidScore(privateRecords[0], "physical", "private"), null, "private null must remain missing");
assert.strictEqual(getValidScore(privateRecords[0], "flexibility", "private"), null, "legacy private number without evidence must stay out of charts");
assert.strictEqual(
  getValidScore({ scores: { physical: 60 }, scoreEvidence: { presence: { physical: true } } }, "physical", "private"),
  null,
  "private presence without the v1 teacher-explicit contract must stay untrusted"
);
assert.strictEqual(getValidScore(privateRecords[2], "physical", "private"), 0, "private zero must remain real");
const privateAnalysis = buildGrowthAnalysis(privateRecords, "private");
assert.strictEqual(privateAnalysis.dimensionTrends.find((item) => item.field === "physical").status, "insufficient");
assert.strictEqual(privateAnalysis.dimensionTrends.find((item) => item.field === "coordination").status, "stable", "delta below five uses the documented stable bucket");
assert(!privateAnalysis.suggestion.includes("历史动作"), "private record without score evidence must stay out of next-lesson rules");

const sameDayPrivateRecords = [
  { id: "private-late", lessonDate: "2026-07-03", lessonTime: "18:30-19:30", scores: { physical: 80 }, scoreEvidence: { version: "v1", source: "teacher_explicit", presence: { physical: true } } },
  { id: "private-early", lessonDate: "2026-07-03", lessonTime: "09:00-10:00", scores: { physical: 60 }, scoreEvidence: { version: "v1", source: "teacher_explicit", presence: { physical: true } } }
];
const sameDayRows = buildTrendRows(sameDayPrivateRecords, "private", (record) => record.lessonTime);
assert.deepStrictEqual(
  sameDayRows.map((row) => row.id),
  ["private-early", "private-late"],
  "same-day private lessons must follow trusted lesson start time rather than API insertion order"
);
const sameDayAnalysis = buildGrowthAnalysis(sameDayPrivateRecords, "private");
const sameDayPhysical = sameDayAnalysis.dimensionTrends.find((item) => item.field === "physical");
assert.strictEqual(sameDayPhysical.previousValue, 60);
assert.strictEqual(sameDayPhysical.latestValue, 80, "the later private lesson must be the latest trend point");

const olderValidThenMissing = [
  { id: "valid-old", courseTime: "2026-07-01T09:00:00+08:00", scores: { physical: 60 }, scoreEvidence: { presence: { physical: true } } },
  ...[2, 3, 4, 5, 6].map((day) => ({
    id: `missing-${day}`,
    courseTime: `2026-07-0${day}T09:00:00+08:00`,
    scores: { physical: 50 },
    scoreEvidence: { presence: { physical: false } }
  }))
];
const honestGapRows = buildTrendRows(olderValidThenMissing, "class", (record) => record.id);
assert.strictEqual(honestGapRows.length, 6, "long-term trend must preserve every historical lesson");
assert.strictEqual(hasValidTrendScore(honestGapRows), true, "an older evidenced score remains visible at its original historical position");
assert(honestGapRows.slice(1).every((row) => row.scores[0].actualValue === null), "newer missing scores must stay missing instead of being backfilled");

const longTermRows = buildTrendRows(
  Array.from({ length: 12 }, (_item, index) => ({
    id: `long-${index + 1}`,
    courseTime: `2026-07-${String(index + 1).padStart(2, "0")}T09:00:00+08:00`,
    scores: { physical: 50 + index },
    scoreEvidence: { presence: { physical: true } }
  })).reverse(),
  "class",
  (record) => record.id
);
assert.strictEqual(longTermRows.length, 12, "long-term trend must not truncate records after five lessons");
assert.deepStrictEqual(
  longTermRows.map((row) => row.id),
  Array.from({ length: 12 }, (_item, index) => `long-${index + 1}`),
  "long-term trend must remain chronological even when the API returns newest first"
);

const absenceRows = buildTrendRows([
  { id: "normal", courseTime: "2026-07-01T09:00:00+08:00", scores: { physical: 76 }, scoreEvidence: { presence: { physical: true } } },
  { id: "absent", courseTime: "2026-07-08T09:00:00+08:00", attendanceStatus: "absent", scores: { physical: null }, scoreEvidence: { presence: { physical: false } } }
], "class", (record) => record.id);
assert.strictEqual(absenceRows[1].scores[0].value, 0, "an explicit absence renders at the visual zero line");
assert.strictEqual(absenceRows[1].scores[0].actualValue, null, "an absence never becomes a persisted ability score");
assert.strictEqual(absenceRows[1].scores[0].absent, true, "the visual zero is explicitly labelled as absence data");
assert.strictEqual(hasValidTrendScore([absenceRows[1]]), false, "absence-only history must not count as a valid ability trend");
assert.strictEqual(buildGrowthAnalysis([{ attendanceStatus: "absent", scores: { physical: null }, scoreEvidence: { presence: { physical: false } } }], "class").scoreSampleCount, 0, "absence does not enter score samples or rule analysis");

console.log("Native growth evidence, trend and suggestion rules passed.");
