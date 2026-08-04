const crypto = require("crypto");

const SYNTHETIC_MODE = "sandbox-synthetic";
const REAL_WECHAT_MODE = "wechat-jscode2session";
const REAL_STAGING_MODE = REAL_WECHAT_MODE;
const SYNTHETIC_CODE_PATTERN = /^synthetic:[A-Za-z0-9][A-Za-z0-9._-]{2,79}$/;
const REAL_WECHAT_ENVS = new Set(["staging", "production"]);
const PROVIDER_TIMEOUT_MS = 5000;

class WechatIdentityError extends Error {
    constructor(code, message, statusCode = 503) {
        super(message);
        this.name = "WechatIdentityError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

const hashProviderSubject = (subject) => crypto
    .createHash("sha256")
    .update(`ORPHEUS_WECHAT_SUBJECT_V1\0${subject}`)
    .digest("hex");

const fail = (code, message, statusCode = 503) => {
    throw new WechatIdentityError(code, message, statusCode);
};

const assertRealWechatEnvironment = (env = {}) => {
    if (!REAL_WECHAT_ENVS.has(env.NODE_ENV)
        || env.WECHAT_IDENTITY_PROVIDER_MODE !== REAL_WECHAT_MODE) {
        fail(
            "WECHAT_PROVIDER_UNAVAILABLE",
            "微信身份服务尚未配置，已安全拒绝登录。"
        );
    }
    if (env.NODE_ENV === "production" && env.PRODUCTION_WECHAT_PREAPPROVED_ONLY !== "true") {
        fail(
            "WECHAT_PROVIDER_CONFIGURATION_INCOMPLETE",
            "微信身份服务配置不完整，已安全拒绝登录。"
        );
    }
};

const exchangeRealWechatCode = async (
    code,
    env,
    fetchImpl,
    { timeoutMs = PROVIDER_TIMEOUT_MS } = {}
) => {
    assertRealWechatEnvironment(env);
    const appId = String(env.WECHAT_APP_ID || "").trim();
    const appSecret = String(env.WECHAT_APP_SECRET || "").trim();
    if (!appId || !appSecret || typeof fetchImpl !== "function") {
        fail(
            "WECHAT_PROVIDER_CONFIGURATION_INCOMPLETE",
            "微信身份服务配置不完整，已安全拒绝登录。"
        );
    }
    const params = new URLSearchParams({
        appid: appId,
        secret: appSecret,
        js_code: code,
        grant_type: "authorization_code",
    });
    const controller = new AbortController();
    const effectiveTimeoutMs = Number.isFinite(timeoutMs) && timeoutMs > 0
        ? Math.min(timeoutMs, PROVIDER_TIMEOUT_MS)
        : PROVIDER_TIMEOUT_MS;
    let timeout;
    const timeoutFailure = new Promise((resolve, reject) => {
        timeout = setTimeout(() => {
            controller.abort();
            reject(new WechatIdentityError(
                "WECHAT_PROVIDER_REQUEST_TIMEOUT",
                "微信身份服务响应超时，请稍后重试。"
            ));
        }, effectiveTimeoutMs);
    });
    try {
        let response;
        try {
            response = await Promise.race([
                fetchImpl(`https://api.weixin.qq.com/sns/jscode2session?${params}`, {
                    method: "GET",
                    signal: controller.signal,
                }),
                timeoutFailure,
            ]);
        } catch (error) {
            if (error instanceof WechatIdentityError) throw error;
            fail(
                "WECHAT_PROVIDER_REQUEST_FAILED",
                "微信身份服务暂时不可用，请稍后重试。"
            );
        }
        if (!response?.ok) {
            fail(
                "WECHAT_PROVIDER_REQUEST_FAILED",
                "微信身份服务暂时不可用，请稍后重试。"
            );
        }
        let payload;
        try {
            payload = await Promise.race([response.json(), timeoutFailure]);
        } catch (error) {
            if (error instanceof WechatIdentityError) throw error;
            fail(
                "WECHAT_PROVIDER_RESPONSE_INVALID",
                "微信身份服务响应无效，已安全拒绝登录。"
            );
        }
        const openId = String(payload?.openid || "").trim();
        if (!openId || payload?.errcode) {
            fail(
                "WECHAT_CODE_EXCHANGE_REJECTED",
                "微信登录凭证无效或已过期，请重试。",
                401
            );
        }
        return Object.freeze({
            identityProvider: "WECHAT",
            providerSubjectHash: hashProviderSubject(openId),
            synthetic: false,
        });
    } finally {
        clearTimeout(timeout);
    }
};

const exchangeWechatCode = async (
    code,
    env = process.env,
    fetchImpl = global.fetch,
    options = {}
) => {
    const normalizedCode = typeof code === "string" ? code.trim() : "";
    if (!normalizedCode) {
        fail(
            "WECHAT_CODE_REQUIRED",
            "微信登录凭证缺失。",
            400
        );
    }

    if (env.NODE_ENV === "production") {
        if (SYNTHETIC_CODE_PATTERN.test(normalizedCode)
            || env.WECHAT_IDENTITY_PROVIDER_MODE === SYNTHETIC_MODE
            || env.ALLOW_SYNTHETIC_WECHAT_CODE_EXCHANGE === "true") {
            fail(
                "SYNTHETIC_WECHAT_CODE_REJECTED",
                "正式环境不允许合成微信身份。",
                403
            );
        }
        return exchangeRealWechatCode(normalizedCode, env, fetchImpl, options);
    }

    if (env.NODE_ENV === "staging" || env.WECHAT_IDENTITY_PROVIDER_MODE === REAL_WECHAT_MODE) {
        return exchangeRealWechatCode(normalizedCode, env, fetchImpl, options);
    }

    if (env.WECHAT_IDENTITY_PROVIDER_MODE !== SYNTHETIC_MODE
        || env.ALLOW_SYNTHETIC_WECHAT_CODE_EXCHANGE !== "true") {
        fail(
            "WECHAT_PROVIDER_UNAVAILABLE",
            "微信身份服务尚未配置，已安全拒绝登录。"
        );
    }

    if (!["authz-sandbox", "test"].includes(env.NODE_ENV)
        || !SYNTHETIC_CODE_PATTERN.test(normalizedCode)) {
        fail(
            "SYNTHETIC_WECHAT_CODE_REJECTED",
            "仅允许显式 sandbox 合成微信凭证。",
            403
        );
    }

    return Object.freeze({
        identityProvider: "WECHAT",
        providerSubjectHash: hashProviderSubject(normalizedCode),
        synthetic: true,
    });
};

module.exports = {
    PROVIDER_TIMEOUT_MS,
    REAL_WECHAT_MODE,
    REAL_STAGING_MODE,
    SYNTHETIC_MODE,
    WechatIdentityError,
    assertRealWechatEnvironment,
    exchangeRealWechatCode,
    exchangeWechatCode,
    hashProviderSubject,
};
