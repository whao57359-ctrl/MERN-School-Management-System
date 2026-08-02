const {
  ERROR_CODES,
  getTeacherSession,
  getMatchingLessonContext,
  requestExternalOutputAttempt,
  teacherRequest
} = require("../../utils/teacher-request");
const { buildPreclassMemory } = require("../../utils/preclass-memory");
const { normalizeAiDraftTrace, isPendingAiDraft } = require("../../utils/ai-draft-trace");
const {
  buildClassroomFactPayload,
  hasClassroomFact
} = require("../../utils/classroom-fact-contract");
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
const { COLORS } = require("../../utils/orpheus-ui");
const {
  getCustomCourseActions,
  addCustomCourseAction,
  deleteCustomCourseAction
} = require("../../utils/custom-course-actions");
const GENDER_OPTIONS = [
  { label: "未选择", value: "" },
  { label: "女", value: "女" },
  { label: "男", value: "男" }
];
const PROJECT_OPTIONS = [
  { label: "未选择", value: "" },
  ...["拉丁舞", "芭蕾", "街舞", "中国舞", "爵士舞", "其他"].map((value) => ({ label: value, value }))
];
const STATUS_OPTIONS = [
  { label: "在读", value: "active" },
  { label: "暂停", value: "paused" }
];

const createEmptyClassRecordForm = () => ({
  danceTypesText: "",
  actionsText: "",
  trainingFocus: "",
  musicSpeed: "",
  fitnessItemsText: "",
  classObservationText: "",
  classGroupCopy: ""
});

const getEntityId = (value) => String(value?._id || value?.id || value || "");
const getErrorMessage = (error, fallback) => String(error?.message || "").trim() || fallback;

const buildLessonKey = ({ classId, lessonDate, startTime, endTime } = {}) => (
  ["native-v1", classId, lessonDate, startTime, endTime].map((value) => String(value || "")).join("|")
);

const buildLessonScheduleText = ({ lessonDate, startTime, endTime } = {}) => (
  `${lessonDate} ${startTime}-${endTime}`
);

const buildCourseTime = ({ lessonDate, startTime } = {}) => (
  /^\d{4}-\d{2}-\d{2}$/.test(lessonDate || "") && /^\d{2}:\d{2}$/.test(startTime || "")
    ? `${lessonDate}T${startTime}:00+08:00`
    : ""
);

const buildClassRecordForm = (record = {}) => ({
  danceTypesText: (Array.isArray(record.danceTypes) ? record.danceTypes : []).join("、"),
  actionsText: (Array.isArray(record.actions) ? record.actions : [])
    .map((action) => String(action?.name || "").trim())
    .filter(Boolean)
    .join("、"),
  trainingFocus: String(record.trainingFocus || ""),
  musicSpeed: String(record.musicSpeed || ""),
  fitnessItemsText: (Array.isArray(record.fitnessItems) ? record.fitnessItems : []).join("、"),
  classObservationText: String(record.classObservationText || ""),
  classGroupCopy: String(record.classGroupCopy || record.generatedText || "")
});

const createEmptyStudentForm = () => ({
  name: "",
  gender: "",
  age: "",
  grade: "",
  guardianName: "",
  project: "",
  status: "active"
});

const DECLARATION_ACKNOWLEDGEMENT_KEY = "minorDataDeclarationAcknowledgement:v1";
const MINOR_DATA_RECONFIRMATION_CODES = new Set([
  "MINOR_DATA_AUTHORIZATION_REQUIRED",
  "MINOR_DATA_DECLARATION_EXPIRED",
  "MINOR_DATA_DECLARATION_REVOKED"
]);

const getDeclarationOverview = (payload) => (
  payload?.data && typeof payload.data === "object" ? payload.data : payload
);

const getEffectiveWorkspaceDeclaration = (overview, now = Date.now()) => (
  Array.isArray(overview?.declarations) ? overview.declarations.find((declaration) => (
    declaration?.status === "ACTIVE"
    && declaration?.scopeType === "WORKSPACE"
    && new Date(declaration.expiresAt || "").getTime() > now
  )) || null : null
);

const getDeclarationAcknowledgementKey = () => {
  const session = getTeacherSession();
  const accountId = String(session?.account?.id || "").trim();
  const workspaceId = String(session?.workspace?.id || "").trim();
  return accountId && workspaceId ? `${DECLARATION_ACKNOWLEDGEMENT_KEY}:${accountId}:${workspaceId}` : "";
};

const getDeclarationAcknowledgement = (now = Date.now()) => {
  const key = getDeclarationAcknowledgementKey();
  if (!key || typeof wx === "undefined" || typeof wx.getStorageSync !== "function") return null;
  const acknowledgement = wx.getStorageSync(key);
  if (!acknowledgement || typeof acknowledgement !== "object"
    || new Date(acknowledgement.expiresAt || "").getTime() <= now) {
    if (typeof wx.removeStorageSync === "function") wx.removeStorageSync(key);
    return null;
  }
  return acknowledgement;
};

const saveDeclarationAcknowledgement = (declaration) => {
  const key = getDeclarationAcknowledgementKey();
  if (!key || !declaration?.id || typeof wx === "undefined" || typeof wx.setStorageSync !== "function") return;
  wx.setStorageSync(key, {
    declarationId: String(declaration.id),
    expiresAt: declaration.expiresAt
  });
};

