const {
  ERROR_CODES,
  getTeacherSession,
  teacherRequest
} = require("../../utils/teacher-request");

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

const getEntityId = (value) => String(value?._id || value?.id || value || "");
const isExcusedAttendance = (value) => value === "absent" || value === "leave";
const getLocalDateText = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const getClassRecordSummary = (record) => [
  ...(Array.isArray(record?.danceTypes) ? record.danceTypes : []),
  ...(Array.isArray(record?.actions) ? record.actions.map((item) => item?.name) : []),
  record?.trainingFocus
].filter(Boolean).join("、");

const normalizeScore = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const score = Number(value);
  if (!Number.isFinite(score) || score < 0 || score > 100) return null;
  return Math.round(score);
};

const buildScoresForSubmit = (scores, attendance) => Object.fromEntries(
  SCORE_FIELDS.map(({ key }) => [key, isExcusedAttendance(attendance) ? 0 : (normalizeScore(scores[key]) ?? 0)])
);

const getErrorMessage = (error, fallback) => {
  if (error?.code === ERROR_CODES.SESSION_EXPIRED) return "登录状态已失效，请返回老师首页重新登录。";
  if (error?.code === ERROR_CODES.FORBIDDEN) return "当前老师无权操作该班级或学生。";
  if (error?.code === ERROR_CODES.NETWORK_ERROR) return "网络连接失败，请检查网络后重试。";
  if (error?.statusCode === 400) return error?.payload?.message || "提交内容不完整，请检查后重试。";
  if (error?.statusCode === 404) return error?.payload?.message || "未找到目标班级或学生。";
  return error?.payload?.message || fallback;
};

