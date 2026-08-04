const assert = require("assert");
const fs = require("fs");
const path = require("path");
const {
    WechatIdentityError,
    exchangeWechatCode,
    hashProviderSubject,
} = require("../services/wechatIdentityService.js");
const {
    TEACHER_LOGIN_UNAVAILABLE_CODE,
    TEACHER_LOGIN_UNAVAILABLE_MESSAGE,
    sendTeacherLoginError,
} = require("../controllers/teacher-controller.js");

const productionEnv = () => ({
    NODE_ENV: "production",
    WECHAT_IDENTITY_PROVIDER_MODE: "wechat-jscode2session",
    PRODUCTION_WECHAT_PREAPPROVED_ONLY: "true",
    WECHAT_APP_ID: "contract-app-id",
    WECHAT_APP_SECRET: "contract-app-secret",
});

const expectCode = async (code, work, forbidden = []) => {
    const error = await Promise.resolve().then(work).catch((value) => value);
    assert(error instanceof WechatIdentityError, `expected WechatIdentityError for ${code}`);
    assert.equal(error.code, code);
    const safeFailure = JSON.stringify({ code: error.code, message: error.message });
    forbidden.forEach((value) => assert.equal(
        safeFailure.includes(value),
        false,
        "provider failures must not disclose login codes, provider subjects or configuration values"
    ));
    return error;
};

