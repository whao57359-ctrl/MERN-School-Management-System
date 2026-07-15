const {
  ERROR_CODES,
  getTeacherSession,
  teacherRequest
} = require("../../utils/teacher-request");
const {
  BRANCHES,
  LATIN_DANCES,
  getCategories,
  getItems,
  buildSelectionFromRecord,
  buildLessonContentPayload
} = require("../../utils/lesson-content");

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
const markSelected = (items, selected) => {
  const ids = new Set((selected || []).map((item) => item.id));
  return (items || []).map((item) => ({ ...item, selected: ids.has(item.id) }));
};
const getDraftKey = (scheduleId) => scheduleId ? `${DRAFT_PREFIX}:${scheduleId}` : "";
const messageFor = (error, fallback) => ({
  [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回课表重新登录。",
  [ERROR_CODES.FORBIDDEN]: "当前老师无权操作该私教记录。",
  [ERROR_CODES.NETWORK_ERROR]: "网络连接失败，请检查后重试。"
}[error?.code] || error?.payload?.message || fallback);

const buildScheduleCard = (schedule, reports) => {
  const id = getEntityId(schedule);
  const report = (reports || []).find((item) => getEntityId(item?.schedule) === id) || null;
  return {
    ...schedule,
    id,
    studentId: getEntityId(schedule?.student),
    studentName: schedule?.studentName || getName(schedule?.student, "学生"),
    classId: getEntityId(schedule?.danceClass),
    className: schedule?.className || getName(schedule?.danceClass, "未标注班级"),
    locationName: getName(schedule?.school, "校区待确认"),
    statusLabel: STATUS_LABELS[schedule?.status] || "状态待确认",
    report,
    hasReport: Boolean(report)
  };
};

const buildReportForm = (report) => ({
  trainingFocus: String(report?.lessonContent?.trainingFocus || report?.focusArea || ""),
  professionalObservation: String(report?.professionalObservation || ""),
  nextGoal: String(report?.nextGoal || ""),
  parentSummary: String(report?.parentSummary || ""),
  scores: Object.fromEntries(SCORE_FIELDS.map(({ key }) => {
    const value = normalizeScore(report?.scores?.[key]);
    return [key, value === null ? "" : value];
  }))
});

Page({
  data: {
    loading: true,
    error: "",
    notice: "",
    schedules: [],
    reports: [],
    students: [],
    selectedSchedule: null,
    previousReport: null,
    reportForm: emptyReportForm(),
    reportSaving: false,
    scoreFields: SCORE_FIELDS,
    contentBranches: BRANCHES,
    selectedContentBranch: "latin",
    danceOptions: LATIN_DANCES,
    selectedDance: LATIN_DANCES[0],
    categoryOptions: getCategories("latin"),
    selectedCategory: getCategories("latin")[0],
    visibleCourseItems: markSelected(getItems("latin", LATIN_DANCES[0], getCategories("latin")[0]), []),
    selectedCourseItems: [],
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

  async loadData() {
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
        .map((item) => buildScheduleCard(item, reports));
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
    } catch (error) {
      this.setData({ loading: false, error: messageFor(error, "私教数据暂时无法读取，请稍后重试。") });
    }
  },

  retryLoad() { this.loadData(); },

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
    const selectedTime = Date.parse(`${selected.lessonDate}T${selected.startTime || "00:00"}:00+08:00`);
    const previousReport = this.data.reports.filter((item) => (
      getEntityId(item?.student) === selected.studentId
      && getEntityId(item?.schedule) !== selected.id
      && Date.parse(`${item.lessonDate}T${String(item.lessonTime || "00:00").slice(0, 5)}:00+08:00`) < selectedTime
    )).sort((a, b) => String(b.lessonDate).localeCompare(String(a.lessonDate)))[0] || null;
    const draft = this.readReportDraft(selected.id);
    const reportForm = draft?.reportForm || buildReportForm(report);
    const courseItems = draft?.selectedCourseItems || selectedCourseItems;
    this.setData({
      selectedSchedule: selected,
      previousReport,
      reportForm,
      selectedCourseItems: courseItems,
      visibleCourseItems: markSelected(this.data.visibleCourseItems, courseItems),
      notice: draft ? "已恢复这节私教课的本地草稿。" : ""
    });
    this.requestedScheduleId = selected.id;
  },

  closeScheduleDetail() {
    if (this.data.reportSaving) return;
    this.setData({ selectedSchedule: null, previousReport: null, reportForm: emptyReportForm(), selectedCourseItems: [], notice: "" });
    this.requestedScheduleId = "";
  },

  selectContentBranch(event) {
    const branch = String(event.currentTarget.dataset.branch || "");
    if (!BRANCHES.some((item) => item.key === branch)) return;
    const categoryOptions = getCategories(branch);
    const selectedCategory = categoryOptions[0];
    this.setData({ selectedContentBranch: branch, categoryOptions, selectedCategory, visibleCourseItems: markSelected(getItems(branch, this.data.selectedDance, selectedCategory), this.data.selectedCourseItems) });
  },
  selectDance(event) {
    const selectedDance = String(event.currentTarget.dataset.dance || "");
    if (!LATIN_DANCES.includes(selectedDance)) return;
    this.setData({ selectedDance, visibleCourseItems: markSelected(getItems(this.data.selectedContentBranch, selectedDance, this.data.selectedCategory), this.data.selectedCourseItems) });
  },
  selectContentCategory(event) {
    const selectedCategory = String(event.currentTarget.dataset.category || "");
    if (!this.data.categoryOptions.includes(selectedCategory)) return;
    this.setData({ selectedCategory, visibleCourseItems: markSelected(getItems(this.data.selectedContentBranch, this.data.selectedDance, selectedCategory), this.data.selectedCourseItems) });
  },
  toggleCourseItem(event) {
    const id = String(event.currentTarget.dataset.itemId || "");
    const existing = this.data.selectedCourseItems.find((item) => item.id === id);
    const source = this.data.visibleCourseItems.find((item) => item.id === id);
    if (!existing && !source) return;
    const selectedCourseItems = existing ? this.data.selectedCourseItems.filter((item) => item.id !== id) : [...this.data.selectedCourseItems, source];
    this.setData({ selectedCourseItems, visibleCourseItems: markSelected(this.data.visibleCourseItems, selectedCourseItems), notice: "" }, () => this.persistReportDraft());
  },
  updateReportField(event) {
    const field = String(event.currentTarget.dataset.field || "");
    if (!["trainingFocus", "professionalObservation", "nextGoal", "parentSummary"].includes(field)) return;
    this.setData({ [`reportForm.${field}`]: String(event.detail.value || ""), notice: "" }, () => this.persistReportDraft());
  },
  updateScore(event) {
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
        selectedCourseItems: Array.isArray(draft.selectedCourseItems) ? draft.selectedCourseItems.filter((item) => item?.id && item?.name).slice(0, 40) : []
      };
    } catch (error) { return null; }
  },
  persistReportDraft() {
    const scheduleId = this.data.selectedSchedule?.id;
    const key = getDraftKey(scheduleId);
    if (!key || this.data.reportSaving) return;
    try { wx.setStorageSync(key, { scheduleId, reportForm: this.data.reportForm, selectedCourseItems: this.data.selectedCourseItems, updatedAt: Date.now() }); } catch (error) { /* keep in-memory form */ }
  },
  clearReportDraft(scheduleId = this.data.selectedSchedule?.id) {
    const key = getDraftKey(scheduleId);
    if (!key) return;
    try { wx.removeStorageSync(key); } catch (error) { /* server record stays authoritative */ }
  },

  async saveReport() {
    if (this.data.reportSaving || !this.data.selectedSchedule) return;
    const scores = Object.fromEntries(SCORE_FIELDS.map(({ key }) => [key, normalizeScore(this.data.reportForm.scores[key])]));
    if (Object.values(scores).some((value) => value === null)) return this.setData({ notice: "请拖动并确认全部五维评分。" });
    if (!this.data.reportForm.professionalObservation.trim()) return this.setData({ notice: "请填写本节私教课的专业观察。" });
    const content = buildLessonContentPayload(this.data.selectedCourseItems);
    const existingReportId = getEntityId(this.data.selectedSchedule.report);
    const payload = {
      scheduleId: this.data.selectedSchedule.id,
      focusArea: [...content.danceTypes, ...content.actions.map((item) => item.name), this.data.reportForm.trainingFocus].filter(Boolean).join("、"),
      professionalObservation: this.data.reportForm.professionalObservation.trim(),
      nextGoal: this.data.reportForm.nextGoal.trim(),
      parentSummary: this.data.reportForm.parentSummary.trim(),
      lessonContent: { ...content, trainingFocus: this.data.reportForm.trainingFocus.trim() },
      scores,
      ratings: {
        bodyControl: Math.max(1, Math.min(5, Math.round(scores.physical / 25) || 1)),
        rhythm: Math.max(1, Math.min(5, Math.round(scores.coordination / 25) || 1)),
        detail: Math.max(1, Math.min(5, Math.round(scores.technique / 25) || 1))
      },
      status: "ready"
    };
    this.setData({ reportSaving: true, notice: "" });
    try {
      await teacherRequest({ path: existingReportId ? `/Teacher/PrivateLessonReport/${encodeURIComponent(existingReportId)}` : "/Teacher/PrivateLessonReport", method: existingReportId ? "PUT" : "POST", data: payload });
      const scheduleId = this.data.selectedSchedule.id;
      const successNotice = existingReportId ? "私教记录已更新并可从成长页回读。" : "私教记录已保存并可从成长页回读。";
      this.clearReportDraft(scheduleId);
      this.setData({ reportSaving: false });
      await this.loadData();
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
