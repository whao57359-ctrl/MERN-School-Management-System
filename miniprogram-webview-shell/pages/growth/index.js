const {
  ERROR_CODES,
  getTeacherSession,
  saveLessonContext,
  teacherRequest
} = require("../../utils/teacher-request");
const { getCardPalette, getCardStyle } = require("../../utils/card-preferences");
const { COLORS, OBJECT_COLOR_PRESETS } = require("../../utils/orpheus-ui");
const { buildLessonComposition } = require("../../utils/lesson-content");
const {
  SCORE_DIMENSIONS,
  buildRecordScopedAnalysis,
  buildTrendRows,
  getRecordTimeValue,
  getValidScore,
  getHistoryIdentity,
  hasValidTrendScore
} = require("../../utils/growth-analysis");
const { buildTeacherGuidance } = require("../../utils/teacher-guidance");
const { normalizePrivateMemory } = require("../../utils/teaching-memory");

const WEEKDAY_LABELS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const COMPOSITION_IMAGE_LAYOUT = Object.freeze({
  titleY: 284,
  descriptionY: 308,
  ringCenterY: 412,
  ringRadius: 72,
  ringStrokeWidth: 32
});
const getStudentCardStyle = (teacherId, identity) => getCardStyle(getCardPalette({
  teacherId,
  type: "student",
  entityId: identity
}));

const getRecordDate = (record) => {
  const value = getRecordTimeValue(record);
  return value ? new Date(value) : null;
};

const formatRecordDate = (record) => {
  const date = getRecordDate(record);
  return date ? `${date.getMonth() + 1}月${date.getDate()}日` : "时间待确认";
};

const formatTrendDate = (record) => {
  const date = getRecordDate(record);
  return date
    ? `${date.getMonth() + 1}/${date.getDate()}`
    : "时间待确认";
};

const toDateKey = (date) => date
  ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
  : "";

const toTimeKey = (date) => date
  ? `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`
  : "";

const getStudentId = (record) => String(record?.student?.id || record?.student?._id || "");
const getClassId = (record) => String(record?.classId || record?.danceClass?.id || record?.danceClass?._id || "");
const getEntityId = (value) => String(value?._id || value?.id || value || "");

const parseLessonKey = (value) => {
  const parts = String(value || "").split("|");
  if (parts.length !== 5 || parts[0] !== "native-v1") return null;
  const [, classId, lessonDate, startTime, endTime] = parts;
  if (!classId
    || !/^\d{4}-\d{2}-\d{2}$/.test(lessonDate)
    || !/^\d{2}:\d{2}$/.test(startTime)
    || !/^\d{2}:\d{2}$/.test(endTime)) return null;
  return { classId, lessonDate, startTime, endTime };
};

const getPersistedLessonContext = (record, classReports) => {
  const classLessonRecordId = getEntityId(record?.classLessonRecordId);
  if (!classLessonRecordId) return null;
  const report = (Array.isArray(classReports) ? classReports : [])
    .find((item) => getEntityId(item) === classLessonRecordId);
  return report ? parseLessonKey(report.lessonKey) : null;
};

