const {
  ERROR_CODES,
  normalizeTeacher,
  normalizeSchool,
  normalizeAccount,
  normalizeVerification,
  normalizeWorkspace,
  normalizeMembership,
  getTeacherSession,
  saveTeacherSession,
  clearTeacherSession,
  saveLessonContext,
  publicRequest,
  teacherRequest
} = require("../../utils/teacher-request");
const { getCardPalette } = require("../../utils/card-preferences");
const { buildTeacherGuidance } = require("../../utils/teacher-guidance");
const WEEKDAY_LABELS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const PRIVATE_STATUS_LABELS = { scheduled: "已排课", report_pending: "待填写记录", review_pending: "待审核", approved: "已确认" };
const DANCE_STYLE_OPTIONS = ["拉丁舞", "芭蕾", "街舞", "中国舞", "爵士舞", "其他"];
const LEVEL_OPTIONS = ["初级", "中级", "高级"];
const FIRST_USE_WEEKDAY_OPTIONS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const isPlainObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

const normalizeFirstUseClassInput = (data = {}, inviteReference = "") => {
  const className = String(data.firstClassName || "").trim();
  const danceStyle = String(data.firstDanceStyle || "").trim();
  const level = String(data.firstClassLevel || "").trim();
  const dayOfWeek = String(data.scheduleDay || "").trim();
  const startTime = String(data.scheduleStartTime || "").trim();
  const endTime = String(data.scheduleEndTime || "").trim();

  if (!className || className.length > 80) return { error: "请填写不超过 80 个字符的班级名称。" };
  if (!DANCE_STYLE_OPTIONS.includes(danceStyle) || !LEVEL_OPTIONS.includes(level)) {
    return { error: "请选择有效的舞种和级别。" };
  }
  if (!FIRST_USE_WEEKDAY_OPTIONS.includes(dayOfWeek)) {
    return { error: "请选择固定上课星期。" };
  }
  if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
    return { error: "请选择固定课次的开始和结束时间。" };
  }
  if (startTime >= endTime) {
    return { error: "结束时间必须晚于开始时间。" };
  }
  return {
    payload: {
      className,
      danceStyle,
      level,
      dayOfWeek,
      startTime,
      endTime,
      inviteReference: String(inviteReference || "").trim()
    }
  };
};

const normalizeFirstUseId = (value) => (
  String(value && typeof value === "object" ? (value._id || value.id || "") : (value || "")).trim()
);

const buildExistingFirstUseClassInput = (firstUse, danceClasses) => {
  const firstClassId = normalizeFirstUseId(firstUse?.firstClassId);
  const danceClass = (Array.isArray(danceClasses) ? danceClasses : []).find((item) => (
    normalizeFirstUseId(item) === firstClassId
  ));
  if (!danceClass) return null;
  const weeklySlot = (Array.isArray(danceClass.weeklyScheduleSlots) ? danceClass.weeklyScheduleSlots : [])
    .find((slot) => slot?.dayOfWeek && slot?.startTime && slot?.endTime) || {};
  const danceStyle = String(danceClass.danceStyle || "").trim();
  const level = String(danceClass.level || "").trim();
  const dayOfWeek = String(weeklySlot.dayOfWeek || danceClass.scheduleDays?.[0] || "").trim();
  const startTime = String(weeklySlot.startTime || danceClass.startTime || "").trim();
  const endTime = String(weeklySlot.endTime || danceClass.endTime || "").trim();
  if (!DANCE_STYLE_OPTIONS.includes(danceStyle) || !LEVEL_OPTIONS.includes(level)
    || !FIRST_USE_WEEKDAY_OPTIONS.includes(dayOfWeek) || !startTime || !endTime) return null;
  return {
    firstClassName: String(danceClass.danceClassName || "").trim(),
    firstDanceStyle: danceStyle,
    firstDanceStyleIndex: DANCE_STYLE_OPTIONS.indexOf(danceStyle),
    firstClassLevel: level,
    firstClassLevelIndex: LEVEL_OPTIONS.indexOf(level),
    scheduleDay: dayOfWeek,
    firstClassWeekdayIndex: FIRST_USE_WEEKDAY_OPTIONS.indexOf(dayOfWeek),
    scheduleStartTime: startTime,
    scheduleEndTime: endTime
  };
};

const normalizeFirstUseResponsePayload = (response) => {
  const isRequestResponse = isPlainObject(response)
    && Number.isInteger(response.statusCode)
    && response.statusCode >= 200
    && response.statusCode < 300
    && hasOwn(response, "data")
    && Object.keys(response).every((key) => ["data", "statusCode", "session"].includes(key));
  const body = isRequestResponse ? response.data : response;
  const isStandardEnvelope = isPlainObject(body)
    && Object.keys(body).length === 1
    && hasOwn(body, "data");
  return isStandardEnvelope ? body.data : body;
};

const firstUsePublicRequest = async (options) => (
  normalizeFirstUseResponsePayload(await publicRequest(options))
);

const firstUseTeacherRequest = async (options) => (
  normalizeFirstUseResponsePayload(await teacherRequest(options))
);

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

