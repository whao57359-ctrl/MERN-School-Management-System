const crypto = require("crypto");
const mongoose = require("mongoose");
const {
    assertNoTrustedContextFields,
    bootstrapWorkspaceWithRepository,
    createMongooseRepository: createWorkspaceContextRepository,
    idOf,
    resolveWorkspaceContextWithRepository,
} = require("./workspaceContextService.js");
const {
    CLASSROOM_FACT_CONTRACT_VERSION,
    CLASSROOM_FACT_SCOPES,
    normalizeStoredClassroomFactContract,
} = require("./classroomFactContractService.js");
const {
    EXTERNAL_OUTPUT_DISABLED_CODE,
    EXTERNAL_OUTPUT_POLICY,
} = require("../security/externalOutputPolicy.js");
const {
    createMongooseRepository: createExternalOutputRepository,
    rejectExternalOutputWithRepository,
} = require("./aiExternalOutputTechnicalPreparationService.js");

const OWNER_FLOWS = Object.freeze({
    INDEPENDENT_TEACHER: "INDEPENDENT_TEACHER_OWNER",
    ORGANIZATION: "ORGANIZATION_OWNER",
});
const WEEKDAYS = new Set(["周一", "周二", "周三", "周四", "周五", "周六", "周日"]);
const DANCE_STYLES = new Set(["拉丁舞", "芭蕾", "街舞", "中国舞", "爵士舞", "其他"]);
const CLASS_LEVELS = new Set(["初级", "中级", "高级"]);
const INVITATION_KINDS = Object.freeze({
    TEACHER: "TEACHER_INVITATION",
    ORGANIZATION_OWNER_SETUP: "ORGANIZATION_OWNER_SETUP",
    INDEPENDENT_TEACHER_OWNER_SETUP: "INDEPENDENT_TEACHER_OWNER_SETUP",
});
const OWNER_SETUP_KINDS = Object.freeze({
    [INVITATION_KINDS.ORGANIZATION_OWNER_SETUP]: "ORGANIZATION",
    [INVITATION_KINDS.INDEPENDENT_TEACHER_OWNER_SETUP]: "INDEPENDENT_TEACHER",
});
const OWNER_SETUP_REFERENCE = /^ONB_(?:ORG|IND)_[A-Z0-9_-]{16,96}$/;
const INVITATION_REFERENCE = /^ONB_INV_[A-Z0-9_-]{16,96}$/;
const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

class FirstUseOnboardingError extends Error {
    constructor(code, message, statusCode = 403) {
        super(message);
        this.code = code;
        this.statusCode = statusCode;
    }
}

const fail = (code, message, statusCode = 403) => {
    throw new FirstUseOnboardingError(code, message, statusCode);
};
const sameId = (left, right) => idOf(left) === idOf(right);
const text = (value) => typeof value === "string" ? value.trim() : "";
const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value || {}, key);
const opaqueReference = (prefix) => `${prefix}_${crypto.randomBytes(18).toString("hex").toUpperCase()}`;

const assertOperationalContext = (context = {}) => {
    if (context?.account?.status !== "ACTIVE") fail("FIRST_USE_ACCOUNT_NOT_ACTIVE", "账号当前不可进入首次使用流程。");
    if (context?.verification?.status !== "APPROVED") fail("FIRST_USE_VERIFICATION_NOT_APPROVED", "账号核验尚未通过。");
    if (context?.membership?.status !== "ACTIVE") fail("FIRST_USE_MEMBERSHIP_NOT_ACTIVE", "当前成员身份已失效。");
    if (context?.workspace?.status !== "ACTIVE") fail("FIRST_USE_WORKSPACE_NOT_ACTIVE", "当前工作空间不可用。");
    const actor = {
        accountId: idOf(context?.account?.id),
        membershipId: idOf(context?.membership?.id),
        workspaceId: idOf(context?.workspace?.id),
        schoolId: idOf(context?.legacy?.schoolId),
        teacherId: idOf(context?.legacy?.teacherId),
        membershipRole: text(context?.membership?.role),
        workspaceType: text(context?.workspace?.type),
    };
    if (!actor.accountId || !actor.membershipId || !actor.workspaceId || !actor.schoolId || !actor.teacherId) {
        fail("FIRST_USE_WORKSPACE_CONTEXT_REQUIRED", "缺少经服务端解析的首次使用身份上下文。", 401);
    }
    if (!["OWNER", "TEACHER"].includes(actor.membershipRole)
        || !Object.prototype.hasOwnProperty.call(OWNER_FLOWS, actor.workspaceType)) {
        fail("FIRST_USE_WORKSPACE_CONTEXT_INVALID", "工作空间成员或类型状态无效。", 409);
    }
    return actor;
};

const assertOwner = (actor) => {
    if (actor.membershipRole !== "OWNER") {
        fail("FIRST_USE_OWNER_REQUIRED", "只有当前工作空间 Owner 可以创建班级或邀请老师。");
    }
};

const assertOwnerTransferNotPending = async (repository, actor) => {
    if (typeof repository?.hasPendingOwnershipTransfer !== "function") {
        fail("FIRST_USE_LIFECYCLE_REPOSITORY_REQUIRED", "首次使用缺少 Owner 生命周期查询能力。", 503);
    }
    if (await repository.hasPendingOwnershipTransfer(actor.workspaceId)) {
        fail("FIRST_USE_OWNER_TRANSFER_PENDING", "工作空间 Owner 转移尚未完成，首次使用流程保持关闭。", 409);
    }
};

const assertPayload = (payload = {}, allowed = []) => {
    try {
        assertNoTrustedContextFields(payload);
    } catch (error) {
        fail("FIRST_USE_TRUSTED_CONTEXT_FIELD_FORBIDDEN", error.message || "客户端可信字段无效。", error.statusCode || 400);
    }
    const unsafe = [
        "owner", "ownerId", "teacher", "teacherId", "student", "studentId", "studentName",
        "guardian", "guardianName", "phone", "email", "address", "provider", "apiKey", "token",
        "prompt", "draft", "confirmedDraft", "classroomFactContract", "directUseApproved",
    ].find((key) => hasOwn(payload, key));
    if (unsafe) fail("FIRST_USE_UNSAFE_FIELD_FORBIDDEN", "首次使用入口不接收身份、学生、隐私、草稿或输出控制字段。", 400);
    const unexpected = Object.keys(payload || {}).find((key) => !allowed.includes(key));
    if (unexpected) fail("FIRST_USE_PAYLOAD_FIELD_FORBIDDEN", "首次使用请求包含不受支持的字段。", 400);
    return payload;
};

const normalizeInvitationPayload = (payload = {}) => {
    assertPayload(payload, ["targetAccountId"]);
    const targetAccountId = idOf(payload.targetAccountId);
    if (!targetAccountId) fail("FIRST_USE_INVITATION_TARGET_REQUIRED", "邀请必须关联受控账号标识。", 400);
    return { targetAccountId };
};

const normalizeInvitationAcceptance = (payload = {}) => {
    assertPayload(payload, ["inviteReference"]);
    const inviteReference = text(payload.inviteReference);
    if (!INVITATION_REFERENCE.test(inviteReference)) {
        fail("FIRST_USE_INVITATION_REFERENCE_INVALID", "邀请引用格式无效。", 400);
    }
    return { inviteReference };
};

const normalizeClassPayload = (payload = {}) => {
    assertPayload(payload, ["className", "danceStyle", "level", "dayOfWeek", "startTime", "endTime", "inviteReference"]);
    const className = text(payload.className);
    const danceStyle = text(payload.danceStyle);
    const level = text(payload.level);
    const dayOfWeek = text(payload.dayOfWeek);
    const startTime = text(payload.startTime);
    const endTime = text(payload.endTime);
    const inviteReference = text(payload.inviteReference);
    if (!className || className.length > 80) fail("FIRST_USE_CLASS_NAME_INVALID", "班级名称不能为空且不得超过 80 个字符。", 400);
    if (!DANCE_STYLES.has(danceStyle) || !CLASS_LEVELS.has(level)) fail("FIRST_USE_CLASS_METADATA_INVALID", "班级舞种或级别无效。", 400);
    if (!WEEKDAYS.has(dayOfWeek) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime)
        || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(endTime) || startTime >= endTime) {
        fail("FIRST_USE_CLASS_SCHEDULE_INVALID", "固定课次信息无效。", 400);
    }
    if (inviteReference && !INVITATION_REFERENCE.test(inviteReference)) {
        fail("FIRST_USE_INVITATION_REFERENCE_INVALID", "邀请引用格式无效。", 400);
    }
    return { className, danceStyle, level, dayOfWeek, startTime, endTime, inviteReference };
};

