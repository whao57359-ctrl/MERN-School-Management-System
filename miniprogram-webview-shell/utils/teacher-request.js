const { getProductionApiOrigin } = require("./runtime-config");

const API_BASE_URL = getProductionApiOrigin();
const API_PATH_PREFIX = "/api";
const SESSION_KEY = "teacherNativeSession";
const LESSON_CONTEXT_KEY = "teacherNativeLessonContext";
let unauthorizedRedirectLocked = false;

const ERROR_CODES = Object.freeze({
  INVALID_REQUEST: "INVALID_REQUEST",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  FORBIDDEN: "FORBIDDEN",
  RETIRED: "RETIRED",
  MIGRATING: "MIGRATING",
  OUTPUT_DISABLED: "OUTPUT_DISABLED",
  AI_PROVIDER_DISABLED: "AI_PROVIDER_DISABLED",
  IDENTITY_UNAVAILABLE: "IDENTITY_UNAVAILABLE",
  WORKSPACE_DENIED: "WORKSPACE_DENIED",
  NETWORK_ERROR: "NETWORK_ERROR",
  SERVER_ERROR: "SERVER_ERROR"
});

const normalizeId = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return String(value._id || value.id || "").trim();
  return String(value).trim();
};

const decodeRouteValue = (value) => {
  const source = String(value === null || value === undefined ? "" : value);
  try {
    return decodeURIComponent(source);
  } catch (_error) {
    return source;
  }
};

const normalizeTeacher = (teacher = {}) => ({
  id: normalizeId(teacher),
  name: String(teacher.name || teacher.email || "老师"),
  email: String(teacher.email || "")
});

const normalizeSchool = (school = {}) => ({
  id: normalizeId(school),
  name: String(school.schoolName || school.name || "")
});

const normalizeAccount = (account = {}) => ({
  id: normalizeId(account),
  status: String(account.status || "")
});

const normalizeVerification = (verification = {}) => ({
  id: normalizeId(verification),
  status: String(verification.status || "")
});

const normalizeWorkspace = (workspace = {}) => ({
  id: normalizeId(workspace),
  name: String(workspace.name || ""),
  type: String(workspace.type || ""),
  status: String(workspace.status || "")
});

const normalizeMembership = (membership = {}) => ({
  id: normalizeId(membership),
  role: String(membership.role || ""),
  status: String(membership.status || "")
});

const normalizeSession = (session = {}) => {
  const token = String(session.token || "");
  const teacher = normalizeTeacher(session.teacher);
  const school = normalizeSchool(session.school || session.teacher?.school);
  if (!token || !teacher.id || !school.id) return null;
  const sessionKind = String(session.sessionKind || "");
  if (sessionKind !== "WORKSPACE_TEACHER") return null;
  const account = normalizeAccount(session.account);
  const verification = normalizeVerification(session.verification);
  const workspace = normalizeWorkspace(session.workspace);
  const membership = normalizeMembership(session.membership);
  const validWorkspaceSession = account.id
    && account.status === "ACTIVE"
    && verification.id
    && verification.status === "APPROVED"
    && workspace.id
    && workspace.status === "ACTIVE"
    && ["INDEPENDENT_TEACHER", "ORGANIZATION"].includes(workspace.type)
    && membership.id
    && membership.status === "ACTIVE"
    && ["OWNER", "TEACHER"].includes(membership.role);
  if (!validWorkspaceSession) return null;
  return {
    token,
    sessionKind,
    teacher,
    school,
    account,
    verification,
    workspace,
    membership
  };
};

const getTeacherSession = () => normalizeSession(wx.getStorageSync(SESSION_KEY));

const saveTeacherSession = (session) => {
  const normalized = normalizeSession(session);
  if (!normalized) throw new Error("老师登录信息或校区信息不完整。");
  wx.setStorageSync(SESSION_KEY, normalized);
  unauthorizedRedirectLocked = false;
  return normalized;
};