const IDENTITY_STATUS_MESSAGES = Object.freeze({
  ACCOUNT_NOT_ACTIVE: "账号当前不可用，请联系工作空间负责人处理。",
  VERIFICATION_NOT_APPROVED: "微信身份已建立，账号核验通过后才能进入工作空间。",
  WORKSPACE_BOOTSTRAP_REQUIRED: "身份核验已通过，请创建你的首个工作空间。",
  WORKSPACE_INVITATION_REQUIRED: "当前身份有待接受的工作空间邀请；接受邀请后才能进入既有工作空间。"
});

const requestWechatCode = () => new Promise((resolve, reject) => {
  if (typeof wx.login !== "function") {
    reject(new Error("当前微信环境不支持身份登录。"));
    return;
  }
  wx.login({
    success: ({ code }) => {
      const normalized = String(code || "").trim();
      if (!normalized) {
        reject(new Error("微信没有返回可用的登录凭证。"));
        return;
      }
      resolve(normalized);
    },
    fail: () => reject(new Error("微信身份登录失败，请稍后重试。"))
  });
});

const toDateKey = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
);

const normalizeDateKey = (value) => {
  const text = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : toDateKey(date);
};

const buildMarkers = (lessons) => (Array.isArray(lessons) ? lessons : []).map((lesson) => ({
  key: lesson.scheduleKey,
  markerType: lesson.privateLesson ? "private" : "class",
  classColor: lesson.classColor,
  label: lesson.privateLesson ? "私教" : "班课"
}));

const buildPlannedLessons = (danceClasses, privateSchedules, weekday, lessonDate = "", teacherId = "") => {
  const classLessons = (Array.isArray(danceClasses) ? danceClasses : []).flatMap((danceClass) => {
    const className = danceClass?.danceClassName || "未命名班级";
    const classId = danceClass?._id || danceClass?.id || "";
    const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
      ? danceClass.weeklyScheduleSlots
      : [];
    const selectedSlots = weeklySlots.filter((slot) => slot?.dayOfWeek === weekday);
    const palette = getCardPalette({ teacherId, type: "class", entityId: classId, fallbackSeed: classId });

    if (selectedSlots.length > 0) {
      return selectedSlots.map((slot, index) => ({
        scheduleKey: `${classId}-${weekday}-${index}`,
        scheduleId: slot?._id || slot?.id || "",
        classId,
        className,
        lessonDate,
        startTime: slot?.startTime || "",
        endTime: slot?.endTime || "",
        classColor: palette.swatch,
        classCardBackground: palette.background,
        classCardBorder: palette.border,
        accentColor: palette.accent
      }));
    }

    if (Array.isArray(danceClass?.scheduleDays) && danceClass.scheduleDays.includes(weekday)) {
      return [{
        scheduleKey: `${classId}-${weekday}-legacy`,
        scheduleId: "",
        classId,
        className,
        lessonDate,
        startTime: danceClass?.startTime || "",
        endTime: danceClass?.endTime || "",
        classColor: palette.swatch,
        classCardBackground: palette.background,
        classCardBorder: palette.border,
        accentColor: palette.accent
      }];
    }

    return [];
  });
  const privateLessons = (Array.isArray(privateSchedules) ? privateSchedules : [])
    .filter((schedule) => normalizeDateKey(schedule?.lessonDate) === lessonDate)
    .map((schedule) => {
      const scheduleId = String(schedule?._id || schedule?.id || "");
      const studentName = schedule?.studentName || schedule?.student?.name || "学生";
      const palette = getCardPalette({ teacherId, type: "private", entityId: scheduleId, fallbackSeed: scheduleId });
      return {
        scheduleKey: `private-${scheduleId}`,
        scheduleId,
        privateLesson: true,
        studentId: String(schedule?.student?._id || schedule?.student?.id || schedule?.student || ""),
        studentName,
        className: `${studentName} · 私教`,
        lessonDate: normalizeDateKey(schedule?.lessonDate) || lessonDate,
        startTime: schedule?.startTime || "",
        endTime: schedule?.endTime || "",
        locationName: schedule?.school?.schoolName || schedule?.school?.name || "校区待确认",
        statusLabel: PRIVATE_STATUS_LABELS[schedule?.status] || "状态待确认",
        classColor: palette.swatch,
        classCardBackground: palette.background,
        classCardBorder: palette.border,
        accentColor: palette.accent
      };
    });
  return [...classLessons, ...privateLessons].sort((first, second) => (
    `${first.startTime}-${first.className}`.localeCompare(`${second.startTime}-${second.className}`)
  ));
};

const buildWeekCalendar = (danceClasses, privateSchedules, selectedDate = new Date(), teacherId = "") => {
  const today = new Date();
  const todayKey = toDateKey(today);
  const selectedKey = toDateKey(selectedDate);
  const weekdayNumber = selectedDate.getDay() || 7;
  const monday = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() - weekdayNumber + 1);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const dateKey = toDateKey(date);
    const weekday = WEEKDAY_LABELS[date.getDay()];
    const lessons = buildPlannedLessons(danceClasses, privateSchedules, weekday, dateKey, teacherId);
    const markers = buildMarkers(lessons);
    return {
      dateKey,
      weekday,
      weekdayShort: weekday,
      dateNumber: date.getDate(),
      isToday: dateKey === todayKey,
      isSelected: dateKey === selectedKey,
      lessonMarkers: markers,
      lessonCount: markers.length,
      hasClassLesson: markers.some((marker) => marker.markerType === "class"),
      hasPrivateLesson: markers.some((marker) => marker.markerType === "private")
    };
  });
};