const normalizeBootstrapPayload = (payload = {}) => {
    assertPayload(payload, ["name", "organizationOwnerSetupReference"]);
    const name = text(payload.name);
    const organizationOwnerSetupReference = text(payload.organizationOwnerSetupReference);
    if (!name || name.length > 80) fail("FIRST_USE_WORKSPACE_NAME_INVALID", "工作空间名称不能为空且不得超过 80 个字符。", 400);
    if (!OWNER_SETUP_REFERENCE.test(organizationOwnerSetupReference)) {
        fail("FIRST_USE_OWNER_SETUP_REFERENCE_INVALID", "首次使用必须使用服务端签发的 Owner 设置引用。", 400);
    }
    return { name, ownerSetupReference: organizationOwnerSetupReference };
};

const assertCurrentWorkspaceContext = async (repository, actor) => {
    try {
        const current = await resolveWorkspaceContextWithRepository(repository, {
            accountId: actor.accountId,
            expectedMembershipId: actor.membershipId,
            expectedWorkspaceId: actor.workspaceId,
            expectedMembershipRole: actor.membershipRole,
            expectedTeacherId: actor.teacherId,
            expectedSchoolId: actor.schoolId,
        });
        return assertOperationalContext(current);
    } catch (error) {
        if (error instanceof FirstUseOnboardingError) throw error;
        fail("FIRST_USE_WORKSPACE_CONTEXT_STALE", "当前工作空间、校区映射或老师归属已变化，首次使用流程已关闭。", error?.statusCode || 409);
    }
};

const assertInvitationWorkspaceMapping = async (repository, invitation, workspace = null) => {
    const currentWorkspace = workspace || await repository.getWorkspace(idOf(invitation?.workspace));
    if (!currentWorkspace || currentWorkspace.status !== "ACTIVE") {
        fail("FIRST_USE_INVITATION_WORKSPACE_NOT_ACTIVE", "邀请所属工作空间当前不可用。", 409);
    }
    const mappings = await repository.listMappingsByWorkspace(idOf(currentWorkspace));
    const mapping = Array.isArray(mappings) && mappings.length === 1 ? mappings[0] : null;
    if (!mapping || !sameId(mapping.legacySchool, invitation?.legacySchool)) {
        fail("FIRST_USE_INVITATION_MAPPING_INVALID", "邀请工作空间与校区映射不再唯一或已变化。", 409);
    }
    const reverseMappings = await repository.listMappingsBySchool(idOf(mapping.legacySchool));
    if (!Array.isArray(reverseMappings) || reverseMappings.length !== 1 || !sameId(reverseMappings[0].workspace, currentWorkspace)) {
        fail("FIRST_USE_INVITATION_MAPPING_INVALID", "邀请校区映射存在冲突，已拒绝加入。", 409);
    }
    return currentWorkspace;
};

const assertAccountEligible = async (repository, accountId, schoolId) => {
    const account = await repository.getAccount(accountId);
    const verification = await repository.getVerification(accountId);
    if (!account || account.status !== "ACTIVE") fail("FIRST_USE_INVITEE_ACCOUNT_NOT_ACTIVE", "被邀请账号当前不可用。");
    if (!verification || verification.status !== "APPROVED") fail("FIRST_USE_INVITEE_VERIFICATION_NOT_APPROVED", "被邀请账号尚未通过核验。");
    const teacher = await repository.getTeacher(idOf(account.legacyTeacher));
    if (!teacher || !sameId(teacher.school, schoolId)) {
        fail("FIRST_USE_INVITEE_TEACHER_MAPPING_INVALID", "被邀请账号未安全映射到当前校区老师身份。", 409);
    }
    return { account, verification, teacher };
};

const viewInvitation = (invitation) => ({
    inviteReference: text(invitation?.inviteReference),
    status: text(invitation?.status),
    expiresAt: invitation?.expiresAt || null,
    lifecycleVersion: Number(invitation?.lifecycleVersion || 0),
});

const viewState = (state, actor) => ({
    membershipRole: actor.membershipRole,
    workspaceType: actor.workspaceType,
    status: state?.status || "WAITING_CLASS_ASSIGNMENT",
    firstClassId: idOf(state?.firstClass) || null,
    firstClassLessonRecordId: idOf(state?.firstClassLessonRecord) || null,
    confirmedTraceId: idOf(state?.confirmedTrace) || null,
    canAssignAcceptedTeacher: actor.membershipRole === "OWNER"
        && state?.status === "WAITING_FIRST_CLASSROOM_FACT"
        && sameId(state?.assignedMembership, actor.membershipId)
        && !idOf(state?.firstClassLessonRecord)
        && !idOf(state?.confirmedTrace),
    directUseApproved: false,
    externalOutputPolicy: EXTERNAL_OUTPUT_POLICY,
    terminal: false,
});

const runAtomically = async (repository, work) => {
    if (typeof repository?.transaction !== "function") {
        fail("FIRST_USE_TRANSACTION_REQUIRED", "首次使用关键步骤必须使用原子事务。", 503);
    }
    try {
        return await repository.transaction(async (transactionRepository) => work(transactionRepository || repository));
    } catch (error) {
        if (error instanceof FirstUseOnboardingError) throw error;
        if (error?.code === 11000) {
            fail("FIRST_USE_CONFLICT", "首次使用状态已被其他操作更新，请刷新后重试。", 409);
        }
        throw error;
    }
};

const cleanupStaleInvitationsForAccount = async (repository, accountId, now = new Date()) => {
    if (typeof repository?.listStaleInvitationsForAccount !== "function"
        || typeof repository?.terminalizeInvitationMembership !== "function") {
        fail("FIRST_USE_INVITATION_REPOSITORY_REQUIRED", "首次使用缺少邀请生命周期清理能力。", 503);
    }
    const stale = await repository.listStaleInvitationsForAccount(accountId, now);
    for (const invitation of stale || []) {
        const terminal = await repository.terminalizeInvitationMembership({ invitation, accountId, now });
        if (!terminal) {
            const current = await repository.getInvitationByReference(text(invitation?.inviteReference));
            const membership = await repository.getMembership(idOf(invitation?.membership));
            if (!current || !membership
                || !["EXPIRED", "REVOKED"].includes(text(current.status))
                || !["REMOVED", "TRANSFERRED"].includes(text(membership.status))) {
                fail("FIRST_USE_INVITATION_CONFLICT", "邀请终止状态发生冲突，请重新登录。", 409);
            }
        }
    }
};

const bootstrapFirstUseWorkspaceWithRepository = async (repository, { accountId, payload } = {}) => {
    const normalizedAccountId = idOf(accountId);
    const input = normalizeBootstrapPayload(payload);
    return runAtomically(repository, async (transaction) => {
        if (typeof transaction?.listMembershipsByAccount !== "function"
            || typeof transaction?.getAnyOpenInvitationForAccount !== "function"
            || typeof transaction?.getOwnerSetup !== "function"
            || typeof transaction?.listPendingOwnerSetupsForAccount !== "function"
            || typeof transaction?.consumeOwnerSetup !== "function"
            || typeof transaction?.listStaleInvitationsForAccount !== "function"
            || typeof transaction?.terminalizeInvitationMembership !== "function") {
            fail("FIRST_USE_BOOTSTRAP_REPOSITORY_REQUIRED", "首次使用缺少服务端资格查询能力。", 503);
        }
        await cleanupStaleInvitationsForAccount(transaction, normalizedAccountId);
        const account = await transaction.getAccount(normalizedAccountId);
        const verification = await transaction.getVerification(normalizedAccountId);
        if (!account || account.status !== "ACTIVE") fail("FIRST_USE_ACCOUNT_NOT_ACTIVE", "账号当前不可进入首次使用流程。");
        if (!verification || verification.status !== "APPROVED") fail("FIRST_USE_VERIFICATION_NOT_APPROVED", "账号核验尚未通过。");
        if (await transaction.getAnyOpenInvitationForAccount(normalizedAccountId)) {
            fail("FIRST_USE_INVITATION_JOIN_REQUIRED", "已有待接受邀请的老师必须先加入既有工作空间。", 409);
        }
        const memberships = await transaction.listMembershipsByAccount(normalizedAccountId);
        if (memberships.some((membership) => !["REMOVED", "TRANSFERRED"].includes(text(membership?.status)))) {
            fail("FIRST_USE_BOOTSTRAP_MEMBERSHIP_EXISTS", "已有或待处理的成员身份不能创建首个工作空间。", 409);
        }
        const now = new Date();
        const setup = await transaction.getOwnerSetup(input.ownerSetupReference);
        const workspaceType = OWNER_SETUP_KINDS[setup?.kind];
        if (!workspaceType || setup?.status !== "ISSUED" || setup?.issuedBy !== "SERVER_CONTROLLED"
            || setup?.role !== "OWNER" || !sameId(setup?.targetAccount, normalizedAccountId)
            || !setup.expiresAt || new Date(setup.expiresAt).getTime() <= now.getTime()) {
            fail("FIRST_USE_OWNER_SETUP_INVALID", "Owner 设置资格不存在、已失效、已撤销或不属于当前账号。", 403);
        }
        const pendingSetups = await transaction.listPendingOwnerSetupsForAccount(normalizedAccountId);
        if (!Array.isArray(pendingSetups) || pendingSetups.length !== 1 || !sameId(pendingSetups[0], setup)) {
            fail("FIRST_USE_OWNER_SETUP_CONFLICT", "账号存在冲突的 Owner 设置资格，首次使用保持关闭。", 409);
        }
        const consumed = await transaction.consumeOwnerSetup({
            setupId: idOf(setup),
            accountId: normalizedAccountId,
            kind: setup.kind,
            lifecycleVersion: setup.lifecycleVersion || 0,
            consumedAt: now,
        });
        if (!consumed) fail("FIRST_USE_OWNER_SETUP_CONFLICT", "Owner 设置资格已被使用或状态已变化。", 409);
        return bootstrapWorkspaceWithRepository(transaction, {
            accountId: normalizedAccountId,
            payload: { name: input.name, type: workspaceType },
        });
    });
};

