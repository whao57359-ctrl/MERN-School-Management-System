const {
  ERROR_CODES,
  clearTeacherSession,
  getTeacherSession,
  teacherRequest
} = require("../../utils/teacher-request");
const { COLORS } = require("../../utils/orpheus-ui");
const { buildTeacherGuidance } = require("../../utils/teacher-guidance");

const getDisplayName = (value, fallback) => {
  if (!value) return fallback;
  if (typeof value === "object") {
    return value.name || value.schoolName || value.subjectName || value.subName || fallback;
  }
  return String(value);
};

const buildProfile = (payload, session) => {
  const teacher = payload && typeof payload === "object" ? payload : {};
  const sessionTeacher = session?.teacher || {};
  const name = teacher.name || teacher.teacherName || sessionTeacher.name || "老师";
  return {
    name,
    initial: name.slice(0, 1),
    account: teacher.email || teacher.phone || teacher.username || sessionTeacher.email || "账号待确认",
    schoolName: getDisplayName(teacher.school, "机构待确认"),
    subjectName: getDisplayName(teacher.teachSubject, "课程待确认"),
    parentCopyTone: teacher.parentCopyTone || "encouraging"
  };
};

const getEntityId = (value) => String(value?._id || value?.id || value || "");

const getFixedSlotCount = (danceClass) => {
  const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
    ? danceClass.weeklyScheduleSlots.filter((slot) => slot?.dayOfWeek)
    : [];
  if (weeklySlots.length > 0) return weeklySlots.length;
  return Array.isArray(danceClass?.scheduleDays)
    ? danceClass.scheduleDays.filter(Boolean).length
    : 0;
};

const isInCurrentWeek = (dateKey) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ""))) return false;
  const now = new Date();
  const weekday = now.getDay() || 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - weekday + 1);
  monday.setHours(0, 0, 0, 0);
  const nextMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
  const date = new Date(`${dateKey}T12:00:00`);
  return !Number.isNaN(date.getTime()) && date >= monday && date < nextMonday;
};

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

