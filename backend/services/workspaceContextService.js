const mongoose = require("mongoose");
const Account = require("../models/accountSchema.js");
const AccountVerification = require("../models/accountVerificationSchema.js");
const Workspace = require("../models/workspaceSchema.js");
const WorkspaceMembership = require("../models/workspaceMembershipSchema.js");
const WorkspaceLegacySchoolMapping = require("../models/workspaceLegacySchoolMappingSchema.js");
const Teacher = require("../models/teacherSchema.js");
const { WORKSPACE_TYPES } = require("../models/workspaceSchema.js");

const FORBIDDEN_CLIENT_FIELDS = Object.freeze([
    "role",
    "ownerId",
    "accountId",
    "membershipId",
    "workspaceId",
    "school",
    "schoolId",
    "legacySchool",
    "legacySchoolId",
    "teacher",
    "teacherId",
]);

class WorkspaceContextError extends Error {
    constructor(code, message, statusCode = 403) {
        super(message);
        this.name = "WorkspaceContextError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

const idOf = (value) => String(value?._id || value?.id || value || "");

const assertNoTrustedContextFields = (payload = {}) => {
    const forbidden = FORBIDDEN_CLIENT_FIELDS.filter(
        (field) => Object.prototype.hasOwnProperty.call(payload, field)
    );
    if (forbidden.length > 0) {
        throw new WorkspaceContextError(
            "TRUSTED_CONTEXT_FIELD_FORBIDDEN",
            "客户端不得提交角色、Owner 或可信租户字段。",
            400
        );
    }
    return payload;
};

const assertSafeBootstrapPayload = (payload = {}) => {
    assertNoTrustedContextFields(payload);
    const type = String(payload.type || "").trim();
    const name = String(payload.name || "").trim();
    if (!WORKSPACE_TYPES.includes(type)) {
        throw new WorkspaceContextError(
            "WORKSPACE_TYPE_INVALID",
            "工作空间类型无效。",
            400
        );
    }
    if (!name || name.length > 80) {
        throw new WorkspaceContextError(
            "WORKSPACE_NAME_INVALID",
            "工作空间名称不能为空且不得超过 80 个字符。",
            400
        );
    }
    return { type, name };
};

const assertAccountCanBootstrap = (account, verification) => {
    if (!account || account.status !== "ACTIVE") {
        throw new WorkspaceContextError(
            "ACCOUNT_NOT_ACTIVE",
            "账号当前不可进入工作空间。"
        );
    }
    if (!verification || verification.status !== "APPROVED") {
        throw new WorkspaceContextError(
            "VERIFICATION_NOT_APPROVED",
            "账号核验尚未通过。"
        );
    }
};

const assertSingle = (items, missingCode, duplicateCode, label) => {
    if (!Array.isArray(items) || items.length === 0) {
        throw new WorkspaceContextError(missingCode, `${label}未安全映射。`);
    }
    if (items.length !== 1) {
        throw new WorkspaceContextError(duplicateCode, `${label}存在重复或冲突映射。`);
    }
    return items[0];
};

const buildContext = ({ account, verification, membership, workspace, mapping, teacher }) => ({
    account: {
        id: idOf(account),
        status: account.status,
    },
    verification: {
        id: idOf(verification),
        status: verification.status,
    },
    membership: {
        id: idOf(membership),
        role: membership.role,
        status: membership.status,
    },
    workspace: {
        id: idOf(workspace),
        name: workspace.name,
        type: workspace.type,
        status: workspace.status,
    },
    legacy: {
        teacherId: idOf(teacher),
        schoolId: idOf(mapping.legacySchool),
    },
});

const resolveWorkspaceContextWithRepository = async (repository, {
    accountId,
    expectedMembershipId = "",
    expectedWorkspaceId = "",
    expectedMembershipRole = "",
    expectedTeacherId = "",
    expectedSchoolId = "",
} = {}) => {
    const account = await repository.getAccount(accountId);
    const verification = await repository.getVerification(accountId);
    assertAccountCanBootstrap(account, verification);

    const membership = assertSingle(
        await repository.listActiveMemberships(accountId),
        "ACTIVE_MEMBERSHIP_NOT_FOUND",
        "MULTIPLE_ACTIVE_WORKSPACES",
        "账号工作空间"
    );
    if (membership.status !== "ACTIVE"
        || !["OWNER", "TEACHER"].includes(membership.role)) {
        throw new WorkspaceContextError(
            "MEMBERSHIP_NOT_ACTIVE",
            "成员状态或角色不可进入工作空间。"
        );
    }
    if (expectedMembershipId && idOf(membership) !== idOf(expectedMembershipId)) {
        throw new WorkspaceContextError(
            "MEMBERSHIP_CONTEXT_CONFLICT",
            "成员身份与令牌上下文冲突。"
        );
    }
    if (expectedMembershipRole && membership.role !== expectedMembershipRole) {
        throw new WorkspaceContextError(
            "MEMBERSHIP_ROLE_CONTEXT_CONFLICT",
            "成员角色与令牌上下文冲突。"
        );
    }

    const workspace = await repository.getWorkspace(membership.workspace);
    if (!workspace || workspace.status !== "ACTIVE") {
        throw new WorkspaceContextError(
            "WORKSPACE_NOT_ACTIVE",
            "工作空间当前不可用。"
        );
    }
    if (expectedWorkspaceId && idOf(workspace) !== idOf(expectedWorkspaceId)) {
        throw new WorkspaceContextError(
            "WORKSPACE_CONTEXT_CONFLICT",
            "工作空间与令牌上下文冲突。"
        );
    }

    const mapping = assertSingle(
        await repository.listMappingsByWorkspace(workspace._id || workspace.id),
        "LEGACY_SCHOOL_UNMAPPED",
        "LEGACY_SCHOOL_MAPPING_DUPLICATE",
        "Legacy School"
    );
    const reverseMapping = assertSingle(
        await repository.listMappingsBySchool(mapping.legacySchool),
        "LEGACY_SCHOOL_UNMAPPED",
        "LEGACY_SCHOOL_MAPPING_CONFLICT",
        "Legacy School"
    );
    if (idOf(reverseMapping.workspace) !== idOf(workspace)) {
        throw new WorkspaceContextError(
            "LEGACY_SCHOOL_MAPPING_CONFLICT",
            "Legacy School 与工作空间映射冲突。"
        );
    }
    if (expectedSchoolId && idOf(mapping.legacySchool) !== idOf(expectedSchoolId)) {
        throw new WorkspaceContextError(
            "JWT_SCHOOL_CONTEXT_CONFLICT",
            "令牌校区与实时工作空间映射冲突。"
        );
    }

    const teacher = await repository.getTeacher(account.legacyTeacher);
    if (!teacher || idOf(teacher.school) !== idOf(mapping.legacySchool)) {
        throw new WorkspaceContextError(
            "LEGACY_TEACHER_MAPPING_CONFLICT",
            "老师归属与工作空间映射冲突。"
        );
    }
    if (expectedTeacherId && idOf(teacher) !== idOf(expectedTeacherId)) {
        throw new WorkspaceContextError(
            "LEGACY_TEACHER_CONTEXT_CONFLICT",
            "老师身份与令牌上下文冲突。"
        );
    }

    return buildContext({
        account,
        verification,
        membership,
        workspace,
        mapping,
        teacher,
    });
};

const bootstrapWorkspaceWithRepository = async (repository, {
    accountId,
    payload,
} = {}) => {
    const input = assertSafeBootstrapPayload(payload);
    try {
        return await repository.transaction(async (transaction) => {
            const account = await transaction.getAccount(accountId);
            const verification = await transaction.getVerification(accountId);
            assertAccountCanBootstrap(account, verification);

            const activeMemberships = await transaction.listActiveMemberships(accountId);
            if (activeMemberships.length > 1) {
                throw new WorkspaceContextError(
                    "MULTIPLE_ACTIVE_WORKSPACES",
                    "账号存在多个 ACTIVE 工作空间。"
                );
            }
            if (activeMemberships.length === 1) {
                return resolveWorkspaceContextWithRepository(transaction, { accountId });
            }

            const teacher = await transaction.getTeacher(account.legacyTeacher);
            if (!teacher || !teacher.school) {
                throw new WorkspaceContextError(
                    "LEGACY_SCHOOL_UNMAPPED",
                    "账号尚未绑定可安全解析的 Legacy School。"
                );
            }
            const existingSchoolMappings = await transaction.listMappingsBySchool(teacher.school);
            if (existingSchoolMappings.length > 0) {
                throw new WorkspaceContextError(
                    "LEGACY_SCHOOL_MAPPING_CONFLICT",
                    "Legacy School 已被其他工作空间占用。"
                );
            }

            const workspace = await transaction.createWorkspace({
                name: input.name,
                type: input.type,
                status: "ACTIVE",
            });
            const membership = await transaction.createMembership({
                account: account._id || account.id,
                workspace: workspace._id || workspace.id,
                role: "OWNER",
                status: "ACTIVE",
            });
            const mapping = await transaction.createMapping({
                workspace: workspace._id || workspace.id,
                legacySchool: teacher.school,
            });
            return buildContext({
                account,
                verification,
                membership,
                workspace,
                mapping,
                teacher,
            });
        });
    } catch (error) {
        if (error?.code === 11000) {
            try {
                return await resolveWorkspaceContextWithRepository(repository, { accountId });
            } catch (resolutionError) {
                if (resolutionError instanceof WorkspaceContextError
                    && resolutionError.code === "ACTIVE_MEMBERSHIP_NOT_FOUND") {
                    throw new WorkspaceContextError(
                        "LEGACY_SCHOOL_MAPPING_CONFLICT",
                        "Legacy School 已被其他工作空间占用。"
                    );
                }
                throw resolutionError;
            }
        }
        throw error;
    }
};

const leanQuery = (query, session) => {
    const scoped = session ? query.session(session) : query;
    return scoped.lean();
};

const createMongooseRepository = (session = null) => ({
    transaction: async (work) => {
        const transactionSession = await mongoose.startSession();
        try {
            let result;
            await transactionSession.withTransaction(async () => {
                result = await work(createMongooseRepository(transactionSession));
            });
            return result;
        } finally {
            await transactionSession.endSession();
        }
    },
    getAccount: (accountId) => leanQuery(Account.findById(accountId), session),
    getVerification: (accountId) => leanQuery(
        AccountVerification.findOne({ account: accountId }),
        session
    ),
    listActiveMemberships: (accountId) => leanQuery(
        WorkspaceMembership.find({ account: accountId, status: "ACTIVE" }).limit(2),
        session
    ),
    getWorkspace: (workspaceId) => leanQuery(Workspace.findById(workspaceId), session),
    listMappingsByWorkspace: (workspaceId) => leanQuery(
        WorkspaceLegacySchoolMapping.find({ workspace: workspaceId }).limit(2),
        session
    ),
    listMappingsBySchool: (schoolId) => leanQuery(
        WorkspaceLegacySchoolMapping.find({ legacySchool: schoolId }).limit(2),
        session
    ),
    getTeacher: (teacherId) => leanQuery(Teacher.findById(teacherId), session),
    createWorkspace: async (document) => (
        await Workspace.create([document], { session })
    )[0].toObject(),
    createMembership: async (document) => (
        await WorkspaceMembership.create([document], { session })
    )[0].toObject(),
    createMapping: async (document) => (
        await WorkspaceLegacySchoolMapping.create([document], { session })
    )[0].toObject(),
});

const assertGenericWechatAccountEnvironment = (env = process.env) => {
    if (env.NODE_ENV === "production") {
        throw new WorkspaceContextError(
            "PRODUCTION_IDENTITY_BOOTSTRAP_REQUIRED",
            "正式环境微信身份必须通过服务端预批准启动合同。",
            503
        );
    }
    return true;
};

const ensureWechatAccount = async ({ identityProvider, providerSubjectHash }, { env = process.env } = {}) => {
    assertGenericWechatAccountEnvironment(env);
    let account;
    try {
        account = await Account.findOneAndUpdate(
            { identityProvider, providerSubjectHash },
            {
                $setOnInsert: {
                    identityProvider,
                    providerSubjectHash,
                    status: "ACTIVE",
                },
            },
            { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
        );
    } catch (error) {
        if (error?.code !== 11000) throw error;
        account = await Account.findOne({ identityProvider, providerSubjectHash });
    }
    if (!account) {
        throw new WorkspaceContextError(
            "ACCOUNT_IDENTITY_CONFLICT",
            "微信身份对应的账号状态冲突。",
            409
        );
    }

    let verification;
    try {
        verification = await AccountVerification.findOneAndUpdate(
            { account: account._id },
            { $setOnInsert: { account: account._id, status: "PENDING" } },
            { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
        );
    } catch (error) {
        if (error?.code !== 11000) throw error;
        verification = await AccountVerification.findOne({ account: account._id });
    }
    if (!verification) {
        throw new WorkspaceContextError(
            "VERIFICATION_STATE_CONFLICT",
            "账号核验状态冲突。",
            409
        );
    }
    return { account, verification };
};

const resolveWorkspaceContext = (claims) => (
    resolveWorkspaceContextWithRepository(createMongooseRepository(), claims)
);
const bootstrapWorkspace = (input) => (
    bootstrapWorkspaceWithRepository(createMongooseRepository(), input)
);

module.exports = {
    FORBIDDEN_CLIENT_FIELDS,
    WorkspaceContextError,
    assertAccountCanBootstrap,
    assertGenericWechatAccountEnvironment,
    assertNoTrustedContextFields,
    assertSafeBootstrapPayload,
    bootstrapWorkspace,
    bootstrapWorkspaceWithRepository,
    createMongooseRepository,
    ensureWechatAccount,
    idOf,
    resolveWorkspaceContext,
    resolveWorkspaceContextWithRepository,
};
