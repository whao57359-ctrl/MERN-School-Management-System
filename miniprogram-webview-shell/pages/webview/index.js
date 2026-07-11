const API_BASE_URL = "https://dance-2026-staging.vip.cpolar.cn/api";
const SESSION_KEY = "teacherNativeSession";

const readableError = (payload) => {
  const message = payload?.message;
  if (message === "Invalid password") return "密码不正确，请确认英文大小写和末尾符号。";
  if (message === "Teacher not found") return "未找到该老师账号，请检查账号是否完整。";
  return message || "暂时无法连接老师端服务，请稍后重试。";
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
      this.loadTodaySchedule(session.token);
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
        this.loadTodaySchedule(data.token);
      },
      fail: () => this.setData({
        submitting: false,
        error: "网络请求失败，请检查当前小程序的 request 合法域名配置。"
      })
    });
  },

  loadTodaySchedule(token) {
    if (!token) return;

    this.setData({ loadingSchedule: true, scheduleError: "" });
    wx.request({
      url: `${API_BASE_URL}/Teacher/LessonSnapshots`,
      method: "GET",
      timeout: 8000,
      header: { Authorization: `Bearer ${token}` },
      success: ({ data }) => {
        if (data?.success) {
          const todayLessons = Array.isArray(data?.data?.today) ? data.data.today : [];
          this.setData({ todayLessons, loadingSchedule: false });
          return;
        }
        this.setData({
          loadingSchedule: false,
          todayLessons: [],
          scheduleError: "今日课表暂时无法读取，请稍后重试。"
        });
      },
      fail: () => this.setData({
        loadingSchedule: false,
        todayLessons: [],
        scheduleError: "今日课表暂时无法读取，请稍后重试。"
      })
    });
  },

  retryTodaySchedule() {
    const session = wx.getStorageSync(SESSION_KEY);
    this.loadTodaySchedule(session?.token);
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