const createFirstUseInvitationWithRepository = async (repository, { context, payload } = {}) => {
    const actor = assertOperationalContext(context);
    assertOwner(actor);
    const input = normalizeInvitationPayload(payload);
    if (input.targetAccountId === actor.accountId) {
        fail("FIRST_USE_INVITATION_SELF_FORBIDDEN", "Owner 不能向自己创建首次使用邀请。", 400);
    }
    try {
        return await runAtomically(repository, async (transaction) => {
            const currentActor = await assertCurrentWorkspaceContext(transaction, actor);
            assertOwner(currentActor);
            await assertOwnerTransferNotPending(transaction, currentActor);
            await cleanupStaleInvitationsForAccount(transaction, input.targetAccountId);
            const target = await assertAccountEligible(transaction, input.targetAccountId, currentActor.schoolId);
            const existing = await transaction.getOpenInvitation(currentActor.workspaceId, input.targetAccountId);
            if (existing) return viewInvitation(existing);
            const existingMembership = await transaction.getMembershipForAccountWorkspace(input.targetAccountId, currentActor.workspaceId);
            if (existingMembership && !["REMOVED", "TRANSFERRED"].includes(text(existingMembership.status))) {
                fail("FIRST_USE_INVITEE_MEMBERSHIP_EXISTS", "被邀请账号已有或待处理的工作空间成员身份。", 409);
            }
            const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);
            const membership = existingMembership
                ? await transaction.reinviteMembership({ membershipId: idOf(existingMembership), accountId: input.targetAccountId, workspaceId: currentActor.workspaceId })
                : await transaction.createMembership({
                    account: input.targetAccountId,
                    workspace: currentActor.workspaceId,
                    role: "TEACHER",
                    status: "INVITED",
                });
            if (!membership) fail("FIRST_USE_INVITATION_CONFLICT", "邀请成员状态已变化，请刷新后重试。", 409);
            const invitation = await transaction.createInvitation({
                workspace: currentActor.workspaceId,
                legacySchool: currentActor.schoolId,
                targetAccount: input.targetAccountId,
                membership: idOf(membership),
                inviteReference: opaqueReference("ONB_INV"),
                kind: INVITATION_KINDS.TEACHER,
                role: "TEACHER",
                status: "INVITED",
                createdByAccount: currentActor.accountId,
                issuedBy: "WORKSPACE_OWNER",
                expiresAt,
            });
            await transaction.createAuditEvent({
                workspace: currentActor.workspaceId,
                legacySchool: currentActor.schoolId,
                actorAccount: currentActor.accountId,
                actorMembership: currentActor.membershipId,
                eventType: "TEACHER_INVITED",
                controlledReference: text(invitation.inviteReference),
                reasonCode: "INVITED",
                occurredAt: new Date(),
            });
            return viewInvitation(invitation);
        });
    } catch (error) {
        if (error?.code !== 11000) throw error;
        const existing = await repository.getOpenInvitation(actor.workspaceId, input.targetAccountId);
        if (existing) return viewInvitation(existing);
        fail("FIRST_USE_CONFLICT", "首次使用邀请状态冲突，请刷新后重试。", 409);
    }
};

const normalizeInvitationReference = (inviteReference) => {
    const normalized = text(inviteReference);
    if (!INVITATION_REFERENCE.test(normalized)) {
        fail("FIRST_USE_INVITATION_REFERENCE_INVALID", "邀请引用格式无效。", 400);
    }
    return normalized;
};

const listFirstUseInvitationsWithRepository = async (repository, { context } = {}) => {
    const actor = assertOperationalContext(context);
    assertOwner(actor);
    return runAtomically(repository, async (transaction) => {
        const currentActor = await assertCurrentWorkspaceContext(transaction, actor);
        assertOwner(currentActor);
        await assertOwnerTransferNotPending(transaction, currentActor);
        if (typeof transaction?.listInvitationsByWorkspace !== "function") {
            fail("FIRST_USE_INVITATION_REPOSITORY_REQUIRED", "首次使用缺少邀请列表查询能力。", 503);
        }
        const now = new Date();
        const invitations = await transaction.listInvitationsByWorkspace(currentActor.workspaceId);
        for (const invitation of invitations || []) {
            if (invitation.kind !== INVITATION_KINDS.TEACHER
                || !sameId(invitation.workspace, currentActor.workspaceId)
                || !sameId(invitation.legacySchool, currentActor.schoolId)) {
                fail("FIRST_USE_INVITATION_MAPPING_INVALID", "邀请列表包含不属于当前工作空间的记录。", 409);
            }
            if (invitation.status === "INVITED"
                && invitation.expiresAt
                && new Date(invitation.expiresAt).getTime() <= now.getTime()) {
                await cleanupStaleInvitationsForAccount(transaction, idOf(invitation.targetAccount), now);
            }
        }
        const current = await transaction.listInvitationsByWorkspace(currentActor.workspaceId);
        return (current || []).map(viewInvitation);
    });
};

const revokeFirstUseInvitationWithRepository = async (repository, { context, inviteReference } = {}) => {
    const actor = assertOperationalContext(context);
    assertOwner(actor);
    const reference = normalizeInvitationReference(inviteReference);
    return runAtomically(repository, async (transaction) => {
        const currentActor = await assertCurrentWorkspaceContext(transaction, actor);
        assertOwner(currentActor);
        await assertOwnerTransferNotPending(transaction, currentActor);
        if (typeof transaction?.revokeInvitationMembership !== "function") {
            fail("FIRST_USE_INVITATION_REPOSITORY_REQUIRED", "首次使用缺少邀请终止能力。", 503);
        }
        const invitation = await transaction.getInvitationByReference(reference);
        if (!invitation || invitation.kind !== INVITATION_KINDS.TEACHER
            || invitation.role !== "TEACHER"
            || invitation.status !== "INVITED"
            || !sameId(invitation.workspace, currentActor.workspaceId)
            || !sameId(invitation.legacySchool, currentActor.schoolId)) {
            fail("FIRST_USE_INVITATION_NOT_REVOCABLE", "邀请不存在、已终止或不属于当前工作空间。", 409);
        }
        const now = new Date();
        const revoked = await transaction.revokeInvitationMembership({
            invitation,
            accountId: idOf(invitation.targetAccount),
            workspaceId: currentActor.workspaceId,
            lifecycleVersion: invitation.lifecycleVersion || 0,
            now,
        });
        if (!revoked?.invitation || !revoked?.membership) {
            fail("FIRST_USE_INVITATION_CONFLICT", "邀请状态已变化，请刷新后重试。", 409);
        }
        await transaction.createAuditEvent({
            workspace: currentActor.workspaceId,
            legacySchool: currentActor.schoolId,
            actorAccount: currentActor.accountId,
            actorMembership: currentActor.membershipId,
            eventType: "TEACHER_INVITATION_REVOKED",
            controlledReference: reference,
            reasonCode: "OWNER_REVOKED",
            occurredAt: now,
        });
        return viewInvitation(revoked.invitation);
    });
};

