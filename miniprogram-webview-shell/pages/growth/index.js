const {
  ERROR_CODES,
  getTeacherSession,
  saveLessonContext,
  teacherRequest
} = require("../../utils/teacher-request");
const { getCardPalette, getCardStyle } = require("../../utils/card-preferences");
const { COLORS, OBJECT_COLOR_PRESETS } = require("../../utils/orpheus-ui");

const WEEKDAY_LABELS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const getStudentCardStyle = (teacherId, identity) => getCardStyle(getCardPalette({
  teacherId,
  type: "student",
  entityId: identity
}));

const getRecordTimeValue = (record) => {
  const raw = record?.date || record?.courseTime || record?.lessonDate || record?.updatedAt || record?.createdAt;
  const value = raw ? new Date(raw).getTime() : 0;
  return Number.isNaN(value) ? 0 : value;
};

const getRecordDate = (record) => {
  const value = getRecordTimeValue(record);
  return value ? new Date(value) : null;
};

const formatRecordDate = (record) => {
  const date = getRecordDate(record);
  return date ? `${date.getMonth() + 1}月${date.getDate()}日` : "时间待确认";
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

const SCORE_FIELDS = [
  ["physical", "体能"],
  ["flexibility", "软开"],
  ["coordination", "协调"],
  ["technique", "动作"],
  ["performance", "表现力"]
];

const buildRecordCards = (records, danceClasses, classReports, teacherId) => {
  const histories = new Map();
  (Array.isArray(records) ? records : []).forEach((record) => {
    const key = getStudentId(record) || record?.student?.name || "";
    if (!key) return;
    histories.set(key, [...(histories.get(key) || []), record]);
  });
  return (Array.isArray(records) ? records : [])
    .slice()
    .sort((left, right) => getRecordTimeValue(right) - getRecordTimeValue(left))
    .map((record) => {
      const studentId = getStudentId(record);
      const studentName = record?.student?.name || "学生";
      const identity = studentId || studentName;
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
      return {
        id: String(record?.id || record?._id || identity),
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
        scoreRows: SCORE_FIELDS.map(([field, label]) => ({
          field,
          label,
          value: record?.scores?.[field] ?? "未评分"
        })),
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
        trendRows: (histories.get(identity) || [])
          .slice()
          .sort((left, right) => getRecordTimeValue(left) - getRecordTimeValue(right))
          .slice(-5)
          .map((history) => ({
            id: String(history?.id || history?._id || getRecordTimeValue(history)),
            dateText: formatRecordDate(history),
            scores: SCORE_FIELDS.map(([field, label]) => ({
              field,
              label,
              value: Number(history?.scores?.[field] || 0)
            }))
          }))
      };
    });
};

const buildPrivateRecordCards = (reports, teacherId) => {
  const histories = new Map();
  (Array.isArray(reports) ? reports : []).forEach((report) => {
    const identity = getEntityId(report?.student) || report?.studentName || "";
    if (identity) histories.set(identity, [...(histories.get(identity) || []), report]);
  });
  return (Array.isArray(reports) ? reports : [])
    .slice()
    .sort((left, right) => getRecordTimeValue(right) - getRecordTimeValue(left))
    .map((report) => {
      const studentId = getEntityId(report?.student);
      const studentName = report?.studentName || "学生";
      const identity = studentId || studentName;
      const scheduleId = getEntityId(report?.schedule);
      const lessonTimeText = report?.lessonTime || [report?.schedule?.startTime, report?.schedule?.endTime].filter(Boolean).join("-") || "时间待确认";
      const lessonContent = report?.lessonContent || {};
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
        summary: report?.professionalObservation || report?.parentSummary || "已保存本节私教成长记录。",
        nextLessonHint: report?.nextGoal || "",
        attendanceText: "私教到课记录",
        scoreRows: SCORE_FIELDS.map(([field, label]) => ({ field, label, value: report?.scores?.[field] ?? "未评分" })),
        observation: report?.professionalObservation || "未填写私教观察",
        visibleChange: report?.parentSummary || "",
        currentBlocker: "",
        nextLessonFocus: report?.nextGoal || "",
        parentSupportSuggestion: "",
        parentWechatCopy: report?.parentSummary || "",
        inheritedSourceText: "本节私教课堂记录",
        inheritedSummary: [
          ...(lessonContent.danceTypes || []),
          ...(lessonContent.actions || []).map((action) => action?.name),
          ...(lessonContent.fitnessItems || []),
          lessonContent.trainingFocus
        ].filter(Boolean).join("、"),
        trendRows: (histories.get(identity) || [])
          .slice()
          .sort((left, right) => getRecordTimeValue(left) - getRecordTimeValue(right))
          .slice(-5)
          .map((history) => ({
            id: `private-trend-${getEntityId(history) || getRecordTimeValue(history)}`,
            dateText: history?.lessonDate ? `${Number(history.lessonDate.slice(5, 7))}月${Number(history.lessonDate.slice(8, 10))}日` : formatRecordDate(history),
            scores: SCORE_FIELDS.map(([field, label]) => ({ field, label, value: Number(history?.scores?.[field] || 0) }))
          }))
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
    contextNotice: ""
  },

  onLoad() {
    wx.setNavigationBarTitle({ title: "成长" });
  },

  onShow() {
    this.loadGrowthRecords();
  },

  async loadGrowthRecords() {
    this.setData({ loading: true, error: "", errorCode: "" });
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
      this.setData({ loading: false, recordCards }, () => this.applySearch());
    } catch (error) {
      const errorCode = error?.code || ERROR_CODES.SERVER_ERROR;
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前老师无权读取成长记录。",
        [ERROR_CODES.NETWORK_ERROR]: "成长记录暂时无法读取，请检查网络后重试。"
      }[errorCode] || "成长记录暂时无法同步，请稍后重试。";
      this.setData({ loading: false, recordCards: [], visibleCards: [], error: message, errorCode });
    }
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
    this.setData({
      expandedRecordId: this.data.expandedRecordId === recordId ? "" : recordId
    });
  },

  reopenLesson(event) {
    const recordId = String(event.currentTarget.dataset.recordId || "");
    const card = this.data.recordCards.find((item) => item.id === recordId);
    if (card?.privateLesson && card.scheduleId) {
      wx.navigateTo({ url: `/pages/private-lessons/index?scheduleId=${encodeURIComponent(card.scheduleId)}` });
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
    wx.navigateTo({ url: `/pages/class-detail/index?${query}` });
  },

  generateGrowthImage(event) {
    if (this.data.generatingImage) return;
    const recordId = String(event.currentTarget.dataset.recordId || "");
    const card = this.data.recordCards.find((item) => item.id === recordId);
    if (!card) return;
    this.setData({ generatingImage: true, imageNotice: "" });
    const context = wx.createCanvasContext("growthCanvas", this);
    context.setFillStyle(COLORS.background); context.fillRect(0, 0, 690, 900);
    context.setFillStyle(COLORS.surface); context.fillRect(30, 30, 630, 840);
    context.setFillStyle(COLORS.brandPrimary); context.setFontSize(22); context.fillText("学生成长记录", 60, 85);
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(34); context.fillText(card.studentName, 60, 140);
    context.setFillStyle(COLORS.textSecondary); context.setFontSize(20); context.fillText(`${card.className} · ${card.dateText}`, 60, 178);
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(22); context.fillText("本节五维", 60, 230);
    card.scoreRows.forEach((score, index) => {
      const x = 60 + (index % 3) * 190; const y = 280 + Math.floor(index / 3) * 90;
      context.setFillStyle(COLORS.brandSoft); context.fillRect(x, y - 34, 160, 64);
      context.setFillStyle(COLORS.textSecondary); context.setFontSize(16); context.fillText(score.label, x + 12, y - 8);
      context.setFillStyle(COLORS.brandPrimary); context.setFontSize(24); context.fillText(String(score.value), x + 105, y);
    });
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(22); context.fillText("老师观察", 60, 480);
    context.setFillStyle(COLORS.textSecondary); context.setFontSize(18);
    const text = String(card.observation || "").slice(0, 90);
    for (let i = 0; i < text.length; i += 25) context.fillText(text.slice(i, i + 25), 60, 525 + (i / 25) * 34);
    context.setFillStyle(COLORS.textPrimary); context.setFontSize(22); context.fillText("最近五次五维趋势", 60, 675);
    const colors = OBJECT_COLOR_PRESETS.slice(0, 5).map((preset) => preset.accent);
    card.scoreRows.forEach((score, index) => {
      context.setFillStyle(colors[index]); context.fillRect(60 + index * 112, 698, 12, 12);
      context.setFillStyle(COLORS.textSecondary); context.setFontSize(14); context.fillText(score.label, 78 + index * 112, 710);
    });
    const chartLeft = 90; const chartTop = 745; const chartWidth = 500; const chartHeight = 95;
    context.setStrokeStyle(COLORS.border); context.strokeRect(chartLeft, chartTop, chartWidth, chartHeight);
    card.trendRows.forEach((row, index) => {
      const x = card.trendRows.length === 1 ? chartLeft + chartWidth / 2 : chartLeft + index * chartWidth / (card.trendRows.length - 1);
      context.setFillStyle(COLORS.textSecondary); context.setFontSize(13); context.fillText(row.dateText, x - 24, 865);
    });
    SCORE_FIELDS.forEach(([, label], scoreIndex) => {
      context.beginPath(); context.setStrokeStyle(colors[scoreIndex]); context.setLineWidth(3);
      card.trendRows.forEach((row, rowIndex) => {
        const x = card.trendRows.length === 1 ? chartLeft + chartWidth / 2 : chartLeft + rowIndex * chartWidth / (card.trendRows.length - 1);
        const value = Math.max(0, Math.min(100, Number(row.scores[scoreIndex]?.value || 0)));
        const y = chartTop + chartHeight - value * chartHeight / 100;
        if (rowIndex === 0) context.moveTo(x, y); else context.lineTo(x, y);
      });
      context.stroke();
    });
    context.draw(false, () => wx.canvasToTempFilePath({
      canvasId: "growthCanvas", width: 690, height: 900, destWidth: 1380, destHeight: 1800,
      success: ({ tempFilePath }) => this.setData({ generatingImage: false, growthImagePath: tempFilePath, growthImageStudent: card.studentName }),
      fail: () => this.setData({ generatingImage: false, imageNotice: "成长图片生成失败，请稍后重试。" })
    }, this));
  },

  closeGrowthImage() { this.setData({ growthImagePath: "", growthImageStudent: "", imageNotice: "" }); },
  saveGrowthImage() {
    if (!this.data.growthImagePath) return;
    wx.saveImageToPhotosAlbum({ filePath: this.data.growthImagePath,
      success: () => this.setData({ imageNotice: "成长图片已保存到相册。" }),
      fail: () => this.setData({ imageNotice: "保存失败，请允许相册权限或使用截图。" }) });
  },

  retryLoad() {
    this.loadGrowthRecords();
  },

  goClasses() {
    wx.switchTab({ url: "/pages/classes/index" });
  },

  goTeacherHome() {
    wx.switchTab({ url: "/pages/webview/index" });
  }
});
