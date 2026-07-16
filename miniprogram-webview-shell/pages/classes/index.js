const {
  ERROR_CODES,
  getTeacherSession,
  teacherRequest
} = require("../../utils/teacher-request");
const {
  getCardPalette,
  getColorOptions,
  getCardStyle,
  resetCardPreference,
  saveCardPreference
} = require("../../utils/card-preferences");
const { buildTeacherGuidance } = require("../../utils/teacher-guidance");
const DANCE_STYLE_OPTIONS = ["拉丁舞", "芭蕾", "街舞", "中国舞", "爵士舞", "其他"];
const LEVEL_OPTIONS = ["初级", "中级", "高级"];
const WEEKDAY_OPTIONS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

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

const createEmptyClassForm = () => ({
  danceClassName: "",
  danceStyle: "拉丁舞",
  level: "初级"
});

const createEmptyScheduleSlot = () => ({
  dayOfWeek: "周一",
  startTime: "",
  endTime: "",
  dayIndex: 0
});

const normalizeScheduleSlot = (slot = {}) => ({
  dayOfWeek: String(slot.dayOfWeek || "").trim(),
  startTime: String(slot.startTime || "").trim(),
  endTime: String(slot.endTime || "").trim()
});

const getEditableScheduleSlots = (danceClass = {}) => {
  const weeklySlots = Array.isArray(danceClass.weeklyScheduleSlots)
    ? danceClass.weeklyScheduleSlots.map(normalizeScheduleSlot).filter((slot) => (
      slot.dayOfWeek || slot.startTime || slot.endTime
    )).map((slot) => ({
      ...slot,
      dayIndex: Math.max(0, WEEKDAY_OPTIONS.indexOf(slot.dayOfWeek))
    }))
    : [];
  if (weeklySlots.length > 0) return weeklySlots;

  const scheduleDays = Array.isArray(danceClass.scheduleDays)
    ? danceClass.scheduleDays.filter((day) => WEEKDAY_OPTIONS.includes(day))
    : [];
  const startTime = String(danceClass.startTime || "").trim();
  const endTime = String(danceClass.endTime || "").trim();
  const legacySlots = scheduleDays.map((dayOfWeek) => ({
    dayOfWeek,
    startTime,
    endTime,
    dayIndex: WEEKDAY_OPTIONS.indexOf(dayOfWeek)
  }));
  return legacySlots.length > 0 ? legacySlots : [createEmptyScheduleSlot()];
};

const buildScheduleText = (danceClass) => {
  const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
    ? danceClass.weeklyScheduleSlots.filter((slot) => slot?.dayOfWeek)
    : [];

  if (weeklySlots.length > 0) {
    return weeklySlots.map((slot) => (
      `${slot.dayOfWeek} ${slot.startTime || "待定"}-${slot.endTime || "待定"}`
    )).join(" · ");
  }

  const scheduleDays = Array.isArray(danceClass?.scheduleDays)
    ? danceClass.scheduleDays.filter(Boolean)
    : [];
  if (scheduleDays.length === 0) return "暂未设置固定排课";
  return `${scheduleDays.join("、")} ${danceClass?.startTime || "待定"}-${danceClass?.endTime || "待定"}`;
};

const buildClassCard = (danceClass, teacherId) => {
  const id = String(danceClass?._id || danceClass?.id || "");
  const palette = getCardPalette({ teacherId, type: "class", entityId: id, fallbackSeed: id });
  return {
    id,
    name: danceClass?.danceClassName || "未命名班级",
    danceStyle: danceClass?.danceStyle || "未设置舞种",
    level: danceClass?.level || "未设置级别",
    scheduleText: buildScheduleText(danceClass),
    scheduleSlots: getEditableScheduleSlots(danceClass),
    cardStyle: getCardStyle(palette),
    colorKey: palette.key,
    colorLabel: palette.label,
    accentColor: palette.accent
  };
};