const reissueFirstUseInvitationWithRepository = async (repository, { context, inviteReference } = {}) => {
    const actor = assertOperationalContext(context);
    assertOwner(actor);
    const reference = normalizeInvitationReference(inviteReference);
    return runAtomically(repository, async (transaction) => {
        const currentActor = await assertCurrentWorkspaceContext(transaction, actor);
        assertOwner(currentActor);
        await assertOwnerTransferNotPending(transaction, currentActor);
        let previous = await transaction.getInvitationByReference(reference);
        if (!previous || previous.kind !== INVITATION_KINDS.TEACHER
            || previous.role !== "TEACHER"
            || !sameId(previous.workspace, currentActor.workspaceId)
            || !sameId(previous.legacySchool, currentActor.schoolId)) {
            fail("FIRST_USE_INVITATION_NOT_REISSUABLE", "邀请不存在或不属于当前工作空间。", 409);
        }
        await cleanupStaleInvitationsForAccount(transaction, idOf(previous.targetAccount));
        previous = await transaction.getInvitationByReference(reference);
        if (!["REVOKED", "EXPIRED"].includes(text(previous?.status))) {
            fail("FIRST_USE_INVITATION_NOT_REISSUABLE", "只有已终止或已过期的邀请可以重新签发。", 409);
        }
        const targetAccountId = idOf(previous.targetAccount);
        await assertAccountEligible(transaction, targetAccountId, currentActor.schoolId);
        if (await transaction.getOpenInvitation(currentActor.workspaceId, targetAccountId)) {
            fail("FIRST_USE_INVITATION_CONFLICT", "该账号已有新的有效邀请。", 409);
        }
        const membership = await transaction.getMembership(idOf(previous.membership));
        if (!membership || membership.status !== "REMOVED" || membership.role !== "TEACHER"
            || !sameId(membership.account, targetAccountId)
            || !sameId(membership.workspace, currentActor.workspaceId)) {
            fail("FIRST_USE_INVITATION_MEMBERSHIP_INVALID", "邀请成员状态不允许重新签发。", 409);
        }
        const invitedMembership = await transaction.reinviteMembership({
            membershipId: idOf(membership),
            accountId: targetAccountId,
            workspaceId: currentActor.workspaceId,
        });
        if (!invitedMembership) fail("FIRST_USE_INVITATION_CONFLICT", "邀请成员状态已变化。", 409);
        const invitation = await transaction.createInvitation({
            workspace: currentActor.workspaceId,
            legacySchool: currentActor.schoolId,
            targetAccount: targetAccountId,
            membership: idOf(invitedMembership),
            inviteReference: opaqueReference("ONB_INV"),
            kind: INVITATION_KINDS.TEACHER,
            role: "TEACHER",
            status: "INVITED",
            createdByAccount: currentActor.accountId,
            issuedBy: "WORKSPACE_OWNER",
            expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
        });
        await transaction.createAuditEvent({
            workspace: currentActor.workspaceId,
            legacySchool: currentActor.schoolId,
            actorAccount: currentActor.accountId,
            actorMembership: currentActor.membershipId,
            eventType: "TEACHER_INVITATION_REISSUED",
            controlledReference: text(invitation.inviteReference),
            reasonCode: "OWNER_REISSUED",
            occurredAt: new Date(),
        });
        return viewInvitation(invitation);
    });
};

const acceptFirstUseInvitationWithRepository = async (repository, { accountId, payload } = {}) => {
    const input = normalizeInvitationAcceptance(payload);
    const result = await runAtomically(repository, async (transaction) => {
        const now = new Date();
        await cleanupStaleInvitationsForAccount(transaction, idOf(accountId), now);
        const invitation = await transaction.getInvitationByReference(input.inviteReference);
        if (!invitation || invitation.kind !== INVITATION_KINDS.TEACHER || invitation.status !== "INVITED"
            || invitation.role !== "TEACHER" || !sameId(invitation.targetAccount, accountId)) {
            return { unavailable: true };
        }
        const workspace = await assertInvitationWorkspaceMapping(transaction, invitation);
        await assertOwnerTransferNotPending(transaction, { workspaceId: idOf(workspace) });
        const target = await assertAccountEligible(transaction, accountId, idOf(invitation.legacySchool));
        const active = await transaction.getActiveMembershipByAccount(accountId);
        if (active) fail("FIRST_USE_INVITEE_ACTIVE_WORKSPACE_EXISTS", "当前账号已有 ACTIVE 工作空间成员身份。", 409);
        const membership = await transaction.getMembership(idOf(invitation.membership));
        if (!membership || !sameId(membership.workspace, invitation.workspace)
            || !sameId(membership.account, accountId) || membership.role !== invitation.role || membership.status !== "INVITED") {
            fail("FIRST_USE_INVITATION_MEMBERSHIP_INVALID", "邀请成员状态不一致，已拒绝加入。", 409);
        }
        if (!target.teacher || !sameId(target.teacher.school, invitation.legacySchool)) {
            fail("FIRST_USE_INVITEE_TEACHER_MAPPING_INVALID", "当前账号老师映射与邀请校区不一致。", 409);
        }
        const accepted = await transaction.acceptInvitation({
            invitationId: idOf(invitation),
            lifecycleVersion: invitation.lifecycleVersion || 0,
            acceptedAt: now,
            now,
        });
        if (!accepted) fail("FIRST_USE_INVITATION_CONFLICT", "邀请状态已变化，请重新登录。", 409);
        const activeMembership = await transaction.activateMembership({
            membershipId: idOf(membership),
            accountId,
            workspaceId: idOf(invitation.workspace),
        });
        if (!activeMembership) fail("FIRST_USE_INVITATION_CONFLICT", "邀请成员状态已变化，请重新登录。", 409);
        await transaction.createAuditEvent({
            workspace: idOf(invitation.workspace),
            legacySchool: idOf(invitation.legacySchool),
            actorAccount: accountId,
            actorMembership: idOf(activeMembership),
            eventType: "TEACHER_INVITATION_ACCEPTED",
            controlledReference: input.inviteReference,
            reasonCode: "ACCEPTED",
            occurredAt: new Date(),
        });
        return viewInvitation(accepted);
    });
    if (result?.unavailable) {
        fail("FIRST_USE_INVITATION_NOT_AVAILABLE", "首次使用邀请不存在、已失效或不属于当前账号。", 403);
    }
    return result;
};

const assertAssignedMembership = async (repository, state, actor, { allowOwnerRead = false } = {}) => {
    const currentActor = await assertCurrentWorkspaceContext(repository, actor);
    if (!idOf(state?.assignedMembership)) {
        fail("FIRST_USE_ASSIGNMENT_REQUIRED", "首次使用尚未完成服务端班级与老师分配。", 409);
    }
    const assignedMembership = await repository.getMembership(idOf(state.assignedMembership));
    if (!assignedMembership || assignedMembership.status !== "ACTIVE"
        || !sameId(assignedMembership.workspace, currentActor.workspaceId)) {
        fail("FIRST_USE_ASSIGNED_MEMBERSHIP_INVALID", "当前成员不再是首次使用班级的有效分配老师。", 403);
    }
    const actorOwnsAssignment = sameId(assignedMembership.account, currentActor.accountId)
        && sameId(assignedMembership, currentActor.membershipId);
    const ownerReadAllowed = allowOwnerRead && currentActor.membershipRole === "OWNER";
    if (!actorOwnsAssignment && !ownerReadAllowed) {
        fail("FIRST_USE_ASSIGNED_MEMBERSHIP_INVALID", "当前成员不再是首次使用班级的有效分配老师。", 403);
    }
    const assignedAccount = await repository.getAccount(idOf(assignedMembership.account));
    const assignedVerification = await repository.getVerification(idOf(assignedMembership.account));
    const assignedTeacher = await repository.getTeacher(idOf(assignedAccount?.legacyTeacher));
    if (!assignedAccount || assignedAccount.status !== "ACTIVE" || !assignedVerification
        || assignedVerification.status !== "APPROVED" || !assignedTeacher
        || !sameId(assignedTeacher.school, currentActor.schoolId)
        || (!sameId(assignedTeacher, currentActor.teacherId) && !ownerReadAllowed)) {
        fail("FIRST_USE_ASSIGNED_TEACHER_INVALID", "首次使用老师、校区或账号归属已变化。", 409);
    }
    return { assignedMembership, assignedTeacher };
};

