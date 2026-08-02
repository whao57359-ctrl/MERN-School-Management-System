const {
  ERROR_CODES,
  getTeacherSession,
  getMatchingLessonContext,
  requestExternalOutputAttempt,
  teacherRequest
} = require("../../utils/teacher-request");
const { normalizeAiDraftTrace, isPendingAiDraft } = require("../../utils/ai-draft-trace");
const { COLORS, OBJECT_COLOR_PRESETS } = require("../../utils/orpheus-ui");
const { buildLessonComposition } = require("../../utils/lesson-content");
const {
  buildRecordScopedAnalysis,
  buildTrendRows,
  getRecordTimeValue,
  hasValidTrendScore
} = require("../../utils/growth-analysis");
const { buildTeacherGuidance } = require("../../utils/teacher-guidance");
const {
  STATUS_OPTIONS,
  buildActionAssessments,
  buildAssessmentPayload,
  buildGuidedSummary
} = require("../../utils/guided-evaluation");
const {
  normalizeClassMemory,
  selectLatestTeachingMemory,
  buildPreclassBrief
} = require("../../utils/teaching-memory");
const { getV1RuntimePolicy } = require("../../utils/runtime-config");

const V1_RUNTIME_POLICY = getV1RuntimePolicy();
const {
    buildPersonalFactPayload,
    buildVisibleInheritedFacts,
    buildVisibleInheritedFactSummary
} = require("../../utils/classroom-fact-contract");

const ATTENDANCE_OPTIONS = [
  { label: "出勤", value: "present" },
  { label: "缺课", value: "absent" },
  { label: "请假", value: "leave" },
  { label: "迟到", value: "late" }
];

const SCORE_FIELDS = [
  { key: "physical", label: "体能" },
  { key: "flexibility", label: "软开" },
  { key: "coordination", label: "协调" },
  { key: "technique", label: "动作" },
  { key: "performance", label: "表现力" }
];

const EMPTY_SCORES = Object.freeze({
  physical: "",
  flexibility: "",
  coordination: "",
  technique: "",
  performance: ""
});

const EVALUATION_DRAFT_PREFIX = "nativeTeacherEvaluationDraft:v1";
const GROWTH_CHART_COLORS = OBJECT_COLOR_PRESETS.slice(0, 5).map((preset) => preset.accent);
const COMPOSITION_IMAGE_LAYOUT = Object.freeze({
  titleY: 284,
  descriptionY: 308,
  ringCenterY: 412,
  ringRadius: 72,
  ringStrokeWidth: 32
});

const getEntityId = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return String(value._id || value.id || "");
  return String(value);
};
const isExcusedAttendance = (value) => value === "absent" || value === "leave";
const buildLessonKey = ({ classId, lessonDate, startTime, endTime } = {}) => (
  ["native-v1", classId, lessonDate, startTime, endTime].map((value) => String(value || "")).join("|")
);
const buildLessonScheduleText = ({ lessonDate, startTime, endTime } = {}) => (
  `${lessonDate} ${startTime}-${endTime}`
);
const getClassRecordSummary = (record) => [
  ...(Array.isArray(record?.danceTypes) ? record.danceTypes : []),
  ...(Array.isArray(record?.actions) ? record.actions.map((item) => item?.name) : []),
  record?.trainingFocus
].filter(Boolean).join("、");

const getPreviousTeachingMemory = (records, { studentId, classId, courseTime } = {}) => {
  const selection = selectLatestTeachingMemory(
    (Array.isArray(records) ? records : []).map(normalizeClassMemory),
    {
      sourceType: "class",
      studentId,
      classId,
      currentLessonAt: courseTime
    }
  );
  const brief = buildPreclassBrief(selection);
  if (!["ready", "insufficient"].includes(brief.state)) return null;
  return {
    state: brief.state,
    dateText: brief.dateText ? `${brief.dateText} · ` : "",
    visibleChange: brief.visibleChange || brief.teacherObservation || "上次未确认可见变化",
    currentBlocker: brief.currentBlocker || "上次未确认当前卡点",
    suggestedFocus: brief.confirmedNextFocus || "上次未确认下节课重点",
    parentSupportSuggestion: brief.parentSupportSuggestion || "上次未确认家长配合建议",
    startSuggestion: brief.startSuggestion
  };
};

const buildCourseTime = ({ lessonDate, startTime } = {}) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lessonDate || "") || !/^\d{2}:\d{2}$/.test(startTime || "")) return "";
  return `${lessonDate}T${startTime}:00+08:00`;
};

const normalizeScore = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const score = Number(value);
  if (!Number.isFinite(score) || score < 0 || score > 100) return null;
  return Math.round(score);
};

const buildScoresForSubmit = (scores, attendance) => Object.fromEntries(
  SCORE_FIELDS.map(({ key }) => [key, isExcusedAttendance(attendance) ? null : (normalizeScore(scores[key]) ?? null)])
);

const buildScoreEvidenceForSubmit = (scores, attendance) => ({
  version: "v1",
  presence: Object.fromEntries(SCORE_FIELDS.map(({ key }) => [
    key,
    !isExcusedAttendance(attendance) && normalizeScore(scores[key]) !== null
  ]))
});

const normalizeComparableAssessments = (value) => (
  (Array.isArray(value) ? value : [])
    .map(({ actionKey, status, hasIssue, needsReview, note }) => ({
      actionKey,
      status,
      hasIssue,
      needsReview,
      note: note || ""
    }))
    .sort((left, right) => String(left.actionKey).localeCompare(String(right.actionKey)))
);

const buildStructuredAssessmentPayload = (assessments = []) => {
  const sourceByKey = new Map((Array.isArray(assessments) ? assessments : []).map((item) => [item.actionKey, item]));
  return buildAssessmentPayload(assessments).map((item) => {
    const source = sourceByKey.get(item.actionKey) || {};
    return {
      ...item,
      actionId: String(source.actionId || ""),
      name: String(source.name || ""),
      danceType: String(source.danceType || ""),
      category: String(source.category || "")
    };
  });
};

const buildReadBackExpectation = (state = {}) => {
  const attendance = state.attendance || "present";
  return {
    attendance,
    scores: buildScoresForSubmit(state.scores || {}, attendance),
    scoreEvidence: buildScoreEvidenceForSubmit(state.scores || {}, attendance).presence,
    actionAssessments: normalizeComparableAssessments(
      isExcusedAttendance(attendance) ? [] : buildStructuredAssessmentPayload(state.actionAssessments || [])
    ),
    teacherObservationText: String(state.teacherObservationText || "").trim(),
    visibleChange: String(state.visibleChange || "").trim(),
    currentBlocker: String(state.currentBlocker || "").trim(),
    nextLessonFocus: String(state.nextLessonFocus || "").trim(),
    parentSupportSuggestion: String(state.parentSupportSuggestion || "").trim(),
    parentWechatCopy: String(state.parentWechatCopy || "").trim()
  };
};

const getProgressClassId = (record) => (
  getEntityId(record?.classId) || getEntityId(record?.danceClass)
);
const getProgressClassLessonRecordId = (record) => (
  getEntityId(record?.classLessonRecordId)
  || getEntityId(record?.inheritedLessonContent?.classLessonRecordId)
);

const isProgressRecordForLesson = (record, {
  studentId,
  classId,
  lessonKey,
  courseTime,
  classLessonRecordId = ""
} = {}) => {
  const recordLessonKey = String(record?.lessonKey || "");
  return Boolean(getEntityId(record)
    && getEntityId(record?.student) === studentId
    && getProgressClassId(record) === classId
    && (!recordLessonKey || recordLessonKey === lessonKey)
    && Date.parse(record?.courseTime || "") === Date.parse(courseTime || "")
    && (!classLessonRecordId || getProgressClassLessonRecordId(record) === classLessonRecordId));
};

const selectOwnedLessonProgressRecord = (records, {
  teacherId,
  classLessonRecordId = ""
} = {}) => {
  const normalizedTeacherId = getEntityId(teacherId);
  if (!normalizedTeacherId) return null;
  const ownedRecords = (Array.isArray(records) ? records : []).filter((record) => (
    getEntityId(record?.teacher)
      ? getEntityId(record?.teacher) === normalizedTeacherId
      : Boolean(classLessonRecordId
        && getProgressClassLessonRecordId(record) === classLessonRecordId)
  ));
  return (classLessonRecordId
    ? ownedRecords.find((record) => getProgressClassLessonRecordId(record) === classLessonRecordId)
    : null) || ownedRecords[0] || null;
};

const hasCompleteBackendLessonContext = (record, contextRecord, {
  session,
  studentId,
  classId,
  lessonDate,
  lessonKey,
  scheduleText,
  courseTime
} = {}) => {
  const contextRecordId = getEntityId(contextRecord);
  const sessionTeacherId = getEntityId(session?.teacher);
  const progressTeacherId = getEntityId(record?.teacher);
  const contextTeacherId = getEntityId(contextRecord?.teacher);
  return Boolean(contextRecordId
    && sessionTeacherId
    && isProgressRecordForLesson(record, {
      studentId,
      classId,
      lessonKey,
      courseTime,
      classLessonRecordId: contextRecordId
    })
    && getProgressClassLessonRecordId(record) === contextRecordId
    && getEntityId(record?.inheritedLessonContent?.classLessonRecordId) === contextRecordId
    && record?.inheritedLessonContent?.source === "classLessonRecord"
    && record?.inheritedLessonContent?.lessonDate === lessonDate
    && getEntityId(contextRecord?.danceClass) === classId
    && contextRecord?.reportDate === lessonDate
    && contextRecord?.lessonKey === lessonKey
    && contextRecord?.scheduleText === scheduleText
    && (!progressTeacherId || progressTeacherId === sessionTeacherId)
    && contextTeacherId === sessionTeacherId);
};

