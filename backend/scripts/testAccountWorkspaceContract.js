const assert = require("assert");
const jwt = require("jsonwebtoken");
const Account = require("../models/accountSchema.js");
const AccountVerification = require("../models/accountVerificationSchema.js");
const Workspace = require("../models/workspaceSchema.js");
const WorkspaceMembership = require("../models/workspaceMembershipSchema.js");
const WorkspaceLegacySchoolMapping = require("../models/workspaceLegacySchoolMappingSchema.js");
const generateToken = require("../utils/generateToken.js");
const {
    getLegacyTeacherLoginEnabled,
} = require("../controllers/teacher-controller.js");
const {
    createAuthenticateToken,
    requireRole,
    validateWorkspaceToken,
} = require("../middleware/auth.js");
const {
    WorkspaceContextError,
    assertGenericWechatAccountEnvironment,
    assertNoTrustedContextFields,
    assertSafeBootstrapPayload,
    bootstrapWorkspaceWithRepository,
    resolveWorkspaceContextWithRepository,
} = require("../services/workspaceContextService.js");
const {
    exchangeWechatCode,
} = require("../services/wechatIdentityService.js");
const {
    STAGING_ACCEPTANCE_OWNER_SETUP_REFERENCE,
    enabled: getStagingAcceptanceProvisioningEnabled,
} = require("../services/stagingAcceptanceProvisioningService.js");

const expectCode = async (code, operation) => {
    await assert.rejects(operation, (error) => {
        assert(error instanceof WorkspaceContextError || error?.code);
        assert.equal(error.code, code);
        return true;
    });
};

const createState = () => ({
    accounts: [{
        _id: "account-1",
        status: "ACTIVE",
        legacyTeacher: "teacher-1",
    }],
    verifications: [{
        _id: "verification-1",
        account: "account-1",
        status: "APPROVED",
    }],
    teachers: [{
        _id: "teacher-1",
        role: "Teacher",
        school: "school-1",
    }],
    workspaces: [],
    memberships: [],
    mappings: [],
    sequence: 0,
});

const idOf = (value) => String(value?._id || value?.id || value || "");

const createRepository = (state = createState()) => {
    const repository = {
        async transaction(work) {
            return work(repository);
        },
        async getAccount(accountId) {
            return state.accounts.find((item) => idOf(item) === idOf(accountId)) || null;
        },
        async getVerification(accountId) {
            return state.verifications.find((item) => idOf(item.account) === idOf(accountId)) || null;
        },
        async listActiveMemberships(accountId) {
            return state.memberships.filter(
                (item) => idOf(item.account) === idOf(accountId) && item.status === "ACTIVE"
            );
        },
        async getWorkspace(workspaceId) {
            return state.workspaces.find((item) => idOf(item) === idOf(workspaceId)) || null;
        },
        async listMappingsByWorkspace(workspaceId) {
            return state.mappings.filter((item) => idOf(item.workspace) === idOf(workspaceId));
        },
        async listMappingsBySchool(schoolId) {
            return state.mappings.filter((item) => idOf(item.legacySchool) === idOf(schoolId));
        },
        async getTeacher(teacherId) {
            return state.teachers.find((item) => idOf(item) === idOf(teacherId)) || null;
        },
        async createWorkspace(document) {
            const workspace = { _id: `workspace-${++state.sequence}`, ...document };
            state.workspaces.push(workspace);
            return workspace;
        },
        async createMembership(document) {
            if (state.memberships.some(
                (item) => idOf(item.account) === idOf(document.account)
                    && item.status === "ACTIVE"
            )) {
                const error = new Error("duplicate active membership");
                error.code = 11000;
                throw error;
            }
            const membership = { _id: `membership-${++state.sequence}`, ...document };
            state.memberships.push(membership);
            return membership;
        },
        async createMapping(document) {
            if (state.mappings.some(
                (item) => idOf(item.workspace) === idOf(document.workspace)
                    || idOf(item.legacySchool) === idOf(document.legacySchool)
            )) {
                const error = new Error("duplicate mapping");
                error.code = 11000;
                throw error;
            }
            const mapping = { _id: `mapping-${++state.sequence}`, ...document };
            state.mappings.push(mapping);
            return mapping;
        },
    };
    return { repository, state };
};