const clearDeclarationAcknowledgement = () => {
  const key = getDeclarationAcknowledgementKey();
  if (key && typeof wx !== "undefined" && typeof wx.removeStorageSync === "function") {
    wx.removeStorageSync(key);
  }
};

const requiresMinorDataReconfirmation = (error) => (
  MINOR_DATA_RECONFIRMATION_CODES.has(String(error?.payload?.code || ""))
);

const findOptionIndex = (options, value) => {
  const index = options.findIndex((option) => option.value === value);
  return index >= 0 ? index : 0;
};

const courseItemKey = (item = {}) => [item.branch, item.dance, item.category, item.name]
  .map((value) => String(value || ""))
  .join("|");
const markSelectedCourseItems = (items, selectedItems) => {
  const selectedKeys = new Set((Array.isArray(selectedItems) ? selectedItems : []).map(courseItemKey));
  return (Array.isArray(items) ? items : []).map((item) => ({ ...item, selected: selectedKeys.has(courseItemKey(item)) }));
};

const getVisibleCourseItems = ({ primary, secondary, selectedItems } = {}) => {
  const scopes = getMenuCustomScopes(primary, secondary);
  if (!scopes.length) return [];
  const teacherId = getTeacherSession()?.teacher?.id;
  const presetItems = getMenuItems(primary, secondary);
  const customItems = scopes.flatMap((scope) => getCustomCourseActions({ teacherId, ...scope }).map((item) => ({
    ...item,
    primary,
    secondary,
    source: "自定义"
  })));
  return markSelectedCourseItems([...presetItems, ...customItems], selectedItems);
};

const buildScheduleItems = (danceClass) => {
  const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
    ? danceClass.weeklyScheduleSlots.filter((slot) => slot?.dayOfWeek)
    : [];

  if (weeklySlots.length > 0) {
    return weeklySlots.map((slot, index) => ({
      key: `${slot.dayOfWeek}-${slot.startTime || "待定"}-${index}`,
      dayOfWeek: slot.dayOfWeek,
      time: `${slot.startTime || "待定"}-${slot.endTime || "待定"}`
    }));
  }

  return (Array.isArray(danceClass?.scheduleDays) ? danceClass.scheduleDays : []).map((dayOfWeek, index) => ({
    key: `${dayOfWeek}-${index}`,
    dayOfWeek,
    time: `${danceClass?.startTime || "待定"}-${danceClass?.endTime || "待定"}`
  }));
};

const buildStudentCard = (student, teacherId) => {
  const id = String(student?._id || student?.id || "");
  const name = student?.name || "未命名学生";
  const details = [student?.grade, student?.project].filter(Boolean);
  const palette = getCardPalette({ teacherId, type: "student", entityId: id, fallbackSeed: id || name });
  return {
    id,
    name,
    initial: name.slice(0, 1),
    detailText: details.join(" · ") || "学生信息待补充",
    statusText: student?.status === "paused" ? "暂停" : "在读",
    isPaused: student?.status === "paused",
    evaluationCompleted: false,
    evaluationStatusText: "待评价",
    avatarColor: palette.swatch,
    cardStyle: getCardStyle(palette),
    colorKey: palette.key,
    colorLabel: palette.label,
    formData: {
      name,
      gender: String(student?.gender || ""),
      age: String(student?.age || ""),
      grade: String(student?.grade || ""),
      guardianName: String(student?.guardianName || ""),
      project: String(student?.project || ""),
      status: student?.status === "paused" ? "paused" : "active"
    }
  };
};