Page({
  data: {
    classId: "",
    studentId: "",
    danceClass: null,
    student: null,
    classLessonRecord: null,
    classLessonSummary: "",
    lessonDate: getLocalDateText(),
    loading: true,
    loadError: "",
    attendanceOptions: ATTENDANCE_OPTIONS,
    attendanceIndex: 0,
    attendance: "present",
    scoreFields: SCORE_FIELDS,
    scores: { ...EMPTY_SCORES },
    teacherObservationText: "",
    currentBlocker: "",
    nextLessonFocus: "",
    parentWechatCopy: "",
    parentDraftLoading: false,
    parentDraftSource: "",
    parentDraftNotice: "",
    saving: false,
    saved: false,
    saveError: "",
    saveSuccess: ""
  },

  onLoad(options) {
    wx.setNavigationBarTitle({ title: "课后评价" });
    const classId = String(options?.classId || "");
    const studentId = String(options?.studentId || "");
    const session = getTeacherSession();

    if (!classId || !studentId) {
      this.setData({ loading: false, loadError: "缺少班级或学生信息，无法进入课后评价。" });
      return;
    }
    if (!session?.token || !session?.teacher?.id) {
      this.setData({ loading: false, loadError: "登录状态已失效，请返回老师首页重新登录。" });
      return;
    }

    this.setData({ classId, studentId });
    this.loadContext();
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

      const session = getTeacherSession();
      const recordResponse = await teacherRequest({
        path: `/Teacher/ClassSessionReports/${encodeURIComponent(session.teacher.id)}?reportDate=${encodeURIComponent(this.data.lessonDate)}`
      });
      const reports = Array.isArray(recordResponse.data?.data) ? recordResponse.data.data : [];
      const classLessonRecord = reports.find((item) => getEntityId(item?.danceClass) === classId);
      if (!classLessonRecord) {
        this.setData({ loading: false, loadError: "请先在班级详情页保存当天班级共性记录，再填写学生个人反馈。" });
        return;
      }

      this.setData({
        danceClass,
        student,
        classLessonRecord,
        classLessonSummary: `${(classLessonRecord.danceTypes || []).join("、") || "未填写舞种"} · ${classLessonRecord.trainingFocus || "未填写训练重点"}`,
        loading: false,
        loadError: ""
      });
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

  changeAttendance(event) {
    if (this.data.saving || this.data.saved) return;
    const attendanceIndex = Number(event.detail.value || 0);
    const attendance = ATTENDANCE_OPTIONS[attendanceIndex]?.value || "present";
    this.setData({
      attendanceIndex,
      attendance,
      scores: isExcusedAttendance(attendance) ? { ...EMPTY_SCORES } : this.data.scores,
      saveError: ""
    });
  },

  updateScore(event) {
    if (this.data.saving || this.data.saved || isExcusedAttendance(this.data.attendance)) return;
    const key = String(event.currentTarget.dataset.key || "");
    if (!SCORE_FIELDS.some((field) => field.key === key)) return;
    const rawValue = String(event.detail.value || "").replace(/[^\d]/g, "").slice(0, 3);
    const numericValue = rawValue === "" ? "" : Math.min(100, Number(rawValue));
    this.setData({ [`scores.${key}`]: numericValue, saveError: "" });
  },

  updateObservation(event) {
    if (this.data.saving || this.data.saved) return;
    this.setData({ teacherObservationText: String(event.detail.value || ""), saveError: "" });
  },

  updateTextField(event) {
    if (this.data.saving || this.data.saved) return;
    const field = String(event.currentTarget.dataset.field || "");
    if (!["currentBlocker", "nextLessonFocus", "parentWechatCopy"].includes(field)) return;
    this.setData({ [field]: String(event.detail.value || ""), saveError: "", parentDraftNotice: "" });
  },

  async generateParentDraft() {
    if (this.data.parentDraftLoading || this.data.saving || this.data.saved) return;
    const observation = this.data.teacherObservationText.trim();
    if (!observation) {
      this.setData({ parentDraftNotice: "请先填写学生个人观察。" });
      return;
    }
    this.setData({ parentDraftLoading: true, parentDraftNotice: "" });
    try {
      const { data } = await teacherRequest({
        path: "/Teacher/ParentFeedbackDraft",
        method: "POST",
        data: {
          studentName: this.data.student?.name || "孩子",
          className: this.data.danceClass?.danceClassName || "",
          courseTime: this.data.lessonDate,
          attendanceStatus: this.data.attendance,
          trainingContent: getClassRecordSummary(this.data.classLessonRecord),
          observedChange: observation,
          nextGoal: this.data.nextLessonFocus.trim()
        }
      });
      const parentWechatCopy = String(data?.draftText || "").trim();
      const parentDraftSource = data?.source === "ai" ? "ai" : "fallback";
      this.setData({
        parentDraftLoading: false,
        parentWechatCopy,
        parentDraftSource,
        parentDraftNotice: parentDraftSource === "ai"
          ? "AI 家长文案草稿已生成，请老师确认和修改。"
          : "AI 暂不可用，已使用基础文案，请老师确认和修改。"
      });
    } catch (error) {
      this.setData({
        parentDraftLoading: false,
        parentDraftNotice: getErrorMessage(error, "家长文案暂时无法生成，请手动填写。")
      });
    }
  },

  copyParentWechatCopy() {
    const text = this.data.parentWechatCopy.trim();
    if (!text) {
      this.setData({ parentDraftNotice: "请先生成或填写家长文案。" });
      return;
    }
    wx.setClipboardData({
      data: text,
      success: () => this.setData({ parentDraftNotice: "家长文案已复制，可粘贴到微信。" }),
      fail: () => this.setData({ parentDraftNotice: "复制失败，请长按文案手动复制。" })
    });
  },

  validateForm() {
    if (!this.data.danceClass || !this.data.student) return "班级或学生信息尚未准备好。";
    if (!this.data.classLessonRecord?._id && !this.data.classLessonRecord?.id) return "当天班级共性记录尚未准备好。";
    if (!this.data.teacherObservationText.trim()) return "请填写这个学生的个人观察。";
    if (!isExcusedAttendance(this.data.attendance)) {
      const hasScore = SCORE_FIELDS.some(({ key }) => normalizeScore(this.data.scores[key]) !== null);
      if (!hasScore) return "出勤或迟到时，请至少填写一项五维评分。";
    }
    return "";
  },

  async submitRecord() {
    if (this.data.saving || this.data.saved) return;
    const validationMessage = this.validateForm();
    if (validationMessage) {
      this.setData({ saveError: validationMessage });
      return;
    }

    const payload = {
      student: this.data.studentId,
      danceClass: this.data.classId,
      studentName: this.data.student?.name || "",
      className: this.data.danceClass?.danceClassName || "",
      classLessonRecordId: getEntityId(this.data.classLessonRecord),
      courseTime: new Date().toISOString(),
      attendance: { status: this.data.attendance },
      scores: buildScoresForSubmit(this.data.scores, this.data.attendance),
      actions: [],
      teacherComment: "",
      teacherObservationText: this.data.teacherObservationText.trim(),
      internalAdviceCard: {
        currentBlocker: this.data.currentBlocker.trim(),
        nextLessonFocus: this.data.nextLessonFocus.trim()
      },
      parentWechatCopy: this.data.parentWechatCopy.trim(),
      growthFeedback: {
        trainingContent: getClassRecordSummary(this.data.classLessonRecord),
        observedChange: this.data.teacherObservationText.trim(),
        nextGoal: this.data.nextLessonFocus.trim(),
        parentMessage: this.data.parentWechatCopy.trim()
      },
      saveStatus: "saved"
    };

    this.setData({ saving: true, saveError: "", saveSuccess: "" });
    try {
      await teacherRequest({ path: "/ProgressCreate", method: "POST", data: payload });
      this.setData({ saving: false, saved: true, saveSuccess: "学生个人反馈已保存，并继承当天班级内容。" });
    } catch (error) {
      this.setData({
        saving: false,
        saveError: getErrorMessage(error, "课后记录保存失败，请稍后重试。")
      });
    }
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  }
});
