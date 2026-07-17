const {
  ERROR_CODES,
  getTeacherSession,
  saveLessonContext,
  teacherRequest
} = require("../../utils/teacher-request");
const { getCardPalette, getCardStyle } = require("../../utils/card-preferences");
const { COLORS, OBJECT_COLOR_PRESETS } = require("../../utils/orpheus-ui");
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
    ? `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`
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
  record?.growthFeedback?.observedChange ||
  record?.teacherObservationText ||
  record?.teacherComment ||
  record?.internalAdviceCard?.lessonObservation ||
  "已保存本节课成长记录。"
);

const getNextLessonHint = (record) => (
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
  return {
    field,
    label,
    value,
    displayValue: value === null ? "—" : String(value),
    legendStyle: `background:${CHART_COLORS[index]}`
  };
});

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
      const [recordResponse, classResponse, privateResponse] = await Promise.all([
        teacherRequest({ path: "/Teacher/StudentProgress?page=1&limit=200" }),
        teacherRequest({ path: ({ teacher }) => `/Teacher/DanceClasses/${encodeURIComponent(teacher.id)}` }),
        teacherRequest({ path: ({ teacher }) => `/Teacher/PrivateLessonReports/${encodeURIComponent(teacher.id)}` })
      ]);
      const records = Array.isArray(recordResponse.data?.records) ? recordResponse.data.records : [];
      const privateReports = Array.isArray(privateResponse.data?.data) ? privateResponse.data.data : [];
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
      const recordCards = [
        ...buildRecordCards(records, danceClasses, classReports, teacherId),
        ...buildPrivateRecordCards(privateReports, teacherId)
      ].sort((left, right) => `${right.lessonDate} ${right.startTime}`.localeCompare(`${left.lessonDate} ${left.startTime}`));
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
    if (card?.privateLesson && card.scheduleId) {
      navigateOnce(this, "navigateTo", `/pages/private-lessons/index?scheduleId=${encodeURIComponent(card.scheduleId)}`);
      return;
    }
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
    context.setFillStyle(COLORS.background); context.fillRect(0, 0, 690, 1200);
    context.setFillStyle(COLORS.surface); context.fillRect(30, 30, 630, 1140);
    context.setFillStyle(COLORS.brandPrimary); context.setFontSize(22); context.fillText("学生成长记录", 60, 85);
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(34); context.fillText(card.studentName, 60, 140);
    context.setFillStyle(COLORS.textSecondary); context.setFontSize(20); context.fillText(`${card.className} · ${card.dateText}`, 60, 178);
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(22); context.fillText("本节五维", 60, 230);
    card.scoreRows.forEach((score, index) => {
      const x = 60 + (index % 3) * 190; const y = 280 + Math.floor(index / 3) * 90;
      context.setFillStyle(COLORS.brandSoft); context.fillRect(x, y - 34, 160, 64);
      context.setFillStyle(COLORS.textSecondary); context.setFontSize(16); context.fillText(score.label, x + 12, y - 8);
      context.setFillStyle(COLORS.brandPrimary); context.setFontSize(24); context.fillText(score.displayValue, x + 105, y);
    });
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(22); context.fillText("老师观察", 60, 430);
    context.setFillStyle(COLORS.textSecondary); context.setFontSize(18);
    const text = String(card.observation || "").slice(0, 90);
    for (let i = 0; i < text.length; i += 25) context.fillText(text.slice(i, i + 25), 60, 470 + (i / 25) * 32);
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(22); context.fillText("下节课规则提示", 60, 600);
    context.setFillStyle(COLORS.textSecondary); context.setFontSize(17);
    const suggestionText = String(card.analysis?.suggestion || "").slice(0, 100);
    for (let i = 0; i < suggestionText.length; i += 28) context.fillText(suggestionText.slice(i, i + 28), 60, 638 + (i / 28) * 30);
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(22); context.fillText("最近五次记录五维趋势", 60, 750);
    card.scoreRows.forEach((score, index) => {
      context.setFillStyle(CHART_COLORS[index]); context.fillRect(60 + index * 112, 770, 12, 12);
      context.setFillStyle(COLORS.textSecondary); context.setFontSize(14); context.fillText(score.label, 78 + index * 112, 782);
    });
    const chartLeft = 90; const chartTop = 810; const chartWidth = 500; const chartHeight = 105;
    context.setStrokeStyle(COLORS.border); context.strokeRect(chartLeft, chartTop, chartWidth, chartHeight);
    card.trendRows.forEach((row, index) => {
      const x = card.trendRows.length === 1 ? chartLeft + chartWidth / 2 : chartLeft + index * chartWidth / (card.trendRows.length - 1);
      context.setFillStyle(COLORS.textSecondary); context.setFontSize(13); context.fillText(row.dateText, x - 24, 940);
    });
    SCORE_FIELDS.forEach(([field], scoreIndex) => {
      let previousPoint = null;
      card.trendRows.forEach((row, rowIndex) => {
        const score = row.scores.find((item) => item.field === field);
        if (score?.value === null || score?.value === undefined) {
          previousPoint = null;
          return;
        }
        const x = card.trendRows.length === 1 ? chartLeft + chartWidth / 2 : chartLeft + rowIndex * chartWidth / (card.trendRows.length - 1);
        const y = chartTop + chartHeight - score.value * chartHeight / 100;
        if (previousPoint) {
          context.beginPath(); context.setStrokeStyle(CHART_COLORS[scoreIndex]); context.setLineWidth(3);
          context.moveTo(previousPoint.x, previousPoint.y); context.lineTo(x, y); context.stroke();
        }
        context.beginPath(); context.setFillStyle(CHART_COLORS[scoreIndex]); context.arc(x, y, 4, 0, Math.PI * 2); context.fill();
        previousPoint = { x, y };
      });
    });
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(22); context.fillText("本节有效维度图", 60, 990);
    const radarScores = (card.analysis?.latestScores || []).filter((item) => item.value !== null);
    if (radarScores.length < 3) {
      context.setFillStyle(COLORS.textSecondary); context.setFontSize(18);
      context.fillText("有效维度少于 3 项，暂不绘制，避免误导。", 150, 1090);
    } else {
      const centerX = 345; const centerY = 1080; const radius = 70;
      const axes = radarScores.map((score, index) => {
        const angle = -Math.PI / 2 + index * Math.PI * 2 / radarScores.length;
        return { score, angle, x: centerX + Math.cos(angle) * radius, y: centerY + Math.sin(angle) * radius };
      });
      context.beginPath(); context.setStrokeStyle(COLORS.border); context.setLineWidth(1);
      axes.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
      context.closePath(); context.stroke();
      axes.forEach((point) => {
        context.beginPath(); context.moveTo(centerX, centerY); context.lineTo(point.x, point.y); context.stroke();
        context.setFillStyle(COLORS.textSecondary); context.setFontSize(13); context.setTextAlign("center");
        context.fillText(`${point.score.label} ${point.score.value}`, centerX + Math.cos(point.angle) * 96, centerY + Math.sin(point.angle) * 92 + 4);
      });
      const valuePoints = axes.map((point) => ({
        x: centerX + Math.cos(point.angle) * radius * point.score.value / 100,
        y: centerY + Math.sin(point.angle) * radius * point.score.value / 100
      }));
      context.beginPath(); context.setStrokeStyle(COLORS.brandPrimary); context.setFillStyle("rgba(41, 146, 181, 0.16)"); context.setLineWidth(2);
      valuePoints.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
      context.closePath(); context.fill(); context.stroke(); context.setTextAlign("left");
    }
    context.draw(false, () => wx.canvasToTempFilePath({
      canvasId: "growthCanvas", width: 690, height: 1200, destWidth: 1380, destHeight: 2400,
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
