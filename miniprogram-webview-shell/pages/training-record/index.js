const {
  ERROR_CODES,
  getTeacherSession,
  getMatchingLessonContext,
  teacherRequest
} = require("../../utils/teacher-request");
const {
  buildBasicDraft,
  buildDraftContextKey,
  validateDraftFacts
} = require("../../utils/parent-draft");
const { COLORS } = require("../../utils/orpheus-ui");
const { buildTeacherGuidance } = require("../../utils/teacher-guidance");
const {
  STATUS_OPTIONS,
  buildActionAssessments,
  buildAssessmentPayload,
  buildGuidedSummary
} = require("../../utils/guided-evaluation");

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

const getEntityId = (value) => String(value?._id || value?.id || value || "");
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

const getPreviousTeachingMemory = (records, { classId, courseTime } = {}) => {
  const currentTime = Date.parse(courseTime || "");
  if (!classId || Number.isNaN(currentTime)) return null;
  const previous = (Array.isArray(records) ? records : [])
    .filter((record) => (
      String(record?.classId || "") === classId
      && getEntityId(record?.classLessonRecordId)
      && !Number.isNaN(Date.parse(record?.courseTime || ""))
      && Date.parse(record.courseTime) < currentTime
    ))
    .sort((left, right) => Date.parse(right.courseTime) - Date.parse(left.courseTime))[0];
  if (!previous) return null;
  const previousDate = new Date(previous.courseTime);
  return {
    dateText: Number.isNaN(previousDate.getTime())
      ? "上节课"
      : `${previousDate.getMonth() + 1}月${previousDate.getDate()}日`,
    visibleChange: previous.growthFeedback?.observedChange
      || previous.teacherObservationText
      || "未填写可见变化",
    currentBlocker: previous.internalAdviceCard?.currentBlocker || "未填写当前卡点",
    suggestedFocus: previous.internalAdviceCard?.nextLessonFocus
      || previous.growthFeedback?.nextGoal
      || "未填写建议重点",
    parentSupportSuggestion: previous.internalAdviceCard?.parentSupportSuggestion
      || previous.growthFeedback?.parentSupport
      || "未填写家长配合建议"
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
  SCORE_FIELDS.map(({ key }) => [key, isExcusedAttendance(attendance) ? 0 : (normalizeScore(scores[key]) ?? 0)])
);

const buildScoreEvidenceForSubmit = (scores, attendance) => ({
  version: "v1",
  presence: Object.fromEntries(SCORE_FIELDS.map(({ key }) => [
    key,
    !isExcusedAttendance(attendance) && normalizeScore(scores[key]) !== null
  ]))
});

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
      showTextDetails: draft.showTextDetails === true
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
    parentDraftLoading: false,
    parentDraftSource: "",
    parentDraftNotice: "",
    parentDraftGeneration: 0,
    brandPrimary: COLORS.brandPrimary,
    controlTrack: COLORS.border,
    saving: false,
    saved: false,
    saveError: "",
    saveSuccess: "",
    savedRecordId: "",
    readBackVerified: false,
    guidanceText: ""
  },

  onLoad(options) {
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
      let classLessonRecord = null;
      try {
        const session = getTeacherSession();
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

      const progressResponse = await teacherRequest({
        path: `/Teacher/StudentProgress?studentId=${encodeURIComponent(studentId)}&page=1&limit=50`
      });
      const courseTime = buildCourseTime(this.data);
      const progressRecords = Array.isArray(progressResponse.data?.records) ? progressResponse.data.records : [];
      const existingRecord = progressRecords.find((record) => (
        String(record.student?.id || "") === studentId
        && String(record.classId || "") === classId
        && (record.lessonKey === lessonKey || (
          !record.lessonKey && Date.parse(record.courseTime || "") === Date.parse(courseTime)
        ))
      ));
      const attendance = existingRecord?.attendanceStatus || "present";
      const attendanceIndex = Math.max(ATTENDANCE_OPTIONS.findIndex((item) => item.value === attendance), 0);
      const classLessonContextConflict = "";
      const exactClassLessonRecord = classLessonRecord;
      const exactClassLessonRecordId = getEntityId(exactClassLessonRecord);
      const existingContextVerified = Boolean(existingRecord
        && exactClassLessonRecordId
        && getEntityId(existingRecord.classLessonRecordId) === exactClassLessonRecordId
        && existingRecord.lessonKey === lessonKey
        && (exactClassLessonRecord?.lessonKey === lessonKey || exactClassLessonRecord?.scheduleText === scheduleText));
      const localDraft = existingRecord ? null : readEvaluationDraft({ ...this.data, classId, studentId });
      const lessonActions = existingRecord?.inheritedLessonContent?.actions
        || exactClassLessonRecord?.actions
        || [];
      const actionAssessments = buildActionAssessments(
        lessonActions,
        existingRecord?.actionAssessments || localDraft?.actionAssessments || []
      );
      const showAllActions = existingRecord ? false : localDraft?.showAllActions === true;
      const guidedSummary = buildGuidedSummary({ studentName: student.name, assessments: actionAssessments });

      this.setData({
        danceClass,
        student,
        classLessonRecord: exactClassLessonRecord,
        classLessonContextConflict,
        actionAssessments,
        visibleActionAssessments: showAllActions ? actionAssessments : actionAssessments.slice(0, 7),
        hiddenActionCount: Math.max(actionAssessments.length - 7, 0),
        showAllActions,
        showTextDetails: existingRecord ? true : localDraft?.showTextDetails === true,
        guidedSummary,
        classLessonSummary: exactClassLessonRecord
          ? `${(exactClassLessonRecord.danceTypes || []).join("、") || "未填写舞种"} · ${exactClassLessonRecord.trainingFocus || "未填写训练重点"}`
          : "本节课未填写班级共性记录，可直接保存学生个人评价。",
        previousTeachingMemory: getPreviousTeachingMemory(progressRecords, { classId, courseTime }),
        loading: false,
        loadError: "",
        ...(existingRecord ? {
          attendance,
          attendanceIndex,
          scores: buildScoresForDisplay(existingRecord),
          teacherObservationText: existingRecord.teacherObservationText || existingRecord.teacherComment || "",
          visibleChange: existingRecord.growthFeedback?.observedChange || "",
          currentBlocker: existingRecord.internalAdviceCard?.currentBlocker || "",
          nextLessonFocus: existingRecord.internalAdviceCard?.nextLessonFocus || existingRecord.growthFeedback?.nextGoal || "",
          parentSupportSuggestion: existingRecord.internalAdviceCard?.parentSupportSuggestion
            || existingRecord.growthFeedback?.parentSupport
            || "",
          parentWechatCopy: existingRecord.parentWechatCopy || existingRecord.growthFeedback?.parentMessage || "",
          saved: true,
          savedRecordId: String(existingRecord.id || ""),
          readBackVerified: existingContextVerified,
          saveSuccess: existingContextVerified ? "已加载并核对这节课已有的学生评价。" : "",
          guidanceText: buildTeacherGuidance({ page: "training-record", completed: existingContextVerified }),
          saveError: existingContextVerified ? "" : "已有评价缺少可核对的完整后端课次上下文，请勿重复保存。"
        } : localDraft ? {
          ...localDraft,
          saveSuccess: "已恢复这名学员在本节课的本地草稿。"
        } : {
          guidanceText: buildTeacherGuidance({ page: "training-record", completed: false })
        })
      });
      if (existingRecord) this.clearEvaluationDraft();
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
      scores: isExcusedAttendance(attendance)
        ? { ...EMPTY_SCORES }
        : (SCORE_FIELDS.some(({ key }) => normalizeScore(this.data.scores[key]) !== null)
          ? this.data.scores
          : { ...EMPTY_SCORES }),
      saveError: ""
    }, () => this.persistEvaluationDraft());
  },

  updateScore(event) {
    if (this.data.saving || this.data.saved || isExcusedAttendance(this.data.attendance)) return;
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
    if (this.data.saving || this.data.saved) return;
    const actionKey = String(event.currentTarget.dataset.actionKey || "");
    const status = String(event.currentTarget.dataset.status || "");
    if (!STATUS_OPTIONS.some((item) => item.value === status)) return;
    this.setActionAssessments(this.data.actionAssessments.map((item) => (
      item.actionKey === actionKey ? { ...item, status } : item
    )));
  },

  toggleActionFlag(event) {
    if (this.data.saving || this.data.saved) return;
    const actionKey = String(event.currentTarget.dataset.actionKey || "");
    const field = String(event.currentTarget.dataset.field || "");
    if (!['hasIssue', 'needsReview'].includes(field)) return;
    this.setActionAssessments(this.data.actionAssessments.map((item) => (
      item.actionKey === actionKey ? { ...item, [field]: !item[field] } : item
    )));
  },

  toggleAllActions() {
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
    if (this.data.saving || this.data.saved || isExcusedAttendance(this.data.attendance) || !this.data.guidedSummary) return;
    const facts = this.getEffectiveFacts();
    this.setData({
      ...facts,
      showTextDetails: true,
      parentDraftSource: "guided",
      parentDraftNotice: "已按点选事实生成草稿；老师可以继续修改。"
    }, () => this.persistEvaluationDraft());
  },

  updateObservation(event) {
    if (this.data.saving || this.data.saved) return;
    this.setData({ teacherObservationText: String(event.detail.value || ""), saveError: "" }, () => this.persistEvaluationDraft());
  },

  updateTextField(event) {
    if (this.data.saving) return;
    const field = String(event.currentTarget.dataset.field || "");
    if (!["visibleChange", "currentBlocker", "nextLessonFocus", "parentSupportSuggestion", "parentWechatCopy"].includes(field)) return;
    if (this.data.saved && field !== "parentWechatCopy") return;
    this.setData({ [field]: String(event.detail.value || ""), saveError: "", parentDraftNotice: "" }, () => this.persistEvaluationDraft());
  },

  persistEvaluationDraft() {
    if (this.data.saved || this.data.loading || !this.data.classId || !this.data.studentId) return;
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

  async generateParentDraft() {
    if (this.data.parentDraftLoading || this.data.saving) return;
    const effectiveFacts = this.getEffectiveFacts();
    const draftFacts = {
      studentName: this.data.student?.name || "孩子",
      trainingContent: getClassRecordSummary(this.data.classLessonRecord),
      observation: effectiveFacts.visibleChange || effectiveFacts.teacherObservationText,
      nextGoal: effectiveFacts.nextLessonFocus,
      parentSupport: effectiveFacts.parentSupportSuggestion
    };
    const validationMessage = validateDraftFacts(draftFacts);
    if (validationMessage) {
      this.setData({ parentDraftNotice: validationMessage });
      return;
    }
    const requestId = (this.parentDraftRequestId || 0) + 1;
    this.parentDraftRequestId = requestId;
    const requestContextKey = buildDraftContextKey(this.data);
    const generationIndex = Number(this.data.parentDraftGeneration || 0);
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
          trainingContent: draftFacts.trainingContent,
          observedChange: draftFacts.observation,
          completion: effectiveFacts.currentBlocker,
          nextGoal: draftFacts.nextGoal,
          parentSupport: draftFacts.parentSupport,
          generationAngle: generationIndex % 2 === 0
            ? "先写课堂观察，再写下一步建议；避免复用上一版句式。"
            : "先写学生变化，再补班级重点和家庭配合；避免复用上一版句式。"
        }
      });
      if (requestId !== this.parentDraftRequestId) return;
      if (requestContextKey !== buildDraftContextKey(this.data)) {
        this.setData({
          parentDraftLoading: false,
          parentDraftNotice: "课程或学生上下文已变化，请在当前页面重新生成草稿。"
        });
        return;
      }
      const serverDraft = String(data?.draftText || "").trim();
      const aiDraftIsNew = data?.source === "ai"
        && serverDraft
        && serverDraft !== this.data.parentWechatCopy.trim();
      const parentDraftSource = aiDraftIsNew ? "ai" : "fallback";
      const parentWechatCopy = aiDraftIsNew
        ? serverDraft
        : buildBasicDraft(draftFacts, generationIndex);
      this.setData({
        parentDraftLoading: false,
        parentWechatCopy,
        parentDraftSource,
        parentDraftGeneration: generationIndex + 1,
        parentDraftNotice: parentDraftSource === "ai"
          ? "AI 家长文案草稿已生成，请老师确认和修改。"
          : "AI 暂不可用或未返回新内容，已重新组织另一版基础文案；请老师确认和修改。"
      });
    } catch (error) {
      if (requestId !== this.parentDraftRequestId) return;
      if (requestContextKey !== buildDraftContextKey(this.data)) {
        this.setData({
          parentDraftLoading: false,
          parentDraftNotice: "课程或学生上下文已变化，请在当前页面重新生成草稿。"
        });
        return;
      }
      if (error?.code === ERROR_CODES.NETWORK_ERROR) {
        this.setData({
          parentDraftLoading: false,
          parentWechatCopy: buildBasicDraft(draftFacts, generationIndex),
          parentDraftSource: "fallback",
          parentDraftGeneration: generationIndex + 1,
          parentDraftNotice: "网络异常，已重新组织基础文案；可继续编辑、复制或稍后重试 AI。"
        });
        return;
      }
      this.setData({
        parentDraftLoading: false,
        parentDraftNotice: getErrorMessage(error, "AI 上游暂不可用，请稍后重试；当前草稿已保留。")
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

  validateForm(facts = this.getEffectiveFacts()) {
    if (!this.data.danceClass || !this.data.student) return "班级或学生信息尚未准备好。";
    if (!this.data.lessonDate || !this.data.startTime || !this.data.endTime) return "课程日期或时间不完整。";
    if (this.data.classLessonContextConflict) return this.data.classLessonContextConflict;
    if (!isExcusedAttendance(this.data.attendance)) {
      const hasScore = SCORE_FIELDS.some(({ key }) => normalizeScore(this.data.scores[key]) !== null);
      if (!hasScore) return "出勤或迟到时，请至少填写一项五维评分。";
      const assessmentPayload = buildAssessmentPayload(this.data.actionAssessments);
      if (this.data.actionAssessments.length && !assessmentPayload.length) {
        return "请先点选至少一个本节动作的掌握状态，再按需标记卡点或下节复习。";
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
    if (this.data.saving || this.data.saved) return;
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
    this.setData({ ...effectiveFacts, saving: true, saveError: "", saveSuccess: "" });
    let classLessonRecord = null;
    try {
      classLessonRecord = await this.ensureClassLessonContextRecord();
    } catch (error) {
      this.setData({
        saving: false,
        saveError: getErrorMessage(error, error?.message || "课程上下文无法保存，请稍后重试。")
      });
      return;
    }
    const classLessonRecordId = getEntityId(classLessonRecord);
    const payload = {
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
        : buildAssessmentPayload(this.data.actionAssessments),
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
      saveStatus: "saved"
    };

    let savedRecordId = "";
    try {
      const { data: savedRecord } = await teacherRequest({
        path: "/Teacher/StudentProgress",
        method: "POST",
        data: payload
      });
      savedRecordId = getEntityId(savedRecord);
      if (!savedRecordId) throw new Error("保存响应缺少记录标识。");
      this.setData({
        saving: false,
        saved: true,
        savedRecordId,
        saveSuccess: "学生个人反馈已保存，正在回读确认。"
      });
      this.clearEvaluationDraft();
    } catch (error) {
      this.setData({
        saving: false,
        saveError: getErrorMessage(error, "课后记录保存失败，请稍后重试。")
      });
      return;
    }

    try {
      await this.verifySavedRecord(savedRecordId, courseTime);
    } catch (error) {
      this.setData({
        saving: false,
        saveError: getErrorMessage(error, "评价已保存，但成长回读暂时失败，请重试回读。")
      });
    }
  },

  async verifySavedRecord(savedRecordId, courseTime = buildCourseTime(this.data)) {
    if (!savedRecordId || !courseTime) throw new Error("缺少保存记录或课程时间，无法回读。");
      const session = getTeacherSession();
      const [progressResponse, classRecordResponse] = await Promise.all([
        teacherRequest({
          path: `/Teacher/StudentProgress?studentId=${encodeURIComponent(this.data.studentId)}&page=1&limit=50`
        }),
        teacherRequest({
          path: `/Teacher/ClassSessionReports/${encodeURIComponent(session.teacher.id)}?reportDate=${encodeURIComponent(this.data.lessonDate)}`
        })
      ]);
      const readBack = progressResponse.data;
      const matching = (Array.isArray(readBack?.records) ? readBack.records : []).find((record) => (
        String(record.id || "") === savedRecordId
        && String(record.student?.id || "") === this.data.studentId
        && String(record.classId || "") === this.data.classId
        && record.lessonKey === buildLessonKey(this.data)
        && Date.parse(record.courseTime || "") === Date.parse(courseTime)
      ));
      const classLessonRecordId = getEntityId(matching?.classLessonRecordId);
      const lessonKey = buildLessonKey(this.data);
      const scheduleText = buildLessonScheduleText(this.data);
      const reports = Array.isArray(classRecordResponse.data?.data) ? classRecordResponse.data.data : [];
      const contextRecord = reports.find((record) => getEntityId(record) === classLessonRecordId);
      const expectedAssessments = (isExcusedAttendance(this.data.attendance)
        ? []
        : buildAssessmentPayload(this.data.actionAssessments))
        .slice()
        .sort((left, right) => left.actionKey.localeCompare(right.actionKey));
      const returnedAssessments = (Array.isArray(matching?.actionAssessments) ? matching.actionAssessments : [])
        .map(({ actionKey, status, hasIssue, needsReview, note }) => ({
          actionKey,
          status,
          hasIssue,
          needsReview,
          note: note || ""
        }))
        .sort((left, right) => String(left.actionKey).localeCompare(String(right.actionKey)));
      const expectedScoreEvidence = buildScoreEvidenceForSubmit(this.data.scores, this.data.attendance).presence;
      const expectedScores = buildScoresForSubmit(this.data.scores, this.data.attendance);
      const returnedScoreEvidence = matching?.scoreEvidence?.presence || {};
      const returnedAttendance = matching?.attendanceStatus || matching?.attendance?.status || "";
      const actionReadBackMatches = JSON.stringify(returnedAssessments) === JSON.stringify(expectedAssessments);
      const scoreEvidenceMatches = SCORE_FIELDS.every(({ key }) => (
        returnedScoreEvidence[key] === expectedScoreEvidence[key]
      ));
      const scoreValuesMatch = SCORE_FIELDS.every(({ key }) => (
        expectedScoreEvidence[key] !== true
        || normalizeScore(matching?.scores?.[key]) === normalizeScore(expectedScores[key])
      ));
      if (!matching
        || !classLessonRecordId
        || contextRecord?.lessonKey !== lessonKey
        || contextRecord?.scheduleText !== scheduleText
        || !actionReadBackMatches
        || !scoreEvidenceMatches
        || !scoreValuesMatch
        || String(matching?.teacher?.id || "") !== String(session?.teacher?.id || "")
        || returnedAttendance !== this.data.attendance
        || matching.teacherObservationText !== this.data.teacherObservationText.trim()
        || matching.parentWechatCopy !== this.data.parentWechatCopy.trim()
        || matching.growthFeedback?.observedChange !== this.data.visibleChange.trim()
        || matching.growthFeedback?.nextGoal !== this.data.nextLessonFocus.trim()
        || matching.growthFeedback?.parentSupport !== this.data.parentSupportSuggestion.trim()
        || matching.growthFeedback?.parentMessage !== this.data.parentWechatCopy.trim()
        || matching.internalAdviceCard?.currentBlocker !== this.data.currentBlocker.trim()
        || matching.internalAdviceCard?.nextLessonFocus !== this.data.nextLessonFocus.trim()
        || matching.internalAdviceCard?.parentSupportSuggestion !== this.data.parentSupportSuggestion.trim()
        || matching.internalAdviceCard?.status !== "confirmed"
        || matching.internalAdviceCard?.source !== "rule_based"
        || Number.isNaN(Date.parse(matching.internalAdviceCard?.confirmedAt || ""))) {
        throw new Error("保存成功，但未能从后端回读同一完整课程上下文。");
      }
      this.setData({
        saving: false,
        saved: true,
        savedRecordId,
        readBackVerified: true,
        saveSuccess: "学生个人反馈已保存，并已从安全接口回读确认。",
        guidanceText: buildTeacherGuidance({ page: "training-record", completed: true })
      });
  },

  retryReadBack() {
    if (!this.data.savedRecordId || this.data.readBackVerified) return;
    this.setData({ saveError: "", saveSuccess: "正在重新读取已保存的成长记录…" });
    this.verifySavedRecord(this.data.savedRecordId).catch((error) => {
      this.setData({ saveError: getErrorMessage(error, "成长回读仍不可用，请稍后重试。") });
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
