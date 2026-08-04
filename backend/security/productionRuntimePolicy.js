const net = require("net");

const PRODUCTION_ENV = "production";
const PRODUCTION_HOST = "127.0.0.1";
const PRODUCTION_PORT = "5001";
const PRODUCTION_DATABASE_NAME = "orpheus-class-production";
const PRODUCTION_WECHAT_PROVIDER_MODE = "wechat-jscode2session";
const PRODUCTION_ADMIN_LOGIN_ALLOWLIST_ENV = "PRODUCTION_ADMIN_LOGIN_ALLOWLIST";
const PRODUCTION_RUNTIME_REQUIRED_ENV = "PRODUCTION_RUNTIME_REQUIRED";
const PRODUCTION_DATABASE_STARTUP_FAILURE_MESSAGE = "Production database startup failed; service remains closed.";
const PRODUCTION_DATABASE_HEALTH_TIMEOUT_MS = 1500;
const PRODUCTION_CRITICAL_UNIQUE_INDEXES = Object.freeze([
    { modelName: "Account", key: { identityProvider: 1, providerSubjectHash: 1 } },
    {
        modelName: "Account",
        key: { legacyTeacher: 1 },
        partialFilterExpression: { legacyTeacher: { $type: "objectId" } },
    },
    { modelName: "AccountVerification", key: { account: 1 } },
    { modelName: "admin", key: { email: 1 } },
    { modelName: "admin", key: { schoolName: 1 } },
    { modelName: "teacher", key: { email: 1 } },
    { modelName: "WorkspaceMembership", key: { workspace: 1, account: 1 } },
    {
        modelName: "WorkspaceMembership",
        key: { account: 1 },
        partialFilterExpression: { status: "ACTIVE" },
    },
    { modelName: "WorkspaceLegacySchoolMapping", key: { workspace: 1 } },
    { modelName: "WorkspaceLegacySchoolMapping", key: { legacySchool: 1 } },
    { modelName: "FirstUseInvitation", key: { inviteReference: 1 } },
    {
        modelName: "FirstUseInvitation",
        key: { workspace: 1, targetAccount: 1 },
        partialFilterExpression: { kind: "TEACHER_INVITATION", status: "INVITED" },
    },
    { modelName: "FirstUseOnboarding", key: { workspace: 1 } },
]);

class ProductionDatabaseReadinessError extends Error {
    constructor() {
        super("Production database identity contracts are unavailable.");
        this.name = "ProductionDatabaseReadinessError";
        this.code = "PRODUCTION_DATABASE_CONTRACTS_UNAVAILABLE";
    }
}

const normalizeValue = (value) => (
    typeof value === "string" ? value.trim() : ""
);

const normalizeIdentifier = (value) => normalizeValue(value).toLowerCase();

const parseList = (value) => (
    normalizeValue(value)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
);

const canonicalizeDocument = (value) => {
    if (Array.isArray(value)) return value.map(canonicalizeDocument);
    if (!value || typeof value !== "object") return value;
    return Object.keys(value).sort().reduce((result, key) => {
        result[key] = canonicalizeDocument(value[key]);
        return result;
    }, {});
};

const sameDocument = (left, right) => (
    JSON.stringify(canonicalizeDocument(left)) === JSON.stringify(canonicalizeDocument(right))
);

const sameIndexKey = (left, right) => {
    const expected = Object.entries(left || {});
    const actual = Object.entries(right || {});
    return expected.length === actual.length && expected.every(([field, direction], index) => (
        actual[index]?.[0] === field && actual[index]?.[1] === direction
    ));
};

const matchesCriticalUniqueIndex = (index, requirement) => (
    index?.unique === true
    && index?.sparse !== true
    && sameIndexKey(requirement.key, index.key)
    && sameDocument(
        requirement.partialFilterExpression || null,
        index.partialFilterExpression || null
    )
);

