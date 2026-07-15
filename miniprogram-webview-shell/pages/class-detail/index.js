const {
  ERROR_CODES,
  getTeacherSession,
  getMatchingLessonContext,
  teacherRequest
} = require("../../utils/teacher-request");
const { buildPreclassMemory } = require("../../utils/preclass-memory");
const {
  BRANCHES,
  LATIN_DANCES,
  getCategories,
  getItems,
  buildSelectionFromRecord,
  buildLessonContentPayload
} = require("../../utils/lesson-content");
const CLASS_COLOR_PRESETS = ["#9fc9e4", "#f6d9cf", "#cfeadf", "#f7efd9", "#e6deee", "#dceff2"];
const STUDENT_COLOR_PRESETS = ["#7fb7d9", "#e99a87", "#7fc39d", "#dbbb62", "#ad8dca", "#62b5bd"];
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

const findOptionIndex = (options, value) => {
  const index = options.findIndex((option) => option.value === value);
  return index >= 0 ? index : 0;
};

const markSelectedCourseItems = (items, selectedItems) => {
  const selectedIds = new Set((Array.isArray(selectedItems) ? selectedItems : []).map((item) => item.id));
  return (Array.isArray(items) ? items : []).map((item) => ({ ...item, selected: selectedIds.has(item.id) }));
};

const getStablePresetColor = (value, palette) => {
  const source = String(value || "default");
  const sum = source.split("").reduce((total, character) => total + character.charCodeAt(0), 0);
  const colors = palette === "student" ? STUDENT_COLOR_PRESETS : CLASS_COLOR_PRESETS;
  return colors[sum % colors.length];
};

const toRgba = (hex, alpha) => {
  const value = String(hex || "").replace("#", "");
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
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

const buildStudentCard = (student) => {
  const id = String(student?._id || student?.id || "");
  const name = student?.name || "未命名学生";
  const details = [student?.grade, student?.project].filter(Boolean);
  return {
    id,
    name,
    initial: name.slice(0, 1),
    detailText: details.join(" · ") || "学生信息待补充",
    statusText: student?.status === "paused" ? "暂停" : "在读",
    isPaused: student?.status === "paused",
    evaluationCompleted: false,
    evaluationStatusText: "待评价",
    avatarColor: getStablePresetColor(id || name, "student"),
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
    classCardBackground: "#eef7fb",
    classCardBorder: "#c8e2ec",
    studentCards: [],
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
    classRecordForm: createEmptyClassRecordForm(),
    contentBranches: BRANCHES,
    selectedContentBranch: "latin",
    danceOptions: LATIN_DANCES,
    selectedDance: LATIN_DANCES[0],
    categoryOptions: getCategories("latin"),
    selectedCategory: getCategories("latin")[0],
    visibleCourseItems: markSelectedCourseItems(getItems("latin", LATIN_DANCES[0], getCategories("latin")[0]), []),
    selectedCourseItems: [],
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
      classRecordDate: lessonContext?.lessonDate || ""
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
        preclassStudentMemories: []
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
          const classColor = getStablePresetColor(classId, "class");
          this.setData({
            danceClass,
            scheduleItems: buildScheduleItems(danceClass),
            classCardBackground: toRgba(classColor, 0.3),
            classCardBorder: toRgba(classColor, 0.8),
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
        visibleCourseItems: markSelectedCourseItems(this.data.visibleCourseItems, selectedCourseItems),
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
    const branch = String(event.currentTarget.dataset.branch || "");
    if (!BRANCHES.some((item) => item.key === branch)) return;
    const categoryOptions = getCategories(branch);
    const selectedCategory = categoryOptions[0];
    this.setData({
      selectedContentBranch: branch,
      categoryOptions,
      selectedCategory,
      visibleCourseItems: markSelectedCourseItems(getItems(branch, this.data.selectedDance, selectedCategory), this.data.selectedCourseItems),
      classRecordError: "",
      classRecordSuccess: ""
    });
  },

  selectDance(event) {
    if (this.data.classRecordSaving) return;
    const dance = String(event.currentTarget.dataset.dance || "");
    if (!LATIN_DANCES.includes(dance)) return;
    this.setData({
      selectedDance: dance,
      visibleCourseItems: markSelectedCourseItems(getItems(this.data.selectedContentBranch, dance, this.data.selectedCategory), this.data.selectedCourseItems)
    });
  },

  selectContentCategory(event) {
    if (this.data.classRecordSaving) return;
    const category = String(event.currentTarget.dataset.category || "");
    if (!this.data.categoryOptions.includes(category)) return;
    this.setData({
      selectedCategory: category,
      visibleCourseItems: markSelectedCourseItems(getItems(this.data.selectedContentBranch, this.data.selectedDance, category), this.data.selectedCourseItems)
    });
  },

  toggleCourseItem(event) {
    if (this.data.classRecordSaving) return;
    const itemId = String(event.currentTarget.dataset.itemId || "");
    const existing = this.data.selectedCourseItems.find((item) => item.id === itemId);
    const source = this.data.visibleCourseItems.find((item) => item.id === itemId);
    if (!existing && !source) return;
    const selectedCourseItems = existing
      ? this.data.selectedCourseItems.filter((item) => item.id !== itemId)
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
    const classObservationText = String(form.classObservationText || "").trim();
    const classGroupCopy = String(form.classGroupCopy || "").trim();
    if (actions.length === 0 && !classObservationText && !classGroupCopy) {
      this.setData({ classRecordError: "请至少填写舞种、训练项目、班级观察或班级群文案中的一项。" });
      return;
    }

    const payload = {
      classId: this.data.classId,
      reportDate: this.data.classRecordDate,
      className: this.data.danceClass.danceClassName || "",
      scheduleText: buildLessonScheduleText(this.data.lessonContext),
      lessonKey: buildLessonKey(this.data.lessonContext),
      danceTypes,
      actions,
      trainingFocus: String(form.trainingFocus || "").trim(),
      musicSpeed: String(form.musicSpeed || "").trim(),
      fitnessItems,
      classObservationText,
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
        visibleCourseItems: markSelectedCourseItems(this.data.visibleCourseItems, selectedCourseItems),
        classRecordSuccess: "本节课班级记录已保存。"
      });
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

  copyClassGroupCopy() {
    const text = String(this.data.classRecordForm.classGroupCopy || "").trim();
    if (!text) {
      this.setData({ copyStatus: "请先填写班级群文案。" });
      return;
    }
    wx.setClipboardData({
      data: text,
      success: () => this.setData({ copyStatus: "班级群文案已复制，可粘贴到微信。" }),
      fail: () => this.setData({ copyStatus: "复制失败，请长按文案手动复制。" })
    });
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
        this.setData({
          studentsLoading: false,
          studentCards: data.map(buildStudentCard).filter((student) => student.id)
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
      preclassStudentMemories: []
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
        preclassStudentMemories: result.studentMemories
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
        preclassStudentMemories: []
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

  retryClassRecord() {
    if (!this.data.danceClass || !this.data.classId) return;
    this.loadClassRecord(this.data.classId);
  },

  openStudentForm() {
    if (!this.data.danceClass || !this.data.classId) return;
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
