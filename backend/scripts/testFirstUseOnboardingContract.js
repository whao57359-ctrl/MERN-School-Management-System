const assert = require("assert");
const mongoose = require("mongoose");
const {
    acceptFirstUseInvitationWithRepository,
    bootstrapFirstUseWorkspaceWithRepository,
    createFirstUseClassWithRepository,
    createFirstUseInvitationWithRepository,
    createMongooseRepository,
    enterExternalOutputGateWithRepository,
    hasPendingFirstUseInvitationWithRepository,
    getFirstUseStateWithRepository,
    linkConfirmedTraceWithRepository,
    linkFirstClassroomFactWithRepository,
} = require("../services/firstUseOnboardingService.js");
const FirstUseInvitation = require("../models/firstUseInvitationSchema.js");
const {
    TASK_TYPES,
    confirmAiDraftTraceWithRepository,
    createAiDraftTraceWithRepository,
    updateAiDraftTraceWithRepository,
} = require("../services/aiDraftTraceService.js");
const { createFirstUseOnboardingController } = require("../controllers/firstUseOnboarding-controller.js");

const clone = (value) => structuredClone(value);
const idOf = (value) => String(value?._id || value?.id || value || "");
const nextId = (data, prefix) => `${prefix}-${++data.sequence}`;

const createRepository = (box, inTransaction = false) => {
    const transact = async (work) => {
        if (inTransaction) return work(createRepository(box, true));
        const previous = box.transactionTail || Promise.resolve();
        const execution = previous.then(async () => {
            const snapshot = clone(box.data);
            const result = await work(createRepository({ ...box, data: snapshot }, true));
            box.data = snapshot;
            return result;
        });
        box.transactionTail = execution.catch(() => undefined);
        return execution;
    };
    const data = () => box.data;
    const findMembership = (membershipId) => data().memberships.find((item) => idOf(item) === idOf(membershipId)) || null;
    return {
        transaction: transact,
        getAccount: async (accountId) => data().accounts.find((item) => idOf(item) === idOf(accountId)) || null,
        getVerification: async (accountId) => data().verifications.find((item) => idOf(item.account) === idOf(accountId)) || null,
        getTeacher: async (teacherId) => data().teachers.find((item) => idOf(item) === idOf(teacherId)) || null,
        getWorkspace: async (workspaceId) => {
            box.metrics.workspaceReads += 1;
            return data().workspaces.find((item) => idOf(item) === idOf(workspaceId)) || null;
        },
        listMembershipsByAccount: async (accountId) => data().memberships.filter((item) => idOf(item.account) === idOf(accountId)),
        listActiveMemberships: async (accountId) => data().memberships.filter((item) => idOf(item.account) === idOf(accountId) && item.status === "ACTIVE"),
        getActiveMembershipByAccount: async (accountId) => data().memberships.find((item) => idOf(item.account) === idOf(accountId) && item.status === "ACTIVE") || null,
        getMembership: async (membershipId) => findMembership(membershipId),
        getMembershipForAccountWorkspace: async (accountId, workspaceId) => data().memberships.find((item) => (
            idOf(item.account) === idOf(accountId) && idOf(item.workspace) === idOf(workspaceId)
        )) || null,
        reinviteMembership: async ({ membershipId, accountId, workspaceId }) => {
            const membership = findMembership(membershipId);
            if (!membership || !sameMembership(membership, accountId, workspaceId)
                || membership.role !== "TEACHER" || membership.status !== "REMOVED") return null;
            membership.status = "INVITED";
            return membership;
        },
        listMappingsByWorkspace: async (workspaceId) => {
            box.metrics.mappingReads += 1;
            return data().mappings.filter((item) => idOf(item.workspace) === idOf(workspaceId));
        },
        listMappingsBySchool: async (schoolId) => {
            box.metrics.mappingReads += 1;
            return data().mappings.filter((item) => idOf(item.legacySchool) === idOf(schoolId));
        },
        createWorkspace: async (document) => {
            const created = { _id: nextId(data(), "workspace"), ...clone(document) };
            data().workspaces.push(created);
            return created;
        },
        createMembership: async (document) => {
            if (data().memberships.some((item) => idOf(item.account) === idOf(document.account) && idOf(item.workspace) === idOf(document.workspace))) {
                const error = new Error("duplicate membership"); error.code = 11000; throw error;
            }
            const created = { _id: nextId(data(), "membership"), ...clone(document) };
            data().memberships.push(created);
            return created;
        },
        activateMembership: async ({ membershipId, accountId, workspaceId }) => {
            const membership = findMembership(membershipId);
            if (!membership || !sameMembership(membership, accountId, workspaceId) || membership.status !== "INVITED" || membership.role !== "TEACHER") return null;
            if (data().memberships.some((item) => idOf(item.account) === idOf(accountId) && item.status === "ACTIVE")) {
                const error = new Error("duplicate active membership"); error.code = 11000; throw error;
            }
            membership.status = "ACTIVE";
            return membership;
        },
        createMapping: async (document) => {
            const created = { _id: nextId(data(), "mapping"), ...clone(document) };
            data().mappings.push(created);
            return created;
        },
        hasPendingOwnershipTransfer: async (workspaceId) => data().transfers.some((item) => idOf(item.workspace) === idOf(workspaceId) && item.status === "PENDING_TARGET_CONFIRMATION"),
        getOpenInvitation: async (workspaceId, targetAccountId) => data().invitations.find((item) => item.kind === "TEACHER_INVITATION" && idOf(item.workspace) === idOf(workspaceId) && idOf(item.targetAccount) === idOf(targetAccountId) && item.status === "INVITED" && new Date(item.expiresAt).getTime() > Date.now()) || null,
        getAnyOpenInvitationForAccount: async (accountId) => data().invitations.find((item) => item.kind === "TEACHER_INVITATION" && idOf(item.targetAccount) === idOf(accountId) && item.status === "INVITED" && new Date(item.expiresAt).getTime() > Date.now()) || null,
        getInvitationByReference: async (reference) => data().invitations.find((item) => item.inviteReference === reference) || null,
        getOwnerSetup: async (reference) => data().invitations.find((item) => (
            item.inviteReference === reference
            && ["ORGANIZATION_OWNER_SETUP", "INDEPENDENT_TEACHER_OWNER_SETUP"].includes(item.kind)
        )) || null,
        getPendingOwnerSetupForAccount: async (accountId) => data().invitations.find((item) => (
            ["ORGANIZATION_OWNER_SETUP", "INDEPENDENT_TEACHER_OWNER_SETUP"].includes(item.kind)
            && idOf(item.targetAccount) === idOf(accountId) && item.status === "ISSUED"
            && item.issuedBy === "SERVER_CONTROLLED" && new Date(item.expiresAt).getTime() > Date.now()
        )) || null,
        listPendingOwnerSetupsForAccount: async (accountId) => data().invitations.filter((item) => (
            ["ORGANIZATION_OWNER_SETUP", "INDEPENDENT_TEACHER_OWNER_SETUP"].includes(item.kind)
            && idOf(item.targetAccount) === idOf(accountId) && item.status === "ISSUED"
            && item.issuedBy === "SERVER_CONTROLLED" && item.role === "OWNER"
            && new Date(item.expiresAt).getTime() > Date.now()
        )),
        createInvitation: async (document) => {
            if (data().invitations.some((item) => item.inviteReference === document.inviteReference || (item.kind === "TEACHER_INVITATION" && document.kind === "TEACHER_INVITATION" && idOf(item.workspace) === idOf(document.workspace) && idOf(item.targetAccount) === idOf(document.targetAccount) && item.status === "INVITED"))) {
                const error = new Error("duplicate invitation"); error.code = 11000; throw error;
            }
            const created = { _id: nextId(data(), "invite"), lifecycleVersion: 0, ...clone(document) };
            data().invitations.push(created);
            return created;
        },
        acceptInvitation: async ({ invitationId, lifecycleVersion, acceptedAt, now }) => {
            const invitation = data().invitations.find((item) => idOf(item) === idOf(invitationId));
            if (!invitation || invitation.kind !== "TEACHER_INVITATION" || invitation.status !== "INVITED" || invitation.role !== "TEACHER" || invitation.lifecycleVersion !== lifecycleVersion || new Date(invitation.expiresAt).getTime() <= new Date(now).getTime()) return null;
            invitation.status = "ACCEPTED";
            invitation.acceptedAt = acceptedAt;
            invitation.consumedAt = acceptedAt;
            invitation.lifecycleVersion += 1;
            return invitation;
        },
        consumeOwnerSetup: async ({ setupId, accountId, kind, lifecycleVersion, consumedAt }) => {
            const setup = data().invitations.find((item) => idOf(item) === idOf(setupId));
            if (!setup || setup.kind !== kind || !["ORGANIZATION_OWNER_SETUP", "INDEPENDENT_TEACHER_OWNER_SETUP"].includes(setup.kind)
                || setup.issuedBy !== "SERVER_CONTROLLED" || setup.role !== "OWNER" || setup.status !== "ISSUED"
                || idOf(setup.targetAccount) !== idOf(accountId) || setup.lifecycleVersion !== lifecycleVersion
                || new Date(setup.expiresAt).getTime() <= new Date(consumedAt).getTime()) return null;
            setup.status = "CONSUMED";
            setup.consumedAt = consumedAt;
            setup.lifecycleVersion += 1;
            return setup;
        },
        listStaleInvitationsForAccount: async (accountId, now = new Date()) => data().invitations.filter((item) => (
            item.kind === "TEACHER_INVITATION" && idOf(item.targetAccount) === idOf(accountId)
            && ((item.status === "INVITED" && new Date(item.expiresAt).getTime() <= new Date(now).getTime())
                || (item.status === "REVOKED" && !item.terminalizedAt))
        )),
        terminalizeInvitationMembership: async ({ invitation, accountId, now = new Date() }) => {
            const current = data().invitations.find((item) => idOf(item) === idOf(invitation));
            if (!current || idOf(current.targetAccount) !== idOf(accountId)
                || current.lifecycleVersion !== invitation.lifecycleVersion
                || !((current.status === "INVITED" && new Date(current.expiresAt).getTime() <= new Date(now).getTime())
                    || (current.status === "REVOKED" && !current.terminalizedAt))) return null;
            const membership = findMembership(current.membership);
            if (!membership || !sameMembership(membership, accountId, current.workspace) || membership.role !== "TEACHER" || membership.status !== "INVITED") {
                const error = new Error("synthetic invitation membership mismatch"); error.code = "FIRST_USE_INVITATION_MEMBERSHIP_INVALID"; throw error;
            }
            current.status = current.status === "REVOKED" ? "REVOKED" : "EXPIRED";
            current.consumedAt = now;
            current.terminalizedAt = now;
            current.lifecycleVersion += 1;
            membership.status = "REMOVED";
            return { invitation: current, membership };
        },
        getOnboardingState: async (workspaceId) => data().states.find((item) => idOf(item.workspace) === idOf(workspaceId)) || null,
        createOnboardingState: async (document) => {
            if (data().states.some((item) => idOf(item.workspace) === idOf(document.workspace))) {
                const error = new Error("duplicate onboarding state"); error.code = 11000; throw error;
            }
            const created = { _id: nextId(data(), "onboarding"), lifecycleVersion: 0, firstClass: null, assignedMembership: null, firstClassLessonRecord: null, firstLessonKey: null, confirmedTrace: null, ...clone(document) };
            data().states.push(created);
            return created;
        },
        updateOnboardingState: async ({ workspaceId, lifecycleVersion, patch }) => {
            const state = data().states.find((item) => idOf(item.workspace) === idOf(workspaceId));
            if (!state || state.lifecycleVersion !== lifecycleVersion) return null;
            Object.assign(state, clone(patch));
            state.lifecycleVersion += 1;
            return state;
        },
        createDanceClass: async (document) => {
            const created = { _id: nextId(data(), "class"), ...clone(document) };
            data().classes.push(created);
            return created;
        },
        getDanceClass: async (classId) => data().classes.find((item) => idOf(item) === idOf(classId)) || null,
        getClassSessionReport: async (recordId) => data().reports.find((item) => idOf(item) === idOf(recordId)) || null,
        getStudentProgress: async () => null,
        getTrace: async (traceId) => data().traces.find((item) => idOf(item) === idOf(traceId)) || null,
        createTrace: async (document) => {
            const created = { _id: nextId(data(), "trace"), lifecycleVersion: 0, ...clone(document) };
            data().traces.push(created);
            return created;
        },
        compareAndSetTrace: async (filter, patch) => {
            const trace = data().traces.find((item) => idOf(item) === idOf(filter._id)
                && idOf(item.workspace) === idOf(filter.workspace) && idOf(item.school) === idOf(filter.school)
                && idOf(item.teacher) === idOf(filter.teacher) && item.status === filter.status
                && item.lifecycleVersion === filter.lifecycleVersion);
            if (!trace) return null;
            Object.assign(trace, clone(patch));
            trace.lifecycleVersion += 1;
            return trace;
        },
        createAuditEvent: async (document) => {
            if (box.failAudit) throw new Error("synthetic audit failure");
            const created = { _id: nextId(data(), "audit"), ...clone(document) };
            data().audits.push(created);
            return created;
        },
        rejectExternalOutput: async (input) => {
            box.outputCalls.push(clone(input));
            const error = new Error("synthetic external output gate");
            error.code = box.outputError || "EXTERNAL_OUTPUT_DISABLED";
            error.statusCode = 403;
            throw error;
        },
    };
};

