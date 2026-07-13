const {
  API_BASE_URL,
  ERROR_CODES,
  getTeacherSession,
  saveTeacherSession,
  clearTeacherSession,
  teacherRequest
} = require("../../utils/teacher-request");
const WEEKDAY_LABELS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

const readableError = (payload) => {
  const message = payload?.message;
  if (message === "Invalid password") return "密码不正确，请确认英文大小写和末尾符号。";
  if (message === "Teacher not found") return "未找到该老师账号，请检查账号是否完整。";
  return message || "暂时无法连接老师端服务，请稍后重试。";
};

const toDateKey = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
);

const buildPlannedLessons = (danceClasses, weekday) => {
  return (Array.isArray(danceClasses) ? danceClasses : []).flatMap((danceClass) => {
    const className = danceClass?.danceClassName || "未命名班级";
    const classId = danceClass?._id || danceClass?.id || "";
    const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
      ? danceClass.weeklyScheduleSlots
      : [];
    const selectedSlots = weeklySlots.filter((slot) => slot?.dayOfWeek === weekday);

    if (selectedSlots.length > 0) {
      return selectedSlots.map((slot, index) => ({
        scheduleKey: `${classId}-${weekday}-${index}`,
        classId,
        className,
        startTime: slot?.startTime || "待定",
        endTime: slot?.endTime || "待定"
      }));
    }

    if (Array.isArray(danceClass?.scheduleDays) && danceClass.scheduleDays.includes(weekday)) {
      return [{
        scheduleKey: `${classId}-${weekday}-legacy`,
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

const buildWeekCalendar = (danceClasses, selectedDate = new Date()) => {
  const today = new Date();
  const todayKey = toDateKey(today);
  const selectedKey = toDateKey(selectedDate);
  const weekdayNumber = today.getDay() || 7;
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - weekdayNumber + 1);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const dateKey = toDateKey(date);
    const weekday = WEEKDAY_LABELS[date.getDay()];
    return {
      dateKey,
      weekday,
      weekdayShort: weekday.replace("周", ""),
      dateNumber: date.getDate(),
      isToday: dateKey === todayKey,
      isSelected: dateKey === selectedKey,
      lessonCount: buildPlannedLessons(danceClasses, weekday).length
    };
  });
};

const buildSelectedSchedule = (danceClasses, selectedDate = new Date()) => {
  const todayKey = toDateKey(new Date());
  const selectedDateKey = toDateKey(selectedDate);
  const selectedIsToday = selectedDateKey === todayKey;
  return {
    selectedDateKey,
    selectedDateLabel: `${selectedDate.getMonth() + 1}月${selectedDate.getDate()}日`,
    selectedIsToday,
    calendarDays: buildWeekCalendar(danceClasses, selectedDate),
    selectedLessons: buildPlannedLessons(danceClasses, WEEKDAY_LABELS[selectedDate.getDay()])
  };
};

Page({
  data: {
    account: "",
    password: "",
    showPassword: false,
    submitting: false,
    error: "",
    teacher: null,
    teacherInitial: "师",
    danceClasses: [],
    calendarDays: buildWeekCalendar([]),
    selectedDateKey: toDateKey(new Date()),
    selectedDateLabel: `${new Date().getMonth() + 1}月${new Date().getDate()}日`,
    selectedIsToday: true,
    selectedLessons: [],
    loadingSchedule: false,
    scheduleError: ""
  },

  onLoad() {
    wx.setNavigationBarTitle({ title: "老师端" });
    const session = getTeacherSession();
    if (session) {
      wx.showTabBar({ animation: false });
      this.setData({
        teacher: session.teacher,
        teacherInitial: (session.teacher.name || "师").slice(0, 1)
      });
      this.loadPlannedLessons();
      return;
    }
    wx.hideTabBar({ animation: false });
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
        if (!teacher.id) {
          this.setData({ submitting: false, error: "老师身份信息不完整，请稍后重试。" });
          return;
        }
        saveTeacherSession({ token: data.token, teacher });
        wx.showTabBar({ animation: true });
        this.setData({
          submitting: false,
          password: "",
          showPassword: false,
          teacher,
          teacherInitial: teacher.name.slice(0, 1),
          danceClasses: [],
          selectedLessons: [],
          scheduleError: ""
        });
        this.loadPlannedLessons();
      },
      fail: () => this.setData({
        submitting: false,
        error: "网络请求失败，请检查当前小程序的 request 合法域名配置。"
      })
    });
  },

  async loadPlannedLessons() {
    this.setData({ loadingSchedule: true, scheduleError: "" });
    try {
      const { data } = await teacherRequest({
        path: ({ teacher }) => `/Teacher/DanceClasses/${encodeURIComponent(teacher.id)}`
      });
      if (Array.isArray(data)) {
        const schedule = buildSelectedSchedule(data, new Date(`${this.data.selectedDateKey}T12:00:00`));
        this.setData({
          danceClasses: data,
          ...schedule,
          loadingSchedule: false,
          scheduleError: ""
        });
        return;
      }
      if (data?.message === "暂无分配班级") {
        this.setData({ danceClasses: [], selectedLessons: [], loadingSchedule: false, scheduleError: "" });
        return;
      }
      this.setData({
        loadingSchedule: false,
        danceClasses: [],
        selectedLessons: [],
        scheduleError: "计划课程暂时无法读取，请稍后重试。"
      });
    } catch (error) {
      if (error?.code === ERROR_CODES.SESSION_EXPIRED) {
        this.setData({
          teacher: null,
          loadingSchedule: false,
          danceClasses: [],
          selectedLessons: [],
          scheduleError: "",
          error: "登录状态已失效，请重新登录。"
        });
        return;
      }
      this.setData({
        loadingSchedule: false,
        danceClasses: [],
        selectedLessons: [],
        scheduleError: error?.code === ERROR_CODES.FORBIDDEN
          ? "当前老师无权读取课程。"
          : "计划课程暂时无法读取，请稍后重试。"
      });
    }
  },

  retryPlannedTodayLessons() {
    this.loadPlannedLessons();
  },

  selectScheduleDate(event) {
    const dateKey = event.currentTarget.dataset.dateKey;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey || "")) return;
    const selectedDate = new Date(`${dateKey}T12:00:00`);
    if (Number.isNaN(selectedDate.getTime())) return;
    this.setData(buildSelectedSchedule(this.data.danceClasses, selectedDate));
  },

  handleLogout() {
    clearTeacherSession();
    wx.hideTabBar({ animation: true });
    this.setData({
      account: "",
      password: "",
      showPassword: false,
      teacher: null,
      teacherInitial: "师",
      danceClasses: [],
      calendarDays: buildWeekCalendar([]),
      selectedDateKey: toDateKey(new Date()),
      selectedDateLabel: `${new Date().getMonth() + 1}月${new Date().getDate()}日`,
      selectedIsToday: true,
      selectedLessons: [],
      loadingSchedule: false,
      scheduleError: "",
      error: ""
    });
  }
});
