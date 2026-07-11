const API_BASE_URL = "https://dance-2026-staging.vip.cpolar.cn/api";
const SESSION_KEY = "teacherNativeSession";
const WEEKDAY_LABELS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

const readableError = (payload) => {
  const message = payload?.message;
  if (message === "Invalid password") return "密码不正确，请确认英文大小写和末尾符号。";
  if (message === "Teacher not found") return "未找到该老师账号，请检查账号是否完整。";
  return message || "暂时无法连接老师端服务，请稍后重试。";
};

const getTodayWeekday = () => WEEKDAY_LABELS[new Date().getDay()];

const buildPlannedTodayLessons = (danceClasses) => {
  const todayWeekday = getTodayWeekday();

  return (Array.isArray(danceClasses) ? danceClasses : []).flatMap((danceClass) => {
    const className = danceClass?.danceClassName || "未命名班级";
    const classId = danceClass?._id || danceClass?.id || "";
    const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
      ? danceClass.weeklyScheduleSlots
      : [];
    const todaySlots = weeklySlots.filter((slot) => slot?.dayOfWeek === todayWeekday);

    if (todaySlots.length > 0) {
      return todaySlots.map((slot, index) => ({
        scheduleKey: `${classId}-${todayWeekday}-${index}`,
        classId,
        className,
        startTime: slot?.startTime || "待定",
        endTime: slot?.endTime || "待定"
      }));
    }

    if (Array.isArray(danceClass?.scheduleDays) && danceClass.scheduleDays.includes(todayWeekday)) {
      return [{
        scheduleKey: `${classId}-${todayWeekday}-legacy`,
        classId,
        className,
        startTime: danceClass?.startTime || "待定",
        endTime: danceClass?.endTime || "待定"
      }];
    }

    return [];
  }).sort((first, second) => (
    `${first.startTime}-${first.className}`.localeCompare(`${second.startTime}-${second.className}`)
  ));
};

Page({
  data: {
    account: "",
    password: "",
    showPassword: false,
    submitting: false,
    error: "",
    teacher: null,
    todayLessons: [],
    loadingSchedule: false,
    scheduleError: ""
  },

  onLoad() {
    wx.setNavigationBarTitle({ title: "老师端" });
    const session = wx.getStorageSync(SESSION_KEY);
    if (session?.token && session?.teacher) {
      this.setData({ teacher: session.teacher });
      this.loadPlannedTodayLessons(session.token, session.teacher.id);
    }
  },

  onFieldInput(event) {
    this.setData({
      [event.currentTarget.dataset.field]: event.detail.value,
      error: ""
    });
  },

  togglePasswordVisibility() {
    this.setData({ showPassword: !this.data.showPassword });
  },

  handleLogin() {
    const { account, password, submitting } = this.data;
    if (submitting) return;
    if (!account.trim() || !password) {
      this.setData({ error: "请填写账号和密码。" });
      return;
    }

    this.setData({ submitting: true, error: "" });
    wx.request({
      url: `${API_BASE_URL}/TeacherLogin`,
      method: "POST",
      header: { "content-type": "application/json" },
      data: { email: account.trim(), password },
      success: ({ data }) => {
        if (data?.role !== "Teacher" || !data?.token) {
          this.setData({ submitting: false, error: readableError(data) });
          return;
        }

        const teacher = {
          id: data._id || data.id || "",
          name: data.name || data.email || "老师",
          email: data.email || account.trim()
        };
        wx.setStorageSync(SESSION_KEY, { token: data.token, teacher });
        this.setData({
          submitting: false,
          password: "",
          showPassword: false,
          teacher,
          todayLessons: [],
          scheduleError: ""
        });
        this.loadPlannedTodayLessons(data.token, teacher.id);
      },
      fail: () => this.setData({
        submitting: false,
        error: "网络请求失败，请检查当前小程序的 request 合法域名配置。"
      })
    });
  },

  loadPlannedTodayLessons(token, teacherId) {
    if (!token || !teacherId) {
      this.setData({ scheduleError: "老师身份信息不完整，请重新登录。" });
      return;
    }

    this.setData({ loadingSchedule: true, scheduleError: "" });
    wx.request({
      url: `${API_BASE_URL}/Teacher/DanceClasses/${encodeURIComponent(teacherId)}`,
      method: "GET",
      timeout: 8000,
      header: { Authorization: `Bearer ${token}` },
      success: ({ data, statusCode }) => {
        if (statusCode >= 200 && statusCode < 300 && Array.isArray(data)) {
          this.setData({
            todayLessons: buildPlannedTodayLessons(data),
            loadingSchedule: false
          });
          return;
        }
        if (statusCode >= 200 && statusCode < 300 && data?.message === "暂无分配班级") {
          this.setData({ todayLessons: [], loadingSchedule: false });
          return;
        }
        this.setData({
          loadingSchedule: false,
          todayLessons: [],
          scheduleError: "今日计划课程暂时无法读取，请稍后重试。"
        });
      },
      fail: () => this.setData({
        loadingSchedule: false,
        todayLessons: [],
        scheduleError: "今日计划课程暂时无法读取，请稍后重试。"
      })
    });
  },

  retryPlannedTodayLessons() {
    const session = wx.getStorageSync(SESSION_KEY);
    this.loadPlannedTodayLessons(session?.token, session?.teacher?.id);
  },

  handleLogout() {
    wx.removeStorageSync(SESSION_KEY);
    this.setData({
      account: "",
      password: "",
      showPassword: false,
      teacher: null,
      todayLessons: [],
      loadingSchedule: false,
      scheduleError: "",
      error: ""
    });
  }
});
