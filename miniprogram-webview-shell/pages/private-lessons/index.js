const {
  ERROR_CODES,
  getTeacherSession,
  teacherRequest
} = require("../../utils/teacher-request");
const {
  getMenuPrimaryOptions,
  getMenuSecondaryOptions,
  getMenuItems,
  getMenuLabels,
  getMenuCustomScope,
  getMenuCustomScopes,
  buildSelectionFromRecord,
  buildLessonContentPayload
} = require("../../utils/lesson-content");
const {
  getCardPalette,
  getColorOptions,
  getCardStyle,
  resetCardPreference,
  saveCardPreference
} = require("../../utils/card-preferences");
const {
  getCustomCourseActions,
  addCustomCourseAction,
  deleteCustomCourseAction
} = require("../../utils/custom-course-actions");
const { COLORS } = require("../../utils/orpheus-ui");
const {
  STATUS_OPTIONS,
  buildActionAssessments,
  buildAssessmentPayload,
  buildGuidedSummary
} = require("../../utils/guided-evaluation");
const { getRecordTimeValue } = require("../../utils/growth-analysis");
const {
  normalizePrivateMemory,
  selectLatestTeachingMemory,
  buildPreclassBrief
} = require("../../utils/teaching-memory");

const SCORE_FIELDS = [
  { key: "physical", label: "素质训练" },
  { key: "flexibility", label: "软开度" },
  { key: "coordination", label: "协调配合" },
  { key: "technique", label: "动作完成度" },
  { key: "performance", label: "表现力" }
];
const EMPTY_SCORES = { physical: "", flexibility: "", coordination: "", technique: "", performance: "" };
const STATUS_LABELS = { scheduled: "已排课", report_pending: "待填写记录", review_pending: "待审核", approved: "已确认" };
const DRAFT_PREFIX = "nativePrivateLessonDraft:v1";

const getEntityId = (value) => String(value?._id || value?.id || value || "");
const getName = (value, fallback = "") => value && typeof value === "object"
  ? (value.schoolName || value.danceClassName || value.name || fallback)
  : (String(value || "") || fallback);
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const emptyScheduleForm = () => ({ student: "", studentName: "", danceClass: "", className: "", lessonDate: today(), startTime: "", endTime: "", note: "" });
const emptyReportForm = () => ({ trainingFocus: "", professionalObservation: "", nextGoal: "", parentSummary: "", scores: { ...EMPTY_SCORES } });
const normalizeScore = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(100, Math.max(0, Math.round(number))) : null;
};
const courseItemKey = (item = {}) => [item.branch, item.dance, item.category, item.name]
  .map((value) => String(value || ""))
  .join("|");