const clearLessonContext = () => wx.removeStorageSync(LESSON_CONTEXT_KEY);

const clearTeacherSession = () => {
  wx.removeStorageSync(SESSION_KEY);
  clearLessonContext();
};

const normalizeLessonContext = (context = {}) => {
  const normalized = {
    classId: decodeRouteValue(normalizeId(context.classId)),
    lessonDate: decodeRouteValue(context.lessonDate),
    startTime: decodeRouteValue(context.startTime),
    endTime: decodeRouteValue(context.endTime),
    className: decodeRouteValue(context.className),
    scheduleId: decodeRouteValue(normalizeId(context.scheduleId))
  };
  const valid = normalized.classId
    && /^\d{4}-\d{2}-\d{2}$/.test(normalized.lessonDate)
    && /^\d{2}:\d{2}$/.test(normalized.startTime)
    && /^\d{2}:\d{2}$/.test(normalized.endTime);
  return valid ? normalized : null;
};

const getLessonContext = () => normalizeLessonContext(wx.getStorageSync(LESSON_CONTEXT_KEY));

const getMatchingLessonContext = (candidate = {}) => {
  const stored = getLessonContext();
  const normalized = normalizeLessonContext(candidate);
  if (!stored || !normalized) return null;
  const matches = ["classId", "lessonDate", "startTime", "endTime"]
    .every((key) => stored[key] === normalized[key]);
  return matches ? stored : null;
};

const saveLessonContext = (context) => {
  const normalized = normalizeLessonContext(context);
  if (!normalized) throw new Error("课程日期或时间信息不完整。");
  wx.setStorageSync(LESSON_CONTEXT_KEY, normalized);
  return normalized;
};

const createRequestError = (code, message, statusCode = 0, payload = null) => {
  const error = new Error(message);
  error.code = code;
  error.statusCode = statusCode;
  error.payload = payload;
  return error;
};

const resolvePath = (path, session) => {
  const resolved = typeof path === "function" ? path(session) : path;
  if (typeof resolved !== "string" || !resolved.startsWith("/") || resolved.startsWith("//")) {
    throw createRequestError(ERROR_CODES.INVALID_REQUEST, "老师端请求路径无效。");
  }
  return resolved;
};

const handleUnauthorized = (failedSession = null) => {
  const currentSession = getTeacherSession();
  const failedToken = String(failedSession?.token || "");
  if ((failedToken && currentSession?.token && currentSession.token !== failedToken)
    || (!failedToken && currentSession?.token)) {
    return false;
  }
  if (unauthorizedRedirectLocked) return false;
  unauthorizedRedirectLocked = true;
  clearTeacherSession();
  if (typeof wx.reLaunch === "function") {
    wx.reLaunch({ url: "/pages/webview/index" });
  }
  return true;
};

const resetTeacherRequestStateForTest = () => {
  unauthorizedRedirectLocked = false;
};