Page({
  data: {
    loading: true,
    error: "",
    errorCode: "",
    profile: null,
    statsLoading: false,
    statsError: "",
    stats: null,
    toneOptions: [
      { label: "鼓励自然", value: "encouraging" },
      { label: "专业简洁", value: "professional" },
      { label: "温和详细", value: "warm_detailed" }
    ],
    toneIndex: 0,
    preferenceSaving: false,
    preferenceNotice: "",
    guidanceText: ""
  },

  onLoad() {
    wx.setNavigationBarTitle({ title: "我的" });
  },

  onShow() {
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._destroyed = false;
    this._pageVisible = true;
    this._navigationLocked = false;
    if (this.data.preferenceSaving && !this._preferenceSavePromise) {
      this.setData({ preferenceSaving: false });
    }
    this.loadProfile();
  },

  onHide() {
    this._pageVisible = false;
    this._profileLoadGeneration = (this._profileLoadGeneration || 0) + 1;
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._lateHideRecoveryTimer = setTimeout(() => {
      const pages = typeof getCurrentPages === "function" ? getCurrentPages() : [];
      const currentPage = pages[pages.length - 1];
      if (this._destroyed || this._pageVisible || currentPage?.route !== "pages/profile/index") return;
      this._pageVisible = true;
      this._navigationLocked = false;
      this.loadProfile();
    }, 120);
  },

  onUnload() {
    if (this._lateHideRecoveryTimer) clearTimeout(this._lateHideRecoveryTimer);
    this._destroyed = true;
    this._pageVisible = false;
    this._profileLoadGeneration = (this._profileLoadGeneration || 0) + 1;
    this._profileReloadAfterPending = false;
  },

  async loadProfile() {
    if (this._profileLoadPromise) {
      if (this._profileActiveGeneration !== this._profileLoadGeneration) {
        this._profileReloadAfterPending = true;
      }
      return this._profileLoadPromise;
    }
    const generation = (this._profileLoadGeneration || 0) + 1;
    this._profileLoadGeneration = generation;
    this._profileActiveGeneration = generation;
    this._profileReloadAfterPending = false;
    const session = getTeacherSession();
    if (!session) {
      this._profileActiveGeneration = 0;
      this.setData({
        loading: false,
        profile: null,
        error: "登录状态已失效，请返回老师首页重新登录。",
        errorCode: ERROR_CODES.SESSION_EXPIRED
      });
      return null;
    }

    this.setData({ loading: true, error: "", errorCode: "" });
    const load = (async () => {
      try {
      const { data } = await teacherRequest({ path: "/Teacher/Profile" });
      if (this._destroyed || !this._pageVisible || generation !== this._profileLoadGeneration) return;
      const profile = buildProfile(data, session);
      const toneIndex = Math.max(this.data.toneOptions.findIndex((item) => item.value === profile.parentCopyTone), 0);
      this.setData({ loading: false, profile, toneIndex });
      await this.loadStats(session, generation);
      } catch (error) {
      if (this._destroyed || !this._pageVisible || generation !== this._profileLoadGeneration) return;
      const errorCode = error?.code || ERROR_CODES.SERVER_ERROR;
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前账号无权读取老师资料。",
        [ERROR_CODES.NETWORK_ERROR]: "老师资料暂时无法读取，请检查网络后重试。"
      }[errorCode] || "老师资料暂时无法读取，请稍后重试。";
      this.setData({ loading: false, profile: null, error: message, errorCode, guidanceText: "" });
      }
    })();
    const pending = load.finally(() => {
      if (this._profileLoadPromise !== pending) return;
      const shouldReload = this._profileReloadAfterPending && this._pageVisible && !this._destroyed;
      this._profileLoadPromise = null;
      this._profileActiveGeneration = 0;
      this._profileReloadAfterPending = false;
      if (shouldReload) this.loadProfile();
    });
    this._profileLoadPromise = pending;
    return this._profileLoadPromise;
  },

  async loadStats(session = getTeacherSession(), generation = this._profileLoadGeneration) {
    const teacherId = getEntityId(session?.teacher);
    if (!teacherId) {
      this.setData({ statsLoading: false, stats: null, statsError: "登录状态已失效，暂时无法读取业务统计。" });
      return;
    }
    this.setData({ statsLoading: true, statsError: "" });
    try {
      const [classResponse, privateResponse] = await Promise.all([
        teacherRequest({ path: `/Teacher/DanceClasses/${encodeURIComponent(teacherId)}` }),
        teacherRequest({ path: `/Teacher/PrivateLessonSchedules/${encodeURIComponent(teacherId)}` })
      ]);
      const classesData = classResponse.data;
      const danceClasses = Array.isArray(classesData) ? classesData : [];
      const privateSchedules = Array.isArray(privateResponse.data?.data) ? privateResponse.data.data : [];
      const studentGroups = await Promise.all(danceClasses.map(async (danceClass) => {
        const classId = getEntityId(danceClass);
        if (!classId) return [];
        const { data } = await teacherRequest({ path: `/DanceClass/Students/${encodeURIComponent(classId)}` });
        return Array.isArray(data) ? data : [];
      }));
      const studentIds = new Set(studentGroups.flat().map(getEntityId).filter(Boolean));
      const fixedLessonCount = danceClasses.reduce((total, danceClass) => total + getFixedSlotCount(danceClass), 0);
      const privateLessonCount = privateSchedules.filter((schedule) => isInCurrentWeek(schedule?.lessonDate)).length;
      if (this._destroyed || !this._pageVisible || generation !== this._profileLoadGeneration) return;
      this.setData({
        statsLoading: false,
        statsError: "",
        guidanceText: buildTeacherGuidance({ page: "profile", count: danceClasses.length }),
        stats: {
          classCount: danceClasses.length,
          studentCount: studentIds.size,
          weeklyLessonCount: fixedLessonCount + privateLessonCount
        }
      });
    } catch (error) {
      if (this._destroyed || !this._pageVisible || generation !== this._profileLoadGeneration) return;
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，暂时无法读取业务统计。",
        [ERROR_CODES.FORBIDDEN]: "当前账号无权读取老师业务统计。",
        [ERROR_CODES.NETWORK_ERROR]: "业务统计暂时无法读取，请检查网络后重试。"
      }[error?.code] || "业务统计暂时无法读取，请稍后重试。";
      this.setData({ statsLoading: false, stats: null, statsError: message, guidanceText: "" });
    }
  },

  retryStats() {
    this.loadStats();
  },

  retryLoad() {
    this.loadProfile();
  },

  goTeacherHome() {
    navigateOnce(this, "reLaunch", "/pages/webview/index");
  },

  goFeedback() {
    navigateOnce(this, "navigateTo", "/pages/feedback/index");
  },

  async updateParentCopyTone(event) {
    if (this.data.preferenceSaving || this._preferenceSavePromise) return this._preferenceSavePromise;
    const toneIndex = Number(event.detail.value || 0);
    const option = this.data.toneOptions[toneIndex];
    if (!option) return;
    this.setData({ preferenceSaving: true, preferenceNotice: "" });
    const save = (async () => {
      try {
        await teacherRequest({ path: "/Teacher/Profile/Preferences", method: "PATCH", data: { parentCopyTone: option.value } });
        if (this._destroyed || !this._pageVisible) return;
        this.setData({ toneIndex, preferenceSaving: false, preferenceNotice: "家长文案风格已保存。", "profile.parentCopyTone": option.value });
      } catch (error) {
        if (this._destroyed || !this._pageVisible) return;
        this.setData({ preferenceSaving: false, preferenceNotice: error?.payload?.message || "文案风格暂时无法保存，请稍后重试。" });
      }
    })();
    const pending = save.finally(() => {
      if (this._preferenceSavePromise !== pending) return;
      this._preferenceSavePromise = null;
      if (!this._destroyed && this._pageVisible && this.data.preferenceSaving) {
        this.setData({ preferenceSaving: false });
      }
    });
    this._preferenceSavePromise = pending;
    return this._preferenceSavePromise;
  },

  handleLogout() {
    if (this._logoutPromptOpen) return;
    this._logoutPromptOpen = true;
    wx.showModal({
      title: "退出登录",
      content: "确认退出当前老师账号吗？",
      confirmText: "确认退出",
      confirmColor: COLORS.danger,
      success: ({ confirm }) => {
        if (!confirm) return;
        clearTeacherSession();
        navigateOnce(this, "reLaunch", "/pages/webview/index");
      },
      complete: () => { this._logoutPromptOpen = false; }
    });
  }
});