const findLessonEndTime = (danceClass, lessonDate, startTime) => {
  if (!danceClass || !lessonDate || !startTime) return "";
  const date = new Date(`${lessonDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  const weekday = WEEKDAY_LABELS[date.getDay()];
  const slots = Array.isArray(danceClass.weeklyScheduleSlots) ? danceClass.weeklyScheduleSlots : [];
  const slot = slots.find((item) => item?.dayOfWeek === weekday && item?.startTime === startTime);
  if (slot?.endTime) return slot.endTime;
  if (Array.isArray(danceClass.scheduleDays)
    && danceClass.scheduleDays.includes(weekday)
    && danceClass.startTime === startTime) return danceClass.endTime || "";
  return "";
};

const getSummary = (record) => (
  (record?.attendanceStatus || record?.attendance?.status) === "absent"
    ? "本节课缺勤，未产生课堂表现评价。"
    :
  record?.growthFeedback?.observedChange ||
  record?.teacherObservationText ||
  record?.teacherComment ||
  record?.internalAdviceCard?.lessonObservation ||
  "已保存本节课成长记录。"
);

const getNextLessonHint = (record) => (
  (record?.attendanceStatus || record?.attendance?.status) === "absent"
    ? (record?.makeup?.status === "completed" ? "上节课缺勤，已补课。" : "上节课缺勤，尚未补课。请关注本节课内容衔接或安排补课。")
    :
  record?.growthFeedback?.nextGoal ||
  record?.internalAdviceCard?.nextLessonFocus ||
  record?.growthFeedback?.trainingContent ||
  ""
);

const ATTENDANCE_LABELS = {
  present: "出勤",
  absent: "缺课",
  leave: "请假",
  late: "迟到"
};

const SCORE_FIELDS = SCORE_DIMENSIONS.map(({ field, label }) => [field, label]);
const CHART_COLORS = OBJECT_COLOR_PRESETS.slice(0, 5).map((preset) => preset.accent);

const navigateOnce = (page, method, url) => {
  if (page._navigationLocked || typeof wx[method] !== "function") return false;
  page._navigationLocked = true;
  try {
    wx[method]({
      url,
      fail: () => { page._navigationLocked = false; }
    });
  } catch (error) {
    page._navigationLocked = false;
    throw error;
  }
  return true;
};

const buildCurrentScoreRows = (record, recordType) => SCORE_DIMENSIONS.map(({ field, label }, index) => {
  const value = getValidScore(record, field, recordType);
  const absent = (record?.attendanceStatus || record?.attendance?.status) === "absent";
  return {
    field,
    label,
    value,
    displayValue: absent ? "缺勤" : (value === null ? "—" : String(value)),
    legendStyle: `background:${CHART_COLORS[index]}`
  };
});

const loadTeacherProgressHistory = async () => {
  const limit = 200;
  const records = [];
  const seen = new Set();
  let page = 1;
  while (true) {
    const response = await teacherRequest({ path: `/Teacher/StudentProgress?page=${page}&limit=${limit}` });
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

const drawWrappedImageText = (context, value, x, y, maxChars = 32, maxLines = 3, lineHeight = 30) => {
  const text = String(value || "").trim() || "本节未填写";
  const lines = [];
  for (let index = 0; index < text.length && lines.length < maxLines; index += maxChars) {
    const remaining = text.slice(index);
    const isLastLine = lines.length === maxLines - 1;
    lines.push(isLastLine && remaining.length > maxChars
      ? `${remaining.slice(0, Math.max(1, maxChars - 1))}…`
      : remaining.slice(0, maxChars));
  }
  lines.forEach((line, index) => context.fillText(line, x, y + index * lineHeight));
};

const drawCompositionRing = (
  context,
  composition,
  { centerX, centerY, radius = 78, strokeWidth = 32 } = {}
) => {
  const entries = composition?.items || [];
  const total = Number(composition?.total || 0);
  if (!total) {
    context.beginPath();
    context.setStrokeStyle(COLORS.border);
    context.setLineWidth(strokeWidth);
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.stroke();
    context.setFillStyle(COLORS.textSecondary);
    context.setFontSize(15);
    context.setTextAlign("center");
    context.fillText("未记录", centerX, centerY + 5);
    context.setTextAlign("left");
    return;
  }
  let start = -Math.PI / 2;
  entries.forEach((entry, index) => {
    if (!entry.value) return;
    const end = start + entry.value / total * Math.PI * 2;
    context.beginPath();
    context.setStrokeStyle(CHART_COLORS[index]);
    context.setLineWidth(strokeWidth);
    context.arc(centerX, centerY, radius, start, end);
    context.stroke();
    start = end;
  });
  context.setFillStyle(COLORS.textPrimary);
  context.setFontSize(17);
  context.setTextAlign("center");
  context.fillText("内容构成", centerX, centerY - 4);
  context.setFillStyle(COLORS.textSecondary);
  context.setFontSize(14);
  context.fillText(`${total} 项`, centerX, centerY + 18);
  context.setTextAlign("left");
};

const drawLongTermImageTrend = (context, rows, { top = 620 } = {}) => {
  const left = 118;
  const width = 472;
  const laneHeight = 58;
  const laneGap = 10;
  const labelIndexes = getTrendLabelIndexes(rows.length);
  SCORE_DIMENSIONS.forEach(({ field, label }, scoreIndex) => {
    const laneTop = top + scoreIndex * (laneHeight + laneGap);
    context.setTextAlign("left");
    context.setFillStyle(CHART_COLORS[scoreIndex]);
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
    rows.forEach((row, rowIndex) => {
      const score = row.scores.find((item) => item.field === field);
      const x = getTrendPointX(rowIndex, rows.length, left, width);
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
        context.setStrokeStyle(CHART_COLORS[scoreIndex]);
        context.setLineWidth(2.5);
        context.moveTo(previousPoint.x, previousPoint.y);
        context.lineTo(x, y);
        context.stroke();
      }
      context.beginPath();
      context.setFillStyle(CHART_COLORS[scoreIndex]);
      context.arc(x, y, rows.length > 24 ? 2.4 : 3.5, 0, Math.PI * 2);
      context.fill();
      previousPoint = { x, y };
    });
  });
  if (!hasValidTrendScore(rows) && !rows.some((row) => row.scores.some((score) => score.absent))) {
    context.setFillStyle(COLORS.textSecondary);
    context.setFontSize(17);
    context.setTextAlign("center");
    context.fillText("暂无有效评分，继续记录后形成长期趋势。", left + width / 2, top + 214);
  }
  const dateY = top + 5 * (laneHeight + laneGap) + 6;
  rows.forEach((row, index) => {
    if (!labelIndexes.has(index)) return;
    const x = getTrendPointX(index, rows.length, left, width);
    context.setFillStyle(COLORS.textSecondary);
    context.setFontSize(13);
    context.setTextAlign(index === 0 ? "left" : (index === rows.length - 1 ? "right" : "center"));
    context.fillText(row.dateText, x, dateY);
    if (row.scores.some((score) => score.absent)) context.fillText("缺勤", x, dateY + 18);
  });
  context.setTextAlign("left");
};

const drawImageAbilityPortrait = (context, latestScores, { titleY = 1172 } = {}) => {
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
      return { score, angle };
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
      context.lineTo(centerX + Math.cos(point.angle) * radius, centerY + Math.sin(point.angle) * radius);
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
    context.beginPath();
    context.setStrokeStyle(COLORS.brandPrimary);
    context.setFillStyle("rgba(37, 141, 168, 0.16)");
    context.setLineWidth(3);
    axes.forEach((point, index) => {
      const x = centerX + Math.cos(point.angle) * radius * point.score.value / 100;
      const y = centerY + Math.sin(point.angle) * radius * point.score.value / 100;
      if (index) context.lineTo(x, y);
      else context.moveTo(x, y);
    });
    context.closePath();
    context.fill();
    context.stroke();
  }
  latestScores.forEach((score, index) => {
    const y = titleY + 50 + index * 38;
    context.setTextAlign("left");
    context.setFillStyle(CHART_COLORS[index]);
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

const buildRecordCards = (records, danceClasses, classReports, teacherId) => {
  const histories = new Map();
  (Array.isArray(records) ? records : []).forEach((record) => {
    const key = getHistoryIdentity(record, "class");
    if (!key) return;
    histories.set(key, [...(histories.get(key) || []), record]);
  });
  return (Array.isArray(records) ? records : [])
    .slice()
    .sort((left, right) => getRecordTimeValue(right) - getRecordTimeValue(left))
    .map((record) => {
      const studentId = getStudentId(record);
      const studentName = record?.student?.name || "学生";
      const identity = getHistoryIdentity(record, "class");
      const classId = getClassId(record);
      const danceClass = (Array.isArray(danceClasses) ? danceClasses : []).find((item) => (
        String(item?._id || item?.id || "") === classId
      ));
      const recordDate = getRecordDate(record);
      const lessonDate = toDateKey(recordDate);
      const startTime = toTimeKey(recordDate);
      const persistedContext = getPersistedLessonContext(record, classReports);
      const contextVerified = Boolean(persistedContext
        && persistedContext.classId === classId
        && persistedContext.lessonDate === lessonDate
        && persistedContext.startTime === startTime);
      const endTime = contextVerified
        ? persistedContext.endTime
        : findLessonEndTime(danceClass, lessonDate, startTime);
      const historyRecords = (histories.get(identity) || [record])
        .slice()
        .sort((left, right) => getRecordTimeValue(left) - getRecordTimeValue(right));
      const trendRows = buildTrendRows(historyRecords, "class", formatTrendDate);
      return {
        id: String(record?.id || record?._id || identity),
        recordType: "class",
        studentId,
        classId,
        studentName,
        initial: studentName.slice(0, 1),
        className: record?.className || "未标注班级",
        cardStyle: getStudentCardStyle(teacherId, identity),
        dateText: formatRecordDate(record),
        lessonDate,
        startTime,
        endTime,
        lessonTimeText: endTime ? `${startTime}-${endTime}` : (startTime || "时间待确认"),
        canReopenLesson: contextVerified,
        contextSourceText: contextVerified
          ? "后端课次记录已确认"
          : "仅按当前固定课表推算，不能恢复原课次",
        summary: getSummary(record),
        nextLessonHint: getNextLessonHint(record),
        attendanceText: ATTENDANCE_LABELS[record?.attendanceStatus || record?.attendance?.status] || "未记录",
        isAbsent: (record?.attendanceStatus || record?.attendance?.status) === "absent",
        absenceNote: (record?.attendanceStatus || record?.attendance?.status) === "absent"
          ? "本节课缺勤，未产生五维课堂评分。"
          : "",
        makeupStatus: record?.makeup?.status || "none",
        composition: buildLessonComposition(record?.inheritedLessonContent || {}),
        scoreRows: buildCurrentScoreRows(record, "class"),
        observation: record?.teacherObservationText || record?.teacherComment || "未填写课后观察",
        visibleChange: record?.growthFeedback?.observedChange || "",
        currentBlocker: record?.internalAdviceCard?.currentBlocker || "",
        nextLessonFocus: record?.internalAdviceCard?.nextLessonFocus || getNextLessonHint(record),
        parentSupportSuggestion: record?.internalAdviceCard?.parentSupportSuggestion
          || record?.growthFeedback?.parentSupport
          || "",
        parentWechatCopy: record?.parentWechatCopy || record?.growthFeedback?.parentMessage || "",
        inheritedSourceText: record?.inheritedLessonContent?.source === "classLessonRecord"
          ? "来自本节课班级共性记录"
          : "历史记录，班级来源待确认",
        inheritedSummary: [
          ...(record?.inheritedLessonContent?.danceTypes || []),
          ...(record?.inheritedLessonContent?.actions || []).map((action) => action?.name),
          record?.inheritedLessonContent?.trainingFocus
        ].filter(Boolean).join("、"),
        actionAssessments: Array.isArray(record?.actionAssessments) ? record.actionAssessments : [],
        trendRows,
        trendHasValidScore: hasValidTrendScore(trendRows),
        analysis: buildRecordScopedAnalysis(historyRecords, record, "class")
      };
    });
};

const buildPrivateRecordCards = (reports, teacherId) => {
  const durableReports = (Array.isArray(reports) ? reports : []).filter((report) => (
    ["ready", "review_pending", "approved"].includes(normalizePrivateMemory(report).status)
  ));
  const histories = new Map();
  durableReports.forEach((report) => {
    const identity = getHistoryIdentity(report, "private");
    if (identity) histories.set(identity, [...(histories.get(identity) || []), report]);
  });
  return durableReports
    .slice()
    .sort((left, right) => getRecordTimeValue(right) - getRecordTimeValue(left))
    .map((report) => {
      const studentId = getEntityId(report?.student);
      const studentName = report?.studentName || "学生";
      const identity = getHistoryIdentity(report, "private");
      const scheduleId = getEntityId(report?.schedule);
      const lessonTimeText = report?.lessonTime || [report?.schedule?.startTime, report?.schedule?.endTime].filter(Boolean).join("-") || "时间待确认";
      const memory = normalizePrivateMemory(report);
      const historyRecords = (histories.get(identity) || [report])
        .slice()
        .sort((left, right) => getRecordTimeValue(left) - getRecordTimeValue(right));
      const trendRows = buildTrendRows(historyRecords, "private", formatTrendDate);
      return {
        id: `private-${getEntityId(report) || `${identity}-${report?.lessonDate || "record"}`}`,
        recordType: "private",
        privateLesson: true,
        scheduleId,
        studentId,
        classId: getEntityId(report?.danceClass),
        studentName,
        initial: studentName.slice(0, 1),
        className: report?.className || "单学员课程",
        cardStyle: getStudentCardStyle(teacherId, identity),
        dateText: report?.lessonDate ? `${Number(report.lessonDate.slice(5, 7))}月${Number(report.lessonDate.slice(8, 10))}日` : formatRecordDate(report),
        lessonDate: report?.lessonDate || "",
        startTime: String(lessonTimeText).slice(0, 5),
        endTime: String(lessonTimeText).slice(6, 11),
        lessonTimeText,
        canReopenLesson: Boolean(scheduleId),
        contextSourceText: scheduleId ? "本人私教排课已确认" : "私教排课来源待确认",
        summary: memory.teacherObservation || memory.trainingContent || "已保存本节私教成长记录。",
        nextLessonHint: memory.nextLessonFocus,
        attendanceText: "私教到课记录",
        scoreRows: buildCurrentScoreRows(report, "private"),
        observation: memory.teacherObservation || "未填写私教观察",
        visibleChange: memory.visibleChange,
        currentBlocker: memory.currentBlocker,
        nextLessonFocus: memory.nextLessonFocus,
        parentSupportSuggestion: memory.parentSupportSuggestion,
        parentWechatCopy: memory.parentCopy,
        inheritedSourceText: "本节私教课堂记录",
        inheritedSummary: memory.trainingContent,
        actionAssessments: Array.isArray(report?.actionAssessments) ? report.actionAssessments : [],
        trendRows,
        trendHasValidScore: hasValidTrendScore(trendRows),
        analysis: buildRecordScopedAnalysis(historyRecords, report, "private")
      };
    });
};

Page({
  data: {
    loading: true,
    error: "",
    errorCode: "",
    search: "",
    recordCards: [],
    visibleCards: [],
    expandedRecordId: "",
    growthImagePath: "",
    growthImageStudent: "",
    imageNotice: "",
    generatingImage: false,
    contextNotice: "",
    guidanceText: ""
  },

  onLoad() {
    wx.setNavigationBarTitle({ title: "成长" });
  },

  onShow() {
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._destroyed = false;
    this._pageVisible = true;
    this._navigationLocked = false;
    this.loadGrowthRecords();
  },

  onHide() {
    this._pageVisible = false;
    this._growthLoadGeneration = (this._growthLoadGeneration || 0) + 1;
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._lateHideRecoveryTimer = setTimeout(() => {
      const pages = typeof getCurrentPages === "function" ? getCurrentPages() : [];
      const currentPage = pages[pages.length - 1];
      if (this._destroyed || this._pageVisible || currentPage?.route !== "pages/growth/index") return;
      this._pageVisible = true;
      this._navigationLocked = false;
      this.loadGrowthRecords();
    }, 120);
  },

  onUnload() {
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._destroyed = true;
    this._pageVisible = false;
    this._growthLoadGeneration = (this._growthLoadGeneration || 0) + 1;
    this._growthReloadAfterPending = false;
  },

  async loadGrowthRecords() {
    if (this._growthLoadPromise) {
      if (this._growthActiveGeneration !== this._growthLoadGeneration) {
        this._growthReloadAfterPending = true;
      }
      return this._growthLoadPromise;
    }
    const generation = (this._growthLoadGeneration || 0) + 1;
    this._growthLoadGeneration = generation;
    this._growthActiveGeneration = generation;
    this._growthReloadAfterPending = false;
    this.setData({ loading: true, error: "", errorCode: "" });
    const load = (async () => {
      try {
      const session = getTeacherSession();
      const teacherId = String(session?.teacher?.id || "");
      const [records, classResponse] = await Promise.all([
        loadTeacherProgressHistory(),
        teacherRequest({ path: ({ teacher }) => `/Teacher/DanceClasses/${encodeURIComponent(teacher.id)}` })
      ]);
      const danceClasses = Array.isArray(classResponse.data) ? classResponse.data : [];
      const reportDates = [...new Set(records
        .filter((record) => getEntityId(record?.classLessonRecordId))
        .map((record) => toDateKey(getRecordDate(record)))
        .filter(Boolean))];
      const reportResponses = await Promise.all(reportDates.map((reportDate) => teacherRequest({
        path: ({ teacher }) => `/Teacher/ClassSessionReports/${encodeURIComponent(teacher.id)}?reportDate=${encodeURIComponent(reportDate)}`
      })));
      const classReports = reportResponses.flatMap((response) => (
        Array.isArray(response.data?.data) ? response.data.data : []
      ));
      const recordCards = buildRecordCards(records, danceClasses, classReports, teacherId)
        .sort((left, right) => `${right.lessonDate} ${right.startTime}`.localeCompare(`${left.lessonDate} ${left.startTime}`));
      if (this._destroyed || !this._pageVisible || generation !== this._growthLoadGeneration) return;
      this.setData({
        loading: false,
        recordCards,
        guidanceText: buildTeacherGuidance({ page: "growth", count: recordCards.length })
      }, () => this.applySearch());
      } catch (error) {
      if (this._destroyed || !this._pageVisible || generation !== this._growthLoadGeneration) return;
      const errorCode = error?.code || ERROR_CODES.SERVER_ERROR;
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前老师无权读取成长记录。",
        [ERROR_CODES.NETWORK_ERROR]: "成长记录暂时无法读取，请检查网络后重试。"
      }[errorCode] || "成长记录暂时无法同步，请稍后重试。";
      this.setData({ loading: false, recordCards: [], visibleCards: [], error: message, errorCode, guidanceText: "" });
      }
    })();
    const pending = load.finally(() => {
      if (this._growthLoadPromise !== pending) return;
      const shouldReload = this._growthReloadAfterPending && this._pageVisible && !this._destroyed;
      this._growthLoadPromise = null;
      this._growthActiveGeneration = 0;
      this._growthReloadAfterPending = false;
      if (shouldReload) this.loadGrowthRecords();
    });
    this._growthLoadPromise = pending;
    return this._growthLoadPromise;
  },

  onSearchInput(event) {
    this.setData({ search: event.detail.value }, () => this.applySearch());
  },

  applySearch() {
    const keyword = this.data.search.trim().toLowerCase();
    const visibleCards = keyword
      ? this.data.recordCards.filter((card) => (
        `${card.studentName} ${card.className}`.toLowerCase().includes(keyword)
      ))
      : this.data.recordCards;
    const expandedRecordId = visibleCards.some((card) => card.id === this.data.expandedRecordId)
      ? this.data.expandedRecordId
      : "";
    this.setData({ visibleCards, expandedRecordId });
  },

  toggleRecordDetail(event) {
    const recordId = String(event.currentTarget.dataset.recordId || "");
    if (!recordId || !this.data.visibleCards.some((card) => card.id === recordId)) return;
    const opening = this.data.expandedRecordId !== recordId;
    this.setData({
      expandedRecordId: opening ? recordId : ""
    }, () => {
      if (opening) this.drawExpandedCharts(this.data.recordCards.find((card) => card.id === recordId));
    });
  },

  drawExpandedCharts(card) {
    if (!card) return;
    this.drawTrendChart(card);
    this.drawRadarChart(card);
  },

  drawTrendChart(card) {
    const context = wx.createCanvasContext("growthTrendCanvas", this);
    const width = 300;
    const height = 190;
    const left = 32;
    const top = 14;
    const chartWidth = 252;
    const chartHeight = 132;
    context.clearRect(0, 0, width, height);
    [0, 50, 100].forEach((value) => {
      const y = top + chartHeight - value * chartHeight / 100;
      context.beginPath();
      context.setStrokeStyle(COLORS.border);
      context.setLineWidth(1);
      context.moveTo(left, y);
      context.lineTo(left + chartWidth, y);
      context.stroke();
      context.setFillStyle(COLORS.textMuted || COLORS.textSecondary);
      context.setFontSize(10);
      context.fillText(String(value), 4, y + 3);
    });
    const rows = card.trendRows || [];
    SCORE_DIMENSIONS.forEach(({ field }, scoreIndex) => {
      let previousPoint = null;
      rows.forEach((row, rowIndex) => {
        const score = row.scores.find((item) => item.field === field);
        if (score?.absent) {
          const x = rows.length <= 1 ? left + chartWidth / 2 : left + rowIndex * chartWidth / (rows.length - 1);
          const y = top + chartHeight;
          context.beginPath(); context.setStrokeStyle(COLORS.textSecondary); context.setLineWidth(2);
          context.arc(x, y, 5, 0, Math.PI * 2); context.stroke();
          previousPoint = null;
          return;
        }
        if (score?.value === null || score?.value === undefined) {
          previousPoint = null;
          return;
        }
        const x = rows.length <= 1 ? left + chartWidth / 2 : left + rowIndex * chartWidth / (rows.length - 1);
        const y = top + chartHeight - score.value * chartHeight / 100;
        if (previousPoint) {
          context.beginPath();
          context.setStrokeStyle(CHART_COLORS[scoreIndex]);
          context.setLineWidth(2);
          context.moveTo(previousPoint.x, previousPoint.y);
          context.lineTo(x, y);
          context.stroke();
        }
        context.beginPath();
        context.setFillStyle(CHART_COLORS[scoreIndex]);
        context.arc(x, y, 3, 0, Math.PI * 2);
        context.fill();
        previousPoint = { x, y };
      });
    });
    rows.forEach((row, index) => {
      const x = rows.length <= 1 ? left + chartWidth / 2 : left + index * chartWidth / (rows.length - 1);
      context.setFillStyle(COLORS.textSecondary);
      context.setFontSize(9);
      context.setTextAlign("center");
      context.fillText(row.dateText, x, 170);
      if (row.scores.some((score) => score.absent)) {
        context.setFillStyle(COLORS.textSecondary); context.setFontSize(9); context.fillText("缺勤", x, 157);
      }
    });
    context.setTextAlign("left");
    context.draw();
  },

  drawRadarChart(card) {
    const context = wx.createCanvasContext("growthRadarCanvas", this);
    const width = 300;
    const height = 230;
    context.clearRect(0, 0, width, height);
    const scores = (card.analysis?.latestScores || []).filter((item) => item.value !== null);
    if (scores.length < 3) {
      context.setFillStyle(COLORS.textSecondary);
      context.setFontSize(14);
      context.setTextAlign("center");
      context.fillText("本节有效维度少于 3 项，暂不绘制五维图", width / 2, height / 2);
      context.setTextAlign("left");
      context.draw();
      return;
    }
    const centerX = width / 2;
    const centerY = 112;
    const radius = 76;
    const pointsFor = (scale) => scores.map((item, index) => {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / scores.length;
      return {
        x: centerX + Math.cos(angle) * radius * scale,
        y: centerY + Math.sin(angle) * radius * scale,
        angle,
        item
      };
    });
    [0.5, 1].forEach((scale) => {
      const points = pointsFor(scale);
      context.beginPath();
      context.setStrokeStyle(COLORS.border);
      context.setLineWidth(1);
      points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
      context.closePath();
      context.stroke();
    });
    const axes = pointsFor(1);
    axes.forEach((point) => {
      context.beginPath();
      context.setStrokeStyle(COLORS.border);
      context.moveTo(centerX, centerY);
      context.lineTo(point.x, point.y);
      context.stroke();
      const labelX = centerX + Math.cos(point.angle) * (radius + 23);
      const labelY = centerY + Math.sin(point.angle) * (radius + 20);
      context.setFillStyle(COLORS.textSecondary);
      context.setFontSize(11);
      context.setTextAlign("center");
      context.fillText(`${point.item.label} ${point.item.value}`, labelX, labelY + 4);
    });
    const valuePoints = scores.map((item, index) => {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / scores.length;
      return {
        x: centerX + Math.cos(angle) * radius * item.value / 100,
        y: centerY + Math.sin(angle) * radius * item.value / 100
      };
    });
    context.beginPath();
    context.setStrokeStyle(COLORS.brandPrimary);
    context.setFillStyle("rgba(41, 146, 181, 0.16)");
    context.setLineWidth(2);
    valuePoints.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.closePath();
    context.fill();
    context.stroke();
    valuePoints.forEach((point) => {
      context.beginPath();
      context.setFillStyle(COLORS.brandPrimary);
      context.arc(point.x, point.y, 3, 0, Math.PI * 2);
      context.fill();
    });
    context.setTextAlign("left");
    context.draw();
  },

  reopenLesson(event) {
    const recordId = String(event.currentTarget.dataset.recordId || "");
    const card = this.data.recordCards.find((item) => item.id === recordId);
    if (!card?.canReopenLesson || !card?.studentId || !card?.classId || !card?.lessonDate || !card?.startTime || !card?.endTime) {
      this.setData({ contextNotice: "该历史记录缺少后端确认的完整课次，不能恢复课程入口。" });
      return;
    }
    const context = saveLessonContext({
      classId: card.classId,
      className: card.className,
      lessonDate: card.lessonDate,
      startTime: card.startTime,
      endTime: card.endTime
    });
    const query = ["classId", "lessonDate", "startTime", "endTime"]
      .map((key) => `${key}=${encodeURIComponent(context[key])}`)
      .join("&");
    navigateOnce(this, "navigateTo", `/pages/class-detail/index?${query}`);
  },

  generateGrowthImage(event) {
    if (this.data.generatingImage) return;
    const recordId = String(event.currentTarget.dataset.recordId || "");
    const card = this.data.recordCards.find((item) => item.id === recordId);
    if (!card) return;
    this.setData({ generatingImage: true, imageNotice: "" });
    const context = wx.createCanvasContext("growthCanvas", this);
    context.setFillStyle(COLORS.background); context.fillRect(0, 0, 690, 1460);
    context.setFillStyle(COLORS.surface); context.fillRect(30, 30, 630, 1400);
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(38); context.fillText(card.studentName, 60, 92);
    context.setFillStyle(COLORS.textSecondary); context.setFontSize(20);
    context.fillText(card.className, 60, 136);
    context.fillText(`${card.dateText} ${card.lessonTimeText || ""}`, 60, 174);
    context.fillText(`出勤：${card.attendanceText || "未记录"} · 服务端课次已确认`, 60, 212);
    if (card.isAbsent) context.fillText("本节课缺勤，未产生五维课堂评分。", 60, 238);

    const composition = card.composition || { total: 0, items: [] };
    context.setFillStyle(COLORS.brandPrimarySoft); context.fillRect(60, 250, 570, 250);
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(24);
    context.fillText("课堂构成", 82, COMPOSITION_IMAGE_LAYOUT.titleY);
    context.setFillStyle(COLORS.textSecondary); context.setFontSize(16);
    context.fillText("按训练项目计数，不表示课时比例。", 82, COMPOSITION_IMAGE_LAYOUT.descriptionY);
    drawCompositionRing(context, composition, {
      centerX: 205,
      centerY: COMPOSITION_IMAGE_LAYOUT.ringCenterY,
      radius: COMPOSITION_IMAGE_LAYOUT.ringRadius,
      strokeWidth: COMPOSITION_IMAGE_LAYOUT.ringStrokeWidth
    });
    if (composition.total) {
      composition.items.forEach((part, index) => {
        const y = 365 + index * 42;
        context.setTextAlign("left");
        context.setFillStyle(CHART_COLORS[index]); context.fillRect(380, y - 10, 12, 12);
        context.setFillStyle(COLORS.textSecondary); context.setFontSize(17); context.fillText(part.label, 410, y);
        context.setFillStyle(COLORS.textPrimary); context.setTextAlign("right"); context.fillText(`${part.value} 项`, 590, y);
      });
    }
    context.setTextAlign("left");
    context.beginPath(); context.setStrokeStyle(COLORS.border); context.setLineWidth(1);
    context.moveTo(60, 530); context.lineTo(630, 530); context.stroke();
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(22); context.fillText("长期五维成长趋势", 60, 570);
    context.setFillStyle(COLORS.textSecondary); context.setFontSize(15);
    context.fillText(`共 ${(card.trendRows || []).length} 节已回读记录 · 五维分轨展示`, 60, 598);
    drawLongTermImageTrend(context, card.trendRows || [], { top: 620 });

    context.beginPath(); context.setStrokeStyle(COLORS.border);
    context.moveTo(60, 990); context.lineTo(630, 990); context.stroke();
    drawImageAbilityPortrait(context, card.analysis?.latestScores || [], { titleY: 1030 });

    context.beginPath(); context.setStrokeStyle(COLORS.border);
    context.moveTo(60, 1280); context.lineTo(630, 1280); context.stroke();
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(22); context.fillText("家长配合建议", 60, 1320);
    context.setFillStyle(COLORS.textSecondary); context.setFontSize(18);
    drawWrappedImageText(context, card.parentSupportSuggestion, 60, 1358, 32, 2, 30);

    context.draw(false, () => wx.canvasToTempFilePath({
      canvasId: "growthCanvas", width: 690, height: 1460, destWidth: 1380, destHeight: 2920,
      success: ({ tempFilePath }) => {
        if (!this._destroyed && this._pageVisible) {
          this.setData({ generatingImage: false, growthImagePath: tempFilePath, growthImageStudent: card.studentName });
        }
      },
      fail: () => {
        if (!this._destroyed && this._pageVisible) {
          this.setData({ generatingImage: false, imageNotice: "成长图片生成失败，请稍后重试。" });
        }
      }
    }, this));
  },

  closeGrowthImage() { this.setData({ growthImagePath: "", growthImageStudent: "", imageNotice: "" }); },
  saveGrowthImage() {
    if (!this.data.growthImagePath) return;
    wx.saveImageToPhotosAlbum({ filePath: this.data.growthImagePath,
      success: () => {
        if (!this._destroyed && this._pageVisible) this.setData({ imageNotice: "成长图片已保存到相册。" });
      },
      fail: () => {
        if (!this._destroyed && this._pageVisible) this.setData({ imageNotice: "保存失败，请允许相册权限或使用截图。" });
      } });
  },

  retryLoad() {
    this.loadGrowthRecords();
  },

  goClasses() {
    navigateOnce(this, "switchTab", "/pages/classes/index");
  },

  goTeacherHome() {
    navigateOnce(this, "switchTab", "/pages/webview/index");
  }
});