const sameMembership = (membership, accountId, workspaceId) => (
    idOf(membership.account) === idOf(accountId) && idOf(membership.workspace) === idOf(workspaceId)
);

const contextFor = (data, { accountId, membershipId }) => {
    const account = data.accounts.find((item) => idOf(item) === accountId);
    const membership = data.memberships.find((item) => idOf(item) === membershipId);
    const workspace = data.workspaces.find((item) => idOf(item) === idOf(membership.workspace));
    const mapping = data.mappings.find((item) => idOf(item.workspace) === idOf(workspace));
    return {
        account: { id: accountId, status: account.status },
        verification: { id: `verification-${accountId}`, status: data.verifications.find((item) => idOf(item.account) === accountId).status },
        membership: { id: membershipId, role: membership.role, status: membership.status },
        workspace: { id: idOf(workspace), type: workspace.type, status: workspace.status },
        legacy: { schoolId: idOf(mapping.legacySchool), teacherId: idOf(account.legacyTeacher) },
    };
};

const expectCode = async (work, code) => {
    const error = await Promise.resolve().then(work).catch((value) => value);
    assert.equal(error?.code, code, `expected ${code}, got ${error?.code || error}`);
};

const makeFixture = () => ({
    data: {
        sequence: 20,
        accounts: [
            { _id: "account-org-owner", status: "ACTIVE", legacyTeacher: "teacher-org-owner" },
            { _id: "account-invitee", status: "ACTIVE", legacyTeacher: "teacher-invitee" },
            { _id: "account-independent", status: "ACTIVE", legacyTeacher: "teacher-independent" },
            { _id: "account-foreign", status: "ACTIVE", legacyTeacher: "teacher-foreign" },
            { _id: "account-org-bootstrap", status: "ACTIVE", legacyTeacher: "teacher-org-bootstrap" },
            { _id: "account-ordinary", status: "ACTIVE", legacyTeacher: "teacher-ordinary" },
        ],
        verifications: [
            { account: "account-org-owner", status: "APPROVED" },
            { account: "account-invitee", status: "APPROVED" },
            { account: "account-independent", status: "APPROVED" },
            { account: "account-foreign", status: "APPROVED" },
            { account: "account-org-bootstrap", status: "APPROVED" },
            { account: "account-ordinary", status: "APPROVED" },
        ],
        teachers: [
            { _id: "teacher-org-owner", school: "school-org" },
            { _id: "teacher-invitee", school: "school-org" },
            { _id: "teacher-independent", school: "school-independent" },
            { _id: "teacher-foreign", school: "school-foreign" },
            { _id: "teacher-org-bootstrap", school: "school-org-bootstrap" },
            { _id: "teacher-ordinary", school: "school-ordinary" },
        ],
        workspaces: [{ _id: "workspace-org", type: "ORGANIZATION", status: "ACTIVE", name: "synthetic-org" }],
        mappings: [{ _id: "mapping-org", workspace: "workspace-org", legacySchool: "school-org" }],
        memberships: [{ _id: "membership-org-owner", account: "account-org-owner", workspace: "workspace-org", role: "OWNER", status: "ACTIVE" }],
        invitations: [{
            _id: "organization-owner-setup",
            kind: "ORGANIZATION_OWNER_SETUP",
            targetAccount: "account-org-bootstrap",
            inviteReference: "ONB_ORG_SYNTHETIC_00000001",
            role: "OWNER",
            status: "ISSUED",
            issuedBy: "SERVER_CONTROLLED",
            expiresAt: new Date("2099-01-01T00:00:00.000Z"),
            lifecycleVersion: 0,
        }, {
            _id: "independent-owner-setup",
            kind: "INDEPENDENT_TEACHER_OWNER_SETUP",
            targetAccount: "account-independent",
            inviteReference: "ONB_IND_SYNTHETIC_00000001",
            role: "OWNER",
            status: "ISSUED",
            issuedBy: "SERVER_CONTROLLED",
            expiresAt: new Date("2099-01-01T00:00:00.000Z"),
            lifecycleVersion: 0,
        }], states: [], classes: [], reports: [], traces: [], audits: [], transfers: [],
    },
    metrics: { workspaceReads: 0, mappingReads: 0 },
    outputCalls: [],
    outputError: "",
    failAudit: false,
});