const run = async () => {
    const loginCode = "contract-real-login-code";
    const providerSubject = "contract-provider-subject";
    const providerUnionSubject = "contract-provider-union-subject";
    let requestedUrl = null;
    const identity = await exchangeWechatCode(loginCode, productionEnv(), async (url, options) => {
        requestedUrl = new URL(url);
        assert.equal(options.method, "GET");
        assert(options.signal instanceof AbortSignal);
        return {
            ok: true,
            json: async () => ({
                openid: providerSubject,
                unionid: providerUnionSubject,
                session_key: "contract-session-key",
            }),
        };
    });
    assert.equal(requestedUrl.origin, "https://api.weixin.qq.com");
    assert.equal(requestedUrl.pathname, "/sns/jscode2session");
    assert.equal(requestedUrl.searchParams.has("appid"), true);
    assert.equal(requestedUrl.searchParams.has("secret"), true);
    assert.equal(requestedUrl.searchParams.has("js_code"), true);
    assert.deepEqual(Object.keys(identity).sort(), [
        "identityProvider",
        "providerSubjectHash",
        "synthetic",
    ]);
    assert.equal(identity.identityProvider, "WECHAT");
    assert.equal(identity.synthetic, false);
    assert.equal(identity.providerSubjectHash, hashProviderSubject(providerSubject));
    assert.notEqual(identity.providerSubjectHash, providerSubject);
    assert.equal(Object.isFrozen(identity), true);
    const serializedIdentity = JSON.stringify(identity);
    [loginCode, providerSubject, providerUnionSubject, "contract-session-key"].forEach((value) => {
        assert.equal(serializedIdentity.includes(value), false);
    });

    await expectCode("WECHAT_PROVIDER_CONFIGURATION_INCOMPLETE", () => exchangeWechatCode(
        loginCode,
        { ...productionEnv(), WECHAT_APP_SECRET: "" },
        async () => ({ ok: true, json: async () => ({ openid: providerSubject }) })
    ), [loginCode, providerSubject]);
    await expectCode("WECHAT_PROVIDER_CONFIGURATION_INCOMPLETE", () => exchangeWechatCode(
        loginCode,
        { ...productionEnv(), PRODUCTION_WECHAT_PREAPPROVED_ONLY: "false" },
        async () => ({ ok: true, json: async () => ({ openid: providerSubject }) })
    ), [loginCode, providerSubject]);
    await expectCode("WECHAT_PROVIDER_UNAVAILABLE", () => exchangeWechatCode(
        loginCode,
        { ...productionEnv(), WECHAT_IDENTITY_PROVIDER_MODE: "" },
        async () => ({ ok: true, json: async () => ({ openid: providerSubject }) })
    ), [loginCode, providerSubject]);

    let productionSyntheticProviderCalls = 0;
    for (const env of [
        { ...productionEnv(), WECHAT_IDENTITY_PROVIDER_MODE: "sandbox-synthetic" },
        { ...productionEnv(), ALLOW_SYNTHETIC_WECHAT_CODE_EXCHANGE: "true" },
    ]) {
        await expectCode("SYNTHETIC_WECHAT_CODE_REJECTED", () => exchangeWechatCode(
            "synthetic:contract-owner",
            env,
            async () => {
                productionSyntheticProviderCalls += 1;
                return { ok: true, json: async () => ({ openid: providerSubject }) };
            }
        ), [providerSubject]);
    }
    assert.equal(productionSyntheticProviderCalls, 0);

    await expectCode("WECHAT_PROVIDER_REQUEST_FAILED", () => exchangeWechatCode(
        loginCode,
        productionEnv(),
        async () => {
            throw new Error(`network failure ${loginCode} contract-app-secret`);
        }
    ), [loginCode, "contract-app-secret"]);
    await expectCode("WECHAT_PROVIDER_REQUEST_FAILED", () => exchangeWechatCode(
        loginCode,
        productionEnv(),
        async () => ({ ok: false, json: async () => ({ openid: providerSubject }) })
    ), [loginCode, providerSubject]);
    await expectCode("WECHAT_PROVIDER_RESPONSE_INVALID", () => exchangeWechatCode(
        loginCode,
        productionEnv(),
        async () => ({
            ok: true,
            json: async () => {
                throw new Error(`invalid body ${providerSubject}`);
            },
        })
    ), [loginCode, providerSubject]);
    await expectCode("WECHAT_CODE_EXCHANGE_REJECTED", () => exchangeWechatCode(
        loginCode,
        productionEnv(),
        async () => ({
            ok: true,
            json: async () => ({ errcode: 40029, errmsg: providerSubject }),
        })
    ), [loginCode, providerSubject]);
    await expectCode("WECHAT_CODE_EXCHANGE_REJECTED", () => exchangeWechatCode(
        loginCode,
        productionEnv(),
        async () => ({ ok: true, json: async () => ({}) })
    ), [loginCode, providerSubject]);

    let timeoutSignal = null;
    await expectCode("WECHAT_PROVIDER_REQUEST_TIMEOUT", () => exchangeWechatCode(
        loginCode,
        productionEnv(),
        async (_url, options) => {
            timeoutSignal = options.signal;
            return { ok: true, json: () => new Promise(() => {}) };
        },
        { timeoutMs: 15 }
    ), [loginCode, providerSubject, "contract-app-secret"]);
    assert.equal(timeoutSignal.aborted, true, "timeout must abort the provider request body");

    const stagingIdentity = await exchangeWechatCode(loginCode, {
        NODE_ENV: "staging",
        WECHAT_IDENTITY_PROVIDER_MODE: "wechat-jscode2session",
        WECHAT_APP_ID: "contract-staging-app-id",
        WECHAT_APP_SECRET: "contract-staging-secret",
    }, async () => ({ ok: true, json: async () => ({ openid: providerSubject }) }));
    assert.equal(stagingIdentity.synthetic, false);

    const syntheticIdentity = await exchangeWechatCode("synthetic:contract-owner", {
        NODE_ENV: "test",
        WECHAT_IDENTITY_PROVIDER_MODE: "sandbox-synthetic",
        ALLOW_SYNTHETIC_WECHAT_CODE_EXCHANGE: "true",
    });
    assert.equal(syntheticIdentity.synthetic, true);
    assert.deepEqual(Object.keys(syntheticIdentity).sort(), [
        "identityProvider",
        "providerSubjectHash",
        "synthetic",
    ]);

    const internalFailureValues = [
        loginCode,
        "contract-app-secret",
        providerSubject,
        providerUnionSubject,
        "contract-session-token",
        "contract-environment-value",
    ];
    let jsonCalled = false;
    const loginFailureResponse = {
        statusCode: 200,
        body: null,
        status(statusCode) {
            this.statusCode = statusCode;
            return this;
        },
        send(body) {
            this.body = body;
            return this;
        },
        json() {
            jsonCalled = true;
            throw new Error("unknown TeacherLogin errors must never be serialized");
        },
    };
    sendTeacherLoginError(loginFailureResponse, {
        name: "MongoServerSelectionError",
        reason: {
            providerCode: loginCode,
            providerSecret: "contract-app-secret",
            providerSubject,
            providerUnionSubject,
            token: "contract-session-token",
            environmentValue: "contract-environment-value",
        },
        code: "INTERNAL_DATABASE_FAILURE",
    });
    assert.equal(jsonCalled, false);
    assert.equal(loginFailureResponse.statusCode, 500);
    assert.deepEqual(loginFailureResponse.body, {
        code: TEACHER_LOGIN_UNAVAILABLE_CODE,
        message: TEACHER_LOGIN_UNAVAILABLE_MESSAGE,
    });
    const safeLoginFailure = JSON.stringify(loginFailureResponse.body);
    internalFailureValues.forEach((value) => assert.equal(
        safeLoginFailure.includes(value),
        false,
        "unknown TeacherLogin errors must not disclose provider, token, database or environment details"
    ));
    const teacherControllerSource = fs.readFileSync(
        path.join(__dirname, "..", "controllers", "teacher-controller.js"),
        "utf8"
    );
    assert.match(
        teacherControllerSource,
        /const teacherLogIn =[\s\S]*?catch \(err\) \{\s*return sendTeacherLoginError\(res, err\);\s*\}\s*};/
    );

    console.log("Production WeChat identity contract checks passed.");
};

run().catch((error) => {
    console.error(error?.code || error?.name || "contract failure");
    process.exitCode = 1;
});