const checkProductionDatabaseHealth = async ({
    productionActive,
    readyState,
    getReadyState,
    contractsReady,
    ping,
    timeoutMs = PRODUCTION_DATABASE_HEALTH_TIMEOUT_MS,
} = {}) => {
    const readReadyState = typeof getReadyState === "function"
        ? getReadyState
        : () => readyState;
    if (readReadyState() !== 1 || contractsReady !== true) return false;
    if (!productionActive) return true;
    if (typeof ping !== "function") return false;
    const requestedTimeout = Number.isFinite(timeoutMs) && timeoutMs > 0
        ? Math.floor(timeoutMs)
        : PRODUCTION_DATABASE_HEALTH_TIMEOUT_MS;
    const effectiveTimeoutMs = Math.min(requestedTimeout, PRODUCTION_DATABASE_HEALTH_TIMEOUT_MS);
    let timeout;
    try {
        const pingResult = await Promise.race([
            Promise.resolve().then(() => ping({ maxTimeMS: effectiveTimeoutMs })),
            new Promise((resolve, reject) => {
                timeout = setTimeout(
                    () => reject(new ProductionDatabaseReadinessError()),
                    effectiveTimeoutMs
                );
            }),
        ]);
        return pingResult?.ok === 1 && readReadyState() === 1;
    } catch (_error) {
        return false;
    } finally {
        clearTimeout(timeout);
    }
};

const waitForServerListening = (server) => {
    if (!server
        || typeof server.once !== "function"
        || typeof server.removeListener !== "function") {
        return Promise.reject(new ProductionDatabaseReadinessError());
    }
    if (server.listening === true) return Promise.resolve(server);
    return new Promise((resolve, reject) => {
        const cleanup = () => {
            server.removeListener("listening", onListening);
            server.removeListener("error", onError);
        };
        const onListening = () => {
            cleanup();
            resolve(server);
        };
        const onError = () => {
            cleanup();
            reject(new ProductionDatabaseReadinessError());
        };
        server.once("listening", onListening);
        server.once("error", onError);
    });
};

const initializeProductionDatabaseContracts = async ({
    runtimeConfig,
    models,
    requirements = PRODUCTION_CRITICAL_UNIQUE_INDEXES,
} = {}) => {
    if (!runtimeConfig?.active) {
        return Object.freeze({ active: false, ready: true, verifiedUniqueIndexes: 0 });
    }
    try {
        if (!Array.isArray(requirements) || requirements.length === 0) {
            throw new ProductionDatabaseReadinessError();
        }
        const modelList = Array.isArray(models) ? models : Object.values(models || {});
        const modelByName = new Map(modelList.map((model) => [model?.modelName, model]));
        const requiredModelNames = [...new Set(requirements.map(({ modelName }) => modelName))];
        const requiredModels = requiredModelNames.map((modelName) => {
            const model = modelByName.get(modelName);
            if (!model
                || typeof model.init !== "function"
                || typeof model.collection?.indexes !== "function"
                || typeof model.schema?.indexes !== "function") {
                throw new ProductionDatabaseReadinessError();
            }
            return model;
        });

        const declaredIndexesByModel = new Map(requiredModels.map((model) => (
            [model.modelName, model.schema.indexes().map(([key, options]) => ({
                key,
                ...(options || {}),
            }))]
        )));
        const declarationsVerified = requirements.every((requirement) => (
            (declaredIndexesByModel.get(requirement.modelName) || []).some((index) => (
                matchesCriticalUniqueIndex(index, requirement)
            ))
        ));
        if (!declarationsVerified) throw new ProductionDatabaseReadinessError();

        await Promise.all(requiredModels.map((model) => model.init()));
        const actualIndexesByModel = new Map(await Promise.all(requiredModels.map(async (model) => (
            [model.modelName, await model.collection.indexes()]
        ))));
        const verified = requirements.every((requirement) => (
            (actualIndexesByModel.get(requirement.modelName) || []).some((index) => (
                matchesCriticalUniqueIndex(index, requirement)
            ))
        ));
        if (!verified) throw new ProductionDatabaseReadinessError();
        return Object.freeze({
            active: true,
            ready: true,
            verifiedUniqueIndexes: requirements.length,
        });
    } catch (_error) {
        throw new ProductionDatabaseReadinessError();
    }
};

const startProductionServerWithDatabaseContracts = async ({
    connect,
    initializeContracts,
    listen,
    close = async () => {},
    logger = console,
} = {}) => {
    try {
        if (typeof connect !== "function"
            || typeof initializeContracts !== "function"
            || typeof listen !== "function") {
            throw new ProductionDatabaseReadinessError();
        }
        await connect();
        await initializeContracts();
        await listen();
        return Object.freeze({ ready: true });
    } catch (_error) {
        try {
            await close();
        } catch (_closeError) {
            // The public startup failure remains deliberately generic.
        }
        logger.error(PRODUCTION_DATABASE_STARTUP_FAILURE_MESSAGE);
        return Object.freeze({ ready: false });
    }
};