const assertOnboardingClass = async (repository, state, actor, options) => {
    if (!idOf(state?.firstClass)) fail("FIRST_USE_CLASS_REQUIRED", "首次使用尚未完成受控班级分配。", 409);
    const assignment = await assertAssignedMembership(repository, state, actor, options);
    const danceClass = await repository.getDanceClass(idOf(state.firstClass));
    if (!danceClass || !sameId(danceClass.school, actor.schoolId)
        || !sameId(danceClass.teacher, assignment.assignedTeacher)) {
        fail("FIRST_USE_CLASS_SOURCE_STALE", "首次使用班级已变化或不可访问。", 409);
    }
    return danceClass;
};

const readFirstUseStateWithCurrentActor = async (repository, currentActor) => {
    const state = await repository.getOnboardingState(currentActor.workspaceId);
    if (!state) return viewState(null, currentActor);
    const danceClass = idOf(state.firstClass)
        ? await assertOnboardingClass(repository, state, currentActor, { allowOwnerRead: true })
        : null;
    if (idOf(state.firstClassLessonRecord)) {
        await assertCurrentFirstClassroomFact(repository, state, currentActor, danceClass);
    }
    if (idOf(state.confirmedTrace)) {
        const trace = await repository.getTrace(idOf(state.confirmedTrace));
        assertConfirmedTrace(trace, currentActor, state, danceClass);
    }
    return viewState(state, currentActor);
};

const getOrCreateState = async (repository, actor) => {
    const existing = await repository.getOnboardingState(actor.workspaceId);
    if (existing) return existing;
    return repository.createOnboardingState({
        workspace: actor.workspaceId,
        legacySchool: actor.schoolId,
        initializedByAccount: actor.accountId,
        initializedByMembership: actor.membershipId,
        ownerFlow: OWNER_FLOWS[actor.workspaceType],
        status: "WAITING_CLASS_ASSIGNMENT",
    });
};

const resolveAcceptedTeacherAssignment = async (repository, currentActor, inviteReference) => {
    const invitation = await repository.getInvitationByReference(inviteReference);
    if (!invitation || invitation.kind !== INVITATION_KINDS.TEACHER || invitation.role !== "TEACHER"
        || invitation.status !== "ACCEPTED" || !sameId(invitation.workspace, currentActor.workspaceId)
        || !sameId(invitation.legacySchool, currentActor.schoolId)) {
        fail("FIRST_USE_INVITATION_ASSIGNMENT_INVALID", "班级只能分配给当前工作空间已接受的邀请成员。", 409);
    }
    const assignedMembership = await repository.getMembership(idOf(invitation.membership));
    if (!assignedMembership || assignedMembership.status !== "ACTIVE" || assignedMembership.role !== "TEACHER") {
        fail("FIRST_USE_ASSIGNMENT_MEMBERSHIP_INVALID", "被分配老师当前不具备 ACTIVE Membership。", 409);
    }
    if (!sameId(invitation.targetAccount, assignedMembership.account)) {
        fail("FIRST_USE_INVITATION_ASSIGNMENT_INVALID", "邀请账号与班级分配成员不一致。", 409);
    }
    const assignedAccount = await repository.getAccount(idOf(assignedMembership.account));
    const assignedVerification = await repository.getVerification(idOf(assignedMembership.account));
    if (!assignedAccount || assignedAccount.status !== "ACTIVE" || !assignedVerification || assignedVerification.status !== "APPROVED") {
        fail("FIRST_USE_ASSIGNMENT_ACCOUNT_INVALID", "被分配老师账号当前不可用。", 409);
    }
    const assignedTeacher = await repository.getTeacher(idOf(assignedAccount.legacyTeacher));
    if (!assignedTeacher || !sameId(assignedTeacher.school, currentActor.schoolId)) {
        fail("FIRST_USE_ASSIGNMENT_TEACHER_MAPPING_INVALID", "被分配老师不属于当前校区。", 409);
    }
    return { assignedMembership, assignedTeacher };
};

const reassignExistingFirstUseClass = async (repository, state, currentActor, inviteReference) => {
    if (!inviteReference) return readFirstUseStateWithCurrentActor(repository, currentActor);
    if (state.status !== "WAITING_FIRST_CLASSROOM_FACT"
        || idOf(state.firstClassLessonRecord)
        || idOf(state.firstLessonKey)
        || idOf(state.confirmedTrace)) {
        fail("FIRST_USE_CLASS_REASSIGNMENT_CLOSED", "首次课堂事实开始后不能重新分配验收班级。", 409);
    }
    const { assignedMembership, assignedTeacher } = await resolveAcceptedTeacherAssignment(
        repository,
        currentActor,
        inviteReference
    );
    if (sameId(state.assignedMembership, assignedMembership)) {
        return readFirstUseStateWithCurrentActor(repository, currentActor);
    }
    if (!sameId(state.assignedMembership, currentActor.membershipId)) {
        fail("FIRST_USE_CLASS_REASSIGNMENT_CONFLICT", "验收班级已分配给其他成员，不能覆盖。", 409);
    }
    const danceClass = await repository.getDanceClass(idOf(state.firstClass));
    if (!danceClass || !sameId(danceClass.school, currentActor.schoolId)
        || !sameId(danceClass.teacher, currentActor.teacherId)) {
        fail("FIRST_USE_CLASS_REASSIGNMENT_CONFLICT", "验收班级当前归属已变化，不能重新分配。", 409);
    }
    if (typeof repository.reassignDanceClassTeacher !== "function") {
        fail("FIRST_USE_CLASS_REPOSITORY_REQUIRED", "首次使用缺少班级受控分配能力。", 503);
    }
    const reassignedClass = await repository.reassignDanceClassTeacher({
        classId: idOf(danceClass),
        schoolId: currentActor.schoolId,
        expectedTeacherId: currentActor.teacherId,
        nextTeacherId: idOf(assignedTeacher),
    });
    if (!reassignedClass) {
        fail("FIRST_USE_CLASS_REASSIGNMENT_CONFLICT", "验收班级归属已变化，请刷新后重试。", 409);
    }
    const updated = await repository.updateOnboardingState({
        workspaceId: currentActor.workspaceId,
        lifecycleVersion: state.lifecycleVersion || 0,
        patch: { assignedMembership: idOf(assignedMembership) },
    });
    if (!updated) {
        fail("FIRST_USE_CLASS_REASSIGNMENT_CONFLICT", "首次使用状态已变化，请刷新后重试。", 409);
    }
    await repository.createAuditEvent({
        workspace: currentActor.workspaceId,
        legacySchool: currentActor.schoolId,
        actorAccount: currentActor.accountId,
        actorMembership: currentActor.membershipId,
        eventType: "FIRST_CLASS_REASSIGNED",
        controlledReference: opaqueReference("ONB_CLASS"),
        reasonCode: "ACCEPTED_TEACHER_ASSIGNED",
        occurredAt: new Date(),
    });
    return readFirstUseStateWithCurrentActor(repository, currentActor);
};

const createFirstUseClassWithRepository = async (repository, { context, payload } = {}) => {
    const actor = assertOperationalContext(context);
    assertOwner(actor);
    const input = normalizeClassPayload(payload);
    try {
        return await runAtomically(repository, async (transaction) => {
            const currentActor = await assertCurrentWorkspaceContext(transaction, actor);
            assertOwner(currentActor);
            await assertOwnerTransferNotPending(transaction, currentActor);
            const state = await getOrCreateState(transaction, currentActor);
            if (idOf(state.firstClass)) {
                return reassignExistingFirstUseClass(transaction, state, currentActor, input.inviteReference);
            }
            let assignedMembership = { _id: currentActor.membershipId, account: currentActor.accountId, status: "ACTIVE", role: "OWNER" };
            let assignedTeacherId = currentActor.teacherId;
            if (input.inviteReference) {
                const assignment = await resolveAcceptedTeacherAssignment(transaction, currentActor, input.inviteReference);
                assignedMembership = assignment.assignedMembership;
                const assignedTeacher = assignment.assignedTeacher;
                assignedTeacherId = idOf(assignedTeacher);
            }
            const danceClass = await transaction.createDanceClass({
                danceClassName: input.className,
                danceStyle: input.danceStyle,
                level: input.level,
                scheduleDays: [input.dayOfWeek],
                weeklyScheduleSlots: [{ dayOfWeek: input.dayOfWeek, startTime: input.startTime, endTime: input.endTime }],
                startTime: input.startTime,
                endTime: input.endTime,
                school: currentActor.schoolId,
                teacher: assignedTeacherId,
            });
            const updated = await transaction.updateOnboardingState({
                workspaceId: currentActor.workspaceId,
                lifecycleVersion: state.lifecycleVersion || 0,
                patch: {
                    firstClass: idOf(danceClass),
                    assignedMembership: idOf(assignedMembership),
                    status: "WAITING_FIRST_CLASSROOM_FACT",
                },
            });
            if (!updated) fail("FIRST_USE_CLASS_CONFLICT", "首次班级已被其他操作创建，请刷新后重试。", 409);
            await transaction.createAuditEvent({
                workspace: currentActor.workspaceId,
                legacySchool: currentActor.schoolId,
                actorAccount: currentActor.accountId,
                actorMembership: currentActor.membershipId,
                eventType: "FIRST_CLASS_ASSIGNED",
                controlledReference: opaqueReference("ONB_CLASS"),
                reasonCode: input.inviteReference ? "INVITED_TEACHER_ASSIGNED" : "OWNER_ASSIGNED",
                occurredAt: new Date(),
            });
            return viewState(updated, currentActor);
        });
    } catch (error) {
        if (!["FIRST_USE_CLASS_CONFLICT", "FIRST_USE_CONFLICT"].includes(error?.code)) throw error;
        const currentActor = await assertCurrentWorkspaceContext(repository, actor);
        assertOwner(currentActor);
        await assertOwnerTransferNotPending(repository, currentActor);
        const state = await repository.getOnboardingState(currentActor.workspaceId);
        if (!idOf(state?.firstClass)) throw error;
        return readFirstUseStateWithCurrentActor(repository, currentActor);
    }
};

