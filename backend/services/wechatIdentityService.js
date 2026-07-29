const crypto = require("crypto");

const SYNTHETIC_MODE = "sandbox-synthetic";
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

const exchangeWechatCode = async (code, env = process.env) => {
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
    SYNTHETIC_MODE,
    WechatIdentityError,
    exchangeWechatCode,
    hashProviderSubject,
};