const run = async () => {
    const invalidOwnerSetup = new FirstUseInvitation({
        kind: "INDEPENDENT_TEACHER_OWNER_SETUP",
        targetAccount: "64a000000000000000000001",
        inviteReference: "ONB_IND_SYNTHETIC_00000002",
        role: "OWNER",
        status: "ISSUED",
        issuedBy: "WORKSPACE_OWNER",
        expiresAt: new Date("2099-01-01T00:00:00.000Z"),
    });
    await assert.rejects(() => invalidOwnerSetup.validate(), (error) => Boolean(error?.errors?.issuedBy));
    const originalStartSession = mongoose.startSession;
    const syntheticSession = {
        async withTransaction(work) { return work(); },
        async endSession() {},
    };
    mongoose.startSession = async () => syntheticSession;
    try {
        const mongooseRepository = createMongooseRepository();
        await mongooseRepository.transaction(async (transaction) => {
            assert.equal(typeof transaction.transaction, "function", "real repository must expose the Task 3 transaction interface");
            assert.equal(typeof transaction.listActiveMemberships, "function", "real repository must retain Task 3 active-membership reads");
            assert.equal(typeof transaction.createWorkspace, "function", "real repository must retain Task 3 workspace writes");
            assert.equal(typeof transaction.createMapping, "function", "real repository must retain Task 3 mapping writes");
            assert.equal(typeof transaction.listMembershipsByAccount, "function", "real repository must expose first-use qualification reads");
            assert.equal(typeof transaction.getOwnerSetup, "function", "real repository must expose server-controlled owner setup reads");
            assert.equal(typeof transaction.listPendingOwnerSetupsForAccount, "function", "real repository must detect conflicting owner setup entitlements");
            assert.equal(typeof transaction.consumeOwnerSetup, "function", "real repository must expose owner setup CAS consumption");
            assert.equal(typeof transaction.terminalizeInvitationMembership, "function", "real repository must atomically terminalize stale invitation membership pairs");
            assert.equal(transaction.getAccount("64a000000000000000000001").getOptions().session, syntheticSession, "real repository account reads must bind the transaction session");
            assert.equal(transaction.getOnboardingState("64a000000000000000000001").getOptions().session, syntheticSession, "first-use state reads must bind the transaction session");
            assert.equal(transaction.getOwnerSetup("ONB_IND_SYNTHETIC_00000001").getOptions().session, syntheticSession, "owner setup reads must bind the transaction session");
            assert.equal(transaction.getMembershipForAccountWorkspace("64a000000000000000000001", "64a000000000000000000002").getOptions().session, syntheticSession, "membership lifecycle reads must bind the transaction session");
        });
    } finally {
        mongoose.startSession = originalStartSession;
    }

    const box = makeFixture();
    const repository = createRepository(box);
    const orgOwner = contextFor(box.data, { accountId: "account-org-owner", membershipId: "membership-org-owner" });

    const independentResults = await Promise.allSettled([
        bootstrapFirstUseWorkspaceWithRepository(repository, {
            accountId: "account-independent",
            payload: { name: "synthetic-independent", organizationOwnerSetupReference: "ONB_IND_SYNTHETIC_00000001" },
        }),
        bootstrapFirstUseWorkspaceWithRepository(repository, {
            accountId: "account-independent",
            payload: { name: "synthetic-independent-replay", organizationOwnerSetupReference: "ONB_IND_SYNTHETIC_00000001" },
        }),
    ]);
    assert.equal(independentResults.filter((result) => result.status === "fulfilled").length, 1, "concurrent independent bootstrap must create only one workspace");
    assert.equal(independentResults.filter((result) => result.status === "rejected").length, 1, "concurrent independent bootstrap must fail closed after the first owner is created");
    const independent = independentResults.find((result) => result.status === "fulfilled").value;
    assert.equal(independent.membership.role, "OWNER");
    assert.equal(independent.workspace.type, "INDEPENDENT_TEACHER");

    await expectCode(() => bootstrapFirstUseWorkspaceWithRepository(repository, {
        accountId: "account-ordinary",
        payload: { type: "ORGANIZATION", name: "forged-organization" },
    }), "FIRST_USE_PAYLOAD_FIELD_FORBIDDEN");
    await expectCode(() => bootstrapFirstUseWorkspaceWithRepository(repository, {
        accountId: "account-ordinary",
        payload: { name: "forged-organization", organizationOwnerSetupReference: "ONB_ORG_SYNTHETIC_00000001" },
    }), "FIRST_USE_OWNER_SETUP_INVALID");
    box.data.invitations.push({
        _id: "forged-owner-setup",
        kind: "INDEPENDENT_TEACHER_OWNER_SETUP",
        targetAccount: "account-ordinary",
        inviteReference: "ONB_IND_FORGED_000000001",
        role: "OWNER",
        status: "ISSUED",
        issuedBy: "WORKSPACE_OWNER",
        expiresAt: new Date("2099-01-01T00:00:00.000Z"),
        lifecycleVersion: 0,
    });
    await expectCode(() => bootstrapFirstUseWorkspaceWithRepository(repository, {
        accountId: "account-ordinary",
        payload: { name: "forged-independent", organizationOwnerSetupReference: "ONB_IND_FORGED_000000001" },
    }), "FIRST_USE_OWNER_SETUP_INVALID");
    box.data.invitations.push({
        _id: "ordinary-setup-a", kind: "INDEPENDENT_TEACHER_OWNER_SETUP", targetAccount: "account-ordinary",
        inviteReference: "ONB_IND_CONFLICT_00000001", role: "OWNER", status: "ISSUED", issuedBy: "SERVER_CONTROLLED",
        expiresAt: new Date("2099-01-01T00:00:00.000Z"), lifecycleVersion: 0,
    }, {
        _id: "ordinary-setup-b", kind: "ORGANIZATION_OWNER_SETUP", targetAccount: "account-ordinary",
        inviteReference: "ONB_ORG_CONFLICT_00000001", role: "OWNER", status: "ISSUED", issuedBy: "SERVER_CONTROLLED",
        expiresAt: new Date("2099-01-01T00:00:00.000Z"), lifecycleVersion: 0,
    });
    await expectCode(() => bootstrapFirstUseWorkspaceWithRepository(repository, {
        accountId: "account-ordinary",
        payload: { name: "conflicting-owner-setup", organizationOwnerSetupReference: "ONB_IND_CONFLICT_00000001" },
    }), "FIRST_USE_OWNER_SETUP_CONFLICT");
    const organizationBootstrap = await bootstrapFirstUseWorkspaceWithRepository(repository, {
        accountId: "account-org-bootstrap",
        payload: { name: "synthetic-organization", organizationOwnerSetupReference: "ONB_ORG_SYNTHETIC_00000001" },
    });
    assert.equal(organizationBootstrap.workspace.type, "ORGANIZATION");
    assert.equal(box.data.invitations.find((item) => item._id === "organization-owner-setup").status, "CONSUMED", "organization entitlement must be consumed exactly once");

    let invitation = await createFirstUseInvitationWithRepository(repository, {
        context: orgOwner,
        payload: { targetAccountId: "account-invitee" },
    });
    assert.match(invitation.inviteReference, /^ONB_INV_[A-Z0-9_-]{16,96}$/);
    assert.deepEqual(await createFirstUseInvitationWithRepository(repository, {
        context: orgOwner,
        payload: { targetAccountId: "account-invitee" },
    }), invitation);
    await expectCode(() => bootstrapFirstUseWorkspaceWithRepository(repository, {
        accountId: "account-invitee",
        payload: { name: "forbidden", organizationOwnerSetupReference: "ONB_IND_SYNTHETIC_00000001" },
    }), "FIRST_USE_INVITATION_JOIN_REQUIRED");
    await expectCode(() => createFirstUseInvitationWithRepository(repository, {
        context: orgOwner,
        payload: { targetAccountId: "account-invitee", role: "OWNER" },
    }), "FIRST_USE_TRUSTED_CONTEXT_FIELD_FORBIDDEN");
    await expectCode(() => createFirstUseInvitationWithRepository(repository, {
        context: orgOwner,
        payload: { targetAccountId: "account-foreign" },
    }), "FIRST_USE_INVITEE_TEACHER_MAPPING_INVALID");
    await expectCode(() => acceptFirstUseInvitationWithRepository(repository, {
        accountId: "account-foreign",
        payload: { inviteReference: invitation.inviteReference },
    }), "FIRST_USE_INVITATION_NOT_AVAILABLE");
    const storedInvitation = box.data.invitations.find((item) => item.inviteReference === invitation.inviteReference);
    storedInvitation.status = "REVOKED";
    await expectCode(() => acceptFirstUseInvitationWithRepository(repository, {
        accountId: "account-invitee",
        payload: { inviteReference: invitation.inviteReference },
    }), "FIRST_USE_INVITATION_NOT_AVAILABLE");
    const revokedMembership = box.data.memberships.find((item) => idOf(item.account) === "account-invitee");
    assert.equal(revokedMembership.status, "REMOVED", "revoked invitations must terminalize their paired membership");
    assert.equal(await hasPendingFirstUseInvitationWithRepository(repository, { accountId: "account-invitee" }), false, "revoked invitation must no longer appear as an open login invitation");
    invitation = await createFirstUseInvitationWithRepository(repository, {
        context: orgOwner,
        payload: { targetAccountId: "account-invitee" },
    });
    const expiredInvitation = box.data.invitations.find((item) => item.inviteReference === invitation.inviteReference);
    expiredInvitation.expiresAt = new Date("2000-01-01T00:00:00.000Z");
    await expectCode(() => acceptFirstUseInvitationWithRepository(repository, {
        accountId: "account-invitee",
        payload: { inviteReference: invitation.inviteReference },
    }), "FIRST_USE_INVITATION_NOT_AVAILABLE");
    assert.equal(revokedMembership.status, "REMOVED", "expired invitations must not leave an INVITED membership behind");
    assert.equal(await hasPendingFirstUseInvitationWithRepository(repository, { accountId: "account-invitee" }), false, "expired invitation must no longer appear as an open login invitation");
    invitation = await createFirstUseInvitationWithRepository(repository, {
        context: orgOwner,
        payload: { targetAccountId: "account-invitee" },
    });
    box.data.workspaces[0].status = "SUSPENDED";
    await expectCode(() => acceptFirstUseInvitationWithRepository(repository, {
        accountId: "account-invitee",
        payload: { inviteReference: invitation.inviteReference },
    }), "FIRST_USE_INVITATION_WORKSPACE_NOT_ACTIVE");
    box.data.workspaces[0].status = "ACTIVE";
    box.data.transfers.push({ workspace: "workspace-org", status: "PENDING_TARGET_CONFIRMATION" });
    await expectCode(() => acceptFirstUseInvitationWithRepository(repository, {
        accountId: "account-invitee",
        payload: { inviteReference: invitation.inviteReference },
    }), "FIRST_USE_OWNER_TRANSFER_PENDING");
    box.data.transfers.length = 0;
    const acceptanceResults = await Promise.allSettled([
        acceptFirstUseInvitationWithRepository(repository, {
            accountId: "account-invitee",
            payload: { inviteReference: invitation.inviteReference },
        }),
        acceptFirstUseInvitationWithRepository(repository, {
            accountId: "account-invitee",
            payload: { inviteReference: invitation.inviteReference },
        }),
    ]);
    assert.equal(acceptanceResults.filter((result) => result.status === "fulfilled").length, 1, "concurrent invitation acceptance must consume exactly once");
    assert.equal(acceptanceResults.filter((result) => result.status === "rejected").length, 1, "second concurrent invitation acceptance must fail closed");
    await expectCode(() => acceptFirstUseInvitationWithRepository(repository, {
        accountId: "account-invitee",
        payload: { inviteReference: invitation.inviteReference },
    }), "FIRST_USE_INVITATION_NOT_AVAILABLE");
    const inviteeMembership = box.data.memberships.find((item) => idOf(item.account) === "account-invitee");
    const invitee = contextFor(box.data, { accountId: "account-invitee", membershipId: idOf(inviteeMembership) });
    assert.equal(invitee.membership.status, "ACTIVE");
    await expectCode(() => createFirstUseInvitationWithRepository(repository, {
        context: invitee,
        payload: { targetAccountId: "account-foreign" },
    }), "FIRST_USE_OWNER_REQUIRED");
    await expectCode(() => createFirstUseClassWithRepository(repository, {
        context: invitee,
        payload: { className: "synthetic-class", danceStyle: "拉丁舞", level: "初级", dayOfWeek: "周一", startTime: "10:00", endTime: "11:00" },
    }), "FIRST_USE_OWNER_REQUIRED");

    const classInput = { className: "synthetic-class", danceStyle: "拉丁舞", level: "初级", dayOfWeek: "周一", startTime: "10:00", endTime: "11:00", inviteReference: invitation.inviteReference };
    const classResults = await Promise.allSettled([
        createFirstUseClassWithRepository(repository, { context: orgOwner, payload: classInput }),
        createFirstUseClassWithRepository(repository, { context: orgOwner, payload: classInput }),
    ]);
    assert.equal(classResults.filter((result) => result.status === "fulfilled").length, 1, "concurrent class assignment must create only one first class");
    assert.equal(classResults.filter((result) => result.status === "rejected").length, 1, "a stale Owner retry must fail after the class is assigned to the invited teacher");
    const classState = classResults.find((result) => result.status === "fulfilled").value;
    assert.equal(classState.status, "WAITING_FIRST_CLASSROOM_FACT");
    assert.equal(box.data.classes.length, 1);
    assert.equal(idOf(box.data.classes[0].teacher), "teacher-invitee");
    await expectCode(() => createFirstUseClassWithRepository(repository, { context: orgOwner, payload: classInput }), "FIRST_USE_ASSIGNED_MEMBERSHIP_INVALID");
    assert.equal(box.data.classes.length, 1);

    box.data.transfers.push({ workspace: "workspace-org", status: "PENDING_TARGET_CONFIRMATION" });
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: orgOwner }), "FIRST_USE_OWNER_TRANSFER_PENDING");
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: invitee }), "FIRST_USE_OWNER_TRANSFER_PENDING");
    box.data.transfers.length = 0;
    const workspaceReadsBefore = box.metrics.workspaceReads;
    const mappingReadsBefore = box.metrics.mappingReads;
    await getFirstUseStateWithRepository(repository, { context: invitee });
    assert.ok(box.metrics.workspaceReads > workspaceReadsBefore, "state reads must re-read the current Workspace rather than trust request context");
    assert.ok(box.metrics.mappingReads > mappingReadsBefore, "state reads must re-read the unique Workspace-to-School mapping");
    box.data.workspaces[0].status = "SUSPENDED";
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: invitee }), "FIRST_USE_WORKSPACE_CONTEXT_STALE");
    box.data.workspaces[0].status = "ACTIVE";
    box.data.mappings.push({ _id: "mapping-org-duplicate", workspace: "workspace-org", legacySchool: "school-org" });
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: invitee }), "FIRST_USE_WORKSPACE_CONTEXT_STALE");
    box.data.mappings.pop();
    const mappedSchool = box.data.mappings[0].legacySchool;
    box.data.mappings[0].legacySchool = "school-reassigned";
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: invitee }), "FIRST_USE_WORKSPACE_CONTEXT_STALE");
    box.data.mappings[0].legacySchool = mappedSchool;
    await expectCode(() => createFirstUseClassWithRepository(repository, {
        context: orgOwner,
        payload: { ...classInput, workspaceId: "workspace-foreign" },
    }), "FIRST_USE_TRUSTED_CONTEXT_FIELD_FORBIDDEN");

    const danceClass = box.data.classes[0];
    const currentInviteeMembership = box.data.memberships.find((item) => idOf(item.account) === "account-invitee");
    const originalAssignedMembershipStatus = currentInviteeMembership.status;
    currentInviteeMembership.status = "SUSPENDED";
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: invitee }), "FIRST_USE_WORKSPACE_CONTEXT_STALE");
    currentInviteeMembership.status = originalAssignedMembershipStatus;

    box.data.accounts.push({ _id: "account-unassigned", status: "ACTIVE", legacyTeacher: "teacher-unassigned" });
    box.data.verifications.push({ account: "account-unassigned", status: "APPROVED" });
    box.data.teachers.push({ _id: "teacher-unassigned", school: "school-org" });
    box.data.memberships.push({ _id: "membership-unassigned", account: "account-unassigned", workspace: "workspace-org", role: "TEACHER", status: "ACTIVE" });
    const unassignedTeacher = contextFor(box.data, { accountId: "account-unassigned", membershipId: "membership-unassigned" });
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: unassignedTeacher }), "FIRST_USE_ASSIGNED_MEMBERSHIP_INVALID");

    const originalClassTeacher = danceClass.teacher;
    danceClass.teacher = "teacher-org-owner";
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: invitee }), "FIRST_USE_CLASS_SOURCE_STALE");
    danceClass.teacher = originalClassTeacher;

    const record = {
        _id: "class-record-1",
        danceClass: idOf(danceClass),
        school: "school-org",
        teacher: "teacher-invitee",
        lessonKey: `native-v1|${idOf(danceClass)}|2026-01-01|10:00|11:00`,
        danceTypes: ["拉丁舞"],
        actions: [{ name: "合成基础动作" }],
        trainingFocus: "合成课堂重点",
        classObservationText: "合成班级观察",
        classroomFactContract: { version: "classroom-fact-v1", scope: "CLASS", source: "teacher_confirmed", confirmedAt: new Date("2026-01-01T00:00:00.000Z") },
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    };
    box.data.reports.push(record);
    const factState = await linkFirstClassroomFactWithRepository(repository, { context: invitee, classLessonRecordId: record._id });
    assert.equal(factState.status, "WAITING_DRAFT_CONFIRMATION");
    assert.equal(box.data.states[0].firstLessonKey, record.lessonKey, "the first lesson identity must be fixed by the server");
    assert.equal((await linkFirstClassroomFactWithRepository(repository, { context: invitee, classLessonRecordId: record._id })).firstClassLessonRecordId, record._id);
    box.data.reports.push({ ...clone(record), _id: "class-record-2", lessonKey: `${record.lessonKey}-other` });
    await expectCode(() => linkFirstClassroomFactWithRepository(repository, { context: invitee, classLessonRecordId: "class-record-2" }), "FIRST_USE_LESSON_REBIND_FORBIDDEN");
    const currentRecord = box.data.reports.find((item) => idOf(item) === record._id);
    const originalLessonKey = currentRecord.lessonKey;
    currentRecord.lessonKey = `${originalLessonKey}-stale`;
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: invitee }), "FIRST_USE_LESSON_SOURCE_STALE");
    currentRecord.lessonKey = originalLessonKey;

    const generated = await createAiDraftTraceWithRepository(repository, {
        context: invitee,
        taskType: TASK_TYPES.CLASS_GROUP_MESSAGE,
        payload: { classLessonRecordId: record._id },
    });
    const edited = await updateAiDraftTraceWithRepository(repository, {
        context: invitee,
        traceId: generated.id || generated._id,
        teacherEditedDraft: "合成老师修改稿",
    });
    const confirmed = await confirmAiDraftTraceWithRepository(repository, {
        context: invitee,
        traceId: edited.id || edited._id,
    });
    assert.equal(confirmed.status, "CONFIRMED");
    const traceState = await linkConfirmedTraceWithRepository(repository, { context: invitee, traceId: confirmed.id || confirmed._id });
    assert.equal(traceState.confirmedTraceId, confirmed.id || confirmed._id);
    assert.equal((await linkConfirmedTraceWithRepository(repository, { context: invitee, traceId: confirmed.id || confirmed._id })).confirmedTraceId, confirmed.id || confirmed._id);
    const trace = box.data.traces.find((item) => idOf(item) === idOf(confirmed));
    trace.contextLevel = "LOW_CONTEXT";
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: invitee }), "FIRST_USE_TRACE_CONTEXT_FORBIDDEN");
    trace.contextLevel = "NORMAL";

    const externalState = await enterExternalOutputGateWithRepository(repository, { context: invitee, traceId: idOf(confirmed) });
    assert.equal(externalState.status, "WAITING_EXTERNAL_OUTPUT_GATE");
    assert.equal(externalState.directUseApproved, false);
    assert.equal(externalState.terminal, false);
    assert.deepEqual(box.outputCalls[0].payload, { traceId: idOf(confirmed), channel: "class_group_copy" });
    box.outputError = "AI_EXTERNAL_OUTPUT_SOURCE_STALE";
    await expectCode(() => enterExternalOutputGateWithRepository(repository, { context: invitee, traceId: idOf(confirmed) }), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");
    box.outputError = "";

    const inactiveContext = clone(invitee);
    inactiveContext.membership.status = "SUSPENDED";
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: inactiveContext }), "FIRST_USE_MEMBERSHIP_NOT_ACTIVE");
    const unverifiedContext = clone(invitee);
    unverifiedContext.verification.status = "PENDING";
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: unverifiedContext }), "FIRST_USE_VERIFICATION_NOT_APPROVED");
    const inactiveAccountContext = clone(invitee);
    inactiveAccountContext.account.status = "DEACTIVATED";
    await expectCode(() => getFirstUseStateWithRepository(repository, { context: inactiveAccountContext }), "FIRST_USE_ACCOUNT_NOT_ACTIVE");

    const isolated = makeFixture();
    const isolatedRepo = createRepository(isolated);
    const isolatedOwner = contextFor(isolated.data, { accountId: "account-org-owner", membershipId: "membership-org-owner" });
    isolated.failAudit = true;
    await assert.rejects(() => createFirstUseClassWithRepository(isolatedRepo, {
        context: isolatedOwner,
        payload: { className: "rollback-class", danceStyle: "拉丁舞", level: "初级", dayOfWeek: "周二", startTime: "10:00", endTime: "11:00" },
    }));
    assert.equal(isolated.data.classes.length, 0);
    assert.equal(isolated.data.states.length, 0);

    const controller = createFirstUseOnboardingController({ repository });
    const response = { statusCode: 200, body: null, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
    await controller.createClass({ workspaceContext: invitee, body: classInput }, response);
    assert.equal(response.statusCode, 403);
    assert.equal(response.body.code, "FIRST_USE_OWNER_REQUIRED");
    console.log("Task 9 first-use onboarding synthetic contract: PASS");
};

run().catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
});
