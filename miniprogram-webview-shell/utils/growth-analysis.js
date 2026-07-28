const SCORE_DIMENSIONS = Object.freeze([
  { field: "physical", label: "体能" },
  { field: "flexibility", label: "软开" },
  { field: "coordination", label: "协调" },
  { field: "technique", label: "动作" },
  { field: "performance", label: "表现力" }
]);

const CHANGE_THRESHOLD = 5;

const getRecordTimeValue = (record = {}) => {
  const lessonDate = String(record.lessonDate || "").trim();
  const lessonTime = String(record.lessonTime || record?.schedule?.startTime || "").trim();
  const startTime = lessonTime.match(/^(\d{2}:\d{2})/)?.[1] || "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(lessonDate) && /^\d{2}:\d{2}$/.test(startTime)) {
    const lessonValue = new Date(`${lessonDate}T${startTime}:00`).getTime();
    if (!Number.isNaN(lessonValue)) return lessonValue;
  }
  const raw = record.courseTime || record.date || record.lessonDate || record.updatedAt || record.createdAt;
  const value = raw ? new Date(raw).getTime() : 0;
  return Number.isNaN(value) ? 0 : value;
};

const normalizeScore = (value) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) return null;
  return Math.round(value);
};

const isAbsentRecord = (record = {}) => (
  String(record?.attendanceStatus || record?.attendance?.status || "") === "absent"
);

const getValidScore = (record = {}, field, recordType = "class") => {
  if (isAbsentRecord(record)) return null;
  const value = normalizeScore(record?.scores?.[field]);
  if (value === null) return null;
  if (recordType === "private"
    && (record?.scoreEvidence?.version !== "v1"
      || record?.scoreEvidence?.source !== "teacher_explicit")) return null;
  return record?.scoreEvidence?.presence?.[field] === true ? value : null;
};

const hasTrustedScoreEvidence = (record = {}, recordType = "class") => SCORE_DIMENSIONS.some(({ field }) => (
  getValidScore(record, field, recordType) !== null
));

const buildTrendRows = (records = [], recordType = "class", formatDate = () => "") => (
  (Array.isArray(records) ? records : [])
    .slice()
    .sort((left, right) => getRecordTimeValue(left) - getRecordTimeValue(right))
    .map((record, index) => ({
      id: String(record?.id || record?._id || `${recordType}-${getRecordTimeValue(record)}-${index}`),
      dateText: formatDate(record),
      scores: SCORE_DIMENSIONS.map(({ field, label }) => {
        const absent = isAbsentRecord(record);
        const value = getValidScore(record, field, recordType);
        return {
          field,
          label,
          value: absent ? 0 : value,
          actualValue: value,
          absent,
          displayValue: absent ? "缺勤" : (value === null ? "—" : String(value))
        };
      })
    }))
);

const hasValidTrendScore = (rows = []) => (Array.isArray(rows) ? rows : []).some((row) => (
  (Array.isArray(row?.scores) ? row.scores : []).some((score) => score?.actualValue !== null && score?.actualValue !== undefined)
));

const getHistoryIdentity = (record = {}, recordType = "class") => {
  const student = record?.student;
  const studentId = String(student?.id || student?._id || (typeof student === "string" ? student : "")).trim();
  if (studentId) return `student:${studentId}`;
  const recordId = String(record?.id || record?._id || "").trim();
  if (recordId) return `${recordType}:record:${recordId}`;
  const timeValue = getRecordTimeValue(record);
  return timeValue ? `${recordType}:record-time:${timeValue}` : "";
};

const getAssessmentName = (assessment = {}) => String(assessment.name || "动作").trim() || "动作";

const buildRepeatedReviewStreaks = (records) => {
  const recent = records.slice(-5);
  const latestKeys = new Map((recent[recent.length - 1]?.actionAssessments || [])
    .filter((item) => item?.needsReview === true && item?.actionKey)
    .map((item) => [item.actionKey, getAssessmentName(item)]));
  return [...latestKeys.entries()].map(([actionKey, name]) => {
    let count = 0;
    for (let index = recent.length - 1; index >= 0; index -= 1) {
      const repeated = (recent[index]?.actionAssessments || []).some((item) => (
        item?.actionKey === actionKey && item?.needsReview === true
      ));
      if (!repeated) break;
      count += 1;
    }
    return { actionKey, name, count };
  }).filter((item) => item.count >= 2).sort((left, right) => right.count - left.count);
};

const buildDimensionTrend = (records, recordType, dimension) => {
  const validPoints = records.map((record) => ({
    value: getValidScore(record, dimension.field, recordType),
    time: getRecordTimeValue(record)
  })).filter((point) => point.value !== null);
  if (validPoints.length < 2) {
    return {
      ...dimension,
      status: "insufficient",
      statusLabel: "数据不足",
      validCount: validPoints.length,
      previousValue: null,
      latestValue: validPoints[0]?.value ?? null,
      delta: null,
      summary: validPoints.length ? `仅 1 次有效评分（${validPoints[0].value}）` : "暂无有效评分"
    };
  }
  const previousValue = validPoints[validPoints.length - 2].value;
  const latestValue = validPoints[validPoints.length - 1].value;
  const delta = latestValue - previousValue;
  const status = delta >= CHANGE_THRESHOLD ? "improvement" : delta <= -CHANGE_THRESHOLD ? "decline" : "stable";
  const statusLabel = { improvement: "提升", decline: "回落", stable: "持平" }[status];
  const deltaText = delta > 0 ? `+${delta}` : String(delta);
  return {
    ...dimension,
    status,
    statusLabel,
    validCount: validPoints.length,
    previousValue,
    latestValue,
    delta,
    summary: `最近两次有效评分 ${previousValue} → ${latestValue}（${deltaText}）`
  };
};

