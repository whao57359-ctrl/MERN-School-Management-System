const mongoose = require("mongoose");
const Account = require("../models/accountSchema.js");
const AccountVerification = require("../models/accountVerificationSchema.js");
const Workspace = require("../models/workspaceSchema.js");
const WorkspaceMembership = require("../models/workspaceMembershipSchema.js");
const WorkspaceLegacySchoolMapping = require("../models/workspaceLegacySchoolMappingSchema.js");
const WorkspaceOwnershipTransfer = require("../models/workspaceOwnershipTransferSchema.js");
const WorkspaceLifecycleAuditEvent = require("../models/workspaceLifecycleAuditEventSchema.js");
const {
    assertNoTrustedContextFields,
    idOf,
} = require("./workspaceContextService.js");

const ACCOUNT_EXIT_STATUSES = Object.freeze([
    "SUSPENDED",
    "DEACTIVATED",
    "DELETED",
]);
const OWNER_MANAGED_MEMBERSHIP_STATUSES = Object.freeze([
    "SUSPENDED",
    "REMOVED",
]);

class WorkspaceLifecycleError extends Error {
    constructor(code, message, statusCode = 403) {
        super(message);
        this.name = "WorkspaceLifecycleError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

const fail = (code, message, statusCode = 403) => {
    throw new WorkspaceLifecycleError(code, message, statusCode);
};

const requireId = (value, code, message) => {
    const normalized = idOf(value);
    if (!normalized) fail(code, message, 400);
    return normalized;
};

const assertWorkspaceResource = (resource, workspaceId) => {
    if (!resource || idOf(resource.workspace) !== idOf(workspaceId)) {
        fail(
            "WORKSPACE_RESOURCE_FORBIDDEN",
            "目标资源不属于当前工作空间。"
        );
    }
    return resource;
};

const assertActorOwner = (actor) => {
    if (actor.membership.role !== "OWNER") {
        fail(
            "WORKSPACE_OWNER_REQUIRED",
            "只有当前工作空间 Owner 可以执行该操作。"
        );
    }
};

const assertEligibleTransferTarget = async (repository, membership) => {
    if (!membership || membership.status !== "ACTIVE") {
        fail(
            "TRANSFER_TARGET_MEMBERSHIP_NOT_ACTIVE",
            "Owner 转移目标必须是 ACTIVE 成员。",
            409
        );
    }
    if (membership.role === "OWNER") {
        fail(
            "TRANSFER_TARGET_ALREADY_OWNER",
            "Owner 转移目标已经是 Owner。",
            409
        );
    }
    const account = await repository.getAccount(membership.account);
    const verification = await repository.getVerification(membership.account);
    if (!account || account.status !== "ACTIVE") {
        fail(
            "TRANSFER_TARGET_ACCOUNT_NOT_ACTIVE",
            "Owner 转移目标账号必须为 ACTIVE。",
            409
        );
    }
    if (!verification || verification.status !== "APPROVED") {
        fail(
            "TRANSFER_TARGET_VERIFICATION_NOT_APPROVED",
            "Owner 转移目标核验必须为 APPROVED。",
            409
        );
    }
    return { account, verification };
};

const assertNotLastOwner = async (repository, membership) => {
    if (membership.role !== "OWNER" || membership.status !== "ACTIVE") return;
    const activeOwners = await repository.listActiveOwners(membership.workspace);
    if (activeOwners.length <= 1) {
        fail(
            "LAST_ACTIVE_OWNER_PROTECTED",
            "新 Owner 生效前，最后一个 ACTIVE OWNER 不能退出或被停用。",
            409
        );
    }
};

const loadGuardedActor = async (repository, context) => {
    const workspaceId = requireId(
        context?.workspace?.id,
        "WORKSPACE_CONTEXT_REQUIRED",
        "缺少已认证的工作空间上下文。"
    );
    const accountId = requireId(
        context?.account?.id,
        "WORKSPACE_CONTEXT_REQUIRED",
        "缺少已认证的账号上下文。"
    );
    const membershipId = requireId(
        context?.membership?.id,
        "WORKSPACE_CONTEXT_REQUIRED",
        "缺少已认证的成员上下文。"
    );
    const schoolId = requireId(
        context?.legacy?.schoolId,
        "WORKSPACE_CONTEXT_REQUIRED",
        "缺少服务端解析的 Legacy School 上下文。"
    );

    const workspace = await repository.bumpWorkspaceLifecycleVersion(workspaceId);
    if (!workspace || workspace.status !== "ACTIVE") {
        fail("WORKSPACE_NOT_ACTIVE", "工作空间当前不可执行生命周期操作。");
    }

    const account = await repository.getAccount(accountId);
    const verification = await repository.getVerification(accountId);
    const membership = await repository.getMembership(membershipId);
    if (!account || account.status !== "ACTIVE") {
        fail("ACCOUNT_NOT_ACTIVE", "账号当前不可执行生命周期操作。");
    }
    if (!verification || verification.status !== "APPROVED") {
        fail(
            "VERIFICATION_NOT_APPROVED",
            "账号核验尚未通过，不能执行生命周期操作。"
        );
    }
    if (!membership
        || membership.status !== "ACTIVE"
        || idOf(membership.account) !== accountId
        || idOf(membership.workspace) !== workspaceId) {
        fail(
            "MEMBERSHIP_NOT_ACTIVE",
            "当前成员身份已失效或不属于该工作空间。"
        );
    }
    if (context?.membership?.role
        && membership.role !== context.membership.role) {
        fail(
            "MEMBERSHIP_ROLE_CONTEXT_CONFLICT",
            "成员角色与实时工作空间上下文冲突。"
        );
    }

    const mappings = await repository.listMappingsByWorkspace(workspaceId);
    if (!Array.isArray(mappings) || mappings.length !== 1) {
        fail(
            "LEGACY_SCHOOL_MAPPING_CONFLICT",
            "工作空间无法解析唯一 Legacy School。"
        );
    }
    const mapping = mappings[0];
    if (idOf(mapping.legacySchool) !== schoolId) {
        fail(
            "WORKSPACE_SCHOOL_CONTEXT_CONFLICT",
            "实时 Workspace 与 Legacy School 上下文冲突。"
        );
    }
    const reverseMappings = await repository.listMappingsBySchool(schoolId);
    if (!Array.isArray(reverseMappings)
        || reverseMappings.length !== 1
        || idOf(reverseMappings[0].workspace) !== workspaceId) {
        fail(
            "LEGACY_SCHOOL_MAPPING_CONFLICT",
            "Legacy School 反向映射冲突。"
        );
    }

    return {
        account,
        verification,
        membership,
        workspace,
        mapping,
    };
};

const auditDocument = ({
    actor,
    eventType,
    targetAccount = null,
    targetMembership = null,
    ownershipTransfer = null,
    reasonCode = "",
    fromStatus = "",
    toStatus = "",
}) => ({
    workspace: actor.workspace._id || actor.workspace.id,
    eventType,
    actorAccount: actor.account._id || actor.account.id,
    targetAccount,
    targetMembership,
    ownershipTransfer,
    reasonCode,
    fromStatus,
    toStatus,
    occurredAt: new Date(),
});

const cancelPendingOwnershipTransferForLifecycleChange = async (
    repository,
    {
        actor,
        affectedMembership,
        lifecycleAction,
    }
) => {
    const workspaceId = actor.workspace._id || actor.workspace.id;
    const pending = await repository.getPendingOwnershipTransfer(workspaceId);
    if (!pending) return null;

    const affectedMembershipId = idOf(affectedMembership);
    let relation = "";
    if (idOf(pending.fromMembership) === affectedMembershipId) {
        relation = "SOURCE";
    } else if (idOf(pending.toMembership) === affectedMembershipId) {
        relation = "TARGET";
    } else {
        return null;
    }

    const reasonCode = `${relation}_${lifecycleAction}`;
    const transfer = await repository.updateOwnershipTransfer(
        pending._id || pending.id,
        { status: "CANCELLED" }
    );
    await repository.createAuditEvent(auditDocument({
        actor,
        eventType: "OWNER_TRANSFER_CANCELLED",
        targetAccount: affectedMembership.account,
        targetMembership: affectedMembership._id || affectedMembership.id,
        ownershipTransfer: pending._id || pending.id,
        reasonCode,
        fromStatus: "PENDING_TARGET_CONFIRMATION",
        toStatus: "CANCELLED",
    }));
    return transfer;
};

const leaveWorkspaceWithRepository = (repository, {
    context,
    payload = {},
} = {}) => {
    assertNoTrustedContextFields(payload);
    return repository.transaction(async (transaction) => {
        const actor = await loadGuardedActor(transaction, context);
        await assertNotLastOwner(transaction, actor.membership);
        await cancelPendingOwnershipTransferForLifecycleChange(transaction, {
            actor,
            affectedMembership: actor.membership,
            lifecycleAction: "MEMBERSHIP_LEFT",
        });
        const membership = await transaction.updateMembership(
            actor.membership._id || actor.membership.id,
            { status: "REMOVED" }
        );
        await transaction.createAuditEvent(auditDocument({
            actor,
            eventType: "MEMBERSHIP_LEFT",
            targetAccount: actor.account._id || actor.account.id,
            targetMembership: actor.membership._id || actor.membership.id,
            fromStatus: "ACTIVE",
            toStatus: "REMOVED",
        }));
        return { membership };
    });
};

const changeMembershipStatusWithRepository = (repository, {
    context,
    membershipId,
    payload = {},
} = {}) => {
    assertNoTrustedContextFields(payload);
    const status = String(payload.status || "").trim();
    if (!OWNER_MANAGED_MEMBERSHIP_STATUSES.includes(status)) {
        fail(
            "MEMBERSHIP_STATUS_INVALID",
            "成员状态只允许变更为 SUSPENDED 或 REMOVED。",
            400
        );
    }
    const targetMembershipId = requireId(
        membershipId,
        "MEMBERSHIP_ID_REQUIRED",
        "缺少目标 Membership。"
    );
    return repository.transaction(async (transaction) => {
        const actor = await loadGuardedActor(transaction, context);
        assertActorOwner(actor);
        const target = assertWorkspaceResource(
            await transaction.getMembership(targetMembershipId),
            actor.workspace._id || actor.workspace.id
        );
        if (target.status !== "ACTIVE") {
            fail(
                "MEMBERSHIP_NOT_ACTIVE",
                "目标 Membership 已失效。",
                409
            );
        }
        await assertNotLastOwner(transaction, target);
        await cancelPendingOwnershipTransferForLifecycleChange(transaction, {
            actor,
            affectedMembership: target,
            lifecycleAction: `MEMBERSHIP_${status}`,
        });
        const membership = await transaction.updateMembership(
            targetMembershipId,
            { status }
        );
        await transaction.createAuditEvent(auditDocument({
            actor,
            eventType: status === "SUSPENDED"
                ? "MEMBERSHIP_SUSPENDED"
                : "MEMBERSHIP_REMOVED",
            targetAccount: target.account,
            targetMembership: target._id || target.id,
            fromStatus: "ACTIVE",
            toStatus: status,
        }));
        return { membership };
    });
};

const updateAccountLifecycleWithRepository = (repository, {
    context,
    payload = {},
} = {}) => {
    assertNoTrustedContextFields(payload);
    const status = String(payload.status || "").trim();
    if (!ACCOUNT_EXIT_STATUSES.includes(status)) {
        fail(
            "ACCOUNT_LIFECYCLE_STATUS_INVALID",
            "账号只允许进入 SUSPENDED、DEACTIVATED 或 DELETED。",
            400
        );
    }
    return repository.transaction(async (transaction) => {
        const actor = await loadGuardedActor(transaction, context);
        await assertNotLastOwner(transaction, actor.membership);
        await cancelPendingOwnershipTransferForLifecycleChange(transaction, {
            actor,
            affectedMembership: actor.membership,
            lifecycleAction: `ACCOUNT_${status}`,
        });
        const membershipStatus = status === "DELETED" ? "REMOVED" : "SUSPENDED";
        const membership = await transaction.updateMembership(
            actor.membership._id || actor.membership.id,
            { status: membershipStatus }
        );
        const account = await transaction.updateAccount(
            actor.account._id || actor.account.id,
            { status }
        );
        await transaction.createAuditEvent(auditDocument({
            actor,
            eventType: `ACCOUNT_${status}`,
            targetAccount: actor.account._id || actor.account.id,
            targetMembership: actor.membership._id || actor.membership.id,
            fromStatus: "ACTIVE",
            toStatus: status,
        }));
        return { account, membership };
    });
};

const initiateOwnershipTransferWithRepository = async (repository, {
    context,
    payload = {},
} = {}) => {
    assertNoTrustedContextFields(payload);
    const targetMembershipId = requireId(
        payload.targetMembershipId,
        "TRANSFER_TARGET_MEMBERSHIP_REQUIRED",
        "缺少 Owner 转移目标 Membership。"
    );
    try {
        return await repository.transaction(async (transaction) => {
            const actor = await loadGuardedActor(transaction, context);
            assertActorOwner(actor);
            if (idOf(actor.membership) === targetMembershipId) {
                fail(
                    "TRANSFER_TARGET_MUST_DIFFER",
                    "Owner 转移目标不能是当前 Owner。",
                    400
                );
            }
            const target = assertWorkspaceResource(
                await transaction.getMembership(targetMembershipId),
                actor.workspace._id || actor.workspace.id
            );
            const { account: targetAccount } = await assertEligibleTransferTarget(
                transaction,
                target
            );
            const pending = await transaction.getPendingOwnershipTransfer(
                actor.workspace._id || actor.workspace.id
            );
            if (pending) {
                fail(
                    "OWNERSHIP_TRANSFER_ALREADY_PENDING",
                    "当前工作空间已有待目标确认的 Owner 转移。",
                    409
                );
            }
            const transfer = await transaction.createOwnershipTransfer({
                workspace: actor.workspace._id || actor.workspace.id,
                fromMembership: actor.membership._id || actor.membership.id,
                toMembership: target._id || target.id,
                initiatedByAccount: actor.account._id || actor.account.id,
                status: "PENDING_TARGET_CONFIRMATION",
            });
            await transaction.createAuditEvent(auditDocument({
                actor,
                eventType: "OWNER_TRANSFER_INITIATED",
                targetAccount: targetAccount._id || targetAccount.id,
                targetMembership: target._id || target.id,
                ownershipTransfer: transfer._id || transfer.id,
                fromStatus: "OWNER",
                toStatus: "PENDING_TARGET_CONFIRMATION",
            }));
            return { transfer };
        });
    } catch (error) {
        if (error?.code === 11000) {
            fail(
                "OWNERSHIP_TRANSFER_ALREADY_PENDING",
                "当前工作空间已有待目标确认的 Owner 转移。",
                409
            );
        }
        throw error;
    }
};

const confirmOwnershipTransferWithRepository = (repository, {
    context,
    transferId,
    payload = {},
} = {}) => {
    assertNoTrustedContextFields(payload);
    const normalizedTransferId = requireId(
        transferId,
        "OWNERSHIP_TRANSFER_ID_REQUIRED",
        "缺少 Owner 转移记录。"
    );
    return repository.transaction(async (transaction) => {
        const actor = await loadGuardedActor(transaction, context);
        const transfer = assertWorkspaceResource(
            await transaction.getOwnershipTransfer(normalizedTransferId),
            actor.workspace._id || actor.workspace.id
        );
        if (transfer.status !== "PENDING_TARGET_CONFIRMATION") {
            fail(
                "OWNERSHIP_TRANSFER_NOT_PENDING",
                "Owner 转移已不处于待确认状态。",
                409
            );
        }
        if (idOf(transfer.toMembership) !== idOf(actor.membership)
            || idOf(actor.membership.account) !== idOf(actor.account)) {
            fail(
                "TRANSFER_TARGET_CONFIRMATION_REQUIRED",
                "Owner 转移必须由目标成员本人确认。"
            );
        }
        const source = assertWorkspaceResource(
            await transaction.getMembership(transfer.fromMembership),
            actor.workspace._id || actor.workspace.id
        );
        if (source.status !== "ACTIVE" || source.role !== "OWNER") {
            fail(
                "TRANSFER_SOURCE_OWNER_NOT_ACTIVE",
                "原 Owner 已失效，不能完成转移。",
                409
            );
        }
        const { account: targetAccount } = await assertEligibleTransferTarget(
            transaction,
            actor.membership
        );
        const targetMembership = await transaction.updateMembership(
            actor.membership._id || actor.membership.id,
            { role: "OWNER" }
        );
        const sourceMembership = await transaction.updateMembership(
            source._id || source.id,
            { role: "TEACHER" }
        );
        const completedTransfer = await transaction.updateOwnershipTransfer(
            transfer._id || transfer.id,
            {
                status: "COMPLETED",
                confirmedByAccount: actor.account._id || actor.account.id,
                confirmedAt: new Date(),
            }
        );
        await transaction.createAuditEvent(auditDocument({
            actor,
            eventType: "OWNER_TRANSFER_CONFIRMED",
            targetAccount: targetAccount._id || targetAccount.id,
            targetMembership: actor.membership._id || actor.membership.id,
            ownershipTransfer: transfer._id || transfer.id,
            fromStatus: "PENDING_TARGET_CONFIRMATION",
            toStatus: "COMPLETED",
        }));
        return {
            transfer: completedTransfer,
            sourceMembership,
            targetMembership,
        };
    });
};

const leanQuery = (query, session) => {
    const scoped = session ? query.session(session) : query;
    return scoped.lean();
};

const createMongooseLifecycleRepository = (session = null) => ({
    transaction: async (work) => {
        const transactionSession = await mongoose.startSession();
        try {
            let result;
            await transactionSession.withTransaction(async () => {
                result = await work(
                    createMongooseLifecycleRepository(transactionSession)
                );
            });
            return result;
        } finally {
            await transactionSession.endSession();
        }
    },
    bumpWorkspaceLifecycleVersion: (workspaceId) => leanQuery(
        Workspace.findOneAndUpdate(
            { _id: workspaceId, status: "ACTIVE" },
            { $inc: { lifecycleVersion: 1 } },
            { new: true, runValidators: true }
        ),
        session
    ),
    getAccount: (accountId) => leanQuery(Account.findById(accountId), session),
    getVerification: (accountId) => leanQuery(
        AccountVerification.findOne({ account: accountId }),
        session
    ),
    getMembership: (membershipId) => leanQuery(
        WorkspaceMembership.findById(membershipId),
        session
    ),
    listActiveOwners: (workspaceId) => leanQuery(
        WorkspaceMembership.find({
            workspace: workspaceId,
            role: "OWNER",
            status: "ACTIVE",
        }).limit(2),
        session
    ),
    listMappingsByWorkspace: (workspaceId) => leanQuery(
        WorkspaceLegacySchoolMapping.find({ workspace: workspaceId }).limit(2),
        session
    ),
    listMappingsBySchool: (schoolId) => leanQuery(
        WorkspaceLegacySchoolMapping.find({ legacySchool: schoolId }).limit(2),
        session
    ),
    getPendingOwnershipTransfer: (workspaceId) => leanQuery(
        WorkspaceOwnershipTransfer.findOne({
            workspace: workspaceId,
            status: "PENDING_TARGET_CONFIRMATION",
        }),
        session
    ),
    getOwnershipTransfer: (transferId) => leanQuery(
        WorkspaceOwnershipTransfer.findById(transferId),
        session
    ),
    updateMembership: (membershipId, update) => leanQuery(
        WorkspaceMembership.findByIdAndUpdate(
            membershipId,
            { $set: update },
            { new: true, runValidators: true }
        ),
        session
    ),
    updateAccount: (accountId, update) => leanQuery(
        Account.findByIdAndUpdate(
            accountId,
            { $set: update },
            { new: true, runValidators: true }
        ),
        session
    ),
    createOwnershipTransfer: async (document) => (
        await WorkspaceOwnershipTransfer.create([document], { session })
    )[0].toObject(),
    updateOwnershipTransfer: (transferId, update) => leanQuery(
        WorkspaceOwnershipTransfer.findByIdAndUpdate(
            transferId,
            { $set: update },
            { new: true, runValidators: true }
        ),
        session
    ),
    createAuditEvent: async (document) => (
        await WorkspaceLifecycleAuditEvent.create([document], { session })
    )[0].toObject(),
});

const createDefaultOperation = (operation) => (input) => operation(
    createMongooseLifecycleRepository(),
    input
);

module.exports = {
    ACCOUNT_EXIT_STATUSES,
    OWNER_MANAGED_MEMBERSHIP_STATUSES,
    WorkspaceLifecycleError,
    assertNotLastOwner,
    assertWorkspaceResource,
    cancelPendingOwnershipTransferForLifecycleChange,
    changeMembershipStatus: createDefaultOperation(
        changeMembershipStatusWithRepository
    ),
    changeMembershipStatusWithRepository,
    confirmOwnershipTransfer: createDefaultOperation(
        confirmOwnershipTransferWithRepository
    ),
    confirmOwnershipTransferWithRepository,
    createMongooseLifecycleRepository,
    initiateOwnershipTransfer: createDefaultOperation(
        initiateOwnershipTransferWithRepository
    ),
    initiateOwnershipTransferWithRepository,
    leaveWorkspace: createDefaultOperation(leaveWorkspaceWithRepository),
    leaveWorkspaceWithRepository,
    loadGuardedActor,
    updateAccountLifecycle: createDefaultOperation(
        updateAccountLifecycleWithRepository
    ),
    updateAccountLifecycleWithRepository,
};