const buildMonthCalendar = (danceClasses, privateSchedules, selectedDate = new Date(), teacherId = "") => {
  const todayKey = toDateKey(new Date());
  const selectedKey = toDateKey(selectedDate);
  const firstDay = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  const firstWeekday = firstDay.getDay() || 7;
  const gridStart = new Date(firstDay.getFullYear(), firstDay.getMonth(), 2 - firstWeekday);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    const dateKey = toDateKey(date);
    const weekday = WEEKDAY_LABELS[date.getDay()];
    const lessons = buildPlannedLessons(danceClasses, privateSchedules, weekday, dateKey, teacherId);
    const markers = buildMarkers(lessons);
    return {
      dateKey,
      weekday,
      weekdayShort: weekday.replace("周", ""),
      dateNumber: date.getDate(),
      isToday: dateKey === todayKey,
      isSelected: dateKey === selectedKey,
      isCurrentMonth: date.getMonth() === selectedDate.getMonth(),
      lessonMarkers: markers,
      lessonCount: markers.length,
      hasClassLesson: markers.some((marker) => marker.markerType === "class"),
      hasPrivateLesson: markers.some((marker) => marker.markerType === "private")
    };
  });
};

const buildSelectedSchedule = (danceClasses, privateSchedules, selectedDate = new Date(), teacherId = "") => {
  const todayKey = toDateKey(new Date());
  const selectedDateKey = toDateKey(selectedDate);
  const selectedIsToday = selectedDateKey === todayKey;
  const firstDay = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  const firstWeekday = firstDay.getDay() || 7;
  const weekOfMonth = Math.ceil((selectedDate.getDate() + firstWeekday - 1) / 7);
  const calendarDays = buildWeekCalendar(danceClasses, privateSchedules, selectedDate, teacherId);
  const monthCalendarDays = buildMonthCalendar(danceClasses, privateSchedules, selectedDate, teacherId);
  const selectedLessons = buildPlannedLessons(danceClasses, privateSchedules, WEEKDAY_LABELS[selectedDate.getDay()], selectedDateKey, teacherId);
  const currentMonthDays = monthCalendarDays.filter((day) => day.isCurrentMonth);
  return {
    selectedDateKey,
    selectedDateLabel: `${selectedDate.getMonth() + 1}月${selectedDate.getDate()}日`,
    monthLabel: `${selectedDate.getFullYear()}年${selectedDate.getMonth() + 1}月`,
    weekLabel: `第${weekOfMonth}周`,
    selectedIsToday,
    calendarDays,
    monthCalendarDays,
    selectedLessons,
    selectedClassLessonCount: selectedLessons.filter((lesson) => !lesson.privateLesson).length,
    selectedPrivateLessonCount: selectedLessons.filter((lesson) => lesson.privateLesson).length,
    monthClassLessonCount: currentMonthDays.reduce((total, day) => total + day.lessonMarkers.filter((marker) => marker.markerType === "class").length, 0),
    monthPrivateLessonCount: currentMonthDays.reduce((total, day) => total + day.lessonMarkers.filter((marker) => marker.markerType === "private").length, 0)
  };
};