const buildGrowthAnalysis = (records = [], recordType = "class") => {
  const ordered = (Array.isArray(records) ? records : [])
    .slice()
    .sort((left, right) => getRecordTimeValue(left) - getRecordTimeValue(right));
  const ruleRecords = recordType === "private"
    ? ordered.filter((record) => hasTrustedScoreEvidence(record, "private"))
    : ordered;
  const dimensionTrends = SCORE_DIMENSIONS.map((dimension) => buildDimensionTrend(ordered, recordType, dimension));
  const scoreSampleCount = ordered.filter((record) => SCORE_DIMENSIONS.some(({ field }) => (
    getValidScore(record, field, recordType) !== null
  ))).length;
  const latestRecord = ordered.slice().reverse().find((record) => hasTrustedScoreEvidence(record, recordType)) || {};
  const latestScores = SCORE_DIMENSIONS.map(({ field, label }) => {
    const value = getValidScore(latestRecord, field, recordType);
    return { field, label, value, displayValue: value === null ? "—" : String(value) };
  });
  const validLatestScoreCount = latestScores.filter((item) => item.value !== null).length;
  const repeatedReviews = buildRepeatedReviewStreaks(ruleRecords);
  const latestRuleRecord = ruleRecords[ruleRecords.length - 1] || {};
  const currentAssessments = Array.isArray(latestRuleRecord.actionAssessments) ? latestRuleRecord.actionAssessments : [];
  const currentReviews = currentAssessments.filter((item) => item?.needsReview === true);
  const currentLearning = currentAssessments.filter((item) => item?.status === "learning");
  const decline = dimensionTrends.find((item) => item.status === "decline");
  let suggestion = "有效历史不足，先继续记录真实评分和动作表现，再由老师判断下节课重点。";
  let suggestionBasis = "当前没有足够的连续有效样本。";
  if (repeatedReviews.length) {
    const target = repeatedReviews[0];
    suggestion = `建议下节课优先复核“${target.name}”，再由老师按现场表现决定是否继续。`;
    suggestionBasis = `最近 ${Math.min(ruleRecords.length, 5)} 条可用记录中，该动作已连续 ${target.count} 次标记为“下节复习”。`;
  } else if (decline) {
    suggestion = `建议下节课优先观察${decline.label}表现，并由老师确认是否需要调整训练重点。`;
    suggestionBasis = `${decline.label}${decline.summary}，达到 ${CHANGE_THRESHOLD} 分提示阈值。`;
  } else if (currentReviews.length) {
    suggestion = `建议下节课先复习“${getAssessmentName(currentReviews[0])}”，具体动作细节由老师现场确认。`;
    suggestionBasis = "最新一条记录将该动作标记为“下节复习”。";
  } else if (currentLearning.length) {
    suggestion = `建议继续观察“${getAssessmentName(currentLearning[0])}”从需提示到可独立的变化。`;
    suggestionBasis = "最新一条记录的动作状态为“需提示”。";
  } else if (dimensionTrends.some((item) => item.status === "improvement" || item.status === "stable")) {
    suggestion = "建议保持当前训练节奏，并由老师结合课堂现场选择下一重点。";
    suggestionBasis = "最近两次有效评分以提升或持平为主，当前没有连续复习标记。";
  }
  return {
    recordCount: ordered.length,
    scoreSampleCount,
    dataStatus: `${ordered.length} 条${recordType === "private" ? "私教" : "班课"}记录中，${scoreSampleCount} 条含有效评分`,
    thresholdText: `变化提示阈值为 5 分，仅作课堂提醒`,
    dimensionTrends,
    latestScores,
    validLatestScoreCount,
    radarAvailable: validLatestScoreCount >= 3,
    repeatedReviews,
    suggestion,
    suggestionBasis,
    disclaimer: "以上为真实记录的规则整理，不是专业诊断；下节课安排由老师确认。"
  };
};

const buildRecordScopedAnalysis = (records = [], currentRecord = {}, recordType = "class") => {
  const analysis = buildGrowthAnalysis(records, recordType);
  const latestScores = SCORE_DIMENSIONS.map(({ field, label }) => {
    const value = getValidScore(currentRecord, field, recordType);
    return { field, label, value, displayValue: value === null ? "—" : String(value) };
  });
  const validLatestScoreCount = latestScores.filter((item) => item.value !== null).length;
  return {
    ...analysis,
    latestScores,
    validLatestScoreCount,
    radarAvailable: validLatestScoreCount >= 3
  };
};

module.exports = {
  CHANGE_THRESHOLD,
  SCORE_DIMENSIONS,
  buildGrowthAnalysis,
  buildRecordScopedAnalysis,
  buildTrendRows,
  getRecordTimeValue,
  getValidScore,
  getHistoryIdentity,
  hasValidTrendScore,
  isAbsentRecord
};