const assertClassroomFactRecord = (record, actor, danceClass) => {
    if (!record || !sameId(record.school, actor.schoolId) || !sameId(record.danceClass, danceClass)
        || !sameId(record.teacher, danceClass?.teacher) || !text(record.lessonKey)) {
        fail("FIRST_USE_FACT_FORBIDDEN", "课堂事实不属于当前工作空间班级。", 403);
    }
    if (actor.membershipRole !== "OWNER" && !sameId(record.teacher, actor.teacherId)) {
        fail("FIRST_USE_FACT_FORBIDDEN", "课堂事实不属于当前老师。", 403);
    }
    try {
        const contract = normalizeStoredClassroomFactContract(record.classroomFactContract, {
            scope: CLASSROOM_FACT_SCOPES.CLASS,
        });
        if (contract.version !== CLASSROOM_FACT_CONTRACT_VERSION || contract.source !== "teacher_confirmed" || !contract.confirmedAt) {
            fail("FIRST_USE_FACT_PROVENANCE_REQUIRED", "首次使用只能链接已确认的课堂事实合同。", 409);
        }
    } catch (error) {
        if (error instanceof FirstUseOnboardingError) throw error;
        fail("FIRST_USE_FACT_PROVENANCE_REQUIRED", "课堂事实来源不一致，已拒绝继续。", 409);
    }
};

const assertCurrentFirstClassroomFact = async (repository, state, actor, danceClass) => {
    if (!idOf(state?.firstClassLessonRecord)) {
        fail("FIRST_USE_CLASSROOM_FACT_REQUIRED", "请先从服务端读回首节课堂事实。", 409);
    }
    const record = await repository.getClassSessionReport(idOf(state.firstClassLessonRecord));
    assertClassroomFactRecord(record, actor, danceClass);
    if (!text(state?.firstLessonKey) || text(state.firstLessonKey) !== text(record.lessonKey)) {
        fail("FIRST_USE_LESSON_SOURCE_STALE", "首次使用课堂课次已变化或来源不一致。", 409);
    }
    return record;
};

const linkFirstClassroomFactWithRepository = async (repository, { context, classLessonRecordId } = {}) => {
    const actor = assertOperationalContext(context);
    const recordId = idOf(classLessonRecordId);
    if (!recordId) fail("FIRST_USE_CLASSROOM_FACT_REQUIRED", "缺少受控课堂事实标识。", 400);
    return runAtomically(repository, async (transaction) => {
        const currentActor = await assertCurrentWorkspaceContext(transaction, actor);
        await assertOwnerTransferNotPending(transaction, currentActor);
        const state = await transaction.getOnboardingState(currentActor.workspaceId);
        const danceClass = await assertOnboardingClass(transaction, state, currentActor);
        const record = await transaction.getClassSessionReport(recordId);
        assertClassroomFactRecord(record, currentActor, danceClass);
        if (idOf(state.firstClassLessonRecord)) {
            if (sameId(state.firstClassLessonRecord, record)) {
                await assertCurrentFirstClassroomFact(transaction, state, currentActor, danceClass);
                return viewState(state, currentActor);
            }
            fail("FIRST_USE_LESSON_REBIND_FORBIDDEN", "首次使用不能改绑到另一节课堂事实。", 409);
        }
        const updated = await transaction.updateOnboardingState({
            workspaceId: currentActor.workspaceId,
            lifecycleVersion: state.lifecycleVersion || 0,
            patch: {
                firstClassLessonRecord: recordId,
                firstLessonKey: text(record.lessonKey),
                status: "WAITING_DRAFT_CONFIRMATION",
            },
        });
        if (!updated) fail("FIRST_USE_FACT_CONFLICT", "课堂事实状态已变化，请刷新后重试。", 409);
        await transaction.createAuditEvent({
            workspace: currentActor.workspaceId,
            legacySchool: currentActor.schoolId,
            actorAccount: currentActor.accountId,
            actorMembership: currentActor.membershipId,
            eventType: "FIRST_CLASSROOM_FACT_LINKED",
            controlledReference: opaqueReference("ONB_FACT"),
            reasonCode: "CLASSROOM_FACT_V1",
            occurredAt: new Date(),
        });
        return viewState(updated, currentActor);
    });
};

const assertConfirmedTrace = (trace, actor, state, danceClass = null) => {
    const expectedTeacherId = actor.membershipRole === "OWNER"
        ? idOf(danceClass?.teacher)
        : actor.teacherId;
    if (!trace || !sameId(trace.workspace, actor.workspaceId) || !sameId(trace.school, actor.schoolId)
        || !expectedTeacherId || !sameId(trace.teacher, expectedTeacherId) || !sameId(trace.danceClass, state.firstClass)
        || !sameId(trace.classLessonRecordId, state.firstClassLessonRecord)) {
        fail("FIRST_USE_TRACE_FORBIDDEN", "内部草稿不属于当前首次使用课堂事实。", 403);
    }
    if (trace.status !== "CONFIRMED" || !sameId(trace.confirmedBy, expectedTeacherId) || !trace.confirmedAt || !text(trace.confirmedDraft)) {
        fail("FIRST_USE_TRACE_NOT_CONFIRMED", "首次使用需要当前老师原子确认的内部草稿。", 409);
    }
    if (trace.contextLevel !== "NORMAL" || trace.externalOutputPolicy !== EXTERNAL_OUTPUT_POLICY) {
        fail("FIRST_USE_TRACE_CONTEXT_FORBIDDEN", "低上下文或输出策略不一致的草稿不能进入首次使用尾段。", 409);
    }
};

const linkConfirmedTraceWithRepository = async (repository, { context, traceId } = {}) => {
    const actor = assertOperationalContext(context);
    const normalizedTraceId = idOf(traceId);
    if (!normalizedTraceId) fail("FIRST_USE_TRACE_REQUIRED", "缺少受控草稿标识。", 400);
    return runAtomically(repository, async (transaction) => {
        const currentActor = await assertCurrentWorkspaceContext(transaction, actor);
        await assertOwnerTransferNotPending(transaction, currentActor);
        const state = await transaction.getOnboardingState(currentActor.workspaceId);
        if (!idOf(state?.firstClassLessonRecord)) fail("FIRST_USE_CLASSROOM_FACT_REQUIRED", "请先从服务端读回首节课堂事实。", 409);
        const danceClass = await assertOnboardingClass(transaction, state, currentActor);
        await assertCurrentFirstClassroomFact(transaction, state, currentActor, danceClass);
        const trace = await transaction.getTrace(normalizedTraceId);
        assertConfirmedTrace(trace, currentActor, state, danceClass);
        if (idOf(state.confirmedTrace)) {
            if (sameId(state.confirmedTrace, trace)) return viewState(state, currentActor);
            fail("FIRST_USE_TRACE_REBIND_FORBIDDEN", "首次使用不能改绑到另一条草稿。", 409);
        }
        const updated = await transaction.updateOnboardingState({
            workspaceId: currentActor.workspaceId,
            lifecycleVersion: state.lifecycleVersion || 0,
            patch: { confirmedTrace: normalizedTraceId, status: "WAITING_DRAFT_CONFIRMATION" },
        });
        if (!updated) fail("FIRST_USE_TRACE_CONFLICT", "草稿状态已变化，请刷新后重试。", 409);
        await transaction.createAuditEvent({
            workspace: currentActor.workspaceId,
            legacySchool: currentActor.schoolId,
            actorAccount: currentActor.accountId,
            actorMembership: currentActor.membershipId,
            eventType: "FIRST_DRAFT_CONFIRMED",
            controlledReference: opaqueReference("ONB_TRACE"),
            reasonCode: "TASK7_CONFIRMED_TRACE",
            occurredAt: new Date(),
        });
        return viewState(updated, currentActor);
    });
};