const parseAllowlist = (value, name) => {
    const entries = [...new Set(parseList(value).map(normalizeIdentifier).filter(Boolean))];
    if (!entries.length) throw new Error(`${name} must contain at least one approved login identifier`);
    if (entries.some((entry) => !/^[^\s@,]+@[^\s@,]+$/.test(entry))) {
        throw new Error(`${name} must contain approved Admin email identifiers only`);
    }
    return entries;
};

const parseCorsOrigins = (value) => {
    const origins = [...new Set(parseList(value))];
    if (!origins.length) throw new Error("CORS_ORIGIN must contain at least one exact HTTPS origin");
    origins.forEach((origin) => {
        let parsed;
        try {
            parsed = new URL(origin);
        } catch (_error) {
            throw new Error("CORS_ORIGIN contains an invalid origin");
        }
        const hostname = parsed.hostname.toLowerCase();
        const hostnameForIpCheck = hostname.replace(/^\[|\]$/g, "");
        if (parsed.protocol !== "https:"
            || parsed.username
            || parsed.password
            || parsed.port
            || parsed.pathname !== "/"
            || parsed.search
            || parsed.hash
            || hostname === "localhost"
            || net.isIP(hostnameForIpCheck) !== 0
            || hostname.endsWith(".localhost")
            || hostname.includes("cpolar")
            || hostname.includes("staging")
            || origin !== parsed.origin
            || origin.includes("*")) {
            throw new Error("CORS_ORIGIN must use exact production HTTPS domain origins without IP, local, cpolar, staging or wildcard values");
        }
    });
    return origins;
};

const assertJwtSecret = (value) => {
    const secret = normalizeValue(value);
    const lowered = secret.toLowerCase();
    const uniqueCharacters = new Set(secret).size;
    if (secret.length < 64
        || uniqueCharacters < 16
        || /change-this|example|placeholder|secret-key|jwt-secret/.test(lowered)) {
        throw new Error("JWT_SECRET must be an independently generated production secret of at least 64 characters");
    }
};

const assertOpaqueWechatValue = (value, name, minimumLength) => {
    const normalized = normalizeValue(value);
    if (normalized.length < minimumLength
        || /\s/.test(normalized)
        || /^<.*>$/.test(normalized)
        || /change-this|example|placeholder|production-mini-program-app-(?:id|secret)/i.test(normalized)) {
        throw new Error(`${name} must be configured for the production WeChat provider`);
    }
};

const parsePreapprovedSubjectHashes = (value) => {
    const entries = parseList(value);
    if (!entries.length) {
        throw new Error("PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES must contain at least one approved identity digest");
    }
    if (entries.length > 64) {
        throw new Error("PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES must contain at most 64 approved identity digests");
    }
    if (entries.some((entry) => !/^[0-9a-f]{64}$/.test(entry))) {
        throw new Error("PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES must contain canonical SHA-256 digests only");
    }
    if (new Set(entries).size !== entries.length) {
        throw new Error("PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES must not contain duplicate identity digests");
    }
    return entries;
};

