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
      { label: "专业简洁", value: "concise" },
      { label: "温和详细", value: "warm" }
    ],
    toneIndex: 0,
    preferenceSaving: false,
    preferenceNotice: "",
    complianceLoading: false,
    complianceSaving: false,
    complianceNotice: "",
    compliance: null,
    complianceBasisOptions: [
      { label: "纸质监护授权依据", value: "PAPER_GUARDIAN_AUTHORIZATION" },
      { label: "电子监护授权依据", value: "ELECTRONIC_GUARDIAN_AUTHORIZATION" },
      { label: "其他可核验授权依据", value: "OTHER_VERIFIABLE_GUARDIAN_AUTHORIZATION" }
    ],
    complianceBasisIndex: 0,
    complianceExpiresAt: "",
    processingStudentId: "",
    processingRequestOptions: [
      { label: "停止处理请求", value: "STOP_PROCESSING" },
      { label: "更正请求", value: "CORRECTION" },
      { label: "删除请求", value: "DELETE" }
    ],
    processingRequestIndex: 0,
    processingSaving: false,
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
      await Promise.all([
        this.loadStats(session, generation),
        this.loadMinorDataCompliance(generation)
      ]);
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
      const classResponse = await teacherRequest({
        path: `/Teacher/DanceClasses/${encodeURIComponent(teacherId)}`
      });
      const classesData = classResponse.data;
      const danceClasses = Array.isArray(classesData) ? classesData : [];
      const studentGroups = await Promise.all(danceClasses.map(async (danceClass) => {
        const classId = getEntityId(danceClass);
        if (!classId) return [];
        const { data } = await teacherRequest({ path: `/DanceClass/Students/${encodeURIComponent(classId)}` });
        return Array.isArray(data) ? data : [];
      }));
      const studentIds = new Set(studentGroups.flat().map(getEntityId).filter(Boolean));
      const fixedLessonCount = danceClasses.reduce((total, danceClass) => total + getFixedSlotCount(danceClass), 0);
      if (this._destroyed || !this._pageVisible || generation !== this._profileLoadGeneration) return;
      this.setData({
        statsLoading: false,
        statsError: "",
        guidanceText: buildTeacherGuidance({ page: "profile", count: danceClasses.length }),
        stats: {
          classCount: danceClasses.length,
          studentCount: studentIds.size,
          weeklyLessonCount: fixedLessonCount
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

  async loadMinorDataCompliance(generation = this._profileLoadGeneration) {
    this.setData({ complianceLoading: true, complianceNotice: "" });
    try {
      const { data } = await teacherRequest({ path: "/Workspace/MinorData/Declaration" });
      if (this._destroyed || !this._pageVisible || generation !== this._profileLoadGeneration) return;
      const overview = data?.data && typeof data.data === "object" ? data.data : data;
      const declarations = Array.isArray(overview?.declarations) ? overview.declarations : [];
      const activeDeclaration = declarations.find((item) => item?.status === "ACTIVE") || null;
      this.setData({
        complianceLoading: false,
        compliance: {
          canConfirmOrHandle: Boolean(overview?.canConfirmOrHandle),
          activeDeclaration,
          activeDeclarationCount: Number(overview?.activeDeclarationCount || 0)
        }
      });
    } catch (error) {
      if (this._destroyed || !this._pageVisible || generation !== this._profileLoadGeneration) return;
      const message = error?.code === ERROR_CODES.FORBIDDEN
        ? "当前账号无权读取学生数据声明状态。"
        : "学生数据声明状态暂时无法读取，请稍后重试。";
      this.setData({ complianceLoading: false, compliance: null, complianceNotice: message });
    }
  },

  retryStats() {
    this.loadStats();
  },

  retryCompliance() {
    this.loadMinorDataCompliance();
  },

  retryLoad() {
    this.loadProfile();
  },

  goTeacherHome() {
    navigateOnce(this, "reLaunch", "/pages/webview/index");
  },

  updateComplianceBasis(event) {
    this.setData({ complianceBasisIndex: Number(event.detail.value || 0), complianceNotice: "" });
  },

  updateComplianceExpiresAt(event) {
    this.setData({ complianceExpiresAt: String(event.detail.value || "").trim(), complianceNotice: "" });
  },

  updateProcessingStudentId(event) {
    this.setData({ processingStudentId: String(event.detail.value || "").trim(), complianceNotice: "" });
  },

  updateProcessingRequestType(event) {
    this.setData({ processingRequestIndex: Number(event.detail.value || 0), complianceNotice: "" });
  },

  async confirmMinorDataDeclaration() {
    if (this.data.complianceSaving) return;
    if (!this.data.compliance?.canConfirmOrHandle) {
      this.setData({ complianceNotice: "仅当前工作空间 Owner 可以确认或撤回声明。" });
      return;
    }
    const basis = this.data.complianceBasisOptions[this.data.complianceBasisIndex];
    const expiresAt = this.data.complianceExpiresAt;
    if (!basis?.value || !expiresAt) {
      this.setData({ complianceNotice: "请选择已有授权依据类型并填写有效期；系统不会收集授权原件或个人信息。" });
      return;
    }
    this.setData({ complianceSaving: true, complianceNotice: "" });
    try {
      await teacherRequest({
        path: "/Workspace/MinorData/Declaration",
        method: "PATCH",
        data: {
          action: "CONFIRM",
          evidenceType: basis.value,
          scopeType: "WORKSPACE",
          expiresAt
        }
      });
      if (this._destroyed || !this._pageVisible) return;
      this.setData({ complianceNotice: "学生数据声明已记录。", complianceExpiresAt: "" });
      await this.loadMinorDataCompliance();
    } catch (error) {
      if (this._destroyed || !this._pageVisible) return;
      this.setData({ complianceNotice: error?.payload?.message || "学生数据声明暂时无法保存。" });
    } finally {
      if (!this._destroyed && this._pageVisible) this.setData({ complianceSaving: false });
    }
  },

  revokeMinorDataDeclaration() {
    const declarationId = this.data.compliance?.activeDeclaration?.id;
    if (!declarationId || !this.data.compliance?.canConfirmOrHandle || this.data.complianceSaving) return;
    wx.showModal({
      title: "撤回学生数据声明",
      content: "撤回后，相关学生数据处理会立即受限。确认继续吗？",
      confirmText: "确认撤回",
      confirmColor: COLORS.danger,
      success: async ({ confirm }) => {
        if (!confirm) return;
        this.setData({ complianceSaving: true, complianceNotice: "" });
        try {
          await teacherRequest({
            path: "/Workspace/MinorData/Declaration",
            method: "PATCH",
            data: { action: "REVOKE", declarationId }
          });
          if (this._destroyed || !this._pageVisible) return;
          this.setData({ complianceNotice: "学生数据声明已撤回。" });
          await this.loadMinorDataCompliance();
        } catch (error) {
          if (this._destroyed || !this._pageVisible) return;
          this.setData({ complianceNotice: error?.payload?.message || "学生数据声明暂时无法撤回。" });
        } finally {
          if (!this._destroyed && this._pageVisible) this.setData({ complianceSaving: false });
        }
      }
    });
  },

  async submitProcessingRequest() {
    if (this.data.processingSaving) return;
    const option = this.data.processingRequestOptions[this.data.processingRequestIndex];
    const studentId = this.data.processingStudentId;
    if (!option?.value || !studentId) {
      this.setData({ complianceNotice: "请填写受控业务页面提供的学生系统 ID，并选择处理请求类型。" });
      return;
    }
    this.setData({ processingSaving: true, complianceNotice: "" });
    try {
      await teacherRequest({
        path: "/Workspace/MinorData/Requests",
        method: "POST",
        data: { studentId, requestType: option.value }
      });
      if (this._destroyed || !this._pageVisible) return;
      this.setData({ processingStudentId: "", complianceNotice: "处理请求已登记，相关限制会由服务端执行。" });
    } catch (error) {
      if (this._destroyed || !this._pageVisible) return;
      this.setData({ complianceNotice: error?.payload?.message || "处理请求暂时无法登记。" });
    } finally {
      if (!this._destroyed && this._pageVisible) this.setData({ processingSaving: false });
    }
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
