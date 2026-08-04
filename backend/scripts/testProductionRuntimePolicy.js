const assert = require("assert");
const { EventEmitter } = require("events");
const fs = require("fs");
const path = require("path");
const {
    PRODUCTION_CRITICAL_UNIQUE_INDEXES,
    PRODUCTION_DATABASE_HEALTH_TIMEOUT_MS,
    PRODUCTION_DATABASE_NAME,
    PRODUCTION_DATABASE_STARTUP_FAILURE_MESSAGE,
    ProductionDatabaseReadinessError,
    assertProductionRuntimeEnvironment,
    checkProductionDatabaseHealth,
    createProductionAdminLoginAllowlistGate,
    getProductionRuntimeConfig,
    initializeProductionDatabaseContracts,
    isProductionAdminLoginAllowed,
    matchesCriticalUniqueIndex,
    parseMongoTarget,
    parsePreapprovedSubjectHashes,
    startProductionServerWithDatabaseContracts,
    waitForServerListening,
} = require("../security/productionRuntimePolicy.js");
const productionDatabaseModels = [
    require("../models/accountSchema.js"),
    require("../models/accountVerificationSchema.js"),
    require("../models/adminSchema.js"),
    require("../models/teacherSchema.js"),
    require("../models/workspaceMembershipSchema.js"),
    require("../models/workspaceLegacySchoolMappingSchema.js"),
    require("../models/firstUseInvitationSchema.js"),
    require("../models/firstUseOnboardingSchema.js"),
];

const approvedSubjectA = "a".repeat(64);
const approvedSubjectB = "b".repeat(64);

const baseEnv = () => ({
    NODE_ENV: "production",
    PRODUCTION_RUNTIME_REQUIRED: "true",
    HOST: "127.0.0.1",
    PORT: "5001",
    MONGO_URL: "mongodb://runtime-user:runtime-password@127.0.0.1:27017/orpheus-class-production?authSource=admin&replicaSet=production-rs",
    PRODUCTION_DATABASE_NAME,
    PRODUCTION_MONGO_LOCAL_ONLY: "true",
    PRODUCTION_MONGO_TRANSACTION_CAPABLE: "true",
    JWT_SECRET: "0123456789abcdefABCDEFGHIJKLMNOPQRSTUVWXYZ-ghijklmnopqrstuvwxyz-9876543210",
    CORS_ORIGIN: "https://admin.example.invalid",
    TRANSITION_PUBLIC_API_GATE: "true",
    PUBLIC_REGISTER_DISABLED: "true",
    GUEST_LOGIN_DISABLED: "true",
    PRODUCTION_ADMIN_LOGIN_ALLOWLIST: "approved-admin@example.invalid,SECOND-ADMIN@EXAMPLE.INVALID",
    WECHAT_IDENTITY_PROVIDER_MODE: "wechat-jscode2session",
    WECHAT_APP_ID: "wx-production-app-id",
    WECHAT_APP_SECRET: "production-provider-secret-value",
    PRODUCTION_WECHAT_PREAPPROVED_ONLY: "true",
    PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES: `${approvedSubjectA},${approvedSubjectB}`,
    PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH: approvedSubjectA,
    RELEASE_COMMIT: "c".repeat(40),
});

const expectRefusal = (name, patch, expectedMessage) => {
    assert.throws(
        () => getProductionRuntimeConfig({ ...baseEnv(), ...patch }),
        (error) => String(error.message).includes(expectedMessage),
        name,
    );
};

assert.deepEqual(getProductionRuntimeConfig({ NODE_ENV: "development" }), { active: false });
assert.throws(
    () => getProductionRuntimeConfig({ NODE_ENV: "development", PRODUCTION_RUNTIME_REQUIRED: "true" }),
    /NODE_ENV must be exactly production/,
);
const config = assertProductionRuntimeEnvironment(baseEnv());
assert.equal(config.active, true);
assert.equal(config.transactionCapable, true);
assert.equal(config.wechatPreapprovedOnly, true);
assert.equal(config.preapprovedIdentityCount, 2);
assert.deepEqual(config.corsOrigins, ["https://admin.example.invalid"]);
assert.deepEqual(config.adminLoginAllowlist, [
    "approved-admin@example.invalid",
    "second-admin@example.invalid",
]);
assert.equal(Object.prototype.hasOwnProperty.call(config, "mongoUrl"), false);
assert.equal(Object.prototype.hasOwnProperty.call(config, "jwtSecret"), false);
assert.equal(Object.prototype.hasOwnProperty.call(config, "wechatAppId"), false);
assert.equal(Object.prototype.hasOwnProperty.call(config, "wechatAppSecret"), false);
assert.equal(Object.prototype.hasOwnProperty.call(config, "preapprovedSubjectHashes"), false);
assert.equal(Object.prototype.hasOwnProperty.call(config, "firstOwnerSubjectHash"), false);