const matchesReadBackExpectation = (matching, expectation) => {
  if (!matching || !expectation) return false;
  const returnedAssessments = normalizeComparableAssessments(matching.actionAssessments);
  const actionEvidenceAvailable = Array.isArray(matching.actionAssessments);
  const returnedScoreEvidence = matching?.scoreEvidence?.presence;
  const scoreEvidenceAvailable = matching?.scoreEvidence?.version === "v1"
    && returnedScoreEvidence
    && typeof returnedScoreEvidence === "object";
  const actionReadBackMatches = !actionEvidenceAvailable
    || JSON.stringify(returnedAssessments) === JSON.stringify(expectation.actionAssessments);
  const scoreEvidenceMatches = !scoreEvidenceAvailable || SCORE_FIELDS.every(({ key }) => (
    returnedScoreEvidence[key] === expectation.scoreEvidence[key]
  ));
  const scoreValuesMatch = SCORE_FIELDS.every(({ key }) => (
    normalizeScore(matching?.scores?.[key]) === normalizeScore(expectation.scores[key])
  ));
  return Boolean(actionReadBackMatches
    && scoreEvidenceMatches
    && scoreValuesMatch
    && (matching?.attendanceStatus || matching?.attendance?.status || "") === expectation.attendance
    && String(matching?.teacherObservationText || "").trim() === expectation.teacherObservationText
    && String(matching?.parentWechatCopy || "").trim() === expectation.parentWechatCopy
    && String(matching.growthFeedback?.observedChange || "").trim() === expectation.visibleChange
    && String(matching?.growthFeedback?.nextGoal || "").trim() === expectation.nextLessonFocus
    && String(matching?.growthFeedback?.parentSupport || "").trim() === expectation.parentSupportSuggestion
    && String(matching?.growthFeedback?.parentMessage || "").trim() === expectation.parentWechatCopy
    && String(matching?.internalAdviceCard?.lessonObservation || "").trim() === expectation.visibleChange
    && String(matching.internalAdviceCard?.currentBlocker || "").trim() === expectation.currentBlocker
    && String(matching.internalAdviceCard?.nextLessonFocus || "").trim() === expectation.nextLessonFocus
    && String(matching.internalAdviceCard?.parentSupportSuggestion || "").trim() === expectation.parentSupportSuggestion
    && matching?.internalAdviceCard?.status === "confirmed"
    && matching?.internalAdviceCard?.source === "rule_based"
    && !Number.isNaN(Date.parse(matching?.internalAdviceCard?.confirmedAt || "")));
};

const buildScoresForDisplay = (record = {}) => Object.fromEntries(SCORE_FIELDS.map(({ key }) => [
  key,
  record?.scoreEvidence?.presence?.[key] === true ? (record?.scores?.[key] ?? "") : ""
]));

const getEvaluationDraftKey = ({ classId, studentId, lessonDate, startTime, endTime } = {}) => {
  if (!classId || !studentId || !lessonDate || !startTime || !endTime) return "";
  return [EVALUATION_DRAFT_PREFIX, classId, studentId, lessonDate, startTime, endTime].join(":");
};

const normalizeDraftScores = (scores) => Object.fromEntries(SCORE_FIELDS.map(({ key }) => {
  const score = normalizeScore(scores?.[key]);
  return [key, score === null ? "" : score];
}));

const readEvaluationDraft = (context) => {
  const key = getEvaluationDraftKey(context);
  if (!key) return null;
  try {
    const draft = wx.getStorageSync(key);
    if (!draft || typeof draft !== "object" || draft.contextKey !== key) return null;
    const attendance = ATTENDANCE_OPTIONS.some((item) => item.value === draft.attendance) ? draft.attendance : "present";
    return {
      attendance,
      attendanceIndex: Math.max(ATTENDANCE_OPTIONS.findIndex((item) => item.value === attendance), 0),
      scores: isExcusedAttendance(attendance) ? { ...EMPTY_SCORES } : normalizeDraftScores(draft.scores),
      teacherObservationText: String(draft.teacherObservationText || "").slice(0, 500),
      visibleChange: String(draft.visibleChange || "").slice(0, 500),
      currentBlocker: String(draft.currentBlocker || "").slice(0, 300),
      nextLessonFocus: String(draft.nextLessonFocus || "").slice(0, 300),
      parentSupportSuggestion: String(draft.parentSupportSuggestion || "").slice(0, 300),
      parentWechatCopy: String(draft.parentWechatCopy || "").slice(0, 2000),
      actionAssessments: Array.isArray(draft.actionAssessments) ? draft.actionAssessments : [],
      showAllActions: draft.showAllActions === true,
      showTextDetails: draft.showTextDetails === true,
      editingRecordId: String(draft.editingRecordId || ""),
      recordUpdatedAt: String(draft.recordUpdatedAt || "")
    };
  } catch (error) {
    return null;
  }
};

const getErrorMessage = (error, fallback) => {
  if (error?.code === ERROR_CODES.SESSION_EXPIRED) return "登录状态已失效，请返回老师首页重新登录。";
  if (error?.code === ERROR_CODES.FORBIDDEN) return "当前老师无权操作该班级或学生。";
  if (error?.code === ERROR_CODES.NETWORK_ERROR) return "网络连接失败，请检查网络后重试。";
  if (error?.statusCode === 400) return error?.payload?.message || "提交内容不完整，请检查后重试。";
  if (error?.statusCode === 404) return error?.payload?.message || "未找到目标班级或学生。";
  return error?.payload?.message || fallback;
};

const getReadBackFailureMessage = (error) => {
  const reason = getErrorMessage(error, error?.message || "暂未取得完整读回响应。");
  return `评价已保存，但尚未完成安全回读确认；本地草稿已保留。${reason} 请点击“重试成长回读”。`;
};

const GROWTH_PREVIEW_STATES = Object.freeze({
  idle: {
    label: "未生成",
    message: "评价保存并完成安全回读后，将在这里显示成长图片。"
  },
  confirming: {
    label: "回读中",
    message: "正在确认这条服务端评价与当前课次；确认完成后将自动生成图片。"
  },
  pending: {
    label: "待确认",
    message: "成长图片待安全回读确认后展示；本地草稿仍保留。"
  },
  generating: {
    label: "生成中",
    message: "评价与课次已确认，正在生成成长图片预览…"
  },
  ready: {
    label: "已确认",
    message: "成长图片已由本次安全回读记录生成。"
  },
  error: {
    label: "生成失败",
    message: "评价已完成安全回读，但图片暂时生成失败；可点击下方按钮重试。"
  }
});

const getGrowthPreviewStateData = (state, overrides = {}) => {
  const definition = GROWTH_PREVIEW_STATES[state] || GROWTH_PREVIEW_STATES.idle;
  return {
    growthPreviewState: state,
    growthPreviewLabel: definition.label,
    growthPreviewMessage: definition.message,
    growthPreviewPath: "",
    ...overrides
  };
};

const drawWrappedCanvasText = (context, value, x, y, maxChars, maxLines, lineHeight) => {
  const text = String(value || "").trim() || "本节未填写";
  const lines = [];
  for (let index = 0; index < text.length && lines.length < maxLines; index += maxChars) {
    const isLastLine = lines.length === maxLines - 1;
    const remaining = text.slice(index);
    lines.push(isLastLine && remaining.length > maxChars
      ? `${remaining.slice(0, Math.max(maxChars - 1, 1))}…`
      : remaining.slice(0, maxChars));
  }
  lines.forEach((line, index) => context.fillText(line, x, y + index * lineHeight));
};

const drawLessonCompositionRing = (
  context,
  composition,
  { centerX, centerY, radius = 56, strokeWidth = 32 } = {}
) => {
  const entries = composition?.items || [];
  const total = Number(composition?.total || 0);
  if (!total) {
    context.beginPath(); context.setStrokeStyle(COLORS.border); context.setLineWidth(strokeWidth);
    context.arc(centerX, centerY, radius, 0, Math.PI * 2); context.stroke();
    context.setFillStyle(COLORS.textSecondary); context.setFontSize(15); context.setTextAlign("center");
    context.fillText("未记录", centerX, centerY + 5); context.setTextAlign("left");
    return;
  }
  let start = -Math.PI / 2;
  entries.forEach((entry, index) => {
    if (!entry.value) return;
    const end = start + entry.value / total * Math.PI * 2;
    context.beginPath(); context.setStrokeStyle(OBJECT_COLOR_PRESETS[index].accent); context.setLineWidth(strokeWidth);
    context.arc(centerX, centerY, radius, start, end); context.stroke(); start = end;
  });
  context.setFillStyle(COLORS.textPrimary); context.setFontSize(17); context.setTextAlign("center");
  context.fillText("内容构成", centerX, centerY - 4); context.setFillStyle(COLORS.textSecondary); context.setFontSize(14);
  context.fillText(`${total} 项`, centerX, centerY + 18); context.setTextAlign("left");
};

const formatGrowthTrendDate = (record) => {
  const timeValue = getRecordTimeValue(record);
  if (!timeValue) return "时间待确认";
  const date = new Date(timeValue);
  return Number.isNaN(date.getTime())
    ? "时间待确认"
    : `${date.getMonth() + 1}/${date.getDate()}`;
};