const enterExternalOutputGateWithRepository = async (repository, { context, traceId } = {}) => {
    const actor = assertOperationalContext(context);
    const normalizedTraceId = idOf(traceId);
    if (typeof repository.rejectExternalOutput !== "function") {
        fail("FIRST_USE_EXTERNAL_OUTPUT_ADAPTER_REQUIRED", "首次使用缺少关闭的外部输出安全适配器。", 503);
    }
    return runAtomically(repository, async (transaction) => {
        const currentActor = await assertCurrentWorkspaceContext(transaction, actor);
        const current = await transaction.getOnboardingState(currentActor.workspaceId);
        if (!current || !sameId(current.confirmedTrace, normalizedTraceId)) {
            fail("FIRST_USE_EXTERNAL_OUTPUT_CONFLICT", "首次使用状态已变化，请刷新后重试。", 409);
        }
        await assertOwnerTransferNotPending(transaction, currentActor);
        const danceClass = await assertOnboardingClass(transaction, current, currentActor);
        await assertCurrentFirstClassroomFact(transaction, current, currentActor, danceClass);
        const currentTrace = await transaction.getTrace(normalizedTraceId);
        assertConfirmedTrace(currentTrace, currentActor, current, danceClass);
        try {
            await transaction.rejectExternalOutput({
                context,
                payload: { traceId: normalizedTraceId, channel: "class_group_copy" },
            });
            fail("FIRST_USE_EXTERNAL_OUTPUT_UNEXPECTEDLY_ALLOWED", "外部输出策略异常允许执行，已拒绝首次使用完成。", 503);
        } catch (error) {
            if (error?.code !== EXTERNAL_OUTPUT_DISABLED_CODE) throw error;
        }
        const updated = await transaction.updateOnboardingState({
            workspaceId: currentActor.workspaceId,
            lifecycleVersion: current.lifecycleVersion || 0,
            patch: { status: "WAITING_EXTERNAL_OUTPUT_GATE" },
        });
        if (!updated) fail("FIRST_USE_EXTERNAL_OUTPUT_CONFLICT", "首次使用状态已变化，请刷新后重试。", 409);
        await transaction.createAuditEvent({
            workspace: currentActor.workspaceId,
            legacySchool: currentActor.schoolId,
            actorAccount: currentActor.accountId,
            actorMembership: currentActor.membershipId,
            eventType: "EXTERNAL_OUTPUT_GATE_BLOCKED",
            controlledReference: opaqueReference("ONB_OUTPUT"),
            reasonCode: EXTERNAL_OUTPUT_DISABLED_CODE,
            occurredAt: new Date(),
        });
        return viewState(updated, currentActor);
    });
};

const getFirstUseStateWithRepository = async (repository, { context } = {}) => {
    const actor = assertOperationalContext(context);
    const currentActor = await assertCurrentWorkspaceContext(repository, actor);
    await assertOwnerTransferNotPending(repository, currentActor);
    return readFirstUseStateWithCurrentActor(repository, currentActor);
};

const getAvailableOwnerSetupWithRepository = async (repository, { accountId } = {}) => runAtomically(repository, async (transaction) => {
    const normalizedAccountId = idOf(accountId);
    await cleanupStaleInvitationsForAccount(transaction, normalizedAccountId);
    const account = await transaction.getAccount(normalizedAccountId);
    const verification = await transaction.getVerification(normalizedAccountId);
    if (!account || account.status !== "ACTIVE" || !verification || verification.status !== "APPROVED") return null;
    if (await transaction.getAnyOpenInvitationForAccount(normalizedAccountId)) return null;
    if ((await transaction.listMembershipsByAccount(normalizedAccountId)).some((membership) => !["REMOVED", "TRANSFERRED"].includes(text(membership?.status)))) return null;
    if (typeof transaction.listPendingOwnerSetupsForAccount !== "function") return null;
    const pendingSetups = await transaction.listPendingOwnerSetupsForAccount(normalizedAccountId);
    if (!Array.isArray(pendingSetups) || pendingSetups.length !== 1) return null;
    const setup = pendingSetups[0];
    const persona = OWNER_SETUP_KINDS[setup?.kind];
    if (!persona || setup?.issuedBy !== "SERVER_CONTROLLED" || setup?.role !== "OWNER") return null;
    return {
        organizationOwnerSetupReference: text(setup.inviteReference),
        persona,
    };
});

const hasPendingFirstUseInvitationWithRepository = async (repository, { accountId } = {}) => runAtomically(repository, async (transaction) => {
    await cleanupStaleInvitationsForAccount(transaction, idOf(accountId));
    return Boolean(await transaction.getAnyOpenInvitationForAccount(idOf(accountId)));
});