assert.deepEqual(parsePreapprovedSubjectHashes(`${approvedSubjectA},${approvedSubjectB}`), [
    approvedSubjectA,
    approvedSubjectB,
]);
assert.equal(parseMongoTarget(baseEnv().MONGO_URL, PRODUCTION_DATABASE_NAME).transactionTopologyDeclared, true);

[
    ["wrong host", { HOST: "0.0.0.0" }, "HOST must be"],
    ["production runtime sentinel missing", { PRODUCTION_RUNTIME_REQUIRED: "" }, "PRODUCTION_RUNTIME_REQUIRED"],
    ["wrong port", { PORT: "5002" }, "PORT must be"],
    ["transition gate missing", { TRANSITION_PUBLIC_API_GATE: "" }, "TRANSITION_PUBLIC_API_GATE"],
    ["public registration enabled", { PUBLIC_REGISTER_DISABLED: "false" }, "PUBLIC_REGISTER_DISABLED"],
    ["guest login enabled", { GUEST_LOGIN_DISABLED: "false" }, "GUEST_LOGIN_DISABLED"],
    ["short JWT", { JWT_SECRET: "short" }, "JWT_SECRET"],
    ["placeholder JWT", { JWT_SECRET: "change-this-example-placeholder-secret-key".repeat(3) }, "JWT_SECRET"],
    ["empty CORS", { CORS_ORIGIN: "" }, "CORS_ORIGIN"],
    ["local CORS", { CORS_ORIGIN: "http://127.0.0.1:8080" }, "CORS_ORIGIN"],
    ["alternate loopback CORS", { CORS_ORIGIN: "https://127.0.0.2" }, "CORS_ORIGIN"],
    ["IPv6 loopback CORS", { CORS_ORIGIN: "https://[::1]" }, "CORS_ORIGIN"],
    ["unspecified IP CORS", { CORS_ORIGIN: "https://0.0.0.0" }, "CORS_ORIGIN"],
    ["CORS with explicit port", { CORS_ORIGIN: "https://admin.example.invalid:8443" }, "CORS_ORIGIN"],
    ["CORS with trailing slash", { CORS_ORIGIN: "https://admin.example.invalid/" }, "CORS_ORIGIN"],
    ["cpolar CORS", { CORS_ORIGIN: "https://production.vip.cpolar.cn" }, "CORS_ORIGIN"],
    ["wildcard CORS", { CORS_ORIGIN: "https://*.example.invalid" }, "CORS_ORIGIN"],
    ["empty admin allowlist", { PRODUCTION_ADMIN_LOGIN_ALLOWLIST: "" }, "PRODUCTION_ADMIN_LOGIN_ALLOWLIST"],
    ["non-email admin allowlist", { PRODUCTION_ADMIN_LOGIN_ALLOWLIST: "approved-admin" }, "email identifiers only"],
    ["MongoDB without credentials", { MONGO_URL: `mongodb://127.0.0.1:27017/${PRODUCTION_DATABASE_NAME}?replicaSet=production-rs` }, "authenticated local MongoDB"],
    ["remote MongoDB", { MONGO_URL: `mongodb://user:password@db.internal:27017/${PRODUCTION_DATABASE_NAME}?replicaSet=production-rs` }, "authenticated local MongoDB"],
    ["wrong MongoDB port", { MONGO_URL: `mongodb://user:password@127.0.0.1:27018/${PRODUCTION_DATABASE_NAME}?replicaSet=production-rs` }, "authenticated local MongoDB"],
    ["wrong database URL", { MONGO_URL: "mongodb://user:password@127.0.0.1:27017/other?replicaSet=production-rs" }, "PRODUCTION_DATABASE_NAME"],
    ["system database name", { PRODUCTION_DATABASE_NAME: "admin", MONGO_URL: "mongodb://user:password@127.0.0.1:27017/admin?replicaSet=production-rs" }, "must be exactly"],
    ["local database name", { PRODUCTION_DATABASE_NAME: "local", MONGO_URL: "mongodb://user:password@127.0.0.1:27017/local?replicaSet=production-rs" }, "must be exactly"],
    ["staging database name", { PRODUCTION_DATABASE_NAME: "dance-school-staging", MONGO_URL: "mongodb://user:password@127.0.0.1:27017/dance-school-staging?replicaSet=production-rs" }, "must be exactly"],
    ["smoke database name", { PRODUCTION_DATABASE_NAME: "dance-school-smoke", MONGO_URL: "mongodb://user:password@127.0.0.1:27017/dance-school-smoke?replicaSet=production-rs" }, "must be exactly"],
    ["legacy database name", { PRODUCTION_DATABASE_NAME: "dance-school-system", MONGO_URL: "mongodb://user:password@127.0.0.1:27017/dance-school-system?replicaSet=production-rs" }, "must be exactly"],
    ["extra database path", { MONGO_URL: `mongodb://user:password@127.0.0.1:27017/${PRODUCTION_DATABASE_NAME}/extra?replicaSet=production-rs` }, "exactly one database name"],
    ["malformed MongoDB query", { MONGO_URL: `mongodb://user:password@127.0.0.1:27017/${PRODUCTION_DATABASE_NAME}?replicaSet=production-rs?ignored=true` }, "valid MongoDB"],
    ["MongoDB fragment", { MONGO_URL: `mongodb://user:password@127.0.0.1:27017/${PRODUCTION_DATABASE_NAME}?replicaSet=production-rs#ignored` }, "valid MongoDB"],
    ["replica set absent", { MONGO_URL: `mongodb://user:password@127.0.0.1:27017/${PRODUCTION_DATABASE_NAME}` }, "replica set"],
    ["replica set repeated", { MONGO_URL: `mongodb://user:password@127.0.0.1:27017/${PRODUCTION_DATABASE_NAME}?replicaSet=production-rs&replicaSet=other-rs` }, "replica set"],
    ["local-only declaration absent", { PRODUCTION_MONGO_LOCAL_ONLY: "" }, "PRODUCTION_MONGO_LOCAL_ONLY"],
    ["transaction declaration absent", { PRODUCTION_MONGO_TRANSACTION_CAPABLE: "" }, "PRODUCTION_MONGO_TRANSACTION_CAPABLE"],
    ["real provider absent", { WECHAT_IDENTITY_PROVIDER_MODE: "" }, "WECHAT_IDENTITY_PROVIDER_MODE"],
    ["provider app id absent", { WECHAT_APP_ID: "" }, "WECHAT_APP_ID"],
    ["provider secret absent", { WECHAT_APP_SECRET: "" }, "WECHAT_APP_SECRET"],
    ["provider app id placeholder", { WECHAT_APP_ID: "<production-mini-program-app-id>" }, "WECHAT_APP_ID"],
    ["provider secret placeholder", { WECHAT_APP_SECRET: "<production-mini-program-app-secret>" }, "WECHAT_APP_SECRET"],
    ["preapproved mode absent", { PRODUCTION_WECHAT_PREAPPROVED_ONLY: "" }, "PRODUCTION_WECHAT_PREAPPROVED_ONLY"],
    ["preapproved identities absent", { PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES: "" }, "PREAPPROVED_SUBJECT_HASHES"],
    ["too many preapproved identities", { PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES: Array.from({ length: 65 }, (_, index) => index.toString(16).padStart(64, "0")).join(",") }, "at most 64"],
    ["preapproved identity malformed", { PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES: "not-a-digest" }, "canonical SHA-256"],
    ["preapproved identity repeated", { PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES: `${approvedSubjectA},${approvedSubjectA}` }, "duplicate"],
    ["first owner absent", { PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH: "" }, "FIRST_OWNER_SUBJECT_HASH"],
    ["first owner not preapproved", { PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH: "d".repeat(64) }, "preapproved identity set"],
    ["synthetic identity enabled", { ALLOW_SYNTHETIC_WECHAT_CODE_EXCHANGE: "true" }, "synthetic identity controls"],
    ["staging acceptance enabled", { STAGING_REAL_DEVICE_ACCEPTANCE: "true" }, "staging or synthetic"],
    ["staging minor-data bypass enabled", { STAGING_SYNTHETIC_MINOR_DATA_BYPASS: "true" }, "staging or synthetic"],
    ["invalid release commit", { RELEASE_COMMIT: "abc1234" }, "RELEASE_COMMIT"],
].forEach(([name, patch, message]) => expectRefusal(name, patch, message));

