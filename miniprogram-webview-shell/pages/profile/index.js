const {
  ERROR_CODES,
  clearTeacherSession,
  getTeacherSession,
  teacherRequest
} = require("../../utils/teacher-request");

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

const getWeekRange = (date = new Date()) => {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const weekday = start.getDay() || 7;
  start.setDate(start.getDate() - weekday + 1);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const toDateText = (value) => [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0")
  ].join("-");
  return { start: toDateText(start), end: toDateText(end) };
};

const getFixedSlotCount = (danceClass) => {
  const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
    ? danceClass.weeklyScheduleSlots.filter((slot) => slot?.dayOfWeek)
    : [];
  if (weeklySlots.length > 0) return weeklySlots.length;
  return Array.isArray(danceClass?.scheduleDays)
    ? danceClass.scheduleDays.filter(Boolean).length
    : 0;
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
    preferenceNotice: ""
  },

  onLoad() {
    wx.setNavigationBarTitle({ title: "我的" });
  },

  onShow() {
    this.loadProfile();
  },

  async loadProfile() {
    const session = getTeacherSession();
    if (!session) {
      this.setData({
        loading: false,
        profile: null,
        error: "登录状态已失效，请返回老师首页重新登录。",
        errorCode: ERROR_CODES.SESSION_EXPIRED
      });
      return;
    }

    this.setData({ loading: true, error: "", errorCode: "" });
    try {
      const { data } = await teacherRequest({ path: "/Teacher/Profile" });
      const profile = buildProfile(data, session);
      const toneIndex = Math.max(this.data.toneOptions.findIndex((item) => item.value === profile.parentCopyTone), 0);
      this.setData({ loading: false, profile, toneIndex });
      this.loadStats(session);
    } catch (error) {
      const errorCode = error?.code || ERROR_CODES.SERVER_ERROR;
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回老师首页重新登录。",
        [ERROR_CODES.FORBIDDEN]: "当前账号无权读取老师资料。",
        [ERROR_CODES.NETWORK_ERROR]: "老师资料暂时无法读取，请检查网络后重试。"
      }[errorCode] || "老师资料暂时无法读取，请稍后重试。";
      this.setData({ loading: false, profile: null, error: message, errorCode });
    }
  },

  async loadStats(session = getTeacherSession()) {
    const teacherId = getEntityId(session?.teacher);
    if (!teacherId) {
      this.setData({ statsLoading: false, stats: null, statsError: "登录状态已失效，暂时无法读取业务统计。" });
      return;
    }
    this.setData({ statsLoading: true, statsError: "" });
    try {
      const [{ data: classesData }, { data: schedulesData }] = await Promise.all([
        teacherRequest({ path: `/Teacher/DanceClasses/${encodeURIComponent(teacherId)}` }),
        teacherRequest({ path: `/Teacher/PrivateLessonSchedules/${encodeURIComponent(teacherId)}` })
      ]);
      const danceClasses = Array.isArray(classesData) ? classesData : [];
      const studentGroups = await Promise.all(danceClasses.map(async (danceClass) => {
        const classId = getEntityId(danceClass);
        if (!classId) return [];
        const { data } = await teacherRequest({ path: `/DanceClass/Students/${encodeURIComponent(classId)}` });
        return Array.isArray(data) ? data : [];
      }));
      const studentIds = new Set(studentGroups.flat().map(getEntityId).filter(Boolean));
      const schedules = Array.isArray(schedulesData?.data) ? schedulesData.data : [];
      const week = getWeekRange();
      const privateLessonCount = schedules.filter((item) => (
        item?.lessonDate >= week.start && item.lessonDate < week.end
      )).length;
      const fixedLessonCount = danceClasses.reduce((total, danceClass) => total + getFixedSlotCount(danceClass), 0);
      this.setData({
        statsLoading: false,
        statsError: "",
        stats: {
          classCount: danceClasses.length,
          studentCount: studentIds.size,
          weeklyLessonCount: fixedLessonCount + privateLessonCount
        }
      });
    } catch (error) {
      const message = {
        [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，暂时无法读取业务统计。",
        [ERROR_CODES.FORBIDDEN]: "当前账号无权读取老师业务统计。",
        [ERROR_CODES.NETWORK_ERROR]: "业务统计暂时无法读取，请检查网络后重试。"
      }[error?.code] || "业务统计暂时无法读取，请稍后重试。";
      this.setData({ statsLoading: false, stats: null, statsError: message });
    }
  },

  retryStats() {
    this.loadStats();
  },

  retryLoad() {
    this.loadProfile();
  },

  goTeacherHome() {
    wx.reLaunch({ url: "/pages/webview/index" });
  },

  goClasses() {
    wx.reLaunch({ url: "/pages/classes/index" });
  },

  goGrowth() {
    wx.reLaunch({ url: "/pages/growth/index" });
  },

  goPrivateLessons() {
    wx.navigateTo({ url: "/pages/private-lessons/index" });
  },

  goFeedback() {
    wx.navigateTo({ url: "/pages/feedback/index" });
  },

  async updateParentCopyTone(event) {
    if (this.data.preferenceSaving) return;
    const toneIndex = Number(event.detail.value || 0);
    const option = this.data.toneOptions[toneIndex];
    if (!option) return;
    this.setData({ preferenceSaving: true, preferenceNotice: "" });
    try {
      await teacherRequest({ path: "/Teacher/Profile/Preferences", method: "PATCH", data: { parentCopyTone: option.value } });
      this.setData({ toneIndex, preferenceSaving: false, preferenceNotice: "家长文案风格已保存。", "profile.parentCopyTone": option.value });
    } catch (error) {
      this.setData({ preferenceSaving: false, preferenceNotice: error?.payload?.message || "文案风格暂时无法保存，请稍后重试。" });
    }
  },

  handleLogout() {
    wx.showModal({
      title: "退出登录",
      content: "确认退出当前老师账号吗？",
      confirmText: "确认退出",
      confirmColor: "#b54708",
      success: ({ confirm }) => {
        if (!confirm) return;
        clearTeacherSession();
        wx.reLaunch({ url: "/pages/webview/index" });
      }
    });
  }
});