const loadStudentProgressHistory = async (studentId) => {
  const limit = 200;
  const records = [];
  const seen = new Set();
  let page = 1;
  while (true) {
    const response = await teacherRequest({
      path: `/Teacher/StudentProgress?studentId=${encodeURIComponent(studentId)}&page=${page}&limit=${limit}`
    });
    const payload = response?.data;
    const pageRecords = Array.isArray(payload) ? payload : (Array.isArray(payload?.records) ? payload.records : []);
    pageRecords.forEach((record) => {
      const identity = getEntityId(record) || `${getRecordTimeValue(record)}|${records.length}`;
      if (seen.has(identity)) return;
      seen.add(identity);
      records.push(record);
    });
    const total = Number(payload?.total);
    if (Array.isArray(payload)
      || pageRecords.length < limit
      || (Number.isFinite(total) && records.length >= total)) break;
    page += 1;
  }
  return records;
};

const getTrendLabelIndexes = (length) => {
  if (length <= 5) return new Set(Array.from({ length }, (_item, index) => index));
  return new Set([0, Math.floor((length - 1) / 2), length - 1]);
};

const getTrendPointX = (index, length, left, width) => (
  length <= 1 ? left + width / 2 : left + index * width / (length - 1)
);

const drawLongTermTrendLanes = (context, trendRows, {
  left = 118,
  top = 680,
  width = 472,
  laneHeight = 72,
  laneGap = 14
} = {}) => {
  const labelIndexes = getTrendLabelIndexes(trendRows.length);
  const hasAnyScore = hasValidTrendScore(trendRows);
  const hasAbsence = trendRows.some((row) => row.scores.some((score) => score.absent));
  SCORE_FIELDS.forEach(({ key, label }, scoreIndex) => {
    const laneTop = top + scoreIndex * (laneHeight + laneGap);
    context.setTextAlign("left");
    context.setFillStyle(GROWTH_CHART_COLORS[scoreIndex]);
    context.fillRect(60, laneTop + 26, 10, 10);
    context.setFillStyle(COLORS.textPrimary);
    context.setFontSize(17);
    context.fillText(label, 78, laneTop + 37);
    [0, 50, 100].forEach((value) => {
      const y = laneTop + laneHeight - value * laneHeight / 100;
      context.beginPath();
      context.setStrokeStyle(value === 50 ? COLORS.border : "rgba(214, 225, 229, 0.58)");
      context.setLineWidth(1);
      context.moveTo(left, y);
      context.lineTo(left + width, y);
      context.stroke();
      context.setFillStyle(COLORS.textSecondary);
      context.setFontSize(11);
      context.setTextAlign("right");
      context.fillText(String(value), left - 8, y + 4);
    });
    let previousPoint = null;
    trendRows.forEach((row, rowIndex) => {
      const score = row.scores.find((item) => item.field === key);
      const x = getTrendPointX(rowIndex, trendRows.length, left, width);
      if (score?.absent) {
        context.beginPath();
        context.setStrokeStyle(COLORS.textSecondary);
        context.setLineWidth(2);
        context.arc(x, laneTop + laneHeight, 4, 0, Math.PI * 2);
        context.stroke();
        previousPoint = null;
        return;
      }
      if (score?.value === null || score?.value === undefined) {
        previousPoint = null;
        return;
      }
      const y = laneTop + laneHeight - score.value * laneHeight / 100;
      if (previousPoint) {
        context.beginPath();
        context.setStrokeStyle(GROWTH_CHART_COLORS[scoreIndex]);
        context.setLineWidth(2.5);
        context.moveTo(previousPoint.x, previousPoint.y);
        context.lineTo(x, y);
        context.stroke();
      }
      context.beginPath();
      context.setFillStyle(GROWTH_CHART_COLORS[scoreIndex]);
      context.arc(x, y, trendRows.length > 24 ? 2.4 : 3.5, 0, Math.PI * 2);
      context.fill();
      previousPoint = { x, y };
    });
  });
  context.setTextAlign("left");
  if (!hasAnyScore && !hasAbsence) {
    context.setFillStyle(COLORS.textSecondary);
    context.setFontSize(17);
    context.setTextAlign("center");
    context.fillText("暂无有效评分，继续记录后形成长期趋势。", left + width / 2, top + 2 * (laneHeight + laneGap) + 42);
  }
  const dateY = top + 5 * (laneHeight + laneGap) + 6;
  trendRows.forEach((row, index) => {
    if (!labelIndexes.has(index)) return;
    const x = getTrendPointX(index, trendRows.length, left, width);
    context.setFillStyle(COLORS.textSecondary);
    context.setFontSize(13);
    context.setTextAlign(index === 0 ? "left" : (index === trendRows.length - 1 ? "right" : "center"));
    context.fillText(row.dateText, x, dateY);
    if (row.scores.some((score) => score.absent)) context.fillText("缺勤", x, dateY + 18);
  });
  context.setTextAlign("left");
};

const drawAbilityPortrait = (context, latestScores, { titleY = 1188 } = {}) => {
  const radarScores = latestScores.filter((item) => item.value !== null);
  context.setFillStyle(COLORS.textPrimary);
  context.setFontSize(22);
  context.fillText("本节能力画像", 60, titleY);
  const centerX = 205;
  const centerY = titleY + 120;
  const radius = 70;
  if (radarScores.length < 3) {
    context.setFillStyle(COLORS.textSecondary);
    context.setFontSize(17);
    context.setTextAlign("center");
    context.fillText("有效维度少于 3 项", centerX, centerY - 5);
    context.fillText("暂不绘制，避免误导", centerX, centerY + 22);
    context.setTextAlign("left");
  } else {
    const axes = radarScores.map((score, index) => {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / radarScores.length;
      return {
        score,
        angle,
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius
      };
    });
    [0.5, 1].forEach((scale) => {
      context.beginPath();
      context.setStrokeStyle(COLORS.border);
      context.setLineWidth(1);
      axes.forEach((point, index) => {
        const x = centerX + Math.cos(point.angle) * radius * scale;
        const y = centerY + Math.sin(point.angle) * radius * scale;
        if (index) context.lineTo(x, y);
        else context.moveTo(x, y);
      });
      context.closePath();
      context.stroke();
    });
    axes.forEach((point) => {
      context.beginPath();
      context.moveTo(centerX, centerY);
      context.lineTo(point.x, point.y);
      context.stroke();
      context.setFillStyle(COLORS.textSecondary);
      context.setFontSize(13);
      context.setTextAlign("center");
      context.fillText(
        point.score.label,
        centerX + Math.cos(point.angle) * (radius + 23),
        centerY + Math.sin(point.angle) * (radius + 20) + 4
      );
    });
    const valuePoints = axes.map((point) => ({
      x: centerX + Math.cos(point.angle) * radius * point.score.value / 100,
      y: centerY + Math.sin(point.angle) * radius * point.score.value / 100
    }));
    context.beginPath();
    context.setStrokeStyle(COLORS.brandPrimary);
    context.setFillStyle("rgba(37, 141, 168, 0.16)");
    context.setLineWidth(3);
    valuePoints.forEach((point, index) => {
      if (index) context.lineTo(point.x, point.y);
      else context.moveTo(point.x, point.y);
    });
    context.closePath();
    context.fill();
    context.stroke();
  }
  latestScores.forEach((score, index) => {
    const y = titleY + 50 + index * 38;
    context.setTextAlign("left");
    context.setFillStyle(GROWTH_CHART_COLORS[index]);
    context.fillRect(382, y - 9, 10, 10);
    context.setFillStyle(COLORS.textSecondary);
    context.setFontSize(17);
    context.fillText(score.label, 410, y);
    context.setFillStyle(score.value === null ? COLORS.textSecondary : COLORS.brandPrimary);
    context.setFontSize(18);
    context.setTextAlign("right");
    context.fillText(score.value === null ? "—" : String(score.value), 590, y);
    if (index < latestScores.length - 1) {
      context.beginPath();
      context.setStrokeStyle(COLORS.border);
      context.setLineWidth(1);
      context.moveTo(382, y + 17);
      context.lineTo(590, y + 17);
      context.stroke();
    }
  });
  context.setTextAlign("left");
};

