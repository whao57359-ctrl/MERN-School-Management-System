const API_BASE_URL = "https://dance-2026-staging.vip.cpolar.cn/api";
const SESSION_KEY = "teacherNativeSession";

const ERROR_CODES = Object.freeze({
  INVALID_REQUEST: "INVALID_REQUEST",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  FORBIDDEN: "FORBIDDEN",
  NETWORK_ERROR: "NETWORK_ERROR",
  SERVER_ERROR: "SERVER_ERROR"
});

const getTeacherSession = () => {
  const session = wx.getStorageSync(SESSION_KEY);
  if (!session?.token || !session?.teacher?.id) return null;
  return session;
};

const saveTeacherSession = (session) => {
  if (!session?.token || !session?.teacher?.id) {
    throw new Error("老师登录信息不完整。");
  }
  wx.setStorageSync(SESSION_KEY, session);
  return session;
};

const clearTeacherSession = () => {
  wx.removeStorageSync(SESSION_KEY);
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

const teacherRequest = ({ path, method = "GET", data, timeout = 8000 } = {}) => {
  const session = getTeacherSession();
  if (!session) {
    clearTeacherSession();
    return Promise.reject(createRequestError(
      ERROR_CODES.SESSION_EXPIRED,
      "登录状态已失效，请重新登录。",
      401
    ));
  }

  let requestPath = "";
  try {
    requestPath = resolvePath(path, session);
  } catch (error) {
    return Promise.reject(error);
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${API_BASE_URL}${requestPath}`,
      method,
      data,
      timeout,
      header: {
        "content-type": "application/json",
        Authorization: `Bearer ${session.token}`
      },
      success: ({ data: responseData, statusCode }) => {
        if (statusCode >= 200 && statusCode < 300) {
          resolve({ data: responseData, statusCode, session });
          return;
        }
        if (statusCode === 401) {
          clearTeacherSession();
          reject(createRequestError(
            ERROR_CODES.SESSION_EXPIRED,
            "登录状态已失效，请重新登录。",
            statusCode,
            responseData
          ));
          return;
        }
        if (statusCode === 403) {
          reject(createRequestError(
            ERROR_CODES.FORBIDDEN,
            "当前老师无权访问该内容。",
            statusCode,
            responseData
          ));
          return;
        }
        reject(createRequestError(
          ERROR_CODES.SERVER_ERROR,
          "老师端服务暂时无法使用，请稍后重试。",
          statusCode,
          responseData
        ));
      },
      fail: () => reject(createRequestError(
        ERROR_CODES.NETWORK_ERROR,
        "网络请求失败，请检查网络或小程序 request 合法域名配置。"
      ))
    });
  });
};

module.exports = {
  API_BASE_URL,
  SESSION_KEY,
  ERROR_CODES,
  getTeacherSession,
  saveTeacherSession,
  clearTeacherSession,
  teacherRequest
};