const request = ({ path, method = "GET", data, timeout = 8000, session = null } = {}) => {
  let requestPath = "";
  try {
    requestPath = resolvePath(path, session);
  } catch (error) {
    return Promise.reject(error);
  }
  const apiBaseUrl = getProductionApiOrigin();

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${apiBaseUrl}${API_PATH_PREFIX}${requestPath}`,
      method,
      data,
      timeout,
      header: {
        "content-type": "application/json",
        ...(session ? { Authorization: `Bearer ${session.token}` } : {})
      },
      success: ({ data: responseData, statusCode }) => {
        if (statusCode >= 200 && statusCode < 300) {
          resolve({ data: responseData, statusCode, session });
          return;
        }
        const stableCode = String(responseData?.code || "");
        const byStatus = {
          401: [ERROR_CODES.SESSION_EXPIRED, "登录状态已失效，请重新登录。"],
          403: [ERROR_CODES.FORBIDDEN, "当前老师无权访问该内容。"],
          410: [ERROR_CODES.RETIRED, "该功能已退役。"],
          503: [ERROR_CODES.MIGRATING, "该功能正在安全迁移中。"]
        };
        const stableErrors = {
          EXTERNAL_OUTPUT_DISABLED: [ERROR_CODES.OUTPUT_DISABLED, "当前为安全基线版本，复制和导出尚未开放。"],
          AI_PROVIDER_DISABLED: [ERROR_CODES.AI_PROVIDER_DISABLED, "当前为安全基线版本，真实 AI 尚未开放。"],
          WECHAT_PROVIDER_UNAVAILABLE: [ERROR_CODES.IDENTITY_UNAVAILABLE, "微信身份服务尚未配置，已安全拒绝登录。"],
          SYNTHETIC_WECHAT_CODE_REJECTED: [ERROR_CODES.IDENTITY_UNAVAILABLE, "当前环境不允许该合成微信身份。"],
          WORKSPACE_CONTEXT_UNAVAILABLE: [ERROR_CODES.WORKSPACE_DENIED, "工作空间身份校验暂不可用。"],
          WORKSPACE_SESSION_REQUIRED: [ERROR_CODES.SESSION_EXPIRED, "旧老师登录状态已失效，请重新完成微信身份登录。"],
          WORKSPACE_SESSION_INVALID: [ERROR_CODES.SESSION_EXPIRED, "工作空间登录状态不完整，请重新登录。"],
          JWT_SCHOOL_CONTEXT_CONFLICT: [ERROR_CODES.WORKSPACE_DENIED, "登录校区与实时工作空间映射冲突。"],
          ACCOUNT_NOT_ACTIVE: [ERROR_CODES.WORKSPACE_DENIED, "账号当前不可进入工作空间。"],
          VERIFICATION_NOT_APPROVED: [ERROR_CODES.WORKSPACE_DENIED, "账号核验尚未通过。"],
          MULTIPLE_ACTIVE_WORKSPACES: [ERROR_CODES.WORKSPACE_DENIED, "账号工作空间状态冲突。"],
          LEGACY_SCHOOL_UNMAPPED: [ERROR_CODES.WORKSPACE_DENIED, "工作空间尚未安全映射到原有校区。"],
          LEGACY_SCHOOL_MAPPING_DUPLICATE: [ERROR_CODES.WORKSPACE_DENIED, "工作空间校区映射重复。"],
          LEGACY_SCHOOL_MAPPING_CONFLICT: [ERROR_CODES.WORKSPACE_DENIED, "工作空间校区映射冲突。"]
        };
        const [code, message] = stableErrors[stableCode]
          || byStatus[statusCode]
          || [ERROR_CODES.SERVER_ERROR, "老师端服务暂时无法使用，请稍后重试。"];
        if (statusCode === 401 && session) handleUnauthorized(session);
        reject(createRequestError(code, responseData?.message || message, statusCode, responseData));
      },
      fail: () => reject(createRequestError(
        ERROR_CODES.NETWORK_ERROR,
        "连接老师端服务失败，请检查网络后重试。"
      ))
    });
  });
};

const publicRequest = (options = {}) => request({ ...options, session: null });

const teacherRequest = (options = {}) => {
  const session = getTeacherSession();
  if (!session) {
    handleUnauthorized(null);
    return Promise.reject(createRequestError(
      ERROR_CODES.SESSION_EXPIRED,
      "登录状态已失效，请重新登录。",
      401
    ));
  }
  return request({ ...options, session });
};

const requestExternalOutputAttempt = (channel) => teacherRequest({
  path: "/Teacher/ExternalOutputAttempt",
  method: "POST",
  data: { channel: String(channel || "") }
});

module.exports = {
  API_BASE_URL,
  SESSION_KEY,
  LESSON_CONTEXT_KEY,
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
  getLessonContext,
  getMatchingLessonContext,
  saveLessonContext,
  clearLessonContext,
  resetTeacherRequestStateForTest,
  publicRequest,
  teacherRequest,
  requestExternalOutputAttempt
};