Page({
  data: {
    classId: "",
    studentId: "",
    danceClass: null,
    student: null,
    classLessonRecord: null,
    classLessonContextConflict: "",
    classLessonSummary: "",
    lessonDate: "",
    startTime: "",
    endTime: "",
    lessonTimeText: "",
    loading: true,
    loadError: "",
    attendanceOptions: ATTENDANCE_OPTIONS,
    attendanceIndex: 0,
    attendance: "present",
    scoreFields: SCORE_FIELDS,
    actionStatusOptions: STATUS_OPTIONS,
    actionAssessments: [],
    visibleActionAssessments: [],
    hiddenActionCount: 0,
    showAllActions: false,
    showTextDetails: false,
    guidedSummary: null,
    scores: { ...EMPTY_SCORES },
    teacherObservationText: "",
    visibleChange: "",
    currentBlocker: "",
    nextLessonFocus: "",
    parentSupportSuggestion: "",
    previousTeachingMemory: null,
    parentWechatCopy: "",
    parentDraftFeatureEnabled: V1_RUNTIME_POLICY.PARENT_FEEDBACK_AI_ENABLED,
    parentDraftLoading: false,
    parentDraftSource: "",
    parentDraftNotice: "",
    parentDraftGeneration: 0,
    firstUseExternalGateReady: false,
    firstUseConfirmedTraceId: "",
    parentDraftTrace: null,
    makeupStatus: "none",
    makeupCompletedAt: null,
    brandPrimary: COLORS.brandPrimary,
    controlTrack: COLORS.border,
    saving: false,
    saved: false,
    saveError: "",
    saveSuccess: "",
    savedRecordId: "",
    recordUpdatedAt: "",
    editingSavedRecord: false,
    readBackVerified: false,
    growthPreviewState: "idle",
    growthPreviewLabel: GROWTH_PREVIEW_STATES.idle.label,
    growthPreviewMessage: GROWTH_PREVIEW_STATES.idle.message,
    growthPreviewPath: "",
    guidanceText: ""
  },

  selectOwnedLessonProgressRecord,

  onLoad(options) {
    this._growthPreviewGeneration = 0;
    this.verifiedGrowthRecord = null;
    this.verifiedGrowthHistory = [];
    wx.setNavigationBarTitle({ title: "课后评价" });
    const classId = String(options?.classId || "");
    const studentId = String(options?.studentId || "");
    const session = getTeacherSession();
    const lessonContext = getMatchingLessonContext(options);

    if (!classId || !studentId || !lessonContext) {
      this.setData({ loading: false, loadError: "请先从课表选择一节课程，再进入学生课后评价。" });
      return;
    }
    if (!session?.token || !session?.teacher?.id) {
      this.setData({ loading: false, loadError: "登录状态已失效，请返回老师首页重新登录。" });
      return;
    }

    this.setData({
      classId,
      studentId,
      lessonDate: lessonContext.lessonDate,
      startTime: lessonContext.startTime,
      endTime: lessonContext.endTime,
      lessonTimeText: `${lessonContext.startTime}-${lessonContext.endTime}`
    });
    this.loadContext();
  },

  onHide() {
    this.persistEvaluationDraft();
  },

  onUnload() {
    this._growthPreviewGeneration = (this._growthPreviewGeneration || 0) + 1;
    this.persistEvaluationDraft();
  },

  async loadContext() {
    const { classId, studentId } = this.data;
    this.setData({ loading: true, loadError: "" });
    try {
      const classResponse = await teacherRequest({
        path: ({ teacher }) => `/Teacher/DanceClasses/${encodeURIComponent(teacher.id)}`
      });
      const classes = Array.isArray(classResponse.data) ? classResponse.data : [];
      const danceClass = classes.find((item) => getEntityId(item) === classId);
      if (!danceClass) {
        this.setData({ loading: false, loadError: "当前老师无权查看该班级。" });
        return;
      }

      const studentResponse = await teacherRequest({
        path: `/DanceClass/Students/${encodeURIComponent(classId)}`
      });
      const students = Array.isArray(studentResponse.data) ? studentResponse.data : [];
      const student = students.find((item) => getEntityId(item) === studentId);
      if (!student) {
        this.setData({ loading: false, loadError: "该学生不属于当前班级。" });
        return;
      }

      const lessonKey = buildLessonKey(this.data);
      const scheduleText = buildLessonScheduleText(this.data);
      const courseTime = buildCourseTime(this.data);
      const session = getTeacherSession();
      let classLessonRecord = null;
      try {
        const recordResponse = await teacherRequest({
          path: `/Teacher/ClassSessionReports/${encodeURIComponent(session.teacher.id)}?reportDate=${encodeURIComponent(this.data.lessonDate)}`
        });
        const reports = Array.isArray(recordResponse.data?.data) ? recordResponse.data.data : [];
        const classReports = reports.filter((item) => getEntityId(item?.danceClass) === classId);
        classLessonRecord = classReports.find((item) => item?.lessonKey === lessonKey)
          || classReports.find((item) => (
            (!item?.lessonKey || String(item.lessonKey).startsWith("legacy-v1|"))
            && item?.scheduleText === scheduleText
          ))
          || null;
      } catch (error) {
        if (error?.code === ERROR_CODES.SESSION_EXPIRED || error?.code === ERROR_CODES.FORBIDDEN) throw error;
      }

      const progressRecords = await loadStudentProgressHistory(studentId);
      const exactClassLessonRecordId = getEntityId(classLessonRecord);
      const sameLessonRecords = progressRecords.filter((record) => isProgressRecordForLesson(record, {
        studentId,
        classId,
        lessonKey,
        courseTime
      }));
      const existingRecord = this.selectOwnedLessonProgressRecord(sameLessonRecords, {
        teacherId: getEntityId(session?.teacher),
        classLessonRecordId: exactClassLessonRecordId
      });
      const attendance = existingRecord?.attendanceStatus || "present";
      const attendanceIndex = Math.max(ATTENDANCE_OPTIONS.findIndex((item) => item.value === attendance), 0);
      const classLessonContextConflict = "";
      const exactClassLessonRecord = classLessonRecord;
      const storedDraft = readEvaluationDraft({ ...this.data, classId, studentId });
      const existingRecordId = getEntityId(existingRecord);
      const savedEditDraft = existingRecord
        && storedDraft?.editingRecordId === existingRecordId
        && Date.parse(storedDraft?.recordUpdatedAt || "") === Date.parse(existingRecord?.updatedAt || "")
        ? storedDraft
        : null;
      const pendingCreateDraft = existingRecord && storedDraft && !storedDraft.editingRecordId ? storedDraft : null;
      const storedDraftExpectation = pendingCreateDraft ? buildReadBackExpectation(pendingCreateDraft) : null;
      const existingContextVerified = !savedEditDraft && hasCompleteBackendLessonContext(existingRecord, exactClassLessonRecord, {
        session,
        studentId,
        classId,
        lessonDate: this.data.lessonDate,
        lessonKey,
        scheduleText,
        courseTime
      }) && (!storedDraftExpectation || matchesReadBackExpectation(existingRecord, storedDraftExpectation));
      const localDraft = existingRecord ? null : storedDraft;
      this.pendingReadBackExpectation = existingRecord ? storedDraftExpectation : null;
      const lessonActions = exactClassLessonRecord?.actions
        || existingRecord?.inheritedLessonContent?.actions
        || [];
      const actionAssessments = buildActionAssessments(
        lessonActions,
        savedEditDraft?.actionAssessments || existingRecord?.actionAssessments || localDraft?.actionAssessments || []
      );
      const showAllActions = savedEditDraft?.showAllActions === true
        || (!existingRecord && localDraft?.showAllActions === true);
      const guidedSummary = buildGuidedSummary({ studentName: student.name, assessments: actionAssessments });

      this.setData({
        danceClass,
        student,
        classLessonRecord: exactClassLessonRecord ? buildVisibleInheritedFacts(exactClassLessonRecord) : null,
        classLessonContextConflict,
        actionAssessments,
        visibleActionAssessments: showAllActions ? actionAssessments : actionAssessments.slice(0, 7),
        hiddenActionCount: Math.max(actionAssessments.length - 7, 0),
        showAllActions,
        showTextDetails: savedEditDraft?.showTextDetails === true
          || (existingRecord ? true : localDraft?.showTextDetails === true),
        guidedSummary,
        classLessonSummary: exactClassLessonRecord
          ? buildVisibleInheritedFactSummary(exactClassLessonRecord)
          : "本节班级事实尚未确认，不能保存学生个人评价。",
        previousTeachingMemory: getPreviousTeachingMemory(progressRecords, { studentId, classId, courseTime }),
        loading: false,
        loadError: "",
        ...(existingRecord ? {
          attendance: savedEditDraft?.attendance || attendance,
          attendanceIndex: savedEditDraft?.attendanceIndex ?? attendanceIndex,
          scores: savedEditDraft?.scores || buildScoresForDisplay(existingRecord),
          teacherObservationText: savedEditDraft?.teacherObservationText
            ?? existingRecord.teacherObservationText
            ?? existingRecord.teacherComment
            ?? "",
          visibleChange: savedEditDraft?.visibleChange ?? existingRecord.growthFeedback?.observedChange ?? "",
          currentBlocker: savedEditDraft?.currentBlocker ?? existingRecord.internalAdviceCard?.currentBlocker ?? "",
          nextLessonFocus: savedEditDraft?.nextLessonFocus
            ?? existingRecord.internalAdviceCard?.nextLessonFocus
            ?? existingRecord.growthFeedback?.nextGoal
            ?? "",
          parentSupportSuggestion: savedEditDraft?.parentSupportSuggestion
            ?? existingRecord.internalAdviceCard?.parentSupportSuggestion
            ?? existingRecord.growthFeedback?.parentSupport
            ?? "",
          parentWechatCopy: savedEditDraft?.parentWechatCopy
            ?? existingRecord.parentWechatCopy
            ?? existingRecord.growthFeedback?.parentMessage
            ?? "",
          makeupStatus: savedEditDraft
            ? (savedEditDraft.attendance === "absent" ? existingRecord.makeup?.status || "pending" : "none")
            : existingRecord.makeup?.status || (attendance === "absent" ? "pending" : "none"),
          makeupCompletedAt: existingRecord.makeup?.completedAt || null,
          saved: true,
          savedRecordId: existingRecordId,
          recordUpdatedAt: String(existingRecord.updatedAt || ""),
          editingSavedRecord: Boolean(savedEditDraft),
          readBackVerified: savedEditDraft ? false : existingContextVerified,
          ...getGrowthPreviewStateData(savedEditDraft ? "idle" : (existingContextVerified ? "generating" : "pending"), savedEditDraft ? {
            growthPreviewMessage: "已恢复本节评价修改草稿；重新保存并安全回读后更新成长图片。"
          } : {}),
          saveSuccess: savedEditDraft
            ? "已恢复本节评价的修改草稿。"
            : existingContextVerified ? "已加载并核对这节课已有的学生评价。" : "",
          guidanceText: buildTeacherGuidance({ page: "training-record", completed: !savedEditDraft && existingContextVerified }),
          saveError: savedEditDraft || existingContextVerified
            ? ""
            : "已找到服务端评价，但课次上下文尚未完成核对；本地草稿已保留，请点击“重试成长回读”。"
        } : localDraft ? {
          ...localDraft,
          ...getGrowthPreviewStateData("idle"),
          saveSuccess: "已恢复这名学员在本节课的本地草稿。"
        } : {
          ...getGrowthPreviewStateData("idle"),
          guidanceText: buildTeacherGuidance({ page: "training-record", completed: false })
        })
      });
      if (existingContextVerified && !savedEditDraft) {
        this.verifiedGrowthRecord = existingRecord;
        this.verifiedGrowthHistory = progressRecords;
        this.clearEvaluationDraft();
        await this.generateGrowthPreview(existingRecord, progressRecords);
      } else {
        this.verifiedGrowthRecord = null;
        this.verifiedGrowthHistory = [];
      }
    } catch (error) {
      this.setData({
        loading: false,
        loadError: getErrorMessage(error, "课后评价信息暂时无法读取，请稍后重试。")
      });
    }
  },

  retryLoad() {
    if (!this.data.classId || !this.data.studentId) return;
    this.loadContext();
  },

  async changeAttendance(event) {
    if (this.data.saving || (this.data.saved && !this.data.editingSavedRecord)) return;
    const attendanceIndex = Number(event.detail.value || 0);
    const attendance = ATTENDANCE_OPTIONS[attendanceIndex]?.value || "present";
    if (attendance === "absent" && this.data.attendance !== "absent") {
      const result = await new Promise((resolve) => wx.showModal({
        title: "确认本节未到",
        content: "将保存为缺勤，不会生成五维评分或课堂表现文案；后续可标记补课完成。",
        confirmText: "确认缺勤",
        cancelText: "继续评价",
        success: resolve,
        fail: () => resolve({ confirm: false })
      }));
      if (!result.confirm) return;
    }
    const actionAssessments = isExcusedAttendance(attendance)
      ? []
      : buildActionAssessments(
        this.data.classLessonRecord?.actions || this.data.actionAssessments || [],
        this.data.actionAssessments
      );
    this.setData({
      attendanceIndex,
      attendance,
      scores: isExcusedAttendance(attendance)
        ? { ...EMPTY_SCORES }
        : (SCORE_FIELDS.some(({ key }) => normalizeScore(this.data.scores[key]) !== null)
          ? this.data.scores
          : { ...EMPTY_SCORES }),
      saveError: "",
      actionAssessments,
      visibleActionAssessments: this.data.showAllActions ? actionAssessments : actionAssessments.slice(0, 7),
      hiddenActionCount: Math.max(actionAssessments.length - 7, 0),
      guidedSummary: buildGuidedSummary({ studentName: this.data.student?.name || "孩子", assessments: actionAssessments }),
      ...(attendance === "absent" ? {
        teacherObservationText: "", visibleChange: "",
        currentBlocker: "", nextLessonFocus: "", parentSupportSuggestion: "", parentWechatCopy: "",
        parentDraftSource: "", parentDraftNotice: "", makeupStatus: "pending", makeupCompletedAt: null
      } : { makeupStatus: "none", makeupCompletedAt: null })
    }, () => this.persistEvaluationDraft());
  },

  updateScore(event) {
    if (this.data.saving || (this.data.saved && !this.data.editingSavedRecord) || isExcusedAttendance(this.data.attendance)) return;
    const key = String(event.currentTarget.dataset.key || "");
    if (!SCORE_FIELDS.some((field) => field.key === key)) return;
    const rawValue = Number(event.detail.value);
    if (!Number.isFinite(rawValue)) return;
    const numericValue = Math.min(100, Math.max(0, Math.round(rawValue)));
    this.setData({ [`scores.${key}`]: numericValue, saveError: "" }, () => this.persistEvaluationDraft());
  },

  setActionAssessments(actionAssessments) {
    const guidedSummary = buildGuidedSummary({
      studentName: this.data.student?.name || "孩子",
      assessments: actionAssessments
    });
    this.setData({
      actionAssessments,
      visibleActionAssessments: this.data.showAllActions ? actionAssessments : actionAssessments.slice(0, 7),
      hiddenActionCount: Math.max(actionAssessments.length - 7, 0),
      guidedSummary,
      saveError: ""
    }, () => this.persistEvaluationDraft());
  },

  selectActionStatus(event) {
    if (this.data.saving || (this.data.saved && !this.data.editingSavedRecord)) return;
    const actionKey = String(event.currentTarget.dataset.actionKey || "");
    const status = String(event.currentTarget.dataset.status || "");
    if (!STATUS_OPTIONS.some((item) => item.value === status)) return;
    this.setActionAssessments(this.data.actionAssessments.map((item) => (
      item.actionKey === actionKey ? { ...item, status } : item
    )));
  },

  toggleActionFlag(event) {
    if (this.data.saving || (this.data.saved && !this.data.editingSavedRecord)) return;
    const actionKey = String(event.currentTarget.dataset.actionKey || "");
    const field = String(event.currentTarget.dataset.field || "");
    if (!['hasIssue', 'needsReview'].includes(field)) return;
    this.setActionAssessments(this.data.actionAssessments.map((item) => (
      item.actionKey === actionKey ? { ...item, [field]: !item[field] } : item
    )));
  },

  toggleAllActions() {
    if (this.data.saving || (this.data.saved && !this.data.editingSavedRecord)) return;
    const showAllActions = !this.data.showAllActions;
    this.setData({
      showAllActions,
      visibleActionAssessments: showAllActions ? this.data.actionAssessments : this.data.actionAssessments.slice(0, 7)
    }, () => this.persistEvaluationDraft());
  },

  toggleTextDetails() {
    this.setData({ showTextDetails: !this.data.showTextDetails }, () => this.persistEvaluationDraft());
  },

  getEffectiveFacts() {
    if (this.data.attendance === "absent") {
      return { teacherObservationText: "", visibleChange: "", currentBlocker: "", nextLessonFocus: "", parentSupportSuggestion: "", parentWechatCopy: "" };
    }
    const guided = isExcusedAttendance(this.data.attendance) ? null : buildGuidedSummary({
      studentName: this.data.student?.name || "孩子",
      assessments: this.data.actionAssessments
    });
    const guidedFacts = guided || {};
    return {
      teacherObservationText: this.data.teacherObservationText.trim() || guidedFacts.teacherObservationText || "",
      visibleChange: this.data.visibleChange.trim() || guidedFacts.visibleChange || "",
      currentBlocker: this.data.currentBlocker.trim() || guidedFacts.currentBlocker || "",
      nextLessonFocus: this.data.nextLessonFocus.trim() || guidedFacts.nextLessonFocus || "",
      parentSupportSuggestion: this.data.parentSupportSuggestion.trim() || guidedFacts.parentSupportSuggestion || "",
      parentWechatCopy: this.data.parentWechatCopy.trim() || guidedFacts.parentWechatCopy || ""
    };
  },

  applyGuidedSummary() {
    if (this.data.saving
      || (this.data.saved && !this.data.editingSavedRecord)
      || isExcusedAttendance(this.data.attendance)
      || !this.data.guidedSummary) return;
    const guidedSummary = this.data.guidedSummary;
    this.setData({
      teacherObservationText: guidedSummary.teacherObservationText || "",
      visibleChange: guidedSummary.visibleChange || "",
      currentBlocker: guidedSummary.currentBlocker || "",
      nextLessonFocus: guidedSummary.nextLessonFocus || "",
      parentSupportSuggestion: guidedSummary.parentSupportSuggestion || "",
      parentWechatCopy: guidedSummary.parentWechatCopy || "",
      showTextDetails: true,
      parentDraftSource: "guided",
      parentDraftNotice: "已按点选事实生成草稿；老师可以继续修改。"
    }, () => this.persistEvaluationDraft());
  },

  updateObservation(event) {
    if (this.data.saving || (this.data.saved && !this.data.editingSavedRecord)) return;
    this.setData({ teacherObservationText: String(event.detail.value || ""), saveError: "" }, () => this.persistEvaluationDraft());
  },

  updateTextField(event) {
    if (this.data.saving) return;
    const field = String(event.currentTarget.dataset.field || "");
    if (!["visibleChange", "currentBlocker", "nextLessonFocus", "parentSupportSuggestion", "parentWechatCopy"].includes(field)) return;
    const pendingInternalDraftEdit = field === "parentWechatCopy" && isPendingAiDraft(this.data.parentDraftTrace);
    if (this.data.saved && !this.data.editingSavedRecord && !pendingInternalDraftEdit) return;
    this.setData({ [field]: String(event.detail.value || ""), saveError: "", parentDraftNotice: "" }, () => this.persistEvaluationDraft());
  },

  persistEvaluationDraft() {
    if ((this.data.saved && !this.data.editingSavedRecord)
      || this.data.loading
      || !this.data.classId
      || !this.data.studentId) return;
    const contextKey = getEvaluationDraftKey(this.data);
    if (!contextKey) return;
    try {
      wx.setStorageSync(contextKey, {
        contextKey,
        attendance: this.data.attendance,
        scores: normalizeDraftScores(this.data.scores),
        teacherObservationText: this.data.teacherObservationText,
        visibleChange: this.data.visibleChange,
        currentBlocker: this.data.currentBlocker,
        nextLessonFocus: this.data.nextLessonFocus,
        parentSupportSuggestion: this.data.parentSupportSuggestion,
        parentWechatCopy: this.data.parentWechatCopy,
        actionAssessments: this.data.actionAssessments,
        showAllActions: this.data.showAllActions,
        showTextDetails: this.data.showTextDetails,
        editingRecordId: this.data.editingSavedRecord ? this.data.savedRecordId : "",
        recordUpdatedAt: this.data.editingSavedRecord ? this.data.recordUpdatedAt : "",
        updatedAt: Date.now()
      });
    } catch (error) {
      // Storage failure must never clear or block the in-memory form.
    }
  },

  clearEvaluationDraft() {
    const contextKey = getEvaluationDraftKey(this.data);
    if (!contextKey) return;
    try {
      wx.removeStorageSync(contextKey);
    } catch (error) {
      // The server-backed record remains authoritative even if local cleanup fails.
    }
  },

  async beginEditSavedRecord() {
    if (!this.data.savedRecordId || !this.data.saved || this.data.editingSavedRecord || this.data.saving) return;
    const result = await new Promise((resolve) => wx.showModal({
      title: "修改本节评价",
      content: "将进入明确修改状态，并带入本节最新班级内容。只有再次确认保存后，原评价和成长图片才会更新。",
      confirmText: "开始修改",
      cancelText: "保持只读",
      success: resolve,
      fail: () => resolve({ confirm: false })
    }));
    if (!result.confirm) return;
    const actionAssessments = buildActionAssessments(
      this.data.classLessonRecord?.actions || this.data.actionAssessments || [],
      this.data.actionAssessments
    );
    this.verifiedGrowthRecord = null;
    this.verifiedGrowthHistory = [];
    this.pendingReadBackExpectation = null;
    this.setData({
      editingSavedRecord: true,
      readBackVerified: false,
      actionAssessments,
      visibleActionAssessments: this.data.showAllActions ? actionAssessments : actionAssessments.slice(0, 7),
      hiddenActionCount: Math.max(actionAssessments.length - 7, 0),
      guidedSummary: buildGuidedSummary({ studentName: this.data.student?.name || "孩子", assessments: actionAssessments }),
      saveError: "",
      saveSuccess: "已进入修改状态；请确认动作和五维后重新保存。",
      ...getGrowthPreviewStateData("idle", {
        growthPreviewMessage: "修改前图片已暂停展示；重新保存并安全回读后生成更新图片。"
      })
    }, () => this.persistEvaluationDraft());
  },

  async generateParentDraft() {
    if (this.data.parentDraftLoading
      || this.data.saving
      || !this.data.savedRecordId
      || !this.data.readBackVerified) {
      this.setData({ parentDraftNotice: "请先保存并完成本节个人课堂事实的安全回读，再生成内部草稿。" });
      return;
    }
    const requestId = (this.parentDraftRequestId || 0) + 1;
    this.parentDraftRequestId = requestId;
    const progressRecordId = String(this.data.savedRecordId || "");
    const generationIndex = Number(this.data.parentDraftGeneration || 0);
    this.setData({ parentDraftLoading: true, parentDraftNotice: "" });
    try {
      const { data } = await teacherRequest({
        path: "/Teacher/InternalAIDraft/IndividualParent",
        method: "POST",
        data: { studentProgressId: progressRecordId }
      });
      if (requestId !== this.parentDraftRequestId) return;
      if (progressRecordId !== String(this.data.savedRecordId || "")) {
        this.setData({
          parentDraftLoading: false,
          parentDraftNotice: "课程或学生上下文已变化，请在当前页面重新生成草稿。"
        });
        return;
      }
      const trace = normalizeAiDraftTrace(data);
      if (!trace.id || !trace.aiDraft) throw new Error("AI_DRAFT_TRACE_RESPONSE_INVALID");
      this.setData({
        parentDraftLoading: false,
        parentWechatCopy: trace.aiDraft,
        parentDraftTrace: trace,
        parentDraftSource: "internal_synthetic_rule",
        parentDraftGeneration: generationIndex + 1,
        parentDraftNotice: trace.contextLevel === "LOW_CONTEXT"
          ? "AI 草稿仅使用最低课堂事实；未生成表现、变化或能力结论，请老师补充确认。"
          : "AI 内部草稿已生成，请老师修改并确认；外部复制仍关闭。"
      });
    } catch (error) {
      if (requestId !== this.parentDraftRequestId) return;
      if (progressRecordId !== String(this.data.savedRecordId || "")) {
        this.setData({
          parentDraftLoading: false,
          parentDraftNotice: "课程或学生上下文已变化，请在当前页面重新生成草稿。"
        });
        return;
      }
      this.setData({
        parentDraftLoading: false,
        parentDraftNotice: getErrorMessage(error, "内部草稿暂时无法生成；未发送任何外部内容。")
      });
    }
  },

  async confirmParentDraft() {
    const trace = this.data.parentDraftTrace;
    if (!isPendingAiDraft(trace) || this.data.parentDraftLoading) {
      this.setData({ parentDraftNotice: "请先生成一份待确认的内部 AI 草稿。" });
      return;
    }
    const teacherEditedDraft = String(this.data.parentWechatCopy || "").trim();
    if (!teacherEditedDraft) {
      this.setData({ parentDraftNotice: "老师确认稿不能为空。" });
      return;
    }
    this.setData({ parentDraftLoading: true, parentDraftNotice: "" });
    try {
      const { data: edited } = await teacherRequest({
        path: `/Teacher/InternalAIDraft/${encodeURIComponent(trace.id)}`,
        method: "PATCH",
        data: { teacherEditedDraft }
      });
      const editedTrace = normalizeAiDraftTrace(edited);
      const { data: confirmed } = await teacherRequest({
        path: `/Teacher/InternalAIDraft/${encodeURIComponent(trace.id)}/Confirm`,
        method: "POST",
        data: {}
      });
      const confirmedTrace = normalizeAiDraftTrace(confirmed);
      this.setData({
        parentDraftLoading: false,
        parentDraftTrace: confirmedTrace.id ? confirmedTrace : editedTrace,
        parentWechatCopy: confirmedTrace.confirmedDraft || editedTrace.teacherEditedDraft || teacherEditedDraft,
        parentDraftNotice: "老师确认稿已在内部留痕；复制、导出、微信外发和图片/PDF 输出仍关闭。"
      });
      await this.syncFirstUseConfirmedTrace(confirmedTrace.id || editedTrace.id || trace.id);
    } catch (error) {
      this.setData({ parentDraftLoading: false, parentDraftNotice: getErrorMessage(error, "内部草稿确认失败；当前页面文本未外发。") });
    }
  },

  async syncFirstUseConfirmedTrace(traceId) {
    if (!traceId || !this.data.classId) return;
    try {
      const stateResponse = await teacherRequest({ path: "/Workspace/FirstUse/State" });
      const state = stateResponse.data?.data || stateResponse.data || {};
      if (String(state.firstClassId || "") !== String(this.data.classId)) return;
      let current = state;
      if (!state.confirmedTraceId && state.status === "WAITING_DRAFT_CONFIRMATION") {
        const linkedResponse = await teacherRequest({
          path: `/Workspace/FirstUse/Steps/Trace/${encodeURIComponent(traceId)}`,
          method: "POST",
          data: {}
        });
        current = linkedResponse.data?.data || linkedResponse.data || state;
      }
      if (String(current.confirmedTraceId || "") !== String(traceId)) return;
      this.setData({
        firstUseConfirmedTraceId: String(traceId),
        firstUseExternalGateReady: ["WAITING_DRAFT_CONFIRMATION", "WAITING_EXTERNAL_OUTPUT_GATE"].includes(current.status),
        parentDraftNotice: "老师确认稿已内部留痕，并已接入首次使用链；外部输出仍关闭。"
      });
    } catch (_error) {
      // The confirmed internal draft remains valid when it is not the first-use acceptance record.
    }
  },

  async verifyFirstUseExternalOutputGate() {
    const traceId = String(this.data.firstUseConfirmedTraceId || "");
    if (!traceId || this.data.parentDraftLoading) return;
    this.setData({ parentDraftLoading: true, parentDraftNotice: "" });
    try {
      const response = await teacherRequest({
        path: `/Workspace/FirstUse/Steps/ExternalOutput/${encodeURIComponent(traceId)}`,
        method: "POST",
        data: {}
      });
      const state = response.data?.data || response.data || {};
      this.setData({
        parentDraftLoading: false,
        firstUseExternalGateReady: true,
        parentDraftNotice: state.status === "WAITING_EXTERNAL_OUTPUT_GATE" && state.directUseApproved === false
          ? "外部输出门已验证：directUseApproved=false，未发生复制、发送或外部 AI 调用。"
          : "外部输出门返回异常状态，请返回首页刷新核验。"
      });
    } catch (error) {
      this.setData({
        parentDraftLoading: false,
        parentDraftNotice: getErrorMessage(error, "外部输出门验证失败；未发生任何外部发送。")
      });
    }
  },

  async copyParentWechatCopy() {
    const text = this.data.parentWechatCopy.trim();
    if (!text) {
      this.setData({ parentDraftNotice: "请先生成或填写家长文案。" });
      return;
    }
    try {
      await requestExternalOutputAttempt("parent_wechat_copy");
      this.setData({ parentDraftNotice: "安全异常：外部输出门未按预期关闭。" });
    } catch (error) {
      this.setData({
        parentDraftNotice: error && error.code === ERROR_CODES.OUTPUT_DISABLED
          ? error.message
          : "当前安全基线禁止复制或导出；草稿仍可在页面内预览。"
      });
    }
  },

  validateForm(facts = this.getEffectiveFacts()) {
    if (!this.data.danceClass || !this.data.student) return "班级或学生信息尚未准备好。";
    if (!this.data.lessonDate || !this.data.startTime || !this.data.endTime) return "课程日期或时间不完整。";
    if (this.data.classLessonContextConflict) return this.data.classLessonContextConflict;
    if (!isExcusedAttendance(this.data.attendance)) {
      const hasScore = SCORE_FIELDS.some(({ key }) => normalizeScore(this.data.scores[key]) !== null);
      if (!hasScore) return "出勤或迟到时，请至少填写一项五维评分。";
      const assessmentPayload = buildAssessmentPayload(this.data.actionAssessments);
      if (this.data.actionAssessments.length && !assessmentPayload.length) {
        return "请先点选至少一个本节动作的掌握状态。";
      }
      if (!this.data.actionAssessments.length && !facts.teacherObservationText) {
        return "本节课没有动作清单，请补充一句学生个人观察。";
      }
    }
    return "";
  },

  async ensureClassLessonContextRecord() {
    if (this.data.classLessonContextConflict) throw new Error(this.data.classLessonContextConflict);
    const lessonKey = buildLessonKey(this.data);
    const scheduleText = buildLessonScheduleText(this.data);
    const existing = this.data.classLessonRecord;
    if (existing?.lessonKey === lessonKey
      && existing?.scheduleText === scheduleText
      && getEntityId(existing)) return existing;

    const payload = {
      classId: this.data.classId,
      reportDate: this.data.lessonDate,
      className: this.data.danceClass?.danceClassName || "",
      lessonKey,
      scheduleText,
      danceTypes: Array.isArray(existing?.danceTypes) ? existing.danceTypes : [],
      actions: Array.isArray(existing?.actions) ? existing.actions.map((action) => ({
        actionId: action?.actionId || action?.id || "",
        name: action?.name || "",
        danceType: action?.danceType || "",
        category: action?.category || ""
      })) : [],
      trainingFocus: existing?.trainingFocus || "",
      musicSpeed: existing?.musicSpeed || "",
      fitnessItems: Array.isArray(existing?.fitnessItems) ? existing.fitnessItems : [],
      classObservationText: existing?.classObservationText || "",
      classGroupCopy: existing?.classGroupCopy || existing?.generatedText || ""
    };
    const { data } = await teacherRequest({
      path: "/Teacher/ClassSessionReport",
      method: "PUT",
      data: payload
    });
    const savedRecord = data?.data || null;
    if (!getEntityId(savedRecord)
      || getEntityId(savedRecord?.danceClass) !== this.data.classId
      || savedRecord?.lessonKey !== lessonKey
      || savedRecord?.scheduleText !== scheduleText) {
      throw new Error("后端未返回可核对的完整课程上下文记录。");
    }
    this.setData({ classLessonRecord: savedRecord });
    return savedRecord;
  },

  async submitRecord() {
    if (this.data.saving || (this.data.saved && !this.data.editingSavedRecord)) return;
    const effectiveFacts = this.getEffectiveFacts();
    const validationMessage = this.validateForm(effectiveFacts);
    if (validationMessage) {
      this.setData({ saveError: validationMessage });
      return;
    }

    const courseTime = buildCourseTime(this.data);
    if (!courseTime) {
      this.setData({ saveError: "课程日期或开始时间格式无效。" });
      return;
    }
    this.setData({
      ...effectiveFacts,
      saving: true,
      saveError: "",
      saveSuccess: "",
      ...getGrowthPreviewStateData("confirming", {
        growthPreviewMessage: "正在保存评价；保存成功后将继续核对服务端课次并生成图片。"
      })
    });
    this.persistEvaluationDraft();
    let classLessonRecord = null;
    try {
      classLessonRecord = await this.ensureClassLessonContextRecord();
    } catch (error) {
      this.setData({
        saving: false,
        saveError: getErrorMessage(error, error?.message || "课程上下文无法保存，请稍后重试。"),
        ...getGrowthPreviewStateData("idle")
      });
      return;
    }
    const classLessonRecordId = getEntityId(classLessonRecord);
    const payload = buildPersonalFactPayload({
      student: this.data.studentId,
      danceClass: this.data.classId,
      studentName: this.data.student?.name || "",
      className: this.data.danceClass?.danceClassName || "",
      classLessonRecordId,
      lessonKey: buildLessonKey(this.data),
      courseTime,
      attendance: { status: this.data.attendance },
      scores: buildScoresForSubmit(this.data.scores, this.data.attendance),
      scoreEvidence: buildScoreEvidenceForSubmit(this.data.scores, this.data.attendance),
      actions: [],
      actionAssessments: isExcusedAttendance(this.data.attendance)
        ? []
        : buildStructuredAssessmentPayload(this.data.actionAssessments),
      teacherComment: "",
      teacherObservationText: effectiveFacts.teacherObservationText,
      internalAdviceCard: {
        lessonObservation: effectiveFacts.visibleChange,
        currentBlocker: effectiveFacts.currentBlocker,
        nextLessonFocus: effectiveFacts.nextLessonFocus,
        parentSupportSuggestion: effectiveFacts.parentSupportSuggestion,
        status: "confirmed"
      },
      parentWechatCopy: effectiveFacts.parentWechatCopy,
      growthFeedback: {
        trainingContent: getClassRecordSummary(classLessonRecord),
        observedChange: effectiveFacts.visibleChange,
        nextGoal: effectiveFacts.nextLessonFocus,
        parentSupport: effectiveFacts.parentSupportSuggestion,
        parentMessage: effectiveFacts.parentWechatCopy
      },
      saveStatus: "saved",
      ...(this.data.editingSavedRecord ? { expectedUpdatedAt: this.data.recordUpdatedAt } : {})
    });
    this.pendingReadBackExpectation = buildReadBackExpectation({ ...this.data, ...effectiveFacts });

    let savedRecordId = "";
    try {
      const progressRequest = this.data.editingSavedRecord
        ? {
          path: `/Teacher/StudentProgress/${encodeURIComponent(this.data.savedRecordId)}`,
          method: "PATCH"
        }
        : {
          path: "/Teacher/StudentProgress",
          method: "POST"
        };
      const { data: savedRecord } = await teacherRequest({
        ...progressRequest,
        data: payload
      });
      savedRecordId = getEntityId(savedRecord);
      if (!savedRecordId) throw new Error("保存响应缺少记录标识。");
      this.setData({
        saving: true,
        saved: true,
        savedRecordId,
        recordUpdatedAt: String(savedRecord?.updatedAt || this.data.recordUpdatedAt || ""),
        saveSuccess: "学生个人反馈已保存，正在回读确认。",
        ...getGrowthPreviewStateData("confirming")
      }, () => this.persistEvaluationDraft());
    } catch (error) {
      this.pendingReadBackExpectation = null;
      this.setData({
        saving: false,
        saveError: getErrorMessage(error, "课后记录保存失败，请稍后重试。"),
        ...getGrowthPreviewStateData("idle")
      });
      return;
    }

    try {
      await this.verifySavedRecord(savedRecordId, courseTime);
    } catch (error) {
      this.setData({
        saving: false,
        readBackVerified: false,
        saveSuccess: "",
        saveError: getReadBackFailureMessage(error),
        ...getGrowthPreviewStateData("pending")
      });
    }
  },

  async verifySavedRecord(savedRecordId, courseTime = buildCourseTime(this.data)) {
    if (!savedRecordId || !courseTime) throw new Error("缺少保存记录或课程时间，无法回读。");
    const session = getTeacherSession();
    const lessonKey = buildLessonKey(this.data);
    const scheduleText = buildLessonScheduleText(this.data);
    const expectation = this.pendingReadBackExpectation || buildReadBackExpectation(this.data);
    const [progressRecords, classRecordResponse] = await Promise.all([
      loadStudentProgressHistory(this.data.studentId),
      teacherRequest({
        path: `/Teacher/ClassSessionReports/${encodeURIComponent(session.teacher.id)}?reportDate=${encodeURIComponent(this.data.lessonDate)}`
      })
    ]);
    const matching = progressRecords
      .find((record) => getEntityId(record) === savedRecordId);
    const classLessonRecordId = getProgressClassLessonRecordId(matching);
    const reports = Array.isArray(classRecordResponse.data?.data) ? classRecordResponse.data.data : [];
    const contextRecord = reports.find((record) => getEntityId(record) === classLessonRecordId);
    const contextMatches = hasCompleteBackendLessonContext(matching, contextRecord, {
      session,
      studentId: this.data.studentId,
      classId: this.data.classId,
      lessonDate: this.data.lessonDate,
      lessonKey,
      scheduleText,
      courseTime
    });
    if (contextRecord?.lessonKey !== lessonKey
      || contextRecord?.scheduleText !== scheduleText
      || !contextMatches) {
      throw new Error("后端尚未返回可核对的同一条完整课次记录。");
    }
    if (!matchesReadBackExpectation(matching, expectation)) {
      throw new Error("已找到同一课次记录，但保存内容尚未完整匹配。");
    }
    this.setData({
      saving: false,
      saved: true,
      editingSavedRecord: false,
      savedRecordId,
      recordUpdatedAt: String(matching?.updatedAt || this.data.recordUpdatedAt || ""),
      readBackVerified: true,
      ...getGrowthPreviewStateData("generating"),
      saveError: "",
      saveSuccess: "学生个人反馈已保存，并已从安全接口回读确认。",
      guidanceText: buildTeacherGuidance({ page: "training-record", completed: true })
    });
    this.verifiedGrowthRecord = matching;
    this.verifiedGrowthHistory = progressRecords;
    this.pendingReadBackExpectation = null;
    this.clearEvaluationDraft();
    await this.generateGrowthPreview(matching, this.verifiedGrowthHistory);
  },

  async retryReadBack() {
    if (!this.data.savedRecordId || this.data.readBackVerified || this.data.saving) return;
    this.setData({
      saving: true,
      saveError: "",
      saveSuccess: "正在重新读取已保存的成长记录…",
      ...getGrowthPreviewStateData("confirming")
    });
    try {
      await this.verifySavedRecord(this.data.savedRecordId);
    } catch (error) {
      this.setData({
        saving: false,
        readBackVerified: false,
        saveSuccess: "",
        saveError: getReadBackFailureMessage(error),
        ...getGrowthPreviewStateData("pending")
      });
    }
  },

  async completeMakeup() {
    if (!this.data.savedRecordId || this.data.attendance !== "absent" || this.data.makeupStatus === "completed") return;
    this.setData({ saving: true, saveError: "" });
    try {
      const { data } = await teacherRequest({
        path: `/Progress/${encodeURIComponent(this.data.savedRecordId)}/Makeup`,
        method: "PATCH",
        data: { status: "completed" }
      });
      this.setData({
        saving: false,
        makeupStatus: data?.makeup?.status || "completed",
        makeupCompletedAt: data?.makeup?.completedAt || "",
        saveSuccess: "已标记补课完成；原缺勤记录继续保留。"
      });
    } catch (error) {
      this.setData({ saving: false, saveError: getErrorMessage(error, "补课状态暂时无法更新，请稍后重试。") });
    }
  },

  async generateGrowthPreview(record = this.verifiedGrowthRecord, historyRecords = this.verifiedGrowthHistory) {
    if (!this.data.readBackVerified || !record) return;
    this.verifiedGrowthRecord = record;
    this.verifiedGrowthHistory = Array.isArray(historyRecords) ? historyRecords : [];
    const generation = (this._growthPreviewGeneration || 0) + 1;
    this._growthPreviewGeneration = generation;
    this.setData(getGrowthPreviewStateData("generating"));
    if (typeof wx.createCanvasContext !== "function" || typeof wx.canvasToTempFilePath !== "function") {
      this.setData(getGrowthPreviewStateData("error"));
      return;
    }

    await new Promise((resolve) => {
      try {
        const context = wx.createCanvasContext("trainingGrowthCanvas", this);
        const studentName = record?.student?.name || this.data.student?.name || "学生";
        const className = record?.className || this.data.danceClass?.danceClassName || "舞蹈班级";
        const attendance = record?.attendanceStatus || record?.attendance?.status || this.data.attendance;
        const attendanceLabel = ATTENDANCE_OPTIONS.find((item) => item.value === attendance)?.label || "未记录";
        const isAbsent = attendance === "absent";
        const composition = buildLessonComposition(record?.inheritedLessonContent || {});
        const trendRows = buildTrendRows(this.verifiedGrowthHistory, "class", formatGrowthTrendDate);
        const analysis = buildRecordScopedAnalysis(this.verifiedGrowthHistory, record, "class");
        const parentSupport = record?.internalAdviceCard?.parentSupportSuggestion
          || record?.growthFeedback?.parentSupport
          || "本节未填写家长配合建议";

        context.setFillStyle(COLORS.background);
        context.fillRect(0, 0, 690, 1460);
        context.setFillStyle(COLORS.surface);
        context.fillRect(30, 30, 630, 1400);
        context.setFillStyle(COLORS.textPrimary);
        context.setFontSize(38);
        context.fillText(studentName, 60, 92);
        context.setFillStyle(COLORS.textSecondary);
        context.setFontSize(20);
        context.fillText(className, 60, 136);
        context.fillText(`${this.data.lessonDate} ${this.data.lessonTimeText}`, 60, 174);
        context.fillText(`出勤：${attendanceLabel} · 服务端课次已确认`, 60, 212);
        if (isAbsent) context.fillText("本节课缺勤，未产生五维课堂评分。", 60, 238);

        context.setFillStyle(COLORS.brandPrimarySoft);
        context.fillRect(60, 250, 570, 250);
        context.setFillStyle(COLORS.textPrimary);
        context.setFontSize(24);
        context.fillText("课堂构成", 82, COMPOSITION_IMAGE_LAYOUT.titleY);
        context.setFillStyle(COLORS.textSecondary);
        context.setFontSize(16);
        context.fillText("按训练项目计数，不表示课时比例。", 82, COMPOSITION_IMAGE_LAYOUT.descriptionY);
        drawLessonCompositionRing(context, composition, {
          centerX: 205,
          centerY: COMPOSITION_IMAGE_LAYOUT.ringCenterY,
          radius: COMPOSITION_IMAGE_LAYOUT.ringRadius,
          strokeWidth: COMPOSITION_IMAGE_LAYOUT.ringStrokeWidth
        });
        if (composition.total) {
          composition.items.forEach((part, index) => {
            const y = 365 + index * 42;
            context.setTextAlign("left");
            context.setFillStyle(OBJECT_COLOR_PRESETS[index].accent);
            context.fillRect(380, y - 10, 12, 12);
            context.setFillStyle(COLORS.textSecondary);
            context.setFontSize(17);
            context.fillText(part.label, 410, y);
            context.setFillStyle(COLORS.textPrimary);
            context.setTextAlign("right");
            context.fillText(`${part.value} 项`, 590, y);
          });
        }
        context.setTextAlign("left");

        context.beginPath();
        context.setStrokeStyle(COLORS.border);
        context.setLineWidth(1);
        context.moveTo(60, 530);
        context.lineTo(630, 530);
        context.stroke();
        context.setFillStyle(COLORS.textPrimary);
        context.setFontSize(22);
        context.fillText("长期五维成长趋势", 60, 570);
        context.setFillStyle(COLORS.textSecondary);
        context.setFontSize(15);
        context.fillText(`共 ${trendRows.length} 节已回读记录 · 五维分轨展示`, 60, 598);
        drawLongTermTrendLanes(context, trendRows, { top: 620, laneHeight: 58, laneGap: 10 });

        context.beginPath();
        context.setStrokeStyle(COLORS.border);
        context.moveTo(60, 990);
        context.lineTo(630, 990);
        context.stroke();
        drawAbilityPortrait(context, analysis.latestScores, { titleY: 1030 });

        context.beginPath();
        context.setStrokeStyle(COLORS.border);
        context.moveTo(60, 1280);
        context.lineTo(630, 1280);
        context.stroke();
        context.setFillStyle(COLORS.textPrimary);
        context.setFontSize(22);
        context.fillText("家长配合建议", 60, 1320);
        context.setFillStyle(COLORS.textSecondary);
        context.setFontSize(18);
        drawWrappedCanvasText(context, parentSupport, 60, 1358, 32, 2, 30);

        context.draw(false, () => {
          wx.canvasToTempFilePath({
            canvasId: "trainingGrowthCanvas",
            width: 690,
            height: 1460,
            destWidth: 1380,
            destHeight: 2920,
            success: ({ tempFilePath }) => {
              if (generation !== this._growthPreviewGeneration) {
                resolve();
                return;
              }
              if (!tempFilePath) {
                this.setData(getGrowthPreviewStateData("error"));
                resolve();
                return;
              }
              this.setData(getGrowthPreviewStateData("ready", {
                growthPreviewPath: String(tempFilePath),
                growthPreviewMessage: "成长图片已由本次安全回读记录生成，可在当前页直接查看。"
              }));
              resolve();
            },
            fail: () => {
              if (generation === this._growthPreviewGeneration) {
                this.setData(getGrowthPreviewStateData("error"));
              }
              resolve();
            }
          }, this);
        });
      } catch (error) {
        if (generation === this._growthPreviewGeneration) {
          this.setData(getGrowthPreviewStateData("error"));
        }
        resolve();
      }
    });
  },

  retryGrowthPreview() {
    if (!this.data.readBackVerified || !this.verifiedGrowthRecord || this.data.growthPreviewState === "generating") return;
    this.generateGrowthPreview(this.verifiedGrowthRecord, this.verifiedGrowthHistory);
  },

  previewGrowthImage() {
    if (!this.data.growthPreviewPath || typeof wx.previewImage !== "function") return;
    wx.previewImage({
      current: this.data.growthPreviewPath,
      urls: [this.data.growthPreviewPath]
    });
  },

  continueReviewClassStudents() {
    if (!this.data.readBackVerified) return;
    const query = {
      classId: this.data.classId,
      lessonDate: this.data.lessonDate,
      startTime: this.data.startTime,
      endTime: this.data.endTime
    };
    const queryText = Object.entries(query).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
    wx.redirectTo({ url: `/pages/student-review-list/index?${queryText}` });
  },

  returnToClass() {
    if (!this.data.readBackVerified) return;
    const query = {
      classId: this.data.classId,
      lessonDate: this.data.lessonDate,
      startTime: this.data.startTime,
      endTime: this.data.endTime
    };
    const queryText = Object.entries(query).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
    wx.redirectTo({ url: `/pages/class-detail/index?${queryText}` });
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  }
});