Page({
  data: {
    loading: true,
    error: "",
    errorCode: "",
    classCards: [],
    colorOptions: getColorOptions(),
    colorPickerClassId: "",
    colorPickerClassName: "",
    showCreateForm: false,
    createForm: createEmptyClassForm(),
    danceStyleOptions: DANCE_STYLE_OPTIONS,
    levelOptions: LEVEL_OPTIONS,
    danceStyleIndex: 0,
    levelIndex: 0,
    createSaving: false,
    createError: "",
    createSuccess: "",
    showScheduleForm: false,
    scheduleClassId: "",
    scheduleClassName: "",
    scheduleSlots: [createEmptyScheduleSlot()],
    weekdayOptions: WEEKDAY_OPTIONS,
    scheduleSaving: false,
    scheduleError: "",
    scheduleSuccess: "",
    showDeleteConfirm: false,
    deleteClassId: "",
    deleteClassName: "",
    deleteConfirmName: "",
    deleteSaving: false,
    deleteError: "",
    deleteSuccess: "",
    guidanceText: ""
  },

  onLoad() {
    wx.setNavigationBarTitle({ title: "班级" });
  },

  onShow() {
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._destroyed = false;
    this._pageVisible = true;
    this._navigationLocked = false;
    this.loadClasses();
  },

  onHide() {
    this._pageVisible = false;
    this._classesLoadGeneration = (this._classesLoadGeneration || 0) + 1;
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._lateHideRecoveryTimer = setTimeout(() => {
      const pages = typeof getCurrentPages === "function" ? getCurrentPages() : [];
      const currentPage = pages[pages.length - 1];
      if (this._destroyed || this._pageVisible || currentPage?.route !== "pages/classes/index") return;
      this._pageVisible = true;
      this._navigationLocked = false;
      this.loadClasses();
    }, 120);
  },

  onUnload() {
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._destroyed = true;
    this._pageVisible = false;
    this._classesLoadGeneration = (this._classesLoadGeneration || 0) + 1;
    this._classesReloadAfterPending = false;
  },

  async loadClasses({ force = false } = {}) {
    if (this._classesLoadPromise) {
      if (force || this._classesActiveGeneration !== this._classesLoadGeneration) {
        this._classesReloadAfterPending = true;
      }
      if (force) {
        return this._classesLoadPromise.then(() => this._classesLoadPromise || this.loadClasses());
      }
      return this._classesLoadPromise;
    }
    const generation = (this._classesLoadGeneration || 0) + 1;
    this._classesLoadGeneration = generation;
    this._classesActiveGeneration = generation;
    this._classesReloadAfterPending = false;
    this.setData({ loading: true, error: "", errorCode: "" });
    const load = (async () => {
      try {
        const { data } = await teacherRequest({
          path: ({ teacher }) => `/Teacher/DanceClasses/${encodeURIComponent(teacher.id)}`
        });
        if (this._destroyed || !this._pageVisible || generation !== this._classesLoadGeneration) return;
        const danceClasses = Array.isArray(data) ? data : [];
        const session = getTeacherSession();
        this.setData({
          loading: false,
          classCards: danceClasses.map((item) => buildClassCard(item, session?.teacher?.id)).filter((item) => item.id),
          guidanceText: buildTeacherGuidance({ page: "classes", count: danceClasses.length })
        });
      } catch (error) {
        if (this._destroyed || !this._pageVisible || generation !== this._classesLoadGeneration) return;
        const errorCode = error?.code || ERROR_CODES.SERVER_ERROR;
        const message = {
          [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
          [ERROR_CODES.FORBIDDEN]: "当前老师无权读取班级。",
          [ERROR_CODES.NETWORK_ERROR]: "班级暂时无法读取，请检查网络后重试。"
        }[errorCode] || "班级暂时无法读取，请稍后重试。";
        this.setData({ loading: false, classCards: [], error: message, errorCode, guidanceText: "" });
      }
    })();
    const pending = load.finally(() => {
      if (this._classesLoadPromise !== pending) return;
      const shouldReload = this._classesReloadAfterPending && this._pageVisible && !this._destroyed;
      this._classesLoadPromise = null;
      this._classesActiveGeneration = 0;
      this._classesReloadAfterPending = false;
      if (shouldReload) this.loadClasses();
    });
    this._classesLoadPromise = pending;
    return this._classesLoadPromise;
  },

  retryLoad() {
    this.loadClasses();
  },

  noop() {},

  toggleClassColorPicker(event) {
    const classId = String(event.currentTarget.dataset.classId || "");
    const danceClass = this.data.classCards.find((item) => item.id === classId);
    if (!danceClass) return;
    const isClosing = this.data.colorPickerClassId === classId;
    this.setData({
      colorPickerClassId: isClosing ? "" : classId,
      colorPickerClassName: isClosing ? "" : danceClass.name
    });
  },

  chooseClassColor(event) {
    const classId = String(event.currentTarget.dataset.classId || "");
    const colorKey = String(event.currentTarget.dataset.colorKey || "");
    const session = getTeacherSession();
    if (!session?.teacher?.id || !saveCardPreference({
      teacherId: session.teacher.id,
      type: "class",
      entityId: classId,
      colorKey
    })) {
      this.setData({ createSuccess: "", createError: "班级配色暂时无法保存，请稍后重试。" });
      return;
    }
    this.setData({
      classCards: this.data.classCards.map((item) => {
        if (item.id !== classId) return item;
        const palette = getCardPalette({ teacherId: session.teacher.id, type: "class", entityId: classId });
        return { ...item, cardStyle: getCardStyle(palette), colorKey: palette.key, colorLabel: palette.label, accentColor: palette.accent };
      }),
      colorPickerClassId: "",
      colorPickerClassName: "",
      createError: "",
      createSuccess: "班级卡片颜色已保存到本机。"
    });
  },

  resetClassColor(event) {
    const classId = String(event.currentTarget.dataset.classId || "");
    const session = getTeacherSession();
    if (!session?.teacher?.id || !resetCardPreference({
      teacherId: session.teacher.id,
      type: "class",
      entityId: classId
    })) {
      this.setData({ createSuccess: "", createError: "班级配色暂时无法恢复，请稍后重试。" });
      return;
    }
    this.setData({
      classCards: this.data.classCards.map((item) => {
        if (item.id !== classId) return item;
        const palette = getCardPalette({ teacherId: session.teacher.id, type: "class", entityId: classId });
        return { ...item, cardStyle: getCardStyle(palette), colorKey: palette.key, colorLabel: palette.label, accentColor: palette.accent };
      }),
      colorPickerClassId: "",
      colorPickerClassName: "",
      createError: "",
      createSuccess: "班级卡片已恢复默认 ORPHEUS 青蓝。"
    });
  },

  openCreateForm() {
    this.setData({
      showCreateForm: true,
      showScheduleForm: false,
      showDeleteConfirm: false,
      createForm: createEmptyClassForm(),
      danceStyleIndex: 0,
      levelIndex: 0,
      createError: "",
      createSuccess: ""
    });
  },

  closeCreateForm() {
    if (this.data.createSaving) return;
    this.setData({
      showCreateForm: false,
      createForm: createEmptyClassForm(),
      createError: ""
    });
  },

  updateCreateName(event) {
    this.setData({ "createForm.danceClassName": event.detail.value });
  },

  updateCreatePicker(event) {
    const field = event.currentTarget.dataset.field;
    const index = Number(event.detail.value) || 0;
    if (field === "danceStyle") {
      const danceStyle = this.data.danceStyleOptions[index];
      if (!danceStyle) return;
      this.setData({ "createForm.danceStyle": danceStyle, danceStyleIndex: index });
      return;
    }
    if (field === "level") {
      const level = this.data.levelOptions[index];
      if (!level) return;
      this.setData({ "createForm.level": level, levelIndex: index });
    }
  },

  async submitCreateClass() {
    if (this.data.createSaving) return;
    const danceClassName = String(this.data.createForm.danceClassName || "").trim();
    const danceStyle = String(this.data.createForm.danceStyle || "").trim();
    const level = String(this.data.createForm.level || "").trim();
    if (!danceClassName || !danceStyle || !level) {
      this.setData({ createError: "请填写班级名称、舞种和级别。", createSuccess: "" });
      return;
    }
    if (this.data.classCards.some((item) => item.name === danceClassName)) {
      this.setData({ createError: "当前校区已存在同名班级，请更换名称。", createSuccess: "" });
      return;
    }

    const payload = { danceClassName, danceStyle, level };
    this.setData({ createSaving: true, createError: "", createSuccess: "" });
    try {
      await teacherRequest({
        path: "/Teacher/DanceClasses",
        method: "POST",
        data: payload
      });
      this.setData({
        showCreateForm: false,
        createForm: createEmptyClassForm(),
        danceStyleIndex: 0,
        levelIndex: 0,
        createSaving: false,
        createSuccess: `已创建班级“${danceClassName}”。`
      });
      await this.loadClasses({ force: true });
    } catch (error) {
      const serverMessage = typeof error?.payload?.message === "string" ? error.payload.message : "";
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前老师无权创建班级。",
        [ERROR_CODES.NETWORK_ERROR]: "班级暂时无法创建，请检查网络后重试。"
      }[error?.code] || serverMessage || "班级暂时无法创建，请稍后重试。";
      this.setData({ createSaving: false, createError: message });
    }
  },

  openScheduleForm(event) {
    if (this.data.scheduleSaving) return;
    const classId = String(event.currentTarget.dataset.classId || "");
    const danceClass = this.data.classCards.find((item) => item.id === classId);
    if (!danceClass) return;
    this.setData({
      showCreateForm: false,
      showScheduleForm: true,
      showDeleteConfirm: false,
      scheduleClassId: danceClass.id,
      scheduleClassName: danceClass.name,
      scheduleSlots: danceClass.scheduleSlots.map((slot) => ({ ...slot })),
      scheduleError: "",
      scheduleSuccess: ""
    });
  },

  closeScheduleForm() {
    if (this.data.scheduleSaving) return;
    this.setData({
      showScheduleForm: false,
      scheduleClassId: "",
      scheduleClassName: "",
      scheduleSlots: [createEmptyScheduleSlot()],
      scheduleError: ""
    });
  },

  addScheduleSlot() {
    if (this.data.scheduleSaving) return;
    this.setData({
      scheduleSlots: [...this.data.scheduleSlots, createEmptyScheduleSlot()],
      scheduleError: ""
    });
  },

  removeScheduleSlot(event) {
    if (this.data.scheduleSaving) return;
    if (this.data.scheduleSlots.length <= 1) {
      this.setData({ scheduleError: "固定排课至少保留一条。" });
      return;
    }
    const index = Number(event.currentTarget.dataset.index);
    if (!Number.isInteger(index) || index < 0 || index >= this.data.scheduleSlots.length) return;
    const scheduleSlots = this.data.scheduleSlots.filter((_, slotIndex) => slotIndex !== index);
    this.setData({ scheduleSlots, scheduleError: "" });
  },

  updateScheduleDay(event) {
    const index = Number(event.currentTarget.dataset.index);
    const optionIndex = Number(event.detail.value);
    const dayOfWeek = this.data.weekdayOptions[optionIndex];
    if (!Number.isInteger(index) || !dayOfWeek || !this.data.scheduleSlots[index]) return;
    this.setData({
      [`scheduleSlots[${index}].dayOfWeek`]: dayOfWeek,
      [`scheduleSlots[${index}].dayIndex`]: optionIndex,
      scheduleError: ""
    });
  },

  updateScheduleTime(event) {
    const index = Number(event.currentTarget.dataset.index);
    const field = event.currentTarget.dataset.field;
    if (!Number.isInteger(index) || !["startTime", "endTime"].includes(field) || !this.data.scheduleSlots[index]) return;
    this.setData({
      [`scheduleSlots[${index}].${field}`]: String(event.detail.value || ""),
      scheduleError: ""
    });
  },

  async submitSchedule() {
    if (this.data.scheduleSaving) return;
    const classId = String(this.data.scheduleClassId || "");
    const weeklyScheduleSlots = this.data.scheduleSlots.map(normalizeScheduleSlot);
    if (!classId || weeklyScheduleSlots.length === 0) {
      this.setData({ scheduleError: "固定排课至少保留一条。", scheduleSuccess: "" });
      return;
    }
    if (weeklyScheduleSlots.some((slot) => (
      !WEEKDAY_OPTIONS.includes(slot.dayOfWeek) || !slot.startTime || !slot.endTime
    ))) {
      this.setData({ scheduleError: "请完整填写每条课表的星期、开始时间和结束时间。", scheduleSuccess: "" });
      return;
    }
    if (weeklyScheduleSlots.some((slot) => slot.endTime <= slot.startTime)) {
      this.setData({ scheduleError: "每条课表的结束时间必须晚于开始时间。", scheduleSuccess: "" });
      return;
    }
    const uniqueSlots = new Set(weeklyScheduleSlots.map((slot) => (
      `${slot.dayOfWeek}|${slot.startTime}|${slot.endTime}`
    )));
    if (uniqueSlots.size !== weeklyScheduleSlots.length) {
      this.setData({ scheduleError: "存在完全重复的固定课表，请调整后再保存。", scheduleSuccess: "" });
      return;
    }

    const className = this.data.scheduleClassName;
    this.setData({ scheduleSaving: true, scheduleError: "", scheduleSuccess: "" });
    try {
      await teacherRequest({
        path: `/Teacher/DanceClasses/${encodeURIComponent(classId)}/schedule`,
        method: "PUT",
        data: { weeklyScheduleSlots }
      });
      this.setData({
        showScheduleForm: false,
        scheduleClassId: "",
        scheduleClassName: "",
        scheduleSlots: [createEmptyScheduleSlot()],
        scheduleSaving: false,
        scheduleSuccess: `已更新班级“${className}”的固定排课。`
      });
      await this.loadClasses({ force: true });
    } catch (error) {
      const serverMessage = typeof error?.payload?.message === "string" ? error.payload.message : "";
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前老师无权修改该班级排课。",
        [ERROR_CODES.NETWORK_ERROR]: "固定排课暂时无法保存，请检查网络后重试。"
      }[error?.code] || serverMessage || "固定排课暂时无法保存，请稍后重试。";
      this.setData({ scheduleSaving: false, scheduleError: message });
    }
  },

  openDeleteConfirm(event) {
    if (this.data.deleteSaving) return;
    const classId = String(event.currentTarget.dataset.classId || "");
    const danceClass = this.data.classCards.find((item) => item.id === classId);
    if (!danceClass) return;
    this.setData({
      showCreateForm: false,
      showScheduleForm: false,
      showDeleteConfirm: true,
      deleteClassId: danceClass.id,
      deleteClassName: danceClass.name,
      deleteConfirmName: "",
      deleteError: "",
      deleteSuccess: ""
    });
  },

  updateDeleteConfirmName(event) {
    this.setData({
      deleteConfirmName: String(event.detail.value || ""),
      deleteError: ""
    });
  },

  closeDeleteConfirm() {
    if (this.data.deleteSaving) return;
    this.setData({
      showDeleteConfirm: false,
      deleteClassId: "",
      deleteClassName: "",
      deleteConfirmName: "",
      deleteError: ""
    });
  },

  async submitDeleteClass() {
    if (this.data.deleteSaving) return;
    const classId = String(this.data.deleteClassId || "");
    const className = String(this.data.deleteClassName || "");
    const confirmName = String(this.data.deleteConfirmName || "").trim();
    if (!classId || !className) {
      this.setData({ deleteError: "删除目标已失效，请关闭后重新选择。", deleteSuccess: "" });
      return;
    }
    if (confirmName !== className) {
      this.setData({ deleteError: `请输入完整班级名称“${className}”后再删除。`, deleteSuccess: "" });
      return;
    }

    this.setData({ deleteSaving: true, deleteError: "", deleteSuccess: "" });
    try {
      await teacherRequest({
        path: `/Teacher/DanceClasses/${encodeURIComponent(classId)}`,
        method: "DELETE"
      });
      this.setData({
        showDeleteConfirm: false,
        deleteClassId: "",
        deleteClassName: "",
        deleteConfirmName: "",
        deleteSaving: false,
        deleteSuccess: `已删除空班级“${className}”。`
      });
      await this.loadClasses({ force: true });
    } catch (error) {
      const serverMessage = typeof error?.payload?.message === "string" ? error.payload.message : "";
      const message = error?.statusCode === 409
        ? "该班级仍有关联学生或成长记录，不能删除。"
        : ({
          [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
          [ERROR_CODES.FORBIDDEN]: "当前老师无权删除该班级。",
          [ERROR_CODES.NETWORK_ERROR]: "班级暂时无法删除，请检查网络后重试。"
        }[error?.code] || serverMessage || "班级暂时无法删除，请稍后重试。");
      this.setData({ deleteSaving: false, deleteError: message });
    }
  },

  openClass(event) {
    const classId = event.currentTarget.dataset.classId;
    if (!classId) return;
    navigateOnce(this, "navigateTo", `/pages/class-detail/index?classId=${encodeURIComponent(classId)}`);
  },

  goPrivateLessons() {
    navigateOnce(this, "navigateTo", "/pages/private-lessons/index");
  },

  goTeacherHome() {
    navigateOnce(this, "switchTab", "/pages/webview/index");
  }
});