const createResponse = () => ({
    statusCode: 200,
    body: null,
    status(value) {
        this.statusCode = value;
        return this;
    },
    send(value) {
        this.body = value;
        return this;
    },
});

const indexByName = (model, name) => model.schema.indexes().find(
    ([, options]) => options.name === name
);

const run = async () => {
    assert.deepEqual(Account.schema.path("status").enumValues, [
        "ACTIVE", "SUSPENDED", "DEACTIVATED", "DELETED",
    ]);
    assert.deepEqual(AccountVerification.schema.path("status").enumValues, [
        "PENDING", "APPROVED", "REJECTED", "EXPIRED",
    ]);
    assert.deepEqual(Workspace.schema.path("type").enumValues, [
        "INDEPENDENT_TEACHER", "ORGANIZATION",
    ]);
    assert.deepEqual(WorkspaceMembership.schema.path("role").enumValues, [
        "OWNER", "TEACHER",
    ]);
    assert.deepEqual(WorkspaceMembership.schema.path("status").enumValues, [
        "INVITED", "PENDING_JOIN", "ACTIVE", "SUSPENDED", "REMOVED", "TRANSFERRED",
    ]);

    const activeWorkspaceIndex = indexByName(
        WorkspaceMembership,
        "uniq_active_workspace_per_account"
    );
    assert(activeWorkspaceIndex);
    assert.deepEqual(activeWorkspaceIndex[0], { account: 1 });
    assert.deepEqual(activeWorkspaceIndex[1].partialFilterExpression, { status: "ACTIVE" });
    assert(indexByName(WorkspaceLegacySchoolMapping, "uniq_mapping_workspace"));
    assert(indexByName(WorkspaceLegacySchoolMapping, "uniq_mapping_legacy_school"));
    assert.equal(getStagingAcceptanceProvisioningEnabled({
        NODE_ENV: "staging",
        STAGING_REAL_DEVICE_ACCEPTANCE: "true",
    }), true);
    assert.equal(getStagingAcceptanceProvisioningEnabled({
        NODE_ENV: "production",
        STAGING_REAL_DEVICE_ACCEPTANCE: "true",
    }), false);
    assert.match(STAGING_ACCEPTANCE_OWNER_SETUP_REFERENCE, /^ONB_IND_[A-Z0-9_-]{16,96}$/);

    assert.throws(
        () => assertNoTrustedContextFields({ workspaceId: "forged" }),
        (error) => error.code === "TRUSTED_CONTEXT_FIELD_FORBIDDEN"
    );
    assert.throws(
        () => assertSafeBootstrapPayload({ type: "OTHER", name: "x" }),
        (error) => error.code === "WORKSPACE_TYPE_INVALID"
    );
    assert.deepEqual(
        assertSafeBootstrapPayload({ type: "INDEPENDENT_TEACHER", name: "  合成工作室  " }),
        { type: "INDEPENDENT_TEACHER", name: "合成工作室" }
    );
    assert.equal(getLegacyTeacherLoginEnabled({
        NODE_ENV: "production",
        AUTHZ_SANDBOX: "true",
    }), false);
    assert.equal(getLegacyTeacherLoginEnabled({
        NODE_ENV: "development",
        AUTHZ_SANDBOX: "true",
    }), false);
    assert.equal(getLegacyTeacherLoginEnabled({
        NODE_ENV: "authz-sandbox",
        AUTHZ_SANDBOX: "true",
    }), true);

    await assert.rejects(
        () => exchangeWechatCode("synthetic:owner-1", {
            NODE_ENV: "test",
        }),
        (error) => error.code === "WECHAT_PROVIDER_UNAVAILABLE"
    );
    await assert.rejects(
        () => exchangeWechatCode("synthetic:owner-1", {
            NODE_ENV: "production",
            WECHAT_IDENTITY_PROVIDER_MODE: "sandbox-synthetic",
            ALLOW_SYNTHETIC_WECHAT_CODE_EXCHANGE: "true",
        }),
        (error) => error.code === "SYNTHETIC_WECHAT_CODE_REJECTED"
    );
    assert.throws(
        () => assertGenericWechatAccountEnvironment({ NODE_ENV: "production" }),
        (error) => error.code === "PRODUCTION_IDENTITY_BOOTSTRAP_REQUIRED"
    );
    const syntheticIdentity = await exchangeWechatCode("synthetic:owner-1", {
        NODE_ENV: "test",
        WECHAT_IDENTITY_PROVIDER_MODE: "sandbox-synthetic",
        ALLOW_SYNTHETIC_WECHAT_CODE_EXCHANGE: "true",
    });
    assert.equal(syntheticIdentity.identityProvider, "WECHAT");
    assert.match(syntheticIdentity.providerSubjectHash, /^[a-f0-9]{64}$/);
    let realProviderRequest = "";
    const realIdentity = await exchangeWechatCode("real-wechat-code", {
        NODE_ENV: "staging",
        WECHAT_IDENTITY_PROVIDER_MODE: "wechat-jscode2session",
        WECHAT_APP_ID: "wx-staging-app-id",
        WECHAT_APP_SECRET: "staging-secret",
    }, async (url) => {
        realProviderRequest = String(url);
        return {
            ok: true,
            json: async () => ({ openid: "real-openid-a" }),
        };
    });
    assert.equal(realIdentity.identityProvider, "WECHAT");
    assert.equal(realIdentity.synthetic, false);
    assert.match(realIdentity.providerSubjectHash, /^[a-f0-9]{64}$/);
    assert.match(realProviderRequest, /^https:\/\/api\.weixin\.qq\.com\/sns\/jscode2session\?/);
    assert(realProviderRequest.includes("appid=wx-staging-app-id"));
    const productionIdentity = await exchangeWechatCode("production-real-wechat-code", {
        NODE_ENV: "production",
        WECHAT_IDENTITY_PROVIDER_MODE: "wechat-jscode2session",
        PRODUCTION_WECHAT_PREAPPROVED_ONLY: "true",
        WECHAT_APP_ID: "wx-production-contract-app-id",
        WECHAT_APP_SECRET: "production-contract-secret",
    }, async () => ({
        ok: true,
        json: async () => ({
            openid: "production-contract-openid",
            unionid: "production-contract-unionid",
        }),
    }));
    assert.deepEqual(Object.keys(productionIdentity).sort(), [
        "identityProvider",
        "providerSubjectHash",
        "synthetic",
    ]);
    assert.equal(productionIdentity.synthetic, false);
    assert.match(productionIdentity.providerSubjectHash, /^[a-f0-9]{64}$/);
    const serializedProductionIdentity = JSON.stringify(productionIdentity);
    assert.equal(serializedProductionIdentity.includes("production-contract-openid"), false);
    assert.equal(serializedProductionIdentity.includes("production-contract-unionid"), false);
    await assert.rejects(
        () => exchangeWechatCode("real-wechat-code", {
            NODE_ENV: "staging",
            WECHAT_IDENTITY_PROVIDER_MODE: "wechat-jscode2session",
            WECHAT_APP_ID: "wx-staging-app-id",
        }, async () => ({ ok: true, json: async () => ({ openid: "unexpected" }) })),
        (error) => error.code === "WECHAT_PROVIDER_CONFIGURATION_INCOMPLETE"
    );
    await assert.rejects(
        () => exchangeWechatCode("real-wechat-code", {
            NODE_ENV: "staging",
            WECHAT_IDENTITY_PROVIDER_MODE: "wechat-jscode2session",
            WECHAT_APP_ID: "wx-staging-app-id",
            WECHAT_APP_SECRET: "staging-secret",
        }, async () => ({ ok: true, json: async () => ({ errcode: 40029 }) })),
        (error) => error.code === "WECHAT_CODE_EXCHANGE_REJECTED"
    );

    const first = createRepository();
    const firstContext = await bootstrapWorkspaceWithRepository(first.repository, {
        accountId: "account-1",
        payload: { type: "INDEPENDENT_TEACHER", name: "合成工作室" },
    });
    assert.equal(firstContext.membership.role, "OWNER");
    assert.equal(firstContext.membership.status, "ACTIVE");
    assert.equal(firstContext.workspace.type, "INDEPENDENT_TEACHER");
    assert.equal(firstContext.legacy.schoolId, "school-1");
    const idempotentContext = await bootstrapWorkspaceWithRepository(first.repository, {
        accountId: "account-1",
        payload: { type: "ORGANIZATION", name: "不会创建第二个" },
    });
    assert.equal(idempotentContext.workspace.id, firstContext.workspace.id);
    assert.equal(first.state.workspaces.length, 1);
    assert.equal(first.state.memberships.length, 1);
    assert.equal(first.state.mappings.length, 1);

    const duplicateWinner = createRepository();
    duplicateWinner.state.workspaces.push({
        _id: "workspace-winner",
        name: "唯一约束竞争胜出空间",
        type: "ORGANIZATION",
        status: "ACTIVE",
    });
    duplicateWinner.state.memberships.push({
        _id: "membership-winner",
        account: "account-1",
        workspace: "workspace-winner",
        role: "OWNER",
        status: "ACTIVE",
    });
    duplicateWinner.state.mappings.push({
        _id: "mapping-winner",
        workspace: "workspace-winner",
        legacySchool: "school-1",
    });
    duplicateWinner.repository.transaction = async () => {
        const error = new Error("simulated unique-index loser");
        error.code = 11000;
        throw error;
    };
    const reconciledContext = await bootstrapWorkspaceWithRepository(
        duplicateWinner.repository,
        {
            accountId: "account-1",
            payload: { type: "ORGANIZATION", name: "唯一约束竞争失败请求" },
        }
    );
    assert.equal(reconciledContext.workspace.id, "workspace-winner");
    assert.equal(reconciledContext.membership.id, "membership-winner");

    const inactive = createRepository();
    inactive.state.accounts[0].status = "SUSPENDED";
    await expectCode("ACCOUNT_NOT_ACTIVE", () => bootstrapWorkspaceWithRepository(
        inactive.repository,
        {
            accountId: "account-1",
            payload: { type: "ORGANIZATION", name: "禁止创建" },
        }
    ));

    const pending = createRepository();
    pending.state.verifications[0].status = "PENDING";
    await expectCode("VERIFICATION_NOT_APPROVED", () => bootstrapWorkspaceWithRepository(
        pending.repository,
        {
            accountId: "account-1",
            payload: { type: "ORGANIZATION", name: "禁止创建" },
        }
    ));

    const unmapped = createRepository();
    await bootstrapWorkspaceWithRepository(unmapped.repository, {
        accountId: "account-1",
        payload: { type: "ORGANIZATION", name: "映射测试" },
    });
    unmapped.state.mappings.length = 0;
    await expectCode("LEGACY_SCHOOL_UNMAPPED", () => (
        resolveWorkspaceContextWithRepository(unmapped.repository, { accountId: "account-1" })
    ));

    const duplicated = createRepository();
    const duplicatedContext = await bootstrapWorkspaceWithRepository(duplicated.repository, {
        accountId: "account-1",
        payload: { type: "ORGANIZATION", name: "重复映射测试" },
    });
    duplicated.state.mappings.push({
        _id: "mapping-conflict",
        workspace: duplicatedContext.workspace.id,
        legacySchool: "school-2",
    });
    await expectCode("LEGACY_SCHOOL_MAPPING_DUPLICATE", () => (
        resolveWorkspaceContextWithRepository(duplicated.repository, { accountId: "account-1" })
    ));

    const conflicting = createRepository();
    await bootstrapWorkspaceWithRepository(conflicting.repository, {
        accountId: "account-1",
        payload: { type: "ORGANIZATION", name: "反向冲突测试" },
    });
    conflicting.state.mappings.push({
        _id: "mapping-reverse-conflict",
        workspace: "workspace-other",
        legacySchool: "school-1",
    });
    await expectCode("LEGACY_SCHOOL_MAPPING_CONFLICT", () => (
        resolveWorkspaceContextWithRepository(conflicting.repository, { accountId: "account-1" })
    ));
    await expectCode("JWT_SCHOOL_CONTEXT_CONFLICT", () => (
        resolveWorkspaceContextWithRepository(first.repository, {
            accountId: "account-1",
            expectedSchoolId: "school-forged-in-jwt",
        })
    ));

    const multiple = createRepository();
    multiple.state.workspaces.push(
        { _id: "workspace-a", name: "A", type: "ORGANIZATION", status: "ACTIVE" },
        { _id: "workspace-b", name: "B", type: "ORGANIZATION", status: "ACTIVE" }
    );
    multiple.state.memberships.push(
        {
            _id: "membership-a",
            account: "account-1",
            workspace: "workspace-a",
            role: "OWNER",
            status: "ACTIVE",
        },
        {
            _id: "membership-b",
            account: "account-1",
            workspace: "workspace-b",
            role: "TEACHER",
            status: "ACTIVE",
        }
    );
    await expectCode("MULTIPLE_ACTIVE_WORKSPACES", () => (
        resolveWorkspaceContextWithRepository(multiple.repository, { accountId: "account-1" })
    ));

    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "task-3-contract-test-secret-with-sufficient-local-entropy";
    try {
        const token = generateToken(
            { _id: "teacher-1", role: "Teacher", school: "school-1" },
            "Teacher",
            firstContext
        );
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        assert.equal(decoded.sessionKind, "WORKSPACE_TEACHER");
        assert.equal(decoded.accountId, "account-1");
        assert.equal(decoded.workspaceId, firstContext.workspace.id);
        assert.equal(decoded.workspaceRole, "OWNER");
        assert.equal(decoded.school, "school-1");
        let legacyResolverCalled = false;
        const legacyToken = jwt.sign({
            id: "teacher-1",
            role: "Teacher",
            school: "school-1",
        }, process.env.JWT_SECRET);
        const legacyRequest = {
            headers: { authorization: `Bearer ${legacyToken}` },
        };
        const legacyResponse = createResponse();
        let legacyNextCalls = 0;
        await createAuthenticateToken({
            resolveContext: async () => {
                legacyResolverCalled = true;
                return firstContext;
            },
        })(legacyRequest, legacyResponse, () => {
            legacyNextCalls += 1;
        });
        assert.equal(legacyNextCalls, 0);
        assert.equal(legacyResponse.statusCode, 401);
        assert.equal(legacyResponse.body.code, "WORKSPACE_SESSION_REQUIRED");
        assert.equal(legacyResolverCalled, false);

        const parameterFallbackRequest = {
            headers: {},
            body: { teacherId: "507f1f77bcf86cd799439011" },
            query: {},
            params: {},
        };
        const parameterFallbackResponse = createResponse();
        let parameterFallbackNextCalls = 0;
        await requireRole("Teacher")(
            parameterFallbackRequest,
            parameterFallbackResponse,
            () => {
                parameterFallbackNextCalls += 1;
            }
        );
        assert.equal(parameterFallbackNextCalls, 0);
        assert.equal(parameterFallbackResponse.statusCode, 403);

        await expectCode("JWT_SCHOOL_CONTEXT_CONFLICT", () => (
            validateWorkspaceToken(decoded, {
                resolveContext: async () => ({
                    ...firstContext,
                    legacy: {
                        ...firstContext.legacy,
                        schoolId: "school-live-mapping",
                    },
                }),
            })
        ));

        const protectedRequest = {
            headers: { authorization: `Bearer ${token}` },
        };
        const protectedResponse = createResponse();
        let protectedNextCalls = 0;
        await createAuthenticateToken({
            resolveContext: async () => firstContext,
        })(protectedRequest, protectedResponse, () => {
            protectedNextCalls += 1;
        });
        assert.equal(protectedNextCalls, 1);
        assert.equal(protectedRequest.user.school, firstContext.legacy.schoolId);
        assert.equal(protectedRequest.workspaceContext, firstContext);
        assert.throws(() => generateToken(
            { _id: "teacher-1", role: "Teacher", school: "school-1" },
            "Teacher",
            {
                ...firstContext,
                legacy: { ...firstContext.legacy, schoolId: "forged-school" },
            }
        ));
    } finally {
        if (previousSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = previousSecret;
    }

    console.log("Task 3 Account, Verification, Workspace, Membership and resolver contract checks passed.");
};

run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