Page({
  data: {
    classId: "",
    lessonContext: null,
    hasLessonContext: false,
    lessonDate: "",
    lessonTimeText: "",
    danceClass: null,
    scheduleItems: [],
    classCardBackground: COLORS.brandPrimarySoft,
    classCardBorder: COLORS.border,
    classAccentColor: COLORS.brandPrimary,
    studentCards: [],
    colorOptions: getColorOptions(),
    studentColorPickerId: "",
    studentColorPickerName: "",
    studentsLoading: false,
    studentError: "",
    showStudentForm: false,
    studentFormMode: "create",
    editingStudentId: "",
    studentForm: createEmptyStudentForm(),
    genderOptions: GENDER_OPTIONS,
    projectOptions: PROJECT_OPTIONS,
    statusOptions: STATUS_OPTIONS,
    genderIndex: 0,
    projectIndex: 0,
    statusIndex: 0,
    studentSaving: false,
    studentSaveError: "",
    studentSaveSuccess: "",
    classRecordDate: "",
    classRecordLoading: false,
    classRecordLoaded: false,
    classRecordContextConflict: false,
    classLessonRecordId: "",
    classDraftTrace: null,
    classDraftLoading: false,
    classRecordForm: createEmptyClassRecordForm(),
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
    classRecordSaving: false,
    classRecordError: "",
    classRecordSuccess: "",
    lessonProgressLoading: false,
    lessonProgressError: "",
    preclassMemoryLoading: false,
    preclassMemoryState: "empty",
    preclassMemoryError: "",
    preclassClassMemory: null,
    preclassStudentMemories: [],
    preclassStudentRemainingCount: 0,
    copyStatus: "",
    loading: true,
    error: ""
  },

  onLoad(options) {
    wx.setNavigationBarTitle({ title: "班级详情" });
    const classId = options?.classId || "";
    const session = getTeacherSession();

    if (!classId) {
      this.setData({ loading: false, error: "未找到要查看的班级。" });
      return;
    }
    if (!session?.token || !session?.teacher?.id) {
      this.setData({ loading: false, error: "登录状态已失效，请返回老师首页重新登录。" });
      return;
    }

    const lessonContext = getMatchingLessonContext(options);
    this.setData({
      classId,
      lessonContext,
      hasLessonContext: Boolean(lessonContext),
      lessonDate: lessonContext?.lessonDate || "",
      lessonTimeText: lessonContext ? `${lessonContext.startTime}-${lessonContext.endTime}` : "",
      classRecordDate: lessonContext?.lessonDate || "",
      visibleCourseItems: getVisibleCourseItems({
        primary: this.data.selectedContentBranch,
        secondary: this.data.selectedContentSecondary,
        selectedItems: this.data.selectedCourseItems
      })
    });
    this.loadClass(classId);
  },

  onShow() {
    if (!this.data.danceClass || !this.data.hasLessonContext || !this.data.lessonContext) return;
    const lessonContext = getMatchingLessonContext(this.data.lessonContext);
    if (!lessonContext) {
      this.setData({
        preclassMemoryState: "ambiguous",
        preclassMemoryError: "当前课程上下文已变化，请返回课表重新选择课程。",
        preclassClassMemory: null,
        preclassStudentMemories: [],
        preclassStudentRemainingCount: 0
      });
      return;
    }
    this.loadPreclassMemory().then(() => this.loadLessonProgressStatus());
  },

  async loadClass(classId) {
    this.setData({ loading: true, error: "" });
    try {
      const { data } = await teacherRequest({
        path: ({ teacher }) => `/Teacher/DanceClasses/${encodeURIComponent(teacher.id)}`
      });
      if (Array.isArray(data)) {
        const danceClass = data.find((item) => String(item?._id || item?.id || "") === String(classId));
        if (danceClass) {
          const session = getTeacherSession();
          const classPalette = getCardPalette({ teacherId: session?.teacher?.id, type: "class", entityId: classId, fallbackSeed: classId });
          this.setData({
            danceClass,
            scheduleItems: buildScheduleItems(danceClass),
            classCardBackground: classPalette.background,
            classCardBorder: classPalette.border,
            classAccentColor: classPalette.accent,
            loading: false
          });
          await Promise.all([
            this.loadStudents(classId),
            this.data.hasLessonContext ? this.loadClassRecord(classId) : Promise.resolve()
          ]);
          if (this.data.hasLessonContext) {
            await this.loadPreclassMemory();
            await this.loadLessonProgressStatus();
          }
          return;
        }
        this.setData({ loading: false, error: "当前老师无权查看该班级。" });
        return;
      }
      this.setData({ loading: false, error: "班级信息暂时无法读取，请稍后重试。" });
    } catch (error) {
      if (error?.code === ERROR_CODES.SESSION_EXPIRED) {
        this.setData({ loading: false, error: "登录状态已失效，请返回老师首页重新登录。" });
        return;
      }
      this.setData({
        loading: false,
        error: error?.code === ERROR_CODES.FORBIDDEN
          ? "当前老师无权查看该班级。"
          : "班级信息暂时无法读取，请稍后重试。"
      });
    }
  },

  async loadClassRecord(classId) {
    const session = getTeacherSession();
    if (!session?.teacher?.id || !classId || !this.data.classRecordDate) return;
    this.setData({ classRecordLoading: true, classRecordError: "", classRecordSuccess: "" });
    try {
      const { data } = await teacherRequest({
        path: `/Teacher/ClassSessionReports/${encodeURIComponent(session.teacher.id)}?reportDate=${encodeURIComponent(this.data.classRecordDate)}`
      });
      const reports = Array.isArray(data?.data) ? data.data : [];
      const record = reports.find((item) => getEntityId(item?.danceClass) === String(classId));
      const lessonKey = buildLessonKey(this.data.lessonContext);
      const hasLessonConflict = Boolean(record?.lessonKey && record.lessonKey !== lessonKey);
      const selectedCourseItems = record && !hasLessonConflict ? buildSelectionFromRecord(record) : [];
      this.setData({
        classRecordLoading: false,
        classRecordLoaded: Boolean(record) && !hasLessonConflict,
        classRecordContextConflict: hasLessonConflict,
        classLessonRecordId: record && !hasLessonConflict ? getEntityId(record) : "",
        classRecordForm: record && !hasLessonConflict ? buildClassRecordForm(record) : createEmptyClassRecordForm(),
        selectedCourseItems,
        visibleCourseItems: getVisibleCourseItems({
          primary: this.data.selectedContentBranch,
          secondary: this.data.selectedContentSecondary,
          selectedItems: selectedCourseItems
        }),
        classRecordError: hasLessonConflict
          ? "该班级当天已有另一个课次记录，当前课次不能覆盖它。"
          : ""
      });
    } catch (error) {
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前老师无权读取该班级课后记录。",
        [ERROR_CODES.NETWORK_ERROR]: "班级课后记录暂时无法读取，请检查网络后重试。"
      }[error?.code] || "班级课后记录暂时无法读取，请稍后重试。";
      this.setData({ classRecordLoading: false, classLessonRecordId: "", classRecordError: message });
    }
  },

  updateClassRecordField(event) {
    if (this.data.classRecordSaving) return;
    const field = String(event.currentTarget.dataset.field || "");
    if (!Object.prototype.hasOwnProperty.call(this.data.classRecordForm, field)) return;
    this.setData({
      [`classRecordForm.${field}`]: String(event.detail.value || ""),
      classRecordError: "",
      classRecordSuccess: "",
      copyStatus: ""
    });
  },

  selectContentBranch(event) {
    if (this.data.classRecordSaving) return;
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
      customActionError: "",
      classRecordError: "",
      classRecordSuccess: ""
    });
  },

  selectContentSecondary(event) {
    if (this.data.classRecordSaving) return;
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
    if (this.data.classRecordSaving) return;
    const itemId = String(event.currentTarget.dataset.itemId || "");
    const source = this.data.visibleCourseItems.find((item) => item.id === itemId);
    const existing = this.data.selectedCourseItems.find((item) => item.id === itemId || (source && courseItemKey(item) === courseItemKey(source)));
    if (!existing && !source) return;
    const selectedCourseItems = existing
      ? this.data.selectedCourseItems.filter((item) => courseItemKey(item) !== courseItemKey(existing))
      : [...this.data.selectedCourseItems, source];
    this.setData({
      selectedCourseItems,
      visibleCourseItems: markSelectedCourseItems(this.data.visibleCourseItems, selectedCourseItems),
      classRecordError: "",
      classRecordSuccess: ""
    });
  },

  removeCourseItem(event) {
    if (this.data.classRecordSaving) return;
    const itemId = String(event.currentTarget.dataset.itemId || "");
    const selectedCourseItems = this.data.selectedCourseItems.filter((item) => item.id !== itemId);
    this.setData({
      selectedCourseItems,
      visibleCourseItems: markSelectedCourseItems(this.data.visibleCourseItems, selectedCourseItems)
    });
  },

  openCustomActionForm() {
    if (this.data.classRecordSaving) return;
    this.setData({ customActionOpen: true, customActionDeleteMode: false, customActionError: "" });
  },

  closeCustomActionForm() {
    this.setData({ customActionOpen: false, customActionDraft: "", customActionError: "" });
  },

  updateCustomActionDraft(event) {
    this.setData({ customActionDraft: String(event.detail.value || ""), customActionError: "" });
  },

  addCustomAction() {
    if (this.data.classRecordSaving) return;
    const teacherId = getTeacherSession()?.teacher?.id;
    const menuScope = getMenuCustomScope(this.data.selectedContentBranch, this.data.selectedContentSecondary);
    if (!menuScope) return;
    const scope = { teacherId, ...menuScope };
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
      classRecordError: "",
      classRecordSuccess: ""
    });
  },

  toggleCustomActionDeleteMode() {
    if (this.data.classRecordSaving) return;
    const hasCustomActions = this.data.visibleCourseItems.some((item) => item.custom);
    if (!hasCustomActions) {
      wx.showToast({ title: "当前分类暂无自定义动作", icon: "none" });
      return;
    }
    this.setData({
      customActionDeleteMode: !this.data.customActionDeleteMode,
      customActionOpen: false,
      customActionDraft: "",
      customActionError: ""
    });
  },

  deleteCustomAction(event) {
    if (this.data.classRecordSaving) return;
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
          classRecordError: "",
          classRecordSuccess: ""
        });
      }
    });
  },

  async submitClassRecord() {
    if (this.data.classRecordSaving || !this.data.danceClass || !this.data.classId) return;
    if (this.data.classRecordContextConflict) {
      this.setData({ classRecordError: "该班级当天已有另一个课次记录，当前课次不能覆盖它。" });
      return;
    }
    if (!this.data.hasLessonContext || !this.data.classRecordDate) {
      this.setData({ classRecordError: "请先从课表选择一节课程。" });
      return;
    }
    const form = this.data.classRecordForm;
    const { danceTypes, actions, fitnessItems } = buildLessonContentPayload(this.data.selectedCourseItems);
    const classFacts = buildClassroomFactPayload({
      danceTypes,
      actions,
      trainingFocus: form.trainingFocus,
      musicSpeed: form.musicSpeed,
      fitnessItems,
      classObservationText: form.classObservationText
    });
    const classGroupCopy = String(form.classGroupCopy || "").trim();
    if (!hasClassroomFact(classFacts)) {
      this.setData({ classRecordError: "请至少确认一项本节班级事实；班级群文案草稿不能代替课堂事实。" });
      return;
    }

    const payload = {
      classId: this.data.classId,
      reportDate: this.data.classRecordDate,
      className: this.data.danceClass.danceClassName || "",
      scheduleText: buildLessonScheduleText(this.data.lessonContext),
      lessonKey: buildLessonKey(this.data.lessonContext),
      ...classFacts,
      classGroupCopy
    };

    this.setData({ classRecordSaving: true, classRecordError: "", classRecordSuccess: "" });
    try {
      const { data } = await teacherRequest({ path: "/Teacher/ClassSessionReport", method: "PUT", data: payload });
      const savedRecord = data?.data || {};
      const selectedCourseItems = buildSelectionFromRecord(savedRecord);
      this.setData({
        classRecordSaving: false,
        classRecordLoaded: true,
        classLessonRecordId: getEntityId(savedRecord),
        classRecordForm: buildClassRecordForm(savedRecord),
        selectedCourseItems,
        visibleCourseItems: getVisibleCourseItems({
          primary: this.data.selectedContentBranch,
          secondary: this.data.selectedContentSecondary,
          selectedItems: selectedCourseItems
        }),
        classRecordSuccess: "本节班级事实已保存，可供学员个人评价可见继承。"
      });
      await this.linkFirstUseClassroomFactIfApplicable(getEntityId(savedRecord));
      await this.loadLessonProgressStatus();
    } catch (error) {
      const serverMessage = typeof error?.payload?.message === "string" ? error.payload.message : "";
      const statusMessage = {
        400: "班级记录内容有误，请检查后重试。",
        404: "未找到目标班级，请刷新后重试。",
        409: "该班级当天记录已被更新，请刷新后重试。"
      }[error?.statusCode];
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前老师无权保存该班级课后记录。",
        [ERROR_CODES.NETWORK_ERROR]: "班级课后记录暂时无法保存，请检查网络后重试。"
      }[error?.code] || serverMessage || statusMessage || "班级课后记录暂时无法保存，请稍后重试。";
      this.setData({ classRecordSaving: false, classRecordError: message });
    }
  },

  async linkFirstUseClassroomFactIfApplicable(classLessonRecordId) {
    if (!classLessonRecordId || !this.data.classId) return;
    try {
      const stateResponse = await teacherRequest({ path: "/Workspace/FirstUse/State" });
      const state = stateResponse.data?.data || stateResponse.data || {};
      if (state.status !== "WAITING_FIRST_CLASSROOM_FACT"
        || String(state.firstClassId || "") !== String(this.data.classId)) return;
      await teacherRequest({
        path: "/Workspace/FirstUse/Steps/ClassroomFact",
        method: "POST",
        data: { classLessonRecordId }
      });
      this.setData({ classRecordSuccess: "本节班级事实已保存，并已接入首次使用教学链。" });
    } catch (_error) {
      this.setData({ classRecordSuccess: "本节班级事实已保存；首次使用状态可返回首页刷新确认。" });
    }
  },

  async copyClassGroupCopy() {
    const text = String(this.data.classRecordForm.classGroupCopy || "").trim();
    if (!text) {
      this.setData({ copyStatus: "请先填写班级群文案。" });
      return;
    }
    try {
      await requestExternalOutputAttempt("class_group_copy");
      this.setData({ copyStatus: "安全异常：外部输出门未按预期关闭。" });
    } catch (error) {
      this.setData({
        copyStatus: error && error.code === ERROR_CODES.OUTPUT_DISABLED
          ? error.message
          : "当前安全基线禁止复制或导出；草稿仍可在页面内预览。"
      });
    }
  },

  async generateClassGroupDraft() {
    if (this.data.classRecordSaving || this.data.classDraftLoading) return;
    const classLessonRecordId = String(this.data.classLessonRecordId || "");
    if (!this.data.classRecordLoaded || !classLessonRecordId) {
      this.setData({ copyStatus: "请先保存并确认本节班级课堂事实，再生成内部草稿。" });
      return;
    }
    this.setData({ classDraftLoading: true, copyStatus: "" });
    try {
      const { data } = await teacherRequest({
        path: "/Teacher/InternalAIDraft/ClassGroup",
        method: "POST",
        data: { classLessonRecordId }
      });
      if (classLessonRecordId !== String(this.data.classLessonRecordId || "")) return;
      const trace = normalizeAiDraftTrace(data);
      if (!trace.id || !trace.aiDraft) throw new Error("AI_DRAFT_TRACE_RESPONSE_INVALID");
      this.setData({
        classDraftLoading: false,
        classDraftTrace: trace,
        "classRecordForm.classGroupCopy": trace.aiDraft,
        copyStatus: trace.contextLevel === "LOW_CONTEXT"
          ? "AI 草稿仅使用最低课堂事实；未生成表现、变化或能力结论，请老师补充确认。"
          : "AI 内部草稿已生成；可修改后由老师确认，外部复制仍关闭。",
        classRecordError: "",
        classRecordSuccess: ""
      });
    } catch (error) {
      this.setData({
        classDraftLoading: false,
        copyStatus: getErrorMessage(error, "内部草稿暂时无法生成；未发送任何外部内容。")
      });
    }
  },

  async confirmClassGroupDraft() {
    const trace = this.data.classDraftTrace;
    if (!isPendingAiDraft(trace) || this.data.classDraftLoading) {
      this.setData({ copyStatus: "请先生成一份待确认的内部 AI 草稿。" });
      return;
    }
    const teacherEditedDraft = String(this.data.classRecordForm.classGroupCopy || "").trim();
    if (!teacherEditedDraft) {
      this.setData({ copyStatus: "老师确认稿不能为空。" });
      return;
    }
    this.setData({ classDraftLoading: true, copyStatus: "" });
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
        classDraftLoading: false,
        classDraftTrace: confirmedTrace.id ? confirmedTrace : editedTrace,
        "classRecordForm.classGroupCopy": confirmedTrace.confirmedDraft || editedTrace.teacherEditedDraft || teacherEditedDraft,
        copyStatus: "老师确认稿已在内部留痕；外部复制、导出和发送仍关闭。"
      });
    } catch (error) {
      this.setData({ classDraftLoading: false, copyStatus: getErrorMessage(error, "内部草稿确认失败；当前页面文本未外发。") });
    }
  },

  openStudentReviewList() {
    if (!this.data.classRecordLoaded || !this.data.classLessonRecordId || !this.data.lessonContext) {
      this.setData({ classRecordError: "请先保存本节课班级记录。" });
      return;
    }
    const query = {
      classId: this.data.classId,
      lessonDate: this.data.lessonContext.lessonDate,
      startTime: this.data.lessonContext.startTime,
      endTime: this.data.lessonContext.endTime
    };
    wx.navigateTo({
      url: `/pages/student-review-list/index?${Object.entries(query).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&")}`
    });
  },

  async loadStudents(classId) {
    this.setData({ studentsLoading: true, studentError: "", studentCards: [] });
    try {
      const { data } = await teacherRequest({
        path: `/DanceClass/Students/${encodeURIComponent(classId)}`
      });
      if (Array.isArray(data)) {
        const session = getTeacherSession();
        this.setData({
          studentsLoading: false,
          studentCards: data.map((student) => buildStudentCard(student, session?.teacher?.id)).filter((student) => student.id)
        });
        return;
      }
      if (data?.message === "该班级暂无学员") {
        this.setData({ studentsLoading: false, studentCards: [], studentError: "" });
        return;
      }
      this.setData({ studentsLoading: false, studentCards: [], studentError: "学生名单暂时无法读取，请稍后重试。" });
    } catch (error) {
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前老师无权查看该班级学员。",
        [ERROR_CODES.NETWORK_ERROR]: "学生名单暂时无法读取，请检查网络后重试。"
      }[error?.code] || "学生名单暂时无法读取，请稍后重试。";
      this.setData({ studentsLoading: false, studentCards: [], studentError: message });
    }
  },

  async loadLessonProgressStatus() {
    const courseTime = buildCourseTime(this.data.lessonContext);
    if (!courseTime || !this.data.classId || !this.data.hasLessonContext) return;
    if (this.data.classRecordContextConflict) {
      this.setData({ lessonProgressError: "当前课次与当天已有班级记录冲突，学生评价状态不可用。" });
      return;
    }
    if (!this.data.classLessonRecordId) {
      this.setData({
        lessonProgressLoading: false,
        lessonProgressError: "保存班级共性记录后，将显示本节课每名学生的评价状态。",
        studentCards: this.data.studentCards.map((student) => ({
          ...student,
          evaluationCompleted: false,
          evaluationStatusText: "待评价"
        }))
      });
      return;
    }

    this.setData({ lessonProgressLoading: true, lessonProgressError: "" });
    try {
      const { data } = await teacherRequest({ path: "/Teacher/StudentProgress?page=1&limit=200" });
      const records = Array.isArray(data?.records) ? data.records : [];
      const evaluatedStudentIds = new Set(records.filter((record) => (
        String(record?.classId || "") === this.data.classId
        && getEntityId(record?.classLessonRecordId) === this.data.classLessonRecordId
        && Date.parse(record?.courseTime || "") === Date.parse(courseTime)
        && ["saved", "confirmed"].includes(record?.saveStatus || "saved")
      )).map((record) => String(record?.student?.id || "")).filter(Boolean));

      this.setData({
        lessonProgressLoading: false,
        lessonProgressError: "",
        studentCards: this.data.studentCards.map((student) => ({
          ...student,
          evaluationCompleted: evaluatedStudentIds.has(student.id),
          evaluationStatusText: evaluatedStudentIds.has(student.id) ? "已评价" : "待评价"
        }))
      });
    } catch (error) {
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前老师无权读取本节课评价状态。",
        [ERROR_CODES.NETWORK_ERROR]: "学生评价状态暂时无法读取，请检查网络后重试。"
      }[error?.code] || "学生评价状态暂时无法读取，请稍后重试。";
      this.setData({ lessonProgressLoading: false, lessonProgressError: message });
    }
  },

  async loadPreclassMemory() {
    if (!this.data.hasLessonContext || !this.data.lessonContext || !this.data.classId) return;
    this.setData({
      preclassMemoryLoading: true,
      preclassMemoryError: "",
      preclassMemoryState: "empty",
      preclassClassMemory: null,
      preclassStudentMemories: [],
      preclassStudentRemainingCount: 0
    });
    try {
      const { data } = await teacherRequest({ path: "/Teacher/StudentProgress?page=1&limit=200" });
      const records = Array.isArray(data?.records) ? data.records : [];
      const total = Number(data?.total || records.length);
      const result = buildPreclassMemory({
        records,
        students: this.data.studentCards,
        lessonContext: this.data.lessonContext,
        isComplete: Number.isFinite(total) && total <= records.length
      });
      this.setData({
        preclassMemoryLoading: false,
        preclassMemoryState: result.state,
        preclassMemoryError: "",
        preclassClassMemory: result.classMemory,
        preclassStudentMemories: result.briefStudents,
        preclassStudentRemainingCount: result.studentMemoryRemainingCount
      });
    } catch (error) {
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前老师无权读取这个班级的历史教学记录。",
        [ERROR_CODES.RETIRED]: "历史教学记录接口已关闭，不能使用旧接口回退。",
        [ERROR_CODES.MIGRATING]: "课前教学记忆能力暂时不可用，请稍后重试。",
        [ERROR_CODES.NETWORK_ERROR]: "网络连接失败，已保留当前课程，可重试读取教学记忆。"
      }[error?.code] || "课前教学记忆暂时无法读取，请稍后重试。";
      this.setData({
        preclassMemoryLoading: false,
        preclassMemoryState: "error",
        preclassMemoryError: message,
        preclassClassMemory: null,
        preclassStudentMemories: [],
        preclassStudentRemainingCount: 0
      });
    }
  },

  retryPreclassMemory() {
    this.loadPreclassMemory();
  },

  retryStudents() {
    if (!this.data.danceClass || !this.data.classId) return;
    this.loadStudents(this.data.classId);
  },

  toggleStudentColorPicker(event) {
    const studentId = String(event.currentTarget.dataset.studentId || "");
    const student = this.data.studentCards.find((item) => item.id === studentId);
    if (!student) return;
    const isClosing = this.data.studentColorPickerId === studentId;
    this.setData({
      studentColorPickerId: isClosing ? "" : studentId,
      studentColorPickerName: isClosing ? "" : student.name
    });
  },

  chooseStudentColor(event) {
    const studentId = String(event.currentTarget.dataset.studentId || "");
    const colorKey = String(event.currentTarget.dataset.colorKey || "");
    const session = getTeacherSession();
    if (!session?.teacher?.id || !saveCardPreference({
      teacherId: session.teacher.id,
      type: "student",
      entityId: studentId,
      colorKey
    })) {
      this.setData({ studentSaveSuccess: "", studentSaveError: "学员配色暂时无法保存，请稍后重试。" });
      return;
    }
    this.setData({
      studentCards: this.data.studentCards.map((student) => {
        if (student.id !== studentId) return student;
        const palette = getCardPalette({ teacherId: session.teacher.id, type: "student", entityId: studentId });
        return { ...student, avatarColor: palette.swatch, cardStyle: getCardStyle(palette), colorKey: palette.key, colorLabel: palette.label };
      }),
      studentColorPickerId: "",
      studentColorPickerName: "",
      studentSaveError: "",
      studentSaveSuccess: "学员卡片颜色已保存到本机。"
    });
  },

  resetStudentColor(event) {
    const studentId = String(event.currentTarget.dataset.studentId || "");
    const session = getTeacherSession();
    if (!session?.teacher?.id || !resetCardPreference({
      teacherId: session.teacher.id,
      type: "student",
      entityId: studentId
    })) {
      this.setData({ studentSaveSuccess: "", studentSaveError: "学员配色暂时无法恢复，请稍后重试。" });
      return;
    }
    this.setData({
      studentCards: this.data.studentCards.map((student) => {
        if (student.id !== studentId) return student;
        const palette = getCardPalette({ teacherId: session.teacher.id, type: "student", entityId: studentId });
        return { ...student, avatarColor: palette.swatch, cardStyle: getCardStyle(palette), colorKey: palette.key, colorLabel: palette.label };
      }),
      studentColorPickerId: "",
      studentColorPickerName: "",
      studentSaveError: "",
      studentSaveSuccess: "学员卡片已恢复默认 ORPHEUS 青蓝。"
    });
  },

  retryClassRecord() {
    if (!this.data.danceClass || !this.data.classId) return;
    this.loadClassRecord(this.data.classId);
  },

  async openStudentForm() {
    if (!this.data.danceClass || !this.data.classId) return;
    this.setData({ studentSaveError: "", studentSaveSuccess: "" });
    if (!getDeclarationAcknowledgement()) {
      try {
        const { data } = await teacherRequest({ path: "/Workspace/MinorData/Declaration" });
        const overview = getDeclarationOverview(data);
        const declaration = getEffectiveWorkspaceDeclaration(overview);
        const canAddStudent = Boolean(overview?.syntheticAcceptance) || Boolean(declaration);
        if (!canAddStudent) {
          const canConfirm = Boolean(overview?.canConfirmOrHandle);
          const message = canConfirm
            ? "添加学员前，请先在“我的”确认有效学生数据授权声明。"
            : "当前工作空间尚无有效学生数据授权声明；仅当前个人教学 Workspace 的 Owner 可以确认。";
          this.setData({ studentSaveError: message });
          if (canConfirm && typeof wx !== "undefined" && typeof wx.switchTab === "function") {
            wx.switchTab({ url: "/pages/profile/index" });
          }
          return;
        }
        if (declaration) saveDeclarationAcknowledgement(declaration);
      } catch (error) {
        this.setData({ studentSaveError: "学生数据声明状态暂时无法读取，不能添加学员。" });
        return;
      }
    }
    this.setData({
      showStudentForm: true,
      studentFormMode: "create",
      editingStudentId: "",
      studentForm: createEmptyStudentForm(),
      genderIndex: 0,
      projectIndex: 0,
      statusIndex: 0,
      studentSaveError: "",
      studentSaveSuccess: ""
    });
  },

  openTrainingRecord(event) {
    if (!this.data.danceClass || !this.data.classId || this.data.studentSaving) return;
    const studentId = String(event.currentTarget.dataset.studentId || "");
    const student = this.data.studentCards.find((item) => item.id === studentId);
    if (!student) {
      this.setData({ studentError: "未找到要评价的学生，请刷新名单后重试。" });
      return;
    }
    const lessonContext = this.data.lessonContext;
    if (!lessonContext) {
      this.setData({ studentError: "请先从课表选择一节课程。" });
      return;
    }
    const query = {
      classId: this.data.classId,
      studentId: student.id,
      lessonDate: lessonContext.lessonDate,
      startTime: lessonContext.startTime,
      endTime: lessonContext.endTime,
      scheduleId: lessonContext.scheduleId
    };
    wx.navigateTo({
      url: `/pages/training-record/index?${Object.entries(query)
        .filter(([, value]) => value)
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join("&")}`
    });
  },

  openEditStudent(event) {
    if (!this.data.danceClass || !this.data.classId || this.data.studentSaving) return;
    const studentId = String(event.currentTarget.dataset.studentId || "");
    const student = this.data.studentCards.find((item) => item.id === studentId);
    if (!student) {
      this.setData({ studentSaveError: "未找到要编辑的学生，请刷新名单后重试。" });
      return;
    }
    const form = { ...createEmptyStudentForm(), ...student.formData };
    this.setData({
      showStudentForm: true,
      studentFormMode: "edit",
      editingStudentId: student.id,
      studentForm: form,
      genderIndex: findOptionIndex(this.data.genderOptions, form.gender),
      projectIndex: findOptionIndex(this.data.projectOptions, form.project),
      statusIndex: findOptionIndex(this.data.statusOptions, form.status),
      studentSaveError: "",
      studentSaveSuccess: ""
    });
  },

  closeStudentForm() {
    if (this.data.studentSaving) return;
    this.setData({
      showStudentForm: false,
      studentFormMode: "create",
      editingStudentId: "",
      studentForm: createEmptyStudentForm(),
      studentSaveError: ""
    });
  },

  updateStudentField(event) {
    const field = event.currentTarget.dataset.field;
    if (!Object.prototype.hasOwnProperty.call(this.data.studentForm, field)) return;
    this.setData({ [`studentForm.${field}`]: event.detail.value });
  },

  updateStudentPicker(event) {
    const field = event.currentTarget.dataset.field;
    const index = Number(event.detail.value) || 0;
    const optionsByField = {
      gender: this.data.genderOptions,
      project: this.data.projectOptions,
      status: this.data.statusOptions
    };
    const indexKeyByField = {
      gender: "genderIndex",
      project: "projectIndex",
      status: "statusIndex"
    };
    const option = optionsByField[field]?.[index];
    if (!option || !indexKeyByField[field]) return;
    this.setData({
      [`studentForm.${field}`]: option.value,
      [indexKeyByField[field]]: index
    });
  },

  async submitStudent() {
    if (this.data.studentSaving) return;
    const classId = this.data.classId;
    const isEditing = this.data.studentFormMode === "edit";
    const editingStudentId = String(this.data.editingStudentId || "");
    if (!this.data.danceClass || !classId) {
      this.setData({ studentSaveError: "当前班级尚未完成授权确认，不能保存学生。" });
      return;
    }
    if (isEditing && !this.data.studentCards.some((student) => student.id === editingStudentId)) {
      this.setData({ studentSaveError: "目标学生不在当前授权班级中，请刷新名单后重试。" });
      return;
    }

    const form = this.data.studentForm;
    const name = String(form.name || "").trim();
    if (!name) {
      this.setData({ studentSaveError: "请填写学生姓名。", studentSaveSuccess: "" });
      return;
    }

    const payload = {
      name,
      gender: String(form.gender || "").trim(),
      age: String(form.age || "").trim(),
      grade: String(form.grade || "").trim(),
      guardianName: String(form.guardianName || "").trim(),
      project: String(form.project || "").trim(),
      status: form.status === "paused" ? "paused" : "active"
    };

    this.setData({ studentSaving: true, studentSaveError: "", studentSaveSuccess: "" });
    try {
      await teacherRequest({
        path: isEditing
          ? `/Teacher/DanceClasses/students/${encodeURIComponent(editingStudentId)}`
          : `/Teacher/DanceClass/Students/${encodeURIComponent(classId)}`,
        method: isEditing ? "PATCH" : "POST",
        data: payload
      });
      this.setData({
        showStudentForm: false,
        studentFormMode: "create",
        editingStudentId: "",
        studentForm: createEmptyStudentForm(),
        genderIndex: 0,
        projectIndex: 0,
        statusIndex: 0,
        studentSaving: false,
        studentSaveSuccess: isEditing ? `已保存学生“${name}”。` : `已添加学生“${name}”。`
      });
      await this.loadStudents(classId);
    } catch (error) {
      if (!isEditing && requiresMinorDataReconfirmation(error)) {
        clearDeclarationAcknowledgement();
        this.setData({
          studentSaving: false,
          studentSaveError: "学生数据授权声明已失效、撤回或更新，请前往“我的”重新确认。"
        });
        if (typeof wx !== "undefined" && typeof wx.switchTab === "function") {
          wx.switchTab({ url: "/pages/profile/index" });
        }
        return;
      }
      const serverMessage = typeof error?.payload?.message === "string" ? error.payload.message : "";
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: isEditing
          ? "当前老师无权修改该学生。"
          : "当前老师无权给该班级添加学生。",
        [ERROR_CODES.NETWORK_ERROR]: "学生资料暂时无法保存，请检查网络后重试。"
      }[error?.code] || serverMessage || "学生资料暂时无法保存，请稍后重试。";
      this.setData({ studentSaving: false, studentSaveError: message });
    }
  },

  retryLoad() {
    if (!getTeacherSession()) {
      this.setData({ error: "登录状态已失效，请返回老师首页重新登录。" });
      return;
    }
    this.loadClass(this.data.classId);
  },

  goBack() {
    wx.navigateBack();
  }
});
