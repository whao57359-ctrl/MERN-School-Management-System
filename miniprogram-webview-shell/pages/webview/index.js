const {
  ERROR_CODES,
  normalizeTeacher,
  normalizeSchool,
  getTeacherSession,
  saveTeacherSession,
  clearTeacherSession,
  saveLessonContext,
  publicRequest,
  teacherRequest
} = require("../../utils/teacher-request");
const WEEKDAY_LABELS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const CLASS_COLOR_PRESETS = ["#9fc9e4", "#f6d9cf", "#cfeadf", "#f7efd9", "#e6deee", "#dceff2"];

const readableError = (payload) => {
  const message = payload?.message;
  if (message === "Invalid password") return "密码不正确，请确认英文大小写和末尾符号。";
  if (message === "Teacher not found") return "未找到该老师账号，请检查账号是否完整。";
  return message || "暂时无法连接老师端服务，请稍后重试。";
};

const toDateKey = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
);

const getStableClassColor = (classId) => {
  const source = String(classId || "default");
  const sum = source.split("").reduce((total, character) => total + character.charCodeAt(0), 0);
  return CLASS_COLOR_PRESETS[sum % CLASS_COLOR_PRESETS.length];
};

const buildPlannedLessons = (danceClasses, weekday, lessonDate = "") => {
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
        scheduleId: slot?._id || slot?.id || "",
        classId,
        className,
        lessonDate,
        startTime: slot?.startTime || "",
        endTime: slot?.endTime || "",
        classColor: getStableClassColor(classId),
        classCardBackground: `${getStableClassColor(classId)}55`,
        classCardBorder: getStableClassColor(classId)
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
        classColor: getStableClassColor(classId),
        classCardBackground: `${getStableClassColor(classId)}55`,
        classCardBorder: getStableClassColor(classId)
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
  const weekdayNumber = selectedDate.getDay() || 7;
  const monday = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() - weekdayNumber + 1);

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
      lessonMarkers: buildPlannedLessons(danceClasses, weekday, dateKey).map((lesson) => ({
        key: lesson.scheduleKey,
        classColor: lesson.classColor
      }))
    };
  });
};

const buildMonthCalendar = (danceClasses, selectedDate = new Date()) => {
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
    return {
      dateKey,
      weekday,
      weekdayShort: weekday.replace("周", ""),
      dateNumber: date.getDate(),
      isToday: dateKey === todayKey,
      isSelected: dateKey === selectedKey,
      isCurrentMonth: date.getMonth() === selectedDate.getMonth(),
      lessonMarkers: buildPlannedLessons(danceClasses, weekday, dateKey).map((lesson) => ({
        key: lesson.scheduleKey,
        classColor: lesson.classColor
      }))
    };
  });
};

const buildSelectedSchedule = (danceClasses, selectedDate = new Date()) => {
  const todayKey = toDateKey(new Date());
  const selectedDateKey = toDateKey(selectedDate);
  const selectedIsToday = selectedDateKey === todayKey;
  const firstDay = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  const firstWeekday = firstDay.getDay() || 7;
  const weekOfMonth = Math.ceil((selectedDate.getDate() + firstWeekday - 1) / 7);
  return {
    selectedDateKey,
    selectedDateLabel: `${selectedDate.getMonth() + 1}月${selectedDate.getDate()}日`,
    monthLabel: `${selectedDate.getFullYear()}年${selectedDate.getMonth() + 1}月`,
    weekLabel: `第${weekOfMonth}周`,
    selectedIsToday,
    calendarDays: buildWeekCalendar(danceClasses, selectedDate),
    monthCalendarDays: buildMonthCalendar(danceClasses, selectedDate),
    selectedLessons: buildPlannedLessons(danceClasses, WEEKDAY_LABELS[selectedDate.getDay()], selectedDateKey)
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
    monthWeekdayLabels: ["一", "二", "三", "四", "五", "六", "日"],
    calendarDays: buildWeekCalendar([]),
    monthCalendarDays: buildMonthCalendar([]),
    calendarExpanded: false,
    selectedDateKey: toDateKey(new Date()),
    selectedDateLabel: `${new Date().getMonth() + 1}月${new Date().getDate()}日`,
    monthLabel: `${new Date().getFullYear()}年${new Date().getMonth() + 1}月`,
    weekLabel: "本月",
    selectedIsToday: true,
    selectedLessons: [],
    loadingSchedule: false,
    scheduleError: ""
  },

  async onLoad() {
    wx.setNavigationBarTitle({ title: "老师端" });
    const session = getTeacherSession();
    if (session) {
      wx.showTabBar({ animation: false });
      await this.restoreSession();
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
    publicRequest({
      path: "/TeacherLogin",
      method: "POST",
      data: { email: account.trim(), password }
    }).then(async ({ data }) => {
        if (data?.role !== "Teacher" || !data?.token) {
          this.setData({ submitting: false, error: readableError(data) });
          return;
        }
        const teacher = normalizeTeacher(data);
        const school = normalizeSchool(data.school);
        if (!teacher.id || !school.id) {
          this.setData({ submitting: false, error: "老师身份信息不完整，请稍后重试。" });
          return;
        }
        saveTeacherSession({ token: data.token, teacher, school });
        const profileResponse = await teacherRequest({ path: "/Teacher/Profile" });
        const profileTeacher = normalizeTeacher(profileResponse.data);
        const profileSchool = normalizeSchool(profileResponse.data?.school);
        const session = saveTeacherSession({ token: data.token, teacher: profileTeacher, school: profileSchool });
        wx.showTabBar({ animation: true });
        this.setData({
          submitting: false,
          password: "",
          showPassword: false,
          teacher: session.teacher,
          teacherInitial: session.teacher.name.slice(0, 1),
          danceClasses: [],
          selectedLessons: [],
          scheduleError: ""
        });
        this.loadPlannedLessons();
    }).catch((error) => {
      clearTeacherSession();
      this.setData({
        submitting: false,
        error: error?.code === ERROR_CODES.NETWORK_ERROR
          ? "连接 synthetic 后端失败，请稍后重试。"
          : (error?.message || "老师身份验证失败，请稍后重试。")
      });
    });
  },

  async restoreSession() {
    try {
      const { data } = await teacherRequest({ path: "/Teacher/Profile" });
      const previous = getTeacherSession();
      const session = saveTeacherSession({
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
      await this.loadPlannedLessons();
    } catch (error) {
      clearTeacherSession();
      wx.hideTabBar({ animation: false });
      this.setData({
        teacher: null,
        error: error?.code === ERROR_CODES.NETWORK_ERROR
          ? "连接 synthetic 后端失败，请稍后重新登录。"
          : "登录状态已失效，请重新登录。"
      });
    }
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
    this.setData(buildSelectedSchedule(this.data.danceClasses, target));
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
    wx.navigateTo({ url: `/pages/class-detail/index?${query}` });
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
      monthCalendarDays: buildMonthCalendar([]),
      calendarExpanded: false,
      selectedDateKey: toDateKey(new Date()),
      selectedDateLabel: `${new Date().getMonth() + 1}月${new Date().getDate()}日`,
      monthLabel: `${new Date().getFullYear()}年${new Date().getMonth() + 1}月`,
      weekLabel: "本月",
      selectedIsToday: true,
      selectedLessons: [],
      loadingSchedule: false,
      scheduleError: "",
      error: ""
    });
  }
});