const createMongooseRepository = ({ session = null } = {}) => {
    const WorkspaceMembership = require("../models/workspaceMembershipSchema.js");
    const WorkspaceOwnershipTransfer = require("../models/workspaceOwnershipTransferSchema.js");
    const DanceClass = require("../models/danceClassSchema.js");
    const ClassSessionReport = require("../models/classSessionReportSchema.js");
    const AiDraftTrace = require("../models/aiDraftTraceSchema.js");
    const FirstUseOnboarding = require("../models/firstUseOnboardingSchema.js");
    const FirstUseInvitation = require("../models/firstUseInvitationSchema.js");
    const FirstUseOnboardingAuditEvent = require("../models/firstUseOnboardingAuditEventSchema.js");
    const workspaceRepository = createWorkspaceContextRepository(session);
    const withSession = (query) => session ? query.session(session) : query;
    const plain = (document) => document?.toObject ? document.toObject() : document;
    const create = async (Model, document) => plain((await Model.create([document], session ? { session } : undefined))[0]);
    const transaction = async (work) => {
        if (session) return work(createMongooseRepository({ session }));
        if (typeof mongoose.startSession !== "function") {
            fail("FIRST_USE_TRANSACTION_REQUIRED", "首次使用事务不可用，当前操作已拒绝。", 503);
        }
        const transactionSession = await mongoose.startSession();
        try {
            let result;
            await transactionSession.withTransaction(async () => {
                result = await work(createMongooseRepository({ session: transactionSession }));
            });
            return result;
        } finally {
            await transactionSession.endSession();
        }
    };
    return {
        ...workspaceRepository,
        transaction,
        listMembershipsByAccount: (accountId) => withSession(WorkspaceMembership.find({ account: accountId })).lean(),
        getActiveMembershipByAccount: (accountId) => withSession(WorkspaceMembership.findOne({ account: accountId, status: "ACTIVE" })).lean(),
        getMembership: (membershipId) => withSession(WorkspaceMembership.findById(membershipId)).lean(),
        getMembershipForAccountWorkspace: (accountId, workspaceId) => withSession(WorkspaceMembership.findOne({ account: accountId, workspace: workspaceId })).lean(),
        reinviteMembership: ({ membershipId, accountId, workspaceId }) => withSession(WorkspaceMembership.findOneAndUpdate(
            { _id: membershipId, account: accountId, workspace: workspaceId, role: "TEACHER", status: "REMOVED" },
            { $set: { status: "INVITED" } }, { new: true, runValidators: true }
        )).lean(),
        hasPendingOwnershipTransfer: (workspaceId) => withSession(WorkspaceOwnershipTransfer.findOne({
            workspace: workspaceId,
            status: "PENDING_TARGET_CONFIRMATION",
        })).lean().then(Boolean),
        activateMembership: ({ membershipId, accountId, workspaceId }) => withSession(WorkspaceMembership.findOneAndUpdate(
            { _id: membershipId, account: accountId, workspace: workspaceId, role: "TEACHER", status: "INVITED" },
            { $set: { status: "ACTIVE" } }, { new: true, runValidators: true }
        )).lean(),
        getOpenInvitation: (workspaceId, targetAccountId) => withSession(FirstUseInvitation.findOne({
            kind: INVITATION_KINDS.TEACHER,
            workspace: workspaceId,
            targetAccount: targetAccountId,
            status: "INVITED",
            expiresAt: { $gt: new Date() },
        })).lean(),
        listInvitationsByWorkspace: (workspaceId) => withSession(FirstUseInvitation.find({
            kind: INVITATION_KINDS.TEACHER,
            workspace: workspaceId,
        }).sort({ createdAt: -1 })).lean(),
        getAnyOpenInvitationForAccount: (accountId) => withSession(FirstUseInvitation.findOne({
            kind: INVITATION_KINDS.TEACHER,
            targetAccount: accountId,
            status: "INVITED",
            expiresAt: { $gt: new Date() },
        })).lean(),
        getInvitationByReference: (inviteReference) => withSession(FirstUseInvitation.findOne({ inviteReference })).lean(),
        getOwnerSetup: (inviteReference) => withSession(FirstUseInvitation.findOne({
            inviteReference,
            kind: { $in: Object.keys(OWNER_SETUP_KINDS) },
        })).lean(),
        getPendingOwnerSetupForAccount: (accountId) => withSession(FirstUseInvitation.findOne({
            targetAccount: accountId,
            kind: { $in: Object.keys(OWNER_SETUP_KINDS) },
            status: "ISSUED",
            issuedBy: "SERVER_CONTROLLED",
            expiresAt: { $gt: new Date() },
        })).lean(),
        listPendingOwnerSetupsForAccount: (accountId) => withSession(FirstUseInvitation.find({
            targetAccount: accountId,
            kind: { $in: Object.keys(OWNER_SETUP_KINDS) },
            status: "ISSUED",
            issuedBy: "SERVER_CONTROLLED",
            role: "OWNER",
            expiresAt: { $gt: new Date() },
        })).lean(),
        createInvitation: (document) => create(FirstUseInvitation, document),
        acceptInvitation: ({ invitationId, lifecycleVersion, acceptedAt, now }) => withSession(FirstUseInvitation.findOneAndUpdate(
            {
                _id: invitationId,
                kind: INVITATION_KINDS.TEACHER,
                role: "TEACHER",
                status: "INVITED",
                lifecycleVersion,
                expiresAt: { $gt: now },
            },
            { $set: { status: "ACCEPTED", acceptedAt, consumedAt: acceptedAt }, $inc: { lifecycleVersion: 1 } },
            { new: true, runValidators: true }
        )).lean(),
        consumeOwnerSetup: ({ setupId, accountId, kind, lifecycleVersion, consumedAt }) => withSession(FirstUseInvitation.findOneAndUpdate(
            {
                _id: setupId,
                targetAccount: accountId,
                kind,
                role: "OWNER",
                status: "ISSUED",
                issuedBy: "SERVER_CONTROLLED",
                lifecycleVersion,
                expiresAt: { $gt: consumedAt },
            },
            { $set: { status: "CONSUMED", consumedAt }, $inc: { lifecycleVersion: 1 } },
            { new: true, runValidators: true }
        )).lean(),
        listStaleInvitationsForAccount: (accountId, now = new Date()) => withSession(FirstUseInvitation.find({
            kind: INVITATION_KINDS.TEACHER,
            targetAccount: accountId,
            $or: [
                { status: "INVITED", expiresAt: { $lte: now } },
                { status: "REVOKED", terminalizedAt: null },
            ],
        })).lean(),
        terminalizeInvitationMembership: async ({ invitation, accountId, now = new Date() }) => {
            const isRevoked = invitation.status === "REVOKED";
            const query = {
                _id: idOf(invitation),
                kind: INVITATION_KINDS.TEACHER,
                targetAccount: accountId,
                workspace: idOf(invitation.workspace),
                membership: idOf(invitation.membership),
                lifecycleVersion: invitation.lifecycleVersion || 0,
                status: invitation.status,
                ...(isRevoked ? { terminalizedAt: null } : { expiresAt: { $lte: now } }),
            };
            const terminal = await withSession(FirstUseInvitation.findOneAndUpdate(
                query,
                { $set: { status: isRevoked ? "REVOKED" : "EXPIRED", consumedAt: now, terminalizedAt: now }, $inc: { lifecycleVersion: 1 } },
                { new: true, runValidators: true }
            )).lean();
            if (!terminal) return null;
            const membership = await withSession(WorkspaceMembership.findOneAndUpdate(
                { _id: idOf(invitation.membership), account: accountId, workspace: idOf(invitation.workspace), role: "TEACHER", status: "INVITED" },
                { $set: { status: "REMOVED" } }, { new: true, runValidators: true }
            )).lean();
            if (!membership) {
                fail("FIRST_USE_INVITATION_MEMBERSHIP_INVALID", "邀请终止时成员状态不一致，已回滚。", 409);
            }
            return { invitation: terminal, membership };
        },
        revokeInvitationMembership: async ({ invitation, accountId, workspaceId, lifecycleVersion, now = new Date() }) => {
            const terminal = await withSession(FirstUseInvitation.findOneAndUpdate(
                {
                    _id: idOf(invitation),
                    kind: INVITATION_KINDS.TEACHER,
                    targetAccount: accountId,
                    workspace: workspaceId,
                    membership: idOf(invitation.membership),
                    lifecycleVersion,
                    status: "INVITED",
                    expiresAt: { $gt: now },
                },
                {
                    $set: { status: "REVOKED", consumedAt: now, terminalizedAt: now },
                    $inc: { lifecycleVersion: 1 },
                },
                { new: true, runValidators: true }
            )).lean();
            if (!terminal) return null;
            const membership = await withSession(WorkspaceMembership.findOneAndUpdate(
                {
                    _id: idOf(invitation.membership),
                    account: accountId,
                    workspace: workspaceId,
                    role: "TEACHER",
                    status: "INVITED",
                },
                { $set: { status: "REMOVED" } },
                { new: true, runValidators: true }
            )).lean();
            if (!membership) {
                fail("FIRST_USE_INVITATION_MEMBERSHIP_INVALID", "邀请终止时成员状态不一致，已回滚。", 409);
            }
            return { invitation: terminal, membership };
        },
        getOnboardingState: (workspaceId) => withSession(FirstUseOnboarding.findOne({ workspace: workspaceId })).lean(),
        createOnboardingState: (document) => create(FirstUseOnboarding, document),
        updateOnboardingState: ({ workspaceId, lifecycleVersion, patch }) => withSession(FirstUseOnboarding.findOneAndUpdate(
            { workspace: workspaceId, lifecycleVersion },
            { $set: patch, $inc: { lifecycleVersion: 1 } }, { new: true, runValidators: true }
        )).lean(),
        createDanceClass: (document) => create(DanceClass, document),
        reassignDanceClassTeacher: ({ classId, schoolId, expectedTeacherId, nextTeacherId }) => withSession(DanceClass.findOneAndUpdate(
            { _id: classId, school: schoolId, teacher: expectedTeacherId },
            { $set: { teacher: nextTeacherId } },
            { new: true, runValidators: true }
        )).lean(),
        getDanceClass: (classId) => withSession(DanceClass.findById(classId)).lean(),
        getClassSessionReport: (recordId) => withSession(ClassSessionReport.findById(recordId)).lean(),
        getTrace: (traceId) => withSession(AiDraftTrace.findById(traceId)).lean(),
        createAuditEvent: (document) => create(FirstUseOnboardingAuditEvent, document),
        rejectExternalOutput: ({ context, payload }) => rejectExternalOutputWithRepository(
            createExternalOutputRepository(), { context, payload, legacy: false }
        ),
    };
};

const bootstrapFirstUseWorkspace = (input) => bootstrapFirstUseWorkspaceWithRepository(createMongooseRepository(), input);
const acceptFirstUseInvitation = (input) => acceptFirstUseInvitationWithRepository(createMongooseRepository(), input);
const hasPendingFirstUseInvitation = (input) => hasPendingFirstUseInvitationWithRepository(createMongooseRepository(), input);
const getAvailableOwnerSetup = (input) => getAvailableOwnerSetupWithRepository(createMongooseRepository(), input);

module.exports = {
    FirstUseOnboardingError,
    OWNER_FLOWS,
    acceptFirstUseInvitation,
    acceptFirstUseInvitationWithRepository,
    bootstrapFirstUseWorkspace,
    bootstrapFirstUseWorkspaceWithRepository,
    createFirstUseClassWithRepository,
    createFirstUseInvitationWithRepository,
    createMongooseRepository,
    enterExternalOutputGateWithRepository,
    getAvailableOwnerSetup,
    getAvailableOwnerSetupWithRepository,
    getFirstUseStateWithRepository,
    hasPendingFirstUseInvitation,
    hasPendingFirstUseInvitationWithRepository,
    listFirstUseInvitationsWithRepository,
    linkConfirmedTraceWithRepository,
    linkFirstClassroomFactWithRepository,
    reissueFirstUseInvitationWithRepository,
    revokeFirstUseInvitationWithRepository,
};
