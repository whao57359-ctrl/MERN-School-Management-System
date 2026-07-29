const crypto = require("crypto");

const SYNTHETIC_MODE = "sandbox-synthetic";
const REAL_STAGING_MODE = "wechat-jscode2session";
const SYNTHETIC_CODE_PATTERN = /^synthetic:[A-Za-z0-9][A-Za-z0-9._-]{2,79}$/;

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

const exchangeRealWechatCode = async (code, env, fetchImpl) => {
    if (env.NODE_ENV !== "staging" || env.WECHAT_IDENTITY_PROVIDER_MODE !== REAL_STAGING_MODE) {
        throw new WechatIdentityError(
            "WECHAT_PROVIDER_UNAVAILABLE",
            "微信身份服务尚未配置，已安全拒绝登录。"
        );
    }
    const appId = String(env.WECHAT_APP_ID || "").trim();
    const appSecret = String(env.WECHAT_APP_SECRET || "").trim();
    if (!appId || !appSecret || typeof fetchImpl !== "function") {
        throw new WechatIdentityError(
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
    const timeout = setTimeout(() => controller.abort(), 5000);
    let response;
    try {
        response = await fetchImpl(`https://api.weixin.qq.com/sns/jscode2session?${params}`, {
            method: "GET",
            signal: controller.signal,
        });
    } catch (_error) {
        throw new WechatIdentityError(
            "WECHAT_PROVIDER_REQUEST_FAILED",
            "微信身份服务暂时不可用，请稍后重试。"
        );
    } finally {
        clearTimeout(timeout);
    }
    if (!response?.ok) {
        throw new WechatIdentityError(
            "WECHAT_PROVIDER_REQUEST_FAILED",
            "微信身份服务暂时不可用，请稍后重试。"
        );
    }
    const payload = await response.json();
    const openId = String(payload?.openid || "").trim();
    if (!openId || payload?.errcode) {
        throw new WechatIdentityError(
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
};

const exchangeWechatCode = async (code, env = process.env, fetchImpl = global.fetch) => {
    const normalizedCode = typeof code === "string" ? code.trim() : "";
    if (!normalizedCode) {
        throw new WechatIdentityError(
            "WECHAT_CODE_REQUIRED",
            "微信登录凭证缺失。",
            400
        );
    }

    if (env.NODE_ENV === "production") {
        throw new WechatIdentityError(
            "WECHAT_PROVIDER_UNAVAILABLE",
            "微信身份服务尚未配置，已安全拒绝登录。"
        );
    }

    if (env.NODE_ENV === "staging" || env.WECHAT_IDENTITY_PROVIDER_MODE === REAL_STAGING_MODE) {
        return exchangeRealWechatCode(normalizedCode, env, fetchImpl);
    }

    if (env.WECHAT_IDENTITY_PROVIDER_MODE !== SYNTHETIC_MODE
        || env.ALLOW_SYNTHETIC_WECHAT_CODE_EXCHANGE !== "true") {
        throw new WechatIdentityError(
            "WECHAT_PROVIDER_UNAVAILABLE",
            "微信身份服务尚未配置，已安全拒绝登录。"
        );
    }

    if (!["authz-sandbox", "test"].includes(env.NODE_ENV)
        || !SYNTHETIC_CODE_PATTERN.test(normalizedCode)) {
        throw new WechatIdentityError(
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
    REAL_STAGING_MODE,
    SYNTHETIC_MODE,
    WechatIdentityError,
    exchangeRealWechatCode,
    exchangeWechatCode,
    hashProviderSubject,
};