Page({
  data: {
    submitting: false,
    error: "",
    identityCode: "",
    identityStatus: "",
    identityStatusMessage: "",
    identityAccountReference: "",
    canBootstrapWorkspace: false,
    ownerSetupReference: "",
    ownerSetupPersona: "",
    workspaceName: "",
    firstUseInvitationReference: "",
    firstUseLoading: false,
    firstUseNotice: "",
    firstUse: null,
    firstUseInvitations: [],
    firstUseActionLoading: false,
    firstUseActionNotice: "",
    invitationTargetAccountReference: "",
    firstClassName: "",
    firstDanceStyleOptions: DANCE_STYLE_OPTIONS,
    firstDanceStyleIndex: 0,
    firstDanceStyle: DANCE_STYLE_OPTIONS[0],
    firstClassLevelOptions: LEVEL_OPTIONS,
    firstClassLevelIndex: 0,
    firstClassLevel: LEVEL_OPTIONS[0],
    firstClassWeekdayOptions: FIRST_USE_WEEKDAY_OPTIONS,
    firstClassWeekdayIndex: 0,
    scheduleDay: FIRST_USE_WEEKDAY_OPTIONS[0],
    scheduleStartTime: "",
    scheduleEndTime: "",
    teacher: null,
    teacherInitial: "师",
    danceClasses: [],
    privateSchedules: [],
    monthWeekdayLabels: ["一", "二", "三", "四", "五", "六", "日"],
    calendarDays: buildWeekCalendar([], []),
    monthCalendarDays: buildMonthCalendar([], []),
    calendarExpanded: false,
    selectedDateKey: toDateKey(new Date()),
    selectedDateLabel: `${new Date().getMonth() + 1}月${new Date().getDate()}日`,
    monthLabel: `${new Date().getFullYear()}年${new Date().getMonth() + 1}月`,
    weekLabel: "本月",
    selectedIsToday: true,
    selectedLessons: [],
    selectedClassLessonCount: 0,
    selectedPrivateLessonCount: 0,
    monthClassLessonCount: 0,
    monthPrivateLessonCount: 0,
    loadingSchedule: false,
    scheduleError: "",
    guidanceText: ""
  },

  async onLoad() {
    this._destroyed = false;
    this._pageVisible = true;
    this._navigationLocked = false;
    wx.setNavigationBarTitle({ title: "老师端" });
    const session = getTeacherSession();
    if (session) {
      wx.showTabBar({ animation: false });
      await this.restoreSession();
      return;
    }
    wx.hideTabBar({ animation: false });
  },

  async onShow() {
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._destroyed = false;
    this._pageVisible = true;
    this._navigationLocked = false;
    const session = getTeacherSession();
    if (!session?.teacher?.id || this.data.submitting) return;
    if (!this.data.teacher) {
      await this.restoreSession();
      return;
    }
    await this.loadPlannedLessons();
    if (this.data.firstUse) await this.loadFirstUseState();
  },

  onHide() {
    this._pageVisible = false;
    this._scheduleLoadGeneration = (this._scheduleLoadGeneration || 0) + 1;
    this._restoreGeneration = (this._restoreGeneration || 0) + 1;
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._lateHideRecoveryTimer = setTimeout(() => {
      const pages = typeof getCurrentPages === "function" ? getCurrentPages() : [];
      const currentPage = pages[pages.length - 1];
      if (this._destroyed || this._pageVisible || currentPage?.route !== "pages/webview/index") return;
      this._pageVisible = true;
      this._navigationLocked = false;
      const session = getTeacherSession();
      if (!session?.teacher?.id) return;
      if (!this.data.teacher) this.restoreSession();
      else {
        this.loadPlannedLessons();
        if (this.data.firstUse) this.loadFirstUseState();
      }
    }, 120);
  },

  onUnload() {
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._destroyed = true;
    this._pageVisible = false;
    this._scheduleLoadGeneration = (this._scheduleLoadGeneration || 0) + 1;
    this._restoreGeneration = (this._restoreGeneration || 0) + 1;
    this._scheduleReloadAfterPending = false;
    this._restoreReloadAfterPending = false;
  },

  onWorkspaceNameInput(event) {
    this.setData({
      workspaceName: event.detail.value,
      error: ""
    });
  },

  onInvitationReferenceInput(event) {
    this.setData({
      firstUseInvitationReference: String(event?.detail?.value || "").trim(),
      error: ""
    });
  },

  onInvitationTargetAccountInput(event) {
    this.setData({
      invitationTargetAccountReference: String(event?.detail?.value || "").trim(),
      firstUseActionNotice: ""
    });
  },

  onFirstClassNameInput(event) {
    this.setData({
      firstClassName: String(event?.detail?.value || ""),
      firstUseActionNotice: ""
    });
  },

  onFirstClassOptionChange(event) {
    const field = String(event?.currentTarget?.dataset?.field || "");
    const optionConfig = {
      danceStyle: {
        options: DANCE_STYLE_OPTIONS,
        indexKey: "firstDanceStyleIndex",
        valueKey: "firstDanceStyle"
      },
      level: {
        options: LEVEL_OPTIONS,
        indexKey: "firstClassLevelIndex",
        valueKey: "firstClassLevel"
      },
      dayOfWeek: {
        options: FIRST_USE_WEEKDAY_OPTIONS,
        indexKey: "firstClassWeekdayIndex",
        valueKey: "scheduleDay"
      }
    }[field];
    const index = Number(event?.detail?.value);
    if (!optionConfig || !Number.isInteger(index) || !optionConfig.options[index]) return;
    this.setData({
      [optionConfig.indexKey]: index,
      [optionConfig.valueKey]: optionConfig.options[index],
      firstUseActionNotice: ""
    });
  },

  onFirstClassTimeChange(event) {
    const field = String(event?.currentTarget?.dataset?.field || "");
    const key = field === "startTime"
      ? "scheduleStartTime"
      : (field === "endTime" ? "scheduleEndTime" : "");
    if (!key) return;
    this.setData({
      [key]: String(event?.detail?.value || ""),
      firstUseActionNotice: ""
    });
  },

  hydrateExistingFirstUseClassInput(firstUse = this.data.firstUse, danceClasses = this.data.danceClasses) {
    if (this.data.firstClassName || this.data.scheduleStartTime || this.data.scheduleEndTime) return;
    const restored = buildExistingFirstUseClassInput(firstUse, danceClasses);
    if (restored?.firstClassName) this.setData(restored);
  },

  async activateWorkspaceSession(data) {
    const teacher = normalizeTeacher(data);
    const school = normalizeSchool(data.school);
    const account = normalizeAccount(data.account);
    const verification = normalizeVerification(data.verification);
    const workspace = normalizeWorkspace(data.workspace);
    const membership = normalizeMembership(data.membership);
    if (!teacher.id || !school.id || data?.sessionKind !== "WORKSPACE_TEACHER") {
      throw new Error("工作空间身份信息不完整，请稍后重试。");
    }
    saveTeacherSession({
      token: data.token,
      sessionKind: data.sessionKind,
      teacher,
      school,
      account,
      verification,
      workspace,
      membership
    });
    const profileData = await firstUseTeacherRequest({ path: "/Teacher/Profile" });
    if (this._destroyed || !this._pageVisible) return;
    const profileTeacher = normalizeTeacher(profileData);
    const profileSchool = normalizeSchool(profileData?.school);
    const session = saveTeacherSession({
      token: data.token,
      sessionKind: data.sessionKind,
      teacher: profileTeacher,
      school: profileSchool,
      account,
      verification,
      workspace,
      membership
    });
    wx.showTabBar({ animation: true });
    this.setData({
      submitting: false,
      identityCode: "",
      identityStatus: "",
      identityStatusMessage: "",
      identityAccountReference: "",
      canBootstrapWorkspace: false,
      ownerSetupReference: "",
      ownerSetupPersona: "",
      workspaceName: "",
      firstUseInvitationReference: "",
      firstUseLoading: false,
      firstUseNotice: "",
      firstUse: null,
      firstUseInvitations: [],
      firstUseActionLoading: false,
      firstUseActionNotice: "",
      invitationTargetAccountReference: "",
      teacher: session.teacher,
      teacherInitial: session.teacher.name.slice(0, 1),
      danceClasses: [],
      privateSchedules: [],
      selectedLessons: [],
      scheduleError: ""
    });
    await Promise.all([this.loadPlannedLessons(), this.loadFirstUseState()]);
  },

  async handleWechatLogin() {
    if (this.data.submitting) return;
    this.setData({ submitting: true, error: "" });
    try {
      const wxCode = await requestWechatCode();
      const data = await firstUsePublicRequest({
        path: "/TeacherLogin",
        method: "POST",
        data: { wxCode }
      });
      if (this._destroyed || !this._pageVisible) return;
      if (!data?.authorized) {
        this.setData({
          submitting: false,
          identityStatus: String(data?.code || ""),
          identityStatusMessage: IDENTITY_STATUS_MESSAGES[data?.code]
            || "当前身份尚不能进入老师工作空间。",
          canBootstrapWorkspace: data?.code === "WORKSPACE_BOOTSTRAP_REQUIRED"
            && Boolean(data?.ownerSetup?.organizationOwnerSetupReference),
          ownerSetupReference: String(data?.ownerSetup?.organizationOwnerSetupReference || ""),
          ownerSetupPersona: String(data?.ownerSetup?.persona || ""),
          identityAccountReference: String(data?.account?.id || ""),
          error: ""
        });
        return;
      }
      await this.activateWorkspaceSession(data);
    } catch (error) {
      if (this._destroyed || !this._pageVisible) return;
      clearTeacherSession();
      this.setData({
        submitting: false,
        error: error?.code === ERROR_CODES.NETWORK_ERROR
          ? "连接服务失败，请检查网络后重试。"
          : (error?.message || "微信身份验证失败，请稍后重试。")
      });
    }
  },

  async handleWorkspaceBootstrap() {
    if (this.data.submitting) return;
    const name = String(this.data.workspaceName || "").trim();
    if (!name) {
      this.setData({ error: "请填写工作空间名称。" });
      return;
    }
    const organizationOwnerSetupReference = String(this.data.ownerSetupReference || "").trim();
    if (!organizationOwnerSetupReference) {
      this.setData({ error: "当前账号没有可消费的服务端 Owner 设置资格。" });
      return;
    }
    this.setData({ submitting: true, error: "" });
    try {
      const wxCode = await requestWechatCode();
      const data = await firstUsePublicRequest({
        path: "/TeacherLogin",
        method: "POST",
        data: {
          wxCode,
          bootstrap: {
            name,
            organizationOwnerSetupReference
          }
        }
      });
      if (!data?.authorized) {
        throw new Error(IDENTITY_STATUS_MESSAGES[data?.code] || "工作空间创建未完成。");
      }
      await this.activateWorkspaceSession(data);
    } catch (error) {
      if (this._destroyed || !this._pageVisible) return;
      clearTeacherSession();
      this.setData({
        submitting: false,
        error: error?.message || "工作空间创建失败，请稍后重试。"
      });
    }
  },

  async handleInvitationLogin() {
    if (this.data.submitting) return;
    const firstUseInvitationReference = String(this.data.firstUseInvitationReference || "").trim();
    if (!firstUseInvitationReference) {
      this.setData({ error: "请填写 Owner 提供的受控邀请引用。" });
      return;
    }
    this.setData({ submitting: true, error: "" });
    try {
      const wxCode = await requestWechatCode();
      const data = await firstUsePublicRequest({
        path: "/TeacherLogin",
        method: "POST",
        data: { wxCode, firstUseInvitationReference }
      });
      if (this._destroyed || !this._pageVisible) return;
      if (!data?.authorized) {
        this.setData({
          submitting: false,
          identityStatus: String(data?.code || ""),
          identityStatusMessage: IDENTITY_STATUS_MESSAGES[data?.code]
            || "当前邀请尚不能进入工作空间。",
          canBootstrapWorkspace: false,
          error: ""
        });
        return;
      }
      await this.activateWorkspaceSession(data);
    } catch (error) {
      if (this._destroyed || !this._pageVisible) return;
      clearTeacherSession();
      this.setData({
        submitting: false,
        error: error?.code === ERROR_CODES.NETWORK_ERROR
          ? "连接服务失败，请检查网络后重试。"
          : (error?.message || "接受工作空间邀请失败，请稍后重试。")
      });
    }
  },

  async restoreSession() {
    if (this._restorePromise) {
      if (this._restoreActiveGeneration !== this._restoreGeneration) {
        this._restoreReloadAfterPending = true;
      }
      return this._restorePromise;
    }
    const restoreGeneration = (this._restoreGeneration || 0) + 1;
    this._restoreGeneration = restoreGeneration;
    this._restoreActiveGeneration = restoreGeneration;
    this._restoreReloadAfterPending = false;
    const restore = (async () => {
      try {
      const data = await firstUseTeacherRequest({ path: "/Teacher/Profile" });
      if (this._destroyed || !this._pageVisible || restoreGeneration !== this._restoreGeneration) return;
      const previous = getTeacherSession();
      const session = saveTeacherSession({
        ...previous,
        token: previous.token,
        teacher: normalizeTeacher(data),
        school: normalizeSchool(data?.school)
      });
      wx.showTabBar({ animation: false });
      this.setData({
        teacher: session.teacher,
        teacherInitial: session.teacher.name.slice(0, 1),
        error: ""
      });
      await Promise.all([this.loadPlannedLessons(), this.loadFirstUseState()]);
      } catch (error) {
      if (this._destroyed || !this._pageVisible || restoreGeneration !== this._restoreGeneration) return;
      clearTeacherSession();
      wx.hideTabBar({ animation: false });
      this.setData({
        teacher: null,
        error: error?.code === ERROR_CODES.NETWORK_ERROR
          ? "连接服务失败，请稍后重新登录。"
          : "登录状态已失效，请重新登录。"
      });
      }
    })();
    const pending = restore.finally(() => {
      if (this._restorePromise !== pending) return;
      const shouldReload = this._restoreReloadAfterPending && this._pageVisible && !this._destroyed;
      this._restorePromise = null;
      this._restoreActiveGeneration = 0;
      this._restoreReloadAfterPending = false;
      if (shouldReload) this.restoreSession();
    });
    this._restorePromise = pending;
    return this._restorePromise;
  },

  async loadPlannedLessons() {
    if (this._scheduleLoadPromise) {
      if (this._scheduleActiveGeneration !== this._scheduleLoadGeneration) {
        this._scheduleReloadAfterPending = true;
      }
      return this._scheduleLoadPromise;
    }
    const generation = (this._scheduleLoadGeneration || 0) + 1;
    this._scheduleLoadGeneration = generation;
    this._scheduleActiveGeneration = generation;
    this._scheduleReloadAfterPending = false;
    this.setData({ loadingSchedule: true, scheduleError: "" });
    const load = (async () => {
      try {
      const classResponse = await teacherRequest({
        path: ({ teacher }) => `/Teacher/DanceClasses/${encodeURIComponent(teacher.id)}`
      });
      const danceClasses = Array.isArray(classResponse.data) ? classResponse.data : [];
      const privateSchedules = [];
      if (this._destroyed || !this._pageVisible || generation !== this._scheduleLoadGeneration) return;
      if (Array.isArray(classResponse.data) || classResponse.data?.message === "暂无分配班级") {
        const session = getTeacherSession();
        const schedule = buildSelectedSchedule(danceClasses, privateSchedules, new Date(`${this.data.selectedDateKey}T12:00:00`), session?.teacher?.id);
        this.setData({
          danceClasses,
          privateSchedules,
          ...schedule,
          guidanceText: buildTeacherGuidance({ page: "schedule", count: schedule.selectedLessons.length }),
          loadingSchedule: false,
          scheduleError: ""
        });
        this.hydrateExistingFirstUseClassInput(this.data.firstUse, danceClasses);
        return;
      }
      this.setData({
        loadingSchedule: false,
        danceClasses: [],
        privateSchedules: [],
        selectedLessons: [],
        scheduleError: "计划课程暂时无法读取，请稍后重试。",
        guidanceText: ""
      });
      } catch (error) {
      if (this._destroyed || !this._pageVisible || generation !== this._scheduleLoadGeneration) return;
      if (error?.code === ERROR_CODES.SESSION_EXPIRED) {
        this.setData({
          teacher: null,
          loadingSchedule: false,
          danceClasses: [],
          privateSchedules: [],
          selectedLessons: [],
          scheduleError: "",
          guidanceText: "",
          error: "登录状态已失效，请重新登录。"
        });
        return;
      }
      this.setData({
        loadingSchedule: false,
        danceClasses: [],
        privateSchedules: [],
        selectedLessons: [],
        scheduleError: error?.code === ERROR_CODES.FORBIDDEN
          ? "当前老师无权读取课程。"
          : "计划课程暂时无法读取，请稍后重试。",
        guidanceText: ""
      });
      }
    })();
    const pending = load.finally(() => {
      if (this._scheduleLoadPromise !== pending) return;
      const shouldReload = this._scheduleReloadAfterPending && this._pageVisible && !this._destroyed;
      this._scheduleLoadPromise = null;
      this._scheduleActiveGeneration = 0;
      this._scheduleReloadAfterPending = false;
      if (shouldReload) this.loadPlannedLessons();
    });
    this._scheduleLoadPromise = pending;
    return this._scheduleLoadPromise;
  },

  retryPlannedTodayLessons() {
    this.loadPlannedLessons();
  },

  async loadFirstUseState() {
    if (this._firstUseLoadPromise) return this._firstUseLoadPromise;
    this.setData({ firstUseLoading: true, firstUseNotice: "" });
    const load = (async () => {
      try {
        const data = await firstUseTeacherRequest({ path: "/Workspace/FirstUse/State" });
        if (this._destroyed || !this._pageVisible) return;
        this.setData({
          firstUse: data || null,
          firstUseLoading: false,
          firstUseNotice: ""
        });
        this.hydrateExistingFirstUseClassInput(data, this.data.danceClasses);
        if (data?.membershipRole === "OWNER") await this.loadFirstUseInvitations();
      } catch (error) {
        if (this._destroyed || !this._pageVisible) return;
        this.setData({
          firstUse: null,
          firstUseLoading: false,
          firstUseNotice: error?.code === ERROR_CODES.SESSION_EXPIRED
            ? "登录状态已失效，请重新登录。"
            : "首次使用状态暂时无法读取，请稍后重试。"
        });
      }
    })();
    const pending = load.finally(() => {
      if (this._firstUseLoadPromise === pending) this._firstUseLoadPromise = null;
    });
    this._firstUseLoadPromise = pending;
    return pending;
  },

  retryFirstUseState() {
    this.loadFirstUseState();
  },

  async loadFirstUseInvitations() {
    try {
      const data = await firstUseTeacherRequest({ path: "/Workspace/FirstUse/Invitations" });
      if (this._destroyed || !this._pageVisible) return;
      const invitations = Array.isArray(data) ? data : [];
      this.setData({ firstUseInvitations: invitations });
    } catch (error) {
      if (error?.code === "FIRST_USE_OWNER_REQUIRED") return;
      this.setData({ firstUseActionNotice: error?.message || "邀请列表暂时无法读取。" });
    }
  },

  async createFirstUseInvitation() {
    if (this.data.firstUseActionLoading) return;
    const targetAccountId = String(this.data.invitationTargetAccountReference || "").trim();
    if (!targetAccountId) {
      this.setData({ firstUseActionNotice: "请填写另一位真实微信老师登录后显示的账号引用。" });
      return;
    }
    this.setData({ firstUseActionLoading: true, firstUseActionNotice: "" });
    try {
      const data = await firstUseTeacherRequest({
        path: "/Workspace/FirstUse/Invitations",
        method: "POST",
        data: { targetAccountId }
      });
      await this.loadFirstUseInvitations();
      this.setData({
        firstUseActionLoading: false,
        invitationTargetAccountReference: "",
        firstUseActionNotice: `邀请已创建：${data?.inviteReference || ""}`
      });
    } catch (error) {
      this.setData({ firstUseActionLoading: false, firstUseActionNotice: error?.message || "邀请创建失败。" });
    }
  },

  async revokeFirstUseInvitation(event) {
    if (this.data.firstUseActionLoading) return;
    const reference = String(event?.currentTarget?.dataset?.reference || "");
    if (!reference) return;
    this.setData({ firstUseActionLoading: true, firstUseActionNotice: "" });
    try {
      await firstUseTeacherRequest({
        path: `/Workspace/FirstUse/Invitations/${encodeURIComponent(reference)}/Revoke`,
        method: "PATCH",
        data: {}
      });
      await this.loadFirstUseInvitations();
      this.setData({ firstUseActionLoading: false, firstUseActionNotice: "旧邀请已撤销并永久失效。" });
    } catch (error) {
      this.setData({ firstUseActionLoading: false, firstUseActionNotice: error?.message || "邀请撤销失败。" });
    }
  },

  async reissueFirstUseInvitation(event) {
    if (this.data.firstUseActionLoading) return;
    const reference = String(event?.currentTarget?.dataset?.reference || "");
    if (!reference) return;
    this.setData({ firstUseActionLoading: true, firstUseActionNotice: "" });
    try {
      const data = await firstUseTeacherRequest({
        path: `/Workspace/FirstUse/Invitations/${encodeURIComponent(reference)}/Reissue`,
        method: "POST",
        data: {}
      });
      await this.loadFirstUseInvitations();
      this.setData({
        firstUseActionLoading: false,
        firstUseActionNotice: `新邀请已签发：${data?.inviteReference || ""}`
      });
    } catch (error) {
      this.setData({ firstUseActionLoading: false, firstUseActionNotice: error?.message || "邀请重新签发失败。" });
    }
  },

  async createFirstUseClass() {
    if (this.data.firstUseActionLoading) return;
    const input = normalizeFirstUseClassInput(this.data, "");
    if (input.error) {
      this.setData({ firstUseActionNotice: input.error });
      return;
    }
    this.setData({ firstUseActionLoading: true, firstUseActionNotice: "" });
    try {
      await firstUseTeacherRequest({
        path: "/Workspace/FirstUse/Classes",
        method: "POST",
        data: input.payload
      });
      await Promise.all([this.loadFirstUseState(), this.loadPlannedLessons()]);
      this.setData({
        firstUseActionLoading: false,
        firstUseActionNotice: `${input.payload.className}及${input.payload.dayOfWeek} ${input.payload.startTime}–${input.payload.endTime}固定课次已创建；如需分配，请明确选择一位已接受邀请的老师。`
      });
    } catch (error) {
      this.setData({ firstUseActionLoading: false, firstUseActionNotice: error?.message || "班级创建失败。" });
    }
  },

  async assignFirstUseClassToAcceptedTeacher(event) {
    if (this.data.firstUseActionLoading) return;
    const inviteReference = String(event?.currentTarget?.dataset?.reference || "");
    if (!inviteReference) {
      this.setData({ firstUseActionNotice: "请先等待受邀老师接受邀请，再执行班级分配。" });
      return;
    }
    const input = normalizeFirstUseClassInput(this.data, inviteReference);
    if (input.error) {
      this.setData({ firstUseActionNotice: input.error });
      return;
    }
    this.setData({ firstUseActionLoading: true, firstUseActionNotice: "" });
    try {
      await firstUseTeacherRequest({
        path: "/Workspace/FirstUse/Classes",
        method: "POST",
        data: input.payload
      });
      await Promise.all([this.loadFirstUseState(), this.loadPlannedLessons()]);
      this.setData({
        firstUseActionLoading: false,
        firstUseActionNotice: "既有班级已受控分配给接受邀请的老师。"
      });
    } catch (error) {
      this.setData({
        firstUseActionLoading: false,
        firstUseActionNotice: error?.message || "班级分配失败。"
      });
    }
  },

  selectScheduleDate(event) {
    const dateKey = event.currentTarget.dataset.dateKey;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey || "")) return;
    const selectedDate = new Date(`${dateKey}T12:00:00`);
    if (Number.isNaN(selectedDate.getTime())) return;
    const schedule = buildSelectedSchedule(this.data.danceClasses, this.data.privateSchedules, selectedDate, this.data.teacher?.id);
    this.setData({
      ...schedule,
      guidanceText: buildTeacherGuidance({ page: "schedule", count: schedule.selectedLessons.length })
    });
  },

  toggleCalendar() {
    this.setData({ calendarExpanded: !this.data.calendarExpanded });
  },

  changeCalendarMonth(event) {
    const offset = Number(event.currentTarget.dataset.offset || 0);
    if (![-1, 1].includes(offset)) return;
    const selectedDate = new Date(`${this.data.selectedDateKey}T12:00:00`);
    if (Number.isNaN(selectedDate.getTime())) return;
    const currentDay = selectedDate.getDate();
    const target = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + offset, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(currentDay, lastDay));
    const schedule = buildSelectedSchedule(this.data.danceClasses, this.data.privateSchedules, target, this.data.teacher?.id);
    this.setData({
      ...schedule,
      guidanceText: buildTeacherGuidance({ page: "schedule", count: schedule.selectedLessons.length })
    });
  },

  openLesson(event) {
    const scheduleKey = String(event.currentTarget.dataset.scheduleKey || "");
    const lesson = this.data.selectedLessons.find((item) => item.scheduleKey === scheduleKey);
    if (!lesson?.classId || !lesson?.lessonDate || !lesson?.startTime || !lesson?.endTime) {
      this.setData({ scheduleError: "该课程日期或时间不完整，暂时不能进入点评流程。" });
      return;
    }
    const lessonContext = saveLessonContext(lesson);
    const query = ["classId", "lessonDate", "startTime", "endTime", "scheduleId"]
      .filter((key) => lessonContext[key])
      .map((key) => `${key}=${encodeURIComponent(lessonContext[key])}`)
      .join("&");
    navigateOnce(this, "navigateTo", `/pages/class-detail/index?${query}`);
  },

  handleLogout() {
    clearTeacherSession();
    wx.hideTabBar({ animation: true });
    this.setData({
      teacher: null,
      identityCode: "",
      identityStatus: "",
      identityStatusMessage: "",
      identityAccountReference: "",
      canBootstrapWorkspace: false,
      ownerSetupReference: "",
      ownerSetupPersona: "",
      workspaceName: "",
      firstUseInvitationReference: "",
      firstUseLoading: false,
      firstUseNotice: "",
      firstUse: null,
      firstUseInvitations: [],
      firstUseActionLoading: false,
      firstUseActionNotice: "",
      invitationTargetAccountReference: "",
      teacherInitial: "师",
      danceClasses: [],
      privateSchedules: [],
      calendarDays: buildWeekCalendar([], []),
      monthCalendarDays: buildMonthCalendar([], []),
      calendarExpanded: false,
      selectedDateKey: toDateKey(new Date()),
      selectedDateLabel: `${new Date().getMonth() + 1}月${new Date().getDate()}日`,
      monthLabel: `${new Date().getFullYear()}年${new Date().getMonth() + 1}月`,
      weekLabel: "本月",
      selectedIsToday: true,
      selectedLessons: [],
      selectedClassLessonCount: 0,
      selectedPrivateLessonCount: 0,
      monthClassLessonCount: 0,
      monthPrivateLessonCount: 0,
      loadingSchedule: false,
      scheduleError: "",
      error: ""
    });
  }
});

module.exports = {
  normalizeDateKey,
  buildPlannedLessons,
  buildWeekCalendar,
  buildMonthCalendar,
  buildSelectedSchedule
};