const markSelected = (items, selected) => {
  const selectedKeys = new Set((selected || []).map(courseItemKey));
  return (items || []).map((item) => ({ ...item, selected: selectedKeys.has(courseItemKey(item)) }));
};
const getVisibleCourseItems = ({ primary, secondary, selectedItems } = {}) => {
  const scopes = getMenuCustomScopes(primary, secondary);
  if (!scopes.length) return [];
  const teacherId = getTeacherSession()?.teacher?.id;
  return markSelected([
    ...getMenuItems(primary, secondary),
    ...scopes.flatMap((scope) => getCustomCourseActions({ teacherId, ...scope }).map((item) => ({
      ...item,
      primary,
      secondary,
      source: "自定义"
    })))
  ], selectedItems);
};
const getDraftKey = (scheduleId) => scheduleId ? `${DRAFT_PREFIX}:${scheduleId}` : "";
const messageFor = (error, fallback) => ({
  [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回课表重新登录。",
  [ERROR_CODES.FORBIDDEN]: "当前老师无权操作该私教记录。",
  [ERROR_CODES.NETWORK_ERROR]: "网络连接失败，请检查后重试。",
  PRIVATE_READBACK_MISMATCH: "私教记录已保存，但安全回读未找到同一条完整记录；输入和草稿仍保留，请重试。"
}[error?.code] || error?.payload?.message || fallback);

const buildScheduleCard = (schedule, reports, teacherId) => {
  const id = getEntityId(schedule);
  const report = (reports || []).find((item) => getEntityId(item?.schedule) === id) || null;
  const palette = getCardPalette({ teacherId, type: "private", entityId: id, fallbackSeed: id });
  return {
    ...schedule,
    id,
    studentId: getEntityId(schedule?.student),
    studentName: schedule?.studentName || getName(schedule?.student, "学生"),
    classId: getEntityId(schedule?.danceClass),
    className: schedule?.className || getName(schedule?.danceClass, "未标注班级"),
    locationName: getName(schedule?.school, "校区待确认"),
    statusLabel: STATUS_LABELS[schedule?.status] || "状态待确认",
    cardStyle: getCardStyle(palette),
    colorKey: palette.key,
    colorLabel: palette.label,
    accentColor: palette.accent,
    report,
    hasReport: Boolean(report)
  };
};

const buildReportForm = (report) => report ? ({
  trainingFocus: String(report?.lessonContent?.trainingFocus || report?.focusArea || ""),
  professionalObservation: String(report?.professionalObservation || ""),
  nextGoal: String(report?.nextGoal || ""),
  parentSummary: String(report?.parentSummary || ""),
  scores: Object.fromEntries(SCORE_FIELDS.map(({ key }) => {
    const value = normalizeScore(report?.scores?.[key]);
    const confirmed = report?.scoreEvidence?.version === "v1"
      && report?.scoreEvidence?.presence?.[key] === true;
    return [key, confirmed && value !== null ? value : ""];
  }))
}) : emptyReportForm();

const buildPrivateAssessments = (courseItems, stored = []) => buildActionAssessments(
  buildLessonContentPayload(courseItems).actions,
  stored
);

const assessmentPayloadMatches = (expected, returned) => {
  const normalize = (items) => (Array.isArray(items) ? items : [])
    .map(({ actionKey, status, hasIssue, needsReview, note }) => ({
      actionKey,
      status,
      hasIssue: hasIssue === true,
      needsReview: needsReview === true,
      note: String(note || "")
    }))
    .sort((left, right) => String(left.actionKey).localeCompare(String(right.actionKey)));
  return JSON.stringify(normalize(expected)) === JSON.stringify(normalize(returned));
};

const lessonContentMatches = (expected = {}, returned = {}) => {
  const normalizeStrings = (items) => (Array.isArray(items) ? items : []).map((item) => String(item || "")).sort();
  const normalizeActions = (items) => (Array.isArray(items) ? items : []).map((item) => ({
    actionId: String(item?.actionId || item?.id || ""),
    name: String(item?.name || ""),
    danceType: String(item?.danceType || ""),
    category: String(item?.category || "")
  })).sort((left, right) => `${left.actionId}|${left.name}`.localeCompare(`${right.actionId}|${right.name}`));
  return String(expected.trainingFocus || "") === String(returned.trainingFocus || "")
    && JSON.stringify(normalizeStrings(expected.danceTypes)) === JSON.stringify(normalizeStrings(returned.danceTypes))
    && JSON.stringify(normalizeStrings(expected.fitnessItems)) === JSON.stringify(normalizeStrings(returned.fitnessItems))
    && JSON.stringify(normalizeActions(expected.actions)) === JSON.stringify(normalizeActions(returned.actions));
};

const savedPrivateReportMatches = ({ report, expectedId = "", schedule, payload, scores, legacyScoreLocked, teacherId }) => {
  const scoreEvidenceMatches = legacyScoreLocked
    ? report?.scoreEvidence?.source === "legacy_unknown"
    : SCORE_FIELDS.every(({ key }) => (
      report?.scoreEvidence?.version === "v1"
      && report?.scoreEvidence?.source === "teacher_explicit"
      && report?.scoreEvidence?.presence?.[key] === true
      && normalizeScore(report?.scores?.[key]) === scores[key]
    ));
  return Boolean(getEntityId(report)
    && (!expectedId || getEntityId(report) === expectedId)
    && getEntityId(report?.schedule) === schedule.id
    && (!teacherId || getEntityId(report?.teacher) === teacherId)
    && (!schedule.studentId || getEntityId(report?.student) === schedule.studentId)
    && (!schedule.classId || getEntityId(report?.danceClass) === schedule.classId)
    && String(report?.lessonDate || "") === String(schedule.lessonDate || "")
    && String(report?.lessonTime || "") === `${schedule.startTime}-${schedule.endTime}`
    && String(report?.professionalObservation || "") === payload.professionalObservation
    && String(report?.nextGoal || "") === payload.nextGoal
    && String(report?.parentSummary || "") === payload.parentSummary
    && lessonContentMatches(payload.lessonContent, report?.lessonContent)
    && assessmentPayloadMatches(payload.actionAssessments, report?.actionAssessments)
    && scoreEvidenceMatches);
};

Page({
  data: {
    loading: true,
    error: "",
    notice: "",
    brandPrimary: COLORS.brandPrimary,
    schedules: [],
    colorOptions: getColorOptions(),
    colorPickerScheduleId: "",
    colorPickerScheduleName: "",
    reports: [],
    students: [],
    selectedSchedule: null,
    previousReport: null,
    previousBrief: null,
    reportForm: emptyReportForm(),
    scoreEvidenceNotice: "",
    legacyScoreLocked: false,
    reportSaving: false,
    scoreFields: SCORE_FIELDS,
    actionStatusOptions: STATUS_OPTIONS,
    actionAssessments: [],
    visibleActionAssessments: [],
    hiddenActionCount: 0,
    showAllActions: false,
    guidedSummary: null,
    contentBranches: getMenuPrimaryOptions(),
    selectedContentBranch: "",
    secondaryOptions: [],
    selectedContentSecondary: "",
    selectedContentPath: "",
    selectedContentSecondaryLabel: "",
    visibleCourseItems: [],
    selectedCourseItems: [],
    customActionOpen: false,
    customActionDraft: "",
    customActionDeleteMode: false,
    customActionError: "",
    showScheduleForm: false,
    editingScheduleId: "",
    scheduleForm: emptyScheduleForm(),
    studentIndex: 0,
    scheduleSaving: false
  },

  onLoad(options) {
    wx.setNavigationBarTitle({ title: "私教课" });
    this.requestedScheduleId = String(options?.scheduleId || "");
  },

  onShow() {
    this.loadData();
  },

  onHide() {
    this.persistReportDraft();
  },

  onUnload() {
    this.persistReportDraft();
  },

  async loadData({ throwOnError = false } = {}) {
    const session = getTeacherSession();
    if (!session?.teacher?.id) {
      this.setData({ loading: false, error: "登录状态已失效，请返回课表重新登录。" });
      return;
    }
    const selectedId = this.data.selectedSchedule?.id || this.requestedScheduleId;
    this.setData({ loading: true, error: "" });
    try {
      const [scheduleResponse, reportResponse, classResponse] = await Promise.all([
        teacherRequest({ path: `/Teacher/PrivateLessonSchedules/${encodeURIComponent(session.teacher.id)}` }),
        teacherRequest({ path: `/Teacher/PrivateLessonReports/${encodeURIComponent(session.teacher.id)}` }),
        teacherRequest({ path: `/Teacher/DanceClasses/${encodeURIComponent(session.teacher.id)}` })
      ]);
      const reports = Array.isArray(reportResponse.data?.data) ? reportResponse.data.data : [];
      const schedules = (Array.isArray(scheduleResponse.data?.data) ? scheduleResponse.data.data : [])
        .map((item) => buildScheduleCard(item, reports, session.teacher.id));
      const classes = Array.isArray(classResponse.data) ? classResponse.data : [];
      const studentGroups = await Promise.all(classes.map(async (danceClass) => {
        const classId = getEntityId(danceClass);
        const { data } = await teacherRequest({ path: `/DanceClass/Students/${encodeURIComponent(classId)}` });
        return (Array.isArray(data) ? data : []).map((student) => ({
          id: getEntityId(student),
          name: student?.name || "学生",
          classId,
          className: danceClass?.danceClassName || "未命名班级"
        }));
      }));
      this.setData({ loading: false, schedules, reports, students: studentGroups.flat().filter((item) => item.id), error: "" });
      const selected = schedules.find((item) => item.id === selectedId);
      if (selected) this.openScheduleByValue(selected);
      else if (selectedId) this.setData({ notice: "未找到本人对应的私教排课。" });
      return { reports, schedules };
    } catch (error) {
      this.setData({ loading: false, error: messageFor(error, "私教数据暂时无法读取，请稍后重试。") });
      if (throwOnError) throw error;
      return null;
    }
  },

  retryLoad() { this.loadData(); },

  togglePrivateColorPicker(event) {
    const scheduleId = String(event.currentTarget.dataset.scheduleId || "");
    const schedule = this.data.schedules.find((item) => item.id === scheduleId);
    if (!schedule) return;
    const isClosing = this.data.colorPickerScheduleId === scheduleId;
    this.setData({
      colorPickerScheduleId: isClosing ? "" : scheduleId,
      colorPickerScheduleName: isClosing ? "" : `${schedule.studentName} · ${schedule.lessonDate}`
    });
  },

  choosePrivateColor(event) {
    const scheduleId = String(event.currentTarget.dataset.scheduleId || "");
    const colorKey = String(event.currentTarget.dataset.colorKey || "");
    const session = getTeacherSession();
    if (!session?.teacher?.id || !saveCardPreference({
      teacherId: session.teacher.id,
      type: "private",
      entityId: scheduleId,
      colorKey
    })) {
      this.setData({ notice: "私教课配色暂时无法保存，请稍后重试。" });
      return;
    }
    const schedules = this.data.schedules.map((schedule) => {
      if (schedule.id !== scheduleId) return schedule;
      const palette = getCardPalette({ teacherId: session.teacher.id, type: "private", entityId: scheduleId });
      return { ...schedule, cardStyle: getCardStyle(palette), colorKey: palette.key, colorLabel: palette.label, accentColor: palette.accent };
    });
    const selectedSchedule = this.data.selectedSchedule?.id === scheduleId
      ? schedules.find((schedule) => schedule.id === scheduleId)
      : this.data.selectedSchedule;
    this.setData({
      schedules,
      selectedSchedule,
      colorPickerScheduleId: "",
      colorPickerScheduleName: "",
      notice: "私教课卡片颜色已保存到本机，并会同步到首页日历。"
    });
  },

  resetPrivateColor(event) {
    const scheduleId = String(event.currentTarget.dataset.scheduleId || "");
    const session = getTeacherSession();
    if (!session?.teacher?.id || !resetCardPreference({
      teacherId: session.teacher.id,
      type: "private",
      entityId: scheduleId
    })) {
      this.setData({ notice: "私教课配色暂时无法恢复，请稍后重试。" });
      return;
    }
    const schedules = this.data.schedules.map((schedule) => {
      if (schedule.id !== scheduleId) return schedule;
      const palette = getCardPalette({ teacherId: session.teacher.id, type: "private", entityId: scheduleId });
      return { ...schedule, cardStyle: getCardStyle(palette), colorKey: palette.key, colorLabel: palette.label, accentColor: palette.accent };
    });
    const selectedSchedule = this.data.selectedSchedule?.id === scheduleId
      ? schedules.find((schedule) => schedule.id === scheduleId)
      : this.data.selectedSchedule;
    this.setData({
      schedules,
      selectedSchedule,
      colorPickerScheduleId: "",
      colorPickerScheduleName: "",
      notice: "私教课卡片已恢复默认 ORPHEUS 青蓝。"
    });
  },

  openSchedule(event) {
    const id = String(event.currentTarget.dataset.scheduleId || "");
    const selected = this.data.schedules.find((item) => item.id === id);
    if (selected) this.openScheduleByValue(selected);
  },

  openScheduleByValue(selected) {
    const report = selected.report;
    const selectedCourseItems = report ? buildSelectionFromRecord({
      actions: report.lessonContent?.actions || [],
      fitnessItems: report.lessonContent?.fitnessItems || []
    }) : [];
    const selectedTime = getRecordTimeValue({
      lessonDate: selected.lessonDate,
      lessonTime: `${selected.startTime || "00:00"}-${selected.endTime || ""}`
    });
    const previousSelection = selectLatestTeachingMemory(
      this.data.reports.map(normalizePrivateMemory),
      {
        sourceType: "private",
        studentId: selected.studentId,
        currentLessonAt: selectedTime,
        ownedScheduleIds: this.data.schedules.map((item) => item.id)
      }
    );
    const previousBrief = buildPreclassBrief(previousSelection);
    const previousReport = previousSelection.item
      ? this.data.reports.find((item) => getEntityId(item) === previousSelection.item.recordId) || null
      : null;
    const draft = this.readReportDraft(selected.id);
    const reportForm = draft?.reportForm || buildReportForm(report);
    const legacyScoreLocked = Boolean(report && report?.scoreEvidence?.source !== "teacher_explicit");
    const scoreEvidenceNotice = legacyScoreLocked
      ? "这条历史私教记录缺少可核对的评分证据，五维只读显示为“证据不足”，不进入成长图表或规则判断。更新文字与动作时不会覆盖历史分值。"
      : "";
    const courseItems = draft?.selectedCourseItems || selectedCourseItems;
    const actionAssessments = buildPrivateAssessments(
      courseItems,
      draft?.actionAssessments || report?.actionAssessments || []
    );
    const showAllActions = draft?.showAllActions === true;
    this.setData({
      selectedSchedule: selected,
      previousReport,
      previousBrief,
      reportForm,
      scoreEvidenceNotice,
      legacyScoreLocked,
      selectedCourseItems: courseItems,
      actionAssessments,
      visibleActionAssessments: showAllActions ? actionAssessments : actionAssessments.slice(0, 7),
      hiddenActionCount: Math.max(actionAssessments.length - 7, 0),
      showAllActions,
      guidedSummary: buildGuidedSummary({ studentName: selected.studentName, assessments: actionAssessments }),
      visibleCourseItems: getVisibleCourseItems({
        primary: this.data.selectedContentBranch,
        secondary: this.data.selectedContentSecondary,
        selectedItems: courseItems
      }),
      customActionOpen: false,
      customActionDraft: "",
      customActionDeleteMode: false,
      customActionError: "",
      notice: draft ? "已恢复这节私教课的本地草稿。" : ""
    });
    this.requestedScheduleId = selected.id;
  },

  closeScheduleDetail() {
    if (this.data.reportSaving) return;
    this.setData({ selectedSchedule: null, previousReport: null, previousBrief: null, reportForm: emptyReportForm(), scoreEvidenceNotice: "", legacyScoreLocked: false, selectedCourseItems: [], actionAssessments: [], visibleActionAssessments: [], hiddenActionCount: 0, showAllActions: false, guidedSummary: null, customActionOpen: false, customActionDraft: "", customActionDeleteMode: false, customActionError: "", notice: "" });
    this.requestedScheduleId = "";
  },

  goGrowth() {
    wx.switchTab({ url: "/pages/growth/index" });
  },

  selectContentBranch(event) {
    const primary = String(event.currentTarget.dataset.branch || "");
    if (!getMenuPrimaryOptions().some((item) => item.key === primary)) return;
    const labels = getMenuLabels(primary);
    this.setData({
      selectedContentBranch: primary,
      secondaryOptions: getMenuSecondaryOptions(primary),
      selectedContentSecondary: "",
      selectedContentPath: labels.primary,
      selectedContentSecondaryLabel: "",
      visibleCourseItems: [],
      customActionOpen: false,
      customActionDeleteMode: false,
      customActionError: ""
    });
  },
  selectContentSecondary(event) {
    const secondary = String(event.currentTarget.dataset.secondary || "");
    if (!this.data.secondaryOptions.some((item) => item.key === secondary)) return;
    const labels = getMenuLabels(this.data.selectedContentBranch, secondary);
    this.setData({
      selectedContentSecondary: secondary,
      selectedContentPath: [labels.primary, labels.secondary].filter(Boolean).join(" › "),
      selectedContentSecondaryLabel: labels.secondary,
      visibleCourseItems: getVisibleCourseItems({ primary: this.data.selectedContentBranch, secondary, selectedItems: this.data.selectedCourseItems }),
      customActionOpen: false,
      customActionDeleteMode: false,
      customActionError: ""
    });
  },
  toggleCourseItem(event) {
    const id = String(event.currentTarget.dataset.itemId || "");
    const source = this.data.visibleCourseItems.find((item) => item.id === id);
    const existing = this.data.selectedCourseItems.find((item) => item.id === id || (source && courseItemKey(item) === courseItemKey(source)));
    if (!existing && !source) return;
    const selectedCourseItems = existing ? this.data.selectedCourseItems.filter((item) => courseItemKey(item) !== courseItemKey(existing)) : [...this.data.selectedCourseItems, source];
    this.updatePrivateAssessments(selectedCourseItems, this.data.actionAssessments, {
      visibleCourseItems: markSelected(this.data.visibleCourseItems, selectedCourseItems)
    });
  },
  openCustomActionForm() {
    if (this.data.reportSaving) return;
    this.setData({ customActionOpen: true, customActionDeleteMode: false, customActionError: "" });
  },
  closeCustomActionForm() {
    this.setData({ customActionOpen: false, customActionDraft: "", customActionError: "" });
  },
  updateCustomActionDraft(event) {
    this.setData({ customActionDraft: String(event.detail.value || ""), customActionError: "" });
  },
  addCustomAction() {
    if (this.data.reportSaving) return;
    const menuScope = getMenuCustomScope(this.data.selectedContentBranch, this.data.selectedContentSecondary);
    if (!menuScope) return;
    const scope = { teacherId: getTeacherSession()?.teacher?.id, ...menuScope };
    const result = addCustomCourseAction({
      ...scope,
      name: this.data.customActionDraft,
      presetNames: getMenuItems(this.data.selectedContentBranch, this.data.selectedContentSecondary).map((item) => item.name)
    });
    if (!result.ok) {
      const messages = {
        length: "请输入 2–12 个字的动作名称。",
        duplicate: "这个动作已经存在，请直接点选。",
        storage: "自定义动作保存失败，请稍后重试。"
      };
      this.setData({ customActionError: messages[result.reason] || "当前无法添加自定义动作。" });
      return;
    }
    const selectedCourseItems = this.data.selectedCourseItems.some((item) => courseItemKey(item) === courseItemKey(result.item))
      ? this.data.selectedCourseItems
      : [...this.data.selectedCourseItems, result.item];
    this.setData({
      selectedCourseItems,
      visibleCourseItems: getVisibleCourseItems({
        primary: this.data.selectedContentBranch,
        secondary: this.data.selectedContentSecondary,
        selectedItems: selectedCourseItems
      }),
      customActionOpen: false,
      customActionDraft: "",
      customActionError: "",
      notice: ""
    }, () => this.updatePrivateAssessments(selectedCourseItems, this.data.actionAssessments));
  },
  toggleCustomActionDeleteMode() {
    if (this.data.reportSaving) return;
    if (!this.data.visibleCourseItems.some((item) => item.custom)) {
      wx.showToast({ title: "当前分类暂无自定义动作", icon: "none" });
      return;
    }
    this.setData({ customActionDeleteMode: !this.data.customActionDeleteMode, customActionOpen: false, customActionDraft: "", customActionError: "" });
  },
  deleteCustomAction(event) {
    if (this.data.reportSaving) return;
    const itemId = String(event.currentTarget.dataset.itemId || "");
    const item = this.data.visibleCourseItems.find((candidate) => candidate.id === itemId && candidate.custom);
    if (!item) return;
    wx.showModal({
      title: "删除自定义动作",
      content: `确认删除“${item.name}”吗？系统预置动作不会受影响。`,
      confirmText: "删除",
      confirmColor: "#b42318",
      success: ({ confirm }) => {
        if (!confirm) return;
        const scope = {
          teacherId: getTeacherSession()?.teacher?.id,
          branch: item.branch,
          dance: item.dance,
          category: item.category
        };
        if (!deleteCustomCourseAction({ ...scope, itemId })) {
          wx.showToast({ title: "删除失败，请稍后重试", icon: "none" });
          return;
        }
        const selectedCourseItems = this.data.selectedCourseItems.filter((candidate) => courseItemKey(candidate) !== courseItemKey(item));
        this.setData({
          selectedCourseItems,
          visibleCourseItems: getVisibleCourseItems({
            primary: this.data.selectedContentBranch,
            secondary: this.data.selectedContentSecondary,
            selectedItems: selectedCourseItems
          }),
          customActionDeleteMode: false,
          notice: ""
        }, () => this.updatePrivateAssessments(selectedCourseItems, this.data.actionAssessments));
      }
    });
  },
  updatePrivateAssessments(selectedCourseItems, storedAssessments = [], extraData = {}) {
    const actionAssessments = buildPrivateAssessments(selectedCourseItems, storedAssessments);
    const guidedSummary = buildGuidedSummary({
      studentName: this.data.selectedSchedule?.studentName || "学生",
      assessments: actionAssessments
    });
    this.setData({
      selectedCourseItems,
      actionAssessments,
      visibleActionAssessments: this.data.showAllActions ? actionAssessments : actionAssessments.slice(0, 7),
      hiddenActionCount: Math.max(actionAssessments.length - 7, 0),
      guidedSummary,
      notice: "",
      ...extraData
    }, () => this.persistReportDraft());
  },
  selectActionStatus(event) {
    if (this.data.reportSaving) return;
    const actionKey = String(event.currentTarget.dataset.actionKey || "");
    const status = String(event.currentTarget.dataset.status || "");
    if (!STATUS_OPTIONS.some((item) => item.value === status)) return;
    this.updatePrivateAssessments(this.data.selectedCourseItems, this.data.actionAssessments.map((item) => (
      item.actionKey === actionKey ? { ...item, status } : item
    )));
  },
  toggleActionFlag(event) {
    if (this.data.reportSaving) return;
    const actionKey = String(event.currentTarget.dataset.actionKey || "");
    const field = String(event.currentTarget.dataset.field || "");
    if (!["hasIssue", "needsReview"].includes(field)) return;
    this.updatePrivateAssessments(this.data.selectedCourseItems, this.data.actionAssessments.map((item) => (
      item.actionKey === actionKey ? { ...item, [field]: !item[field] } : item
    )));
  },
  toggleAllActions() {
    const showAllActions = !this.data.showAllActions;
    this.setData({
      showAllActions,
      visibleActionAssessments: showAllActions ? this.data.actionAssessments : this.data.actionAssessments.slice(0, 7)
    }, () => this.persistReportDraft());
  },
  applyGuidedSummary() {
    if (this.data.reportSaving || !this.data.guidedSummary) return;
    const summary = this.data.guidedSummary;
    this.setData({
      "reportForm.professionalObservation": this.data.reportForm.professionalObservation.trim() || summary.teacherObservationText,
      "reportForm.nextGoal": this.data.reportForm.nextGoal.trim() || summary.nextLessonFocus,
      "reportForm.parentSummary": this.data.reportForm.parentSummary.trim() || summary.parentWechatCopy,
      notice: "已按点选事实生成私教文字草稿，老师可以继续修改。"
    }, () => this.persistReportDraft());
  },
  updateReportField(event) {
    const field = String(event.currentTarget.dataset.field || "");
    if (!["trainingFocus", "professionalObservation", "nextGoal", "parentSummary"].includes(field)) return;
    this.setData({ [`reportForm.${field}`]: String(event.detail.value || ""), notice: "" }, () => this.persistReportDraft());
  },
  updateScore(event) {
    if (this.data.legacyScoreLocked) return;
    const key = String(event.currentTarget.dataset.key || "");
    if (!SCORE_FIELDS.some((item) => item.key === key)) return;
    const score = normalizeScore(event.detail.value);
    if (score === null) return;
    this.setData({ [`reportForm.scores.${key}`]: score, notice: "" }, () => this.persistReportDraft());
  },

  readReportDraft(scheduleId) {
    const key = getDraftKey(scheduleId);
    if (!key) return null;
    try {
      const draft = wx.getStorageSync(key);
      if (!draft || draft.scheduleId !== scheduleId) return null;
      return {
        reportForm: { ...emptyReportForm(), ...draft.reportForm, scores: Object.fromEntries(SCORE_FIELDS.map(({ key: scoreKey }) => {
          const score = normalizeScore(draft.reportForm?.scores?.[scoreKey]);
          return [scoreKey, score === null ? "" : score];
        })) },
        selectedCourseItems: Array.isArray(draft.selectedCourseItems) ? draft.selectedCourseItems.filter((item) => item?.id && item?.name).slice(0, 40) : [],
        actionAssessments: Array.isArray(draft.actionAssessments) ? draft.actionAssessments : [],
        showAllActions: draft.showAllActions === true
      };
    } catch (error) { return null; }
  },
  persistReportDraft() {
    const scheduleId = this.data.selectedSchedule?.id;
    const key = getDraftKey(scheduleId);
    if (!key || this.data.reportSaving) return;
    try { wx.setStorageSync(key, { scheduleId, reportForm: this.data.reportForm, selectedCourseItems: this.data.selectedCourseItems, actionAssessments: this.data.actionAssessments, showAllActions: this.data.showAllActions, updatedAt: Date.now() }); } catch (error) { /* keep in-memory form */ }
  },
  clearReportDraft(scheduleId = this.data.selectedSchedule?.id) {
    const key = getDraftKey(scheduleId);
    if (!key) return;
    try { wx.removeStorageSync(key); } catch (error) { /* server record stays authoritative */ }
  },

  async saveReport() {
    if (this.data.reportSaving || !this.data.selectedSchedule) return;
    const scores = Object.fromEntries(SCORE_FIELDS.map(({ key }) => [key, normalizeScore(this.data.reportForm.scores[key])]));
    if (!this.data.legacyScoreLocked && Object.values(scores).some((value) => value === null)) return this.setData({ notice: "请拖动并确认全部五维评分。" });
    const content = buildLessonContentPayload(this.data.selectedCourseItems);
    const actionAssessments = buildAssessmentPayload(this.data.actionAssessments);
    if (this.data.actionAssessments.length && !actionAssessments.length) return this.setData({ notice: "请先点选至少一个动作的掌握状态，再按需标记卡点或下节复习。" });
    if (!this.data.actionAssessments.length && !this.data.reportForm.professionalObservation.trim()) return this.setData({ notice: "本节未选择动作，请补充一句专业观察。" });
    const existingReportId = getEntityId(this.data.selectedSchedule.report);
    const payload = {
      scheduleId: this.data.selectedSchedule.id,
      focusArea: [...content.danceTypes, ...content.actions.map((item) => item.name), this.data.reportForm.trainingFocus].filter(Boolean).join("、"),
      professionalObservation: this.data.reportForm.professionalObservation.trim(),
      nextGoal: this.data.reportForm.nextGoal.trim(),
      parentSummary: this.data.reportForm.parentSummary.trim(),
      lessonContent: { ...content, trainingFocus: this.data.reportForm.trainingFocus.trim() },
      actionAssessments,
      ...(!this.data.legacyScoreLocked ? {
        scores,
        scoreEvidence: {
          version: "v1",
          presence: Object.fromEntries(SCORE_FIELDS.map(({ key }) => [key, true]))
        }
      } : {}),
      ...(!this.data.legacyScoreLocked ? {
        ratings: {
          bodyControl: Math.max(1, Math.min(5, Math.round(scores.physical / 25) || 1)),
          rhythm: Math.max(1, Math.min(5, Math.round(scores.coordination / 25) || 1)),
          detail: Math.max(1, Math.min(5, Math.round(scores.technique / 25) || 1))
        }
      } : {}),
      status: "ready"
    };
    this.setData({ reportSaving: true, notice: "" });
    try {
      const { data: saveResponse } = await teacherRequest({ path: existingReportId ? `/Teacher/PrivateLessonReport/${encodeURIComponent(existingReportId)}` : "/Teacher/PrivateLessonReport", method: existingReportId ? "PUT" : "POST", data: payload });
      const returnedReport = saveResponse?.data;
      const schedule = this.data.selectedSchedule;
      const teacherId = getTeacherSession()?.teacher?.id || "";
      if (!savedPrivateReportMatches({ report: returnedReport, schedule, payload, scores, legacyScoreLocked: this.data.legacyScoreLocked, teacherId })) {
        throw new Error("私教记录已返回，但归属、课次、内容、动作评价或五维评分证据未通过核对。");
      }
      const returnedReportId = getEntityId(returnedReport);
      const scheduleId = schedule.id;
      const successNotice = existingReportId ? "私教记录已更新并可从成长页回读。" : "私教记录已保存并可从成长页回读。";
      const readback = await this.loadData({ throwOnError: true });
      const persistedReport = readback?.reports?.find((report) => getEntityId(report) === returnedReportId);
      if (!savedPrivateReportMatches({ report: persistedReport, expectedId: returnedReportId, schedule, payload, scores, legacyScoreLocked: this.data.legacyScoreLocked, teacherId })) {
        const readbackError = new Error("private report readback mismatch");
        readbackError.code = "PRIVATE_READBACK_MISMATCH";
        throw readbackError;
      }
      this.clearReportDraft(scheduleId);
      this.setData({ reportSaving: false });
      this.setData({ notice: successNotice });
    } catch (error) {
      this.setData({ reportSaving: false, notice: messageFor(error, "私教记录暂时无法保存，输入和草稿已保留。") });
    }
  },

  openCreateSchedule() {
    const first = this.data.students[0];
    this.setData({ showScheduleForm: true, editingScheduleId: "", studentIndex: 0, scheduleForm: first ? { ...emptyScheduleForm(), student: first.id, studentName: first.name, danceClass: first.classId, className: first.className } : emptyScheduleForm(), notice: "" });
  },
  openEditSchedule(event) {
    const id = String(event.currentTarget.dataset.scheduleId || "");
    const item = this.data.schedules.find((schedule) => schedule.id === id);
    if (!item) return;
    const studentIndex = Math.max(0, this.data.students.findIndex((student) => student.id === item.studentId));
    this.setData({ showScheduleForm: true, editingScheduleId: id, studentIndex, scheduleForm: { student: item.studentId, studentName: item.studentName, danceClass: item.classId, className: item.className, lessonDate: item.lessonDate, startTime: item.startTime, endTime: item.endTime, note: item.note || "" }, notice: "" });
  },
  closeScheduleForm() { if (!this.data.scheduleSaving) this.setData({ showScheduleForm: false, editingScheduleId: "", scheduleForm: emptyScheduleForm() }); },
  chooseStudent(event) {
    const studentIndex = Number(event.detail.value || 0);
    const student = this.data.students[studentIndex];
    if (student) this.setData({ studentIndex, "scheduleForm.student": student.id, "scheduleForm.studentName": student.name, "scheduleForm.danceClass": student.classId, "scheduleForm.className": student.className });
  },
  updateScheduleField(event) {
    const field = String(event.currentTarget.dataset.field || "");
    if (Object.prototype.hasOwnProperty.call(this.data.scheduleForm, field)) this.setData({ [`scheduleForm.${field}`]: String(event.detail.value || ""), notice: "" });
  },
  async saveSchedule() {
    if (this.data.scheduleSaving) return;
    const form = this.data.scheduleForm;
    if (!form.student) return this.setData({ notice: "请选择本人班级中的学生。" });
    if (!form.lessonDate || !form.startTime || !form.endTime || form.startTime >= form.endTime) return this.setData({ notice: "请填写有效的私教课日期和起止时间。" });
    const id = this.data.editingScheduleId;
    this.setData({ scheduleSaving: true, notice: "" });
    try {
      await teacherRequest({ path: id ? `/Teacher/PrivateLessonSchedule/${encodeURIComponent(id)}` : "/Teacher/PrivateLessonSchedule", method: id ? "PUT" : "POST", data: { ...form, status: "scheduled" } });
      const successNotice = id ? "私教排课已更新。" : "私教排课已创建。";
      this.setData({ scheduleSaving: false, showScheduleForm: false, editingScheduleId: "", scheduleForm: emptyScheduleForm() });
      await this.loadData();
      this.setData({ notice: successNotice });
    } catch (error) { this.setData({ scheduleSaving: false, notice: messageFor(error, "私教排课暂时无法保存。") }); }
  },
  deleteSchedule(event) {
    const id = String(event.currentTarget.dataset.scheduleId || "");
    const item = this.data.schedules.find((schedule) => schedule.id === id);
    if (!item || item.hasReport) return this.setData({ notice: "已有成长记录的私教排课不能在小程序内删除。" });
    wx.showModal({ title: "删除私教排课", content: `确认删除 ${item.studentName} ${item.lessonDate} 的私教排课吗？`, confirmColor: "#b42318", success: async ({ confirm }) => {
      if (!confirm) return;
      this.setData({ scheduleSaving: true, notice: "" });
      try { await teacherRequest({ path: `/Teacher/PrivateLessonSchedule/${encodeURIComponent(id)}`, method: "DELETE" }); this.setData({ scheduleSaving: false }); await this.loadData(); this.setData({ notice: "私教排课已删除。" }); }
      catch (error) { this.setData({ scheduleSaving: false, notice: messageFor(error, "私教排课暂时无法删除。") }); }
    } });
  }
});
