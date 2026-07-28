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

const normalizeSession = (session = {}) => {
  const token = String(session.token || "");
  const teacher = normalizeTeacher(session.teacher);
  const school = normalizeSchool(session.school || session.teacher?.school);
  if (!token || !teacher.id || !school.id) return null;
  return { token, teacher, school };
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
        const byStatus = {
          401: [ERROR_CODES.SESSION_EXPIRED, "登录状态已失效，请重新登录。"],
          403: [ERROR_CODES.FORBIDDEN, "当前老师无权访问该内容。"],
          410: [ERROR_CODES.RETIRED, "该功能已退役。"],
          503: [ERROR_CODES.MIGRATING, "该功能正在安全迁移中。"]
        };
        const [code, message] = byStatus[statusCode] || [ERROR_CODES.SERVER_ERROR, "老师端服务暂时无法使用，请稍后重试。"];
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

module.exports = {
  API_BASE_URL,
  SESSION_KEY,
  LESSON_CONTEXT_KEY,
  ERROR_CODES,
  normalizeTeacher,
  normalizeSchool,
  getTeacherSession,
  saveTeacherSession,
  clearTeacherSession,
  getLessonContext,
  getMatchingLessonContext,
  saveLessonContext,
  clearLessonContext,
  resetTeacherRequestStateForTest,
  publicRequest,
  teacherRequest
};