const parseMongoTarget = (value, expectedDatabaseName) => {
    const configuredDatabaseName = normalizeValue(expectedDatabaseName);
    if (configuredDatabaseName !== PRODUCTION_DATABASE_NAME) {
        throw new Error(`PRODUCTION_DATABASE_NAME must be exactly ${PRODUCTION_DATABASE_NAME}`);
    }
    const mongoUrl = normalizeValue(value);
    if (!/^mongodb:\/\//i.test(mongoUrl)) {
        throw new Error("MONGO_URL must be a standard MongoDB connection URL");
    }
    const withoutScheme = mongoUrl.replace(/^mongodb:\/\//i, "");
    const queryIndex = withoutScheme.indexOf("?");
    const authorityAndPath = queryIndex >= 0
        ? withoutScheme.slice(0, queryIndex)
        : withoutScheme;
    const rawQuery = queryIndex >= 0 ? withoutScheme.slice(queryIndex + 1) : "";
    if (authorityAndPath.includes("#") || rawQuery.includes("?") || rawQuery.includes("#")) {
        throw new Error("MONGO_URL must be a valid MongoDB connection URL");
    }
    const slashIndex = authorityAndPath.indexOf("/");
    const authority = slashIndex >= 0 ? authorityAndPath.slice(0, slashIndex) : authorityAndPath;
    const rawDatabasePath = slashIndex >= 0 ? authorityAndPath.slice(slashIndex + 1) : "";
    if (!rawDatabasePath || rawDatabasePath.includes("/")) {
        throw new Error("MONGO_URL must contain exactly one database name");
    }
    let databaseName = "";
    try {
        databaseName = decodeURIComponent(rawDatabasePath);
    } catch (_error) {
        throw new Error("MONGO_URL database name is invalid");
    }
    const separatorIndex = authority.lastIndexOf("@");
    const credentials = separatorIndex >= 0 ? authority.slice(0, separatorIndex) : "";
    const hosts = separatorIndex >= 0 ? authority.slice(separatorIndex + 1) : authority;
    const credentialSeparatorIndex = credentials.indexOf(":");
    const username = credentialSeparatorIndex > 0 ? credentials.slice(0, credentialSeparatorIndex) : "";
    const password = credentialSeparatorIndex > 0 ? credentials.slice(credentialSeparatorIndex + 1) : "";
    if (hosts !== "127.0.0.1:27017"
        || !username
        || !password
        || authority.includes(",")
        || /cpolar|staging/i.test(authority)) {
        throw new Error("MONGO_URL must use authenticated local MongoDB at the protected production listener");
    }
    if (databaseName !== configuredDatabaseName) {
        throw new Error("MONGO_URL database must exactly match PRODUCTION_DATABASE_NAME");
    }
    const query = new URLSearchParams(rawQuery);
    const replicaSets = query.getAll("replicaSet");
    const replicaSet = normalizeValue(replicaSets[0]);
    if (replicaSets.length !== 1 || !/^[A-Za-z0-9._-]{1,64}$/.test(replicaSet)) {
        throw new Error("MONGO_URL must declare the approved transaction-capable replica set");
    }
    return { databaseName, transactionTopologyDeclared: true };
};

const assertProductionWechatEnvironment = (env) => {
    if (env.WECHAT_IDENTITY_PROVIDER_MODE !== PRODUCTION_WECHAT_PROVIDER_MODE) {
        throw new Error("WECHAT_IDENTITY_PROVIDER_MODE must select the real production provider");
    }
    assertOpaqueWechatValue(env.WECHAT_APP_ID, "WECHAT_APP_ID", 8);
    assertOpaqueWechatValue(env.WECHAT_APP_SECRET, "WECHAT_APP_SECRET", 16);
    if (env.PRODUCTION_WECHAT_PREAPPROVED_ONLY !== "true") {
        throw new Error("PRODUCTION_WECHAT_PREAPPROVED_ONLY must be exactly true");
    }
    const preapprovedSubjectHashes = parsePreapprovedSubjectHashes(
        env.PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES,
    );
    const firstOwnerSubjectHash = normalizeValue(env.PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH);
    if (!/^[0-9a-f]{64}$/.test(firstOwnerSubjectHash)) {
        throw new Error("PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH must be one canonical SHA-256 digest");
    }
    if (!preapprovedSubjectHashes.includes(firstOwnerSubjectHash)) {
        throw new Error("PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH must belong to the preapproved identity set");
    }
    if (env.ALLOW_SYNTHETIC_WECHAT_CODE_EXCHANGE === "true"
        || env.STAGING_REAL_DEVICE_ACCEPTANCE === "true"
        || env.STAGING_SYNTHETIC_MINOR_DATA_BYPASS === "true") {
        throw new Error("staging or synthetic identity controls are forbidden in production");
    }
    return { preapprovedCount: preapprovedSubjectHashes.length };
};

const getProductionRuntimeConfig = (env = process.env) => {
    const productionRuntimeRequired = env[PRODUCTION_RUNTIME_REQUIRED_ENV] === "true";
    if (env.NODE_ENV !== PRODUCTION_ENV) {
        if (productionRuntimeRequired) {
            throw new Error("NODE_ENV must be exactly production for a production release");
        }
        return { active: false };
    }
    if (!productionRuntimeRequired) {
        throw new Error("PRODUCTION_RUNTIME_REQUIRED must be exactly true in production");
    }
    if (normalizeValue(env.HOST) !== PRODUCTION_HOST) throw new Error(`HOST must be ${PRODUCTION_HOST} in production`);
    if (normalizeValue(env.PORT) !== PRODUCTION_PORT) throw new Error(`PORT must be ${PRODUCTION_PORT} in production`);
    if (env.TRANSITION_PUBLIC_API_GATE !== "true") throw new Error("TRANSITION_PUBLIC_API_GATE must be exactly true in production");
    if (env.PUBLIC_REGISTER_DISABLED !== "true") throw new Error("PUBLIC_REGISTER_DISABLED must be exactly true in production");
    if (env.GUEST_LOGIN_DISABLED !== "true") throw new Error("GUEST_LOGIN_DISABLED must be exactly true in production");
    if (env.PRODUCTION_MONGO_LOCAL_ONLY !== "true") throw new Error("PRODUCTION_MONGO_LOCAL_ONLY must be exactly true");
    if (env.PRODUCTION_MONGO_TRANSACTION_CAPABLE !== "true") {
        throw new Error("PRODUCTION_MONGO_TRANSACTION_CAPABLE must be exactly true");
    }

    assertJwtSecret(env.JWT_SECRET);
    const wechatContract = assertProductionWechatEnvironment(env);
    const databaseName = normalizeValue(env.PRODUCTION_DATABASE_NAME);
    const mongoTarget = parseMongoTarget(env.MONGO_URL, databaseName);
    const releaseCommit = normalizeValue(env.RELEASE_COMMIT);
    if (!/^[0-9a-f]{40}$/.test(releaseCommit)) {
        throw new Error("RELEASE_COMMIT must be the exact 40-character Git commit");
    }

    return {
        active: true,
        host: PRODUCTION_HOST,
        port: PRODUCTION_PORT,
        databaseName,
        releaseCommit,
        transactionCapable: mongoTarget.transactionTopologyDeclared,
        wechatProviderMode: PRODUCTION_WECHAT_PROVIDER_MODE,
        wechatPreapprovedOnly: true,
        preapprovedIdentityCount: wechatContract.preapprovedCount,
        corsOrigins: parseCorsOrigins(env.CORS_ORIGIN),
        adminLoginAllowlist: parseAllowlist(
            env[PRODUCTION_ADMIN_LOGIN_ALLOWLIST_ENV],
            PRODUCTION_ADMIN_LOGIN_ALLOWLIST_ENV,
        ),
    };
};

const assertProductionRuntimeEnvironment = (env = process.env) => (
    getProductionRuntimeConfig(env)
);

const isProductionAdminLoginAllowed = (identifier, env = process.env) => {
    const config = getProductionRuntimeConfig(env);
    if (!config.active) return true;
    const normalized = normalizeIdentifier(identifier);
    return Boolean(normalized) && config.adminLoginAllowlist.includes(normalized);
};

const createProductionAdminLoginAllowlistGate = (env = process.env) => (
    (req, res, next) => {
        if (isProductionAdminLoginAllowed(req.body?.email, env)) return next();
        return res.status(403).json({ message: "当前管理员账号未获公开访问权限。" });
    }
);

module.exports = {
    PRODUCTION_ADMIN_LOGIN_ALLOWLIST_ENV,
    PRODUCTION_CRITICAL_UNIQUE_INDEXES,
    PRODUCTION_DATABASE_HEALTH_TIMEOUT_MS,
    PRODUCTION_DATABASE_NAME,
    PRODUCTION_DATABASE_STARTUP_FAILURE_MESSAGE,
    PRODUCTION_ENV,
    PRODUCTION_HOST,
    PRODUCTION_PORT,
    PRODUCTION_RUNTIME_REQUIRED_ENV,
    PRODUCTION_WECHAT_PROVIDER_MODE,
    ProductionDatabaseReadinessError,
    assertProductionRuntimeEnvironment,
    checkProductionDatabaseHealth,
    createProductionAdminLoginAllowlistGate,
    getProductionRuntimeConfig,
    initializeProductionDatabaseContracts,
    isProductionAdminLoginAllowed,
    matchesCriticalUniqueIndex,
    parsePreapprovedSubjectHashes,
    parseCorsOrigins,
    parseMongoTarget,
    startProductionServerWithDatabaseContracts,
    waitForServerListening,
};