assert.equal(isProductionAdminLoginAllowed("APPROVED-ADMIN@EXAMPLE.INVALID", baseEnv()), true);
assert.equal(isProductionAdminLoginAllowed("unknown-admin@example.invalid", baseEnv()), false);

const invokeAdminGate = (email) => {
    const result = { statusCode: 200, next: false };
    const res = {
        status(code) { result.statusCode = code; return this; },
        json(body) { result.body = body; return this; },
    };
    createProductionAdminLoginAllowlistGate(baseEnv())(
        { body: { email } },
        res,
        () => { result.next = true; },
    );
    return result;
};

assert.equal(invokeAdminGate("approved-admin@example.invalid").next, true);
assert.equal(invokeAdminGate("not-approved@example.invalid").statusCode, 403);

const indexSource = fs.readFileSync(path.join(__dirname, "..", "index.js"), "utf8");
const routeSource = fs.readFileSync(path.join(__dirname, "..", "routes", "route.js"), "utf8");
const envExampleSource = fs.readFileSync(path.join(__dirname, "..", ".env.example"), "utf8");
const policySource = fs.readFileSync(
    path.join(__dirname, "..", "security", "productionRuntimePolicy.js"),
    "utf8",
);
assert(indexSource.includes("assertProductionRuntimeEnvironment"));
assert(indexSource.includes("checkProductionDatabaseHealth"));
assert(indexSource.includes("mongoose.connection.db?.admin?.()"));
assert(indexSource.includes("return admin.ping(options)"));
assert(indexSource.includes("productionDatabaseContractsReady"));
assert(indexSource.includes("databaseReady ? 200 : 503"));
assert(indexSource.includes("productionRuntime.releaseCommit"));
assert(indexSource.includes("waitForServerListening(server)"));
assert.match(
    indexSource,
    /startProductionServerWithDatabaseContracts\(\{[\s\S]*initializeContracts:[\s\S]*initializeProductionDatabaseContracts\([\s\S]*listen,/
);
assert(routeSource.includes("createProductionAdminLoginAllowlistGate"));
assert.match(routeSource, /router\.post\('\/AdminLogin', rejectGuestLogin\('Admin'\), requireApprovedAdminLogin, adminLogIn\)/);
assert.match(routeSource, /router\.post\('\/TeacherLogin', rejectGuestLogin\('Teacher'\), teacherLogIn\)/);
assert.equal(routeSource.includes("requireApprovedTeacherLogin"), false);
assert(routeSource.includes("isProduction && process.env.PUBLIC_REGISTER_DISABLED === 'true'"));
assert(routeSource.includes("isProduction && process.env.GUEST_LOGIN_DISABLED === 'true'"));
assert.equal(policySource.includes("PRODUCTION_TEACHER_LOGIN_ALLOWLIST"), false);
assert.equal(policySource.includes("req.body?.email"), true);
const productionExample = envExampleSource.split("# Production local example values:")[1]
    ?.split("# Staging local example values:")[0] || "";
[
    "PRODUCTION_MONGO_LOCAL_ONLY=true",
    "PRODUCTION_MONGO_TRANSACTION_CAPABLE=true",
    "PRODUCTION_RUNTIME_REQUIRED=true",
    `PRODUCTION_DATABASE_NAME=${PRODUCTION_DATABASE_NAME}`,
    "TRANSITION_PUBLIC_API_GATE=true",
    "PUBLIC_REGISTER_DISABLED=true",
    "GUEST_LOGIN_DISABLED=true",
    "PRODUCTION_ADMIN_LOGIN_ALLOWLIST=<approved-admin-email>",
    "WECHAT_IDENTITY_PROVIDER_MODE=wechat-jscode2session",
    "PRODUCTION_WECHAT_PREAPPROVED_ONLY=true",
    "PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES=<one-to-64-canonical-sha256-subject-hashes>",
    "PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH=<one-preapproved-sha256-subject-hash>",
].forEach((contract) => assert(productionExample.includes(contract), contract));
assert(productionExample.includes("MONGO_URL=<authenticated-local-production-mongodb-uri-with-approved-replica-set>"));
assert.equal(productionExample.includes("MONGO_URL=mongodb://"), false);
assert.equal(productionExample.includes("PRODUCTION_TEACHER_LOGIN_ALLOWLIST"), false);

const syntheticIndexRequirement = Object.freeze([{
    modelName: "SyntheticCriticalIdentity",
    key: { identityProvider: 1, providerSubjectHash: 1 },
}]);
const syntheticIndex = () => ({
    name: "synthetic_identity_1",
    key: { identityProvider: 1, providerSubjectHash: 1 },
    unique: true,
});
const syntheticSchemaIndex = () => ([
    { identityProvider: 1, providerSubjectHash: 1 },
    { name: "synthetic_identity_1", unique: true },
]);
const syntheticModel = ({ init, indexes, schemaIndexes = () => [syntheticSchemaIndex()] }) => ({
    modelName: "SyntheticCriticalIdentity",
    init,
    collection: { indexes },
    schema: { indexes: schemaIndexes },
});

const runDatabaseReadinessContracts = async () => {
    assert.equal(PRODUCTION_CRITICAL_UNIQUE_INDEXES.length, 13);
    assert(PRODUCTION_CRITICAL_UNIQUE_INDEXES.some(({ modelName, key }) => (
        modelName === "Account" && key.identityProvider === 1 && key.providerSubjectHash === 1
    )));
    assert(PRODUCTION_CRITICAL_UNIQUE_INDEXES.some(({ modelName, key, partialFilterExpression }) => (
        modelName === "WorkspaceMembership"
        && key.account === 1
        && partialFilterExpression?.status === "ACTIVE"
    )));
    assert(PRODUCTION_CRITICAL_UNIQUE_INDEXES.some(({ modelName, key }) => (
        modelName === "FirstUseInvitation" && key.inviteReference === 1
    )));

    const productionModelsByName = new Map(productionDatabaseModels.map((model) => (
        [model.modelName, model]
    )));
    let boundSchemaRequirements = 0;
    for (const requirement of PRODUCTION_CRITICAL_UNIQUE_INDEXES) {
        const model = productionModelsByName.get(requirement.modelName);
        assert(model, `production critical index model is missing: ${requirement.modelName}`);
        const declaredIndexes = model.schema.indexes().map(([key, options]) => ({
            key,
            ...(options || {}),
        }));
        assert(
            declaredIndexes.some((index) => matchesCriticalUniqueIndex(index, requirement)),
            `production schema does not declare its critical unique index: ${requirement.modelName}`
        );
        boundSchemaRequirements += 1;
    }
    assert.equal(boundSchemaRequirements, 13, "all production index requirements must bind to actual schemas");

    let successfulPingOptions = null;
    assert.equal(await checkProductionDatabaseHealth({
        productionActive: true,
        readyState: 1,
        contractsReady: true,
        timeoutMs: 25,
        ping: async (options) => {
            successfulPingOptions = options;
            return { ok: 1 };
        },
    }), true);
    assert.deepEqual(successfulPingOptions, { maxTimeMS: 25 });

    assert.equal(await checkProductionDatabaseHealth({
        productionActive: true,
        readyState: 1,
        contractsReady: true,
        timeoutMs: 25,
        ping: async () => { throw new Error("private stale connection detail"); },
    }), false, "a stale connected readyState must fail when the real ping rejects");

    const timeoutStartedAt = Date.now();
    assert.equal(await checkProductionDatabaseHealth({
        productionActive: true,
        readyState: 1,
        contractsReady: true,
        timeoutMs: 15,
        ping: () => new Promise(() => {}),
    }), false, "a hanging database ping must fail closed at the strict client timeout");
    assert(Date.now() - timeoutStartedAt < PRODUCTION_DATABASE_HEALTH_TIMEOUT_MS);

    let changingReadyState = 1;
    assert.equal(await checkProductionDatabaseHealth({
        productionActive: true,
        getReadyState: () => changingReadyState,
        contractsReady: true,
        timeoutMs: 25,
        ping: async () => {
            changingReadyState = 0;
            return { ok: 1 };
        },
    }), false, "health must re-read connection state after a successful ping");

    let skippedPingCalls = 0;
    assert.equal(await checkProductionDatabaseHealth({
        productionActive: true,
        readyState: 0,
        contractsReady: true,
        ping: async () => { skippedPingCalls += 1; return { ok: 1 }; },
    }), false);
    assert.equal(await checkProductionDatabaseHealth({
        productionActive: true,
        readyState: 1,
        contractsReady: false,
        ping: async () => { skippedPingCalls += 1; return { ok: 1 }; },
    }), false);
    assert.equal(skippedPingCalls, 0, "health must not ping before local readiness gates pass");

    const listeningServer = new EventEmitter();
    listeningServer.listening = false;
    const listeningPromise = waitForServerListening(listeningServer);
    listeningServer.listening = true;
    listeningServer.emit("listening");
    assert.equal(await listeningPromise, listeningServer);

    const refusedServer = new EventEmitter();
    refusedServer.listening = false;
    const refusedListening = waitForServerListening(refusedServer);
    refusedServer.emit("error", new Error("private bind failure detail"));
    await assert.rejects(
        () => refusedListening,
        (error) => error instanceof ProductionDatabaseReadinessError
            && !JSON.stringify(error).includes("private bind failure detail")
    );

    let successfulInitCalls = 0;
    let successfulIndexReads = 0;
    const successful = await initializeProductionDatabaseContracts({
        runtimeConfig: { active: true },
        requirements: syntheticIndexRequirement,
        models: [syntheticModel({
            init: async () => { successfulInitCalls += 1; },
            indexes: async () => {
                successfulIndexReads += 1;
                return [{ name: "_id_", key: { _id: 1 } }, syntheticIndex()];
            },
        })],
    });
    assert.deepEqual(successful, { active: true, ready: true, verifiedUniqueIndexes: 1 });
    assert.equal(successfulInitCalls, 1, "production readiness must create declared indexes");
    assert.equal(successfulIndexReads, 1, "production readiness must read back actual indexes");

    let undeclaredIndexInitCalls = 0;
    await assert.rejects(
        () => initializeProductionDatabaseContracts({
            runtimeConfig: { active: true },
            requirements: syntheticIndexRequirement,
            models: [syntheticModel({
                init: async () => { undeclaredIndexInitCalls += 1; },
                indexes: async () => [syntheticIndex()],
                schemaIndexes: () => [[{ unrelated: 1 }, { unique: true }]],
            })],
        }),
        (error) => error instanceof ProductionDatabaseReadinessError
    );
    assert.equal(undeclaredIndexInitCalls, 0, "undeclared critical indexes must fail before DB initialization");

    let releaseDelayedInit;
    let delayedInitStarted = false;
    let delayedIndexRead = false;
    const delayedContracts = initializeProductionDatabaseContracts({
        runtimeConfig: { active: true },
        requirements: syntheticIndexRequirement,
        models: [syntheticModel({
            init: () => {
                delayedInitStarted = true;
                return new Promise((resolve) => { releaseDelayedInit = resolve; });
            },
            indexes: async () => {
                delayedIndexRead = true;
                return [syntheticIndex()];
            },
        })],
    });
    await Promise.resolve();
    assert.equal(delayedInitStarted, true);
    assert.equal(delayedIndexRead, false, "index verification must wait for index creation");

    let delayedListenCalls = 0;
    const delayedStartup = startProductionServerWithDatabaseContracts({
        connect: async () => {},
        initializeContracts: () => delayedContracts,
        listen: () => { delayedListenCalls += 1; },
        logger: { error() { throw new Error("delayed startup must not fail"); } },
    });
    await Promise.resolve();
    assert.equal(delayedListenCalls, 0, "production must not listen while critical indexes are pending");
    releaseDelayedInit();
    const delayedResult = await delayedStartup;
    assert.deepEqual(delayedResult, { ready: true });
    assert.equal(delayedIndexRead, true);
    assert.equal(delayedListenCalls, 1, "production may listen only after index read-back succeeds");

    let releaseListening;
    let awaitedListenCalls = 0;
    let awaitedStartupSettled = false;
    const awaitedStartup = startProductionServerWithDatabaseContracts({
        connect: async () => {},
        initializeContracts: async () => {},
        listen: () => {
            awaitedListenCalls += 1;
            return new Promise((resolve) => { releaseListening = resolve; });
        },
        logger: { error() { throw new Error("awaited startup must not fail"); } },
    }).then((result) => {
        awaitedStartupSettled = true;
        return result;
    });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(awaitedListenCalls, 1);
    assert.equal(awaitedStartupSettled, false, "startup must await the actual listening signal");
    releaseListening();
    assert.deepEqual(await awaitedStartup, { ready: true });

    const bindFailureMarker = "private-bind-failure-marker";
    const bindFailureServer = new EventEmitter();
    bindFailureServer.listening = false;
    let bindFailureCloseCalls = 0;
    const bindFailureLogs = [];
    const bindFailureResult = await startProductionServerWithDatabaseContracts({
        connect: async () => {},
        initializeContracts: async () => {},
        listen: () => {
            const waiting = waitForServerListening(bindFailureServer);
            setImmediate(() => bindFailureServer.emit("error", new Error(bindFailureMarker)));
            return waiting;
        },
        close: async () => { bindFailureCloseCalls += 1; },
        logger: { error: (...args) => bindFailureLogs.push(args) },
    });
    assert.deepEqual(bindFailureResult, { ready: false });
    assert.equal(bindFailureCloseCalls, 1);
    assert.deepEqual(bindFailureLogs, [[PRODUCTION_DATABASE_STARTUP_FAILURE_MESSAGE]]);
    assert.equal(JSON.stringify({ bindFailureResult, bindFailureLogs }).includes(bindFailureMarker), false);

    const internalFailureMarker = "internal-index-failure-marker";
    let failedListenCalls = 0;
    let failedCloseCalls = 0;
    const failureLogs = [];
    const failedResult = await startProductionServerWithDatabaseContracts({
        connect: async () => {},
        initializeContracts: () => initializeProductionDatabaseContracts({
            runtimeConfig: { active: true },
            requirements: syntheticIndexRequirement,
            models: [syntheticModel({
                init: async () => { throw new Error(internalFailureMarker); },
                indexes: async () => [syntheticIndex()],
            })],
        }),
        listen: () => { failedListenCalls += 1; },
        close: async () => { failedCloseCalls += 1; },
        logger: { error: (...args) => failureLogs.push(args) },
    });
    assert.deepEqual(failedResult, { ready: false });
    assert.equal(failedListenCalls, 0, "index creation failure must keep production closed");
    assert.equal(failedCloseCalls, 1);
    assert.deepEqual(failureLogs, [[PRODUCTION_DATABASE_STARTUP_FAILURE_MESSAGE]]);
    assert.equal(JSON.stringify({ failedResult, failureLogs }).includes(internalFailureMarker), false);

    await assert.rejects(
        () => initializeProductionDatabaseContracts({
            runtimeConfig: { active: true },
            requirements: syntheticIndexRequirement,
            models: [syntheticModel({
                init: async () => {},
                indexes: async () => [{ name: "_id_", key: { _id: 1 } }],
            })],
        }),
        (error) => error instanceof ProductionDatabaseReadinessError
            && error.code === "PRODUCTION_DATABASE_CONTRACTS_UNAVAILABLE"
            && !JSON.stringify(error).includes(internalFailureMarker)
    );

    console.log("Production runtime policy checks passed.");
};

runDatabaseReadinessContracts().catch((error) => {
    console.error(error?.name || "contract failure");
    process.exitCode = 1;
});
