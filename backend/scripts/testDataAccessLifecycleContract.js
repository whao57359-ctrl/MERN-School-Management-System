const assert = require("assert");
const Account = require("../models/accountSchema.js");
const AccountVerification = require("../models/accountVerificationSchema.js");
const Workspace = require("../models/workspaceSchema.js");
const WorkspaceMembership = require("../models/workspaceMembershipSchema.js");
const WorkspaceOwnershipTransfer = require(
    "../models/workspaceOwnershipTransferSchema.js"
);
const WorkspaceLifecycleAuditEvent = require(
    "../models/workspaceLifecycleAuditEventSchema.js"
);
const {
    changeMembershipStatusWithRepository,
    confirmOwnershipTransferWithRepository,
    initiateOwnershipTransferWithRepository,
    leaveWorkspaceWithRepository,
    loadGuardedActor,
    updateAccountLifecycleWithRepository,
} = require("../services/workspaceLifecycleService.js");

const idOf = (value) => String(value?._id || value?.id || value || "");
const clone = (value) => JSON.parse(JSON.stringify(value));

const baseState = () => ({
    workspaces: [
        { _id: "workspace-1", name: "Synthetic A", type: "ORGANIZATION", status: "ACTIVE", lifecycleVersion: 0 },
        { _id: "workspace-2", name: "Synthetic B", type: "ORGANIZATION", status: "ACTIVE", lifecycleVersion: 0 },
    ],
    accounts: [
        { _id: "account-owner", status: "ACTIVE" },
        { _id: "account-teacher", status: "ACTIVE" },
        { _id: "account-other-owner", status: "ACTIVE" },
        { _id: "account-teacher-2", status: "ACTIVE" },
    ],
    verifications: [
        { _id: "verification-owner", account: "account-owner", status: "APPROVED" },
        { _id: "verification-teacher", account: "account-teacher", status: "APPROVED" },
        { _id: "verification-other", account: "account-other-owner", status: "APPROVED" },
        { _id: "verification-teacher-2", account: "account-teacher-2", status: "APPROVED" },
    ],
    memberships: [
        { _id: "membership-owner", account: "account-owner", workspace: "workspace-1", role: "OWNER", status: "ACTIVE" },
        { _id: "membership-teacher", account: "account-teacher", workspace: "workspace-1", role: "TEACHER", status: "ACTIVE" },
        { _id: "membership-other-owner", account: "account-other-owner", workspace: "workspace-2", role: "OWNER", status: "ACTIVE" },
        { _id: "membership-teacher-2", account: "account-teacher-2", workspace: "workspace-1", role: "TEACHER", status: "ACTIVE" },
    ],
    mappings: [
        { _id: "mapping-1", workspace: "workspace-1", legacySchool: "school-1" },
        { _id: "mapping-2", workspace: "workspace-2", legacySchool: "school-2" },
    ],
    transfers: [],
    auditEvents: [],
    operations: [],
    nextTransferId: 1,
    nextAuditId: 1,
});

const replaceState = (target, source) => {
    for (const key of Object.keys(target)) delete target[key];
    Object.assign(target, source);
};

const createRepository = (state) => {
    const repository = {
        transaction: async (work) => {
            const draft = clone(state);
            const result = await work(createRepository(draft));
            replaceState(state, draft);
            return result;
        },
        async bumpWorkspaceLifecycleVersion(workspaceId) {
            state.operations.push(`guard:${idOf(workspaceId)}`);
            const workspace = state.workspaces.find(
                (item) => idOf(item) === idOf(workspaceId) && item.status === "ACTIVE"
            );
            if (!workspace) return null;
            workspace.lifecycleVersion += 1;
            return clone(workspace);
        },
        async getAccount(accountId) {
            return clone(state.accounts.find(
                (item) => idOf(item) === idOf(accountId)
            ) || null);
        },
        async getVerification(accountId) {
            return clone(state.verifications.find(
                (item) => idOf(item.account) === idOf(accountId)
            ) || null);
        },
        async getMembership(membershipId) {
            return clone(state.memberships.find(
                (item) => idOf(item) === idOf(membershipId)
            ) || null);
        },
        async listActiveOwners(workspaceId) {
            return clone(state.memberships.filter(
                (item) => idOf(item.workspace) === idOf(workspaceId)
                    && item.role === "OWNER"
                    && item.status === "ACTIVE"
            ));
        },
        async listMappingsByWorkspace(workspaceId) {
            return clone(state.mappings.filter(
                (item) => idOf(item.workspace) === idOf(workspaceId)
            ));
        },
        async listMappingsBySchool(schoolId) {
            return clone(state.mappings.filter(
                (item) => idOf(item.legacySchool) === idOf(schoolId)
            ));
        },
        async getPendingOwnershipTransfer(workspaceId) {
            return clone(state.transfers.find(
                (item) => idOf(item.workspace) === idOf(workspaceId)
                    && item.status === "PENDING_TARGET_CONFIRMATION"
            ) || null);
        },
        async getOwnershipTransfer(transferId) {
            return clone(state.transfers.find(
                (item) => idOf(item) === idOf(transferId)
            ) || null);
        },
        async updateMembership(membershipId, update) {
            state.operations.push(`membership:${idOf(membershipId)}`);
            const membership = state.memberships.find(
                (item) => idOf(item) === idOf(membershipId)
            );
            Object.assign(membership, clone(update));
            return clone(membership);
        },
        async updateAccount(accountId, update) {
            state.operations.push(`account:${idOf(accountId)}`);
            const account = state.accounts.find(
                (item) => idOf(item) === idOf(accountId)
            );
            Object.assign(account, clone(update));
            return clone(account);
        },
        async createOwnershipTransfer(document) {
            state.operations.push("transfer:create");
            const transfer = {
                _id: `transfer-${state.nextTransferId++}`,
                ...clone(document),
            };
            state.transfers.push(transfer);
            return clone(transfer);
        },
        async updateOwnershipTransfer(transferId, update) {
            state.operations.push(`transfer:${idOf(transferId)}`);
            const transfer = state.transfers.find(
                (item) => idOf(item) === idOf(transferId)
            );
            Object.assign(transfer, clone(update));
            return clone(transfer);
        },
        async createAuditEvent(document) {
            state.operations.push(`audit:${document.eventType}`);
            const event = {
                _id: `audit-${state.nextAuditId++}`,
                ...clone(document),
            };
            state.auditEvents.push(event);
            return clone(event);
        },
    };
    return repository;
};

const contextFor = (state, membershipId, schoolId = "school-1") => {
    const membership = state.memberships.find(
        (item) => idOf(item) === idOf(membershipId)
    );
    const account = state.accounts.find(
        (item) => idOf(item) === idOf(membership.account)
    );
    const workspace = state.workspaces.find(
        (item) => idOf(item) === idOf(membership.workspace)
    );
    return {
        account: { id: idOf(account), status: account.status },
        verification: { status: "APPROVED" },
        membership: {
            id: idOf(membership),
            role: membership.role,
            status: membership.status,
        },
        workspace: {
            id: idOf(workspace),
            status: workspace.status,
            type: workspace.type,
        },
        legacy: { schoolId, teacherId: `teacher-${idOf(account)}` },
    };
};

const expectCode = async (code, work) => {
    let thrown = null;
    try {
        await work();
    } catch (error) {
        thrown = error;
    }
    assert(thrown, `Expected ${code}`);
    assert.equal(thrown.code, code);
};

const indexByName = (model, name) => (
    model.schema.indexes().find(([, options]) => options.name === name)
);

const initiatePendingTransfer = (repository, state) => (
    initiateOwnershipTransferWithRepository(repository, {
        context: contextFor(state, "membership-owner"),
        payload: { targetMembershipId: "membership-teacher" },
    })
);

const assertCancelledThenCanReinitiate = async (
    state,
    repository,
    transferId,
    reasonCode
) => {
    const cancelled = state.transfers.find(
        (item) => idOf(item) === idOf(transferId)
    );
    assert.equal(cancelled.status, "CANCELLED");
    const cancellationEvent = state.auditEvents.find(
        (item) => item.eventType === "OWNER_TRANSFER_CANCELLED"
    );
    assert(cancellationEvent);
    assert.equal(cancellationEvent.reasonCode, reasonCode);
    assert.equal(
        idOf(cancellationEvent.ownershipTransfer),
        idOf(transferId)
    );
    assert.equal(
        cancellationEvent.fromStatus,
        "PENDING_TARGET_CONFIRMATION"
    );
    assert.equal(cancellationEvent.toStatus, "CANCELLED");
    const replacement = await initiateOwnershipTransferWithRepository(
        repository,
        {
            context: contextFor(state, "membership-owner"),
            payload: { targetMembershipId: "membership-teacher-2" },
        }
    );
    assert.equal(
        replacement.transfer.status,
        "PENDING_TARGET_CONFIRMATION"
    );
    assert.equal(
        idOf(replacement.transfer.toMembership),
        "membership-teacher-2"
    );
};

const main = async () => {
    assert.deepEqual(Account.schema.path("status").enumValues, [
        "ACTIVE", "SUSPENDED", "DEACTIVATED", "DELETED",
    ]);
    assert.deepEqual(AccountVerification.schema.path("status").enumValues, [
        "PENDING", "APPROVED", "REJECTED", "EXPIRED",
    ]);
    assert.deepEqual(WorkspaceMembership.schema.path("status").enumValues, [
        "INVITED", "PENDING_JOIN", "ACTIVE", "SUSPENDED", "REMOVED", "TRANSFERRED",
    ]);
    assert.equal(Workspace.schema.path("lifecycleVersion").defaultValue, 0);
    const pendingTransferIndex = indexByName(
        WorkspaceOwnershipTransfer,
        "uniq_pending_owner_transfer_per_workspace"
    );
    assert(pendingTransferIndex);
    assert.deepEqual(
        pendingTransferIndex[1].partialFilterExpression,
        { status: "PENDING_TARGET_CONFIRMATION" }
    );
    assert(indexByName(
        WorkspaceLifecycleAuditEvent,
        "workspace_lifecycle_audit_timeline"
    ));
    assert(
        WorkspaceLifecycleAuditEvent.schema.path("eventType").enumValues
            .includes("OWNER_TRANSFER_CANCELLED")
    );
    assert(
        WorkspaceLifecycleAuditEvent.schema.path("reasonCode").enumValues
            .includes("TARGET_ACCOUNT_DELETED")
    );

    {
        const state = baseState();
        const repository = createRepository(state);
        await expectCode("TRUSTED_CONTEXT_FIELD_FORBIDDEN", () => (
            leaveWorkspaceWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                payload: { workspaceId: "workspace-2" },
            })
        ));
        assert.equal(state.operations.length, 0);
    }

    {
        const state = baseState();
        const repository = createRepository(state);
        await expectCode("WORKSPACE_SCHOOL_CONTEXT_CONFLICT", () => (
            loadGuardedActor(
                repository,
                contextFor(state, "membership-owner", "school-2")
            )
        ));
        assert.equal(state.workspaces[0].lifecycleVersion, 1);
    }

    for (const status of ["SUSPENDED", "REMOVED"]) {
        const state = baseState();
        const repository = createRepository(state);
        await expectCode("LAST_ACTIVE_OWNER_PROTECTED", () => (
            changeMembershipStatusWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                membershipId: "membership-owner",
                payload: { status },
            })
        ));
        assert.equal(state.memberships[0].status, "ACTIVE");
        assert.equal(state.workspaces[0].lifecycleVersion, 0);
    }

    {
        const state = baseState();
        const repository = createRepository(state);
        await expectCode("LAST_ACTIVE_OWNER_PROTECTED", () => (
            leaveWorkspaceWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
            })
        ));
        assert.equal(state.memberships[0].status, "ACTIVE");
        assert.equal(state.auditEvents.length, 0);
    }

    for (const status of ["SUSPENDED", "DEACTIVATED", "DELETED"]) {
        const state = baseState();
        const repository = createRepository(state);
        await expectCode("LAST_ACTIVE_OWNER_PROTECTED", () => (
            updateAccountLifecycleWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                payload: { status },
            })
        ));
        assert.equal(state.accounts[0].status, "ACTIVE");
        assert.equal(state.memberships[0].status, "ACTIVE");
    }

    {
        const state = baseState();
        const repository = createRepository(state);
        await expectCode("WORKSPACE_RESOURCE_FORBIDDEN", () => (
            changeMembershipStatusWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                membershipId: "membership-other-owner",
                payload: { status: "REMOVED" },
            })
        ));
        assert.equal(state.memberships[2].status, "ACTIVE");
    }

    {
        const state = baseState();
        const repository = createRepository(state);
        await expectCode("WORKSPACE_OWNER_REQUIRED", () => (
            changeMembershipStatusWithRepository(repository, {
                context: contextFor(state, "membership-teacher"),
                membershipId: "membership-owner",
                payload: { status: "SUSPENDED" },
            })
        ));
    }

    {
        const state = baseState();
        const repository = createRepository(state);
        for (const status of ["SUSPENDED", "REMOVED"]) {
            const targetState = status === "SUSPENDED" ? state : baseState();
            const targetRepository = status === "SUSPENDED"
                ? repository
                : createRepository(targetState);
            const result = await changeMembershipStatusWithRepository(
                targetRepository,
                {
                    context: contextFor(targetState, "membership-owner"),
                    membershipId: "membership-teacher",
                    payload: { status },
                }
            );
            assert.equal(result.membership.status, status);
            assert.equal(
                targetState.auditEvents[0].eventType,
                status === "SUSPENDED"
                    ? "MEMBERSHIP_SUSPENDED"
                    : "MEMBERSHIP_REMOVED"
            );
            assert.equal(targetState.operations[0], "guard:workspace-1");
            await expectCode("MEMBERSHIP_NOT_ACTIVE", () => (
                loadGuardedActor(
                    targetRepository,
                    contextFor(targetState, "membership-teacher")
                )
            ));
        }
    }

    for (const status of ["SUSPENDED", "DEACTIVATED", "DELETED"]) {
        const state = baseState();
        state.memberships[1].role = "OWNER";
        const repository = createRepository(state);
        const result = await updateAccountLifecycleWithRepository(repository, {
            context: contextFor(state, "membership-owner"),
            payload: { status },
        });
        assert.equal(result.account.status, status);
        assert.equal(
            result.membership.status,
            status === "DELETED" ? "REMOVED" : "SUSPENDED"
        );
        assert.equal(state.auditEvents[0].eventType, `ACCOUNT_${status}`);
        await expectCode("ACCOUNT_NOT_ACTIVE", () => (
            loadGuardedActor(
                repository,
                contextFor(state, "membership-owner")
            )
        ));
    }

    {
        const state = baseState();
        state.memberships[1].role = "OWNER";
        const repository = createRepository(state);
        const result = await leaveWorkspaceWithRepository(repository, {
            context: contextFor(state, "membership-owner"),
        });
        assert.equal(result.membership.status, "REMOVED");
        assert.equal(state.auditEvents[0].eventType, "MEMBERSHIP_LEFT");
        assert.equal(
            state.memberships.filter(
                (item) => item.workspace === "workspace-1"
                    && item.status === "ACTIVE"
                    && item.role === "OWNER"
            ).length,
            1
        );
    }

    {
        const state = baseState();
        const repository = createRepository(state);
        const initiated = await initiatePendingTransfer(repository, state);
        await leaveWorkspaceWithRepository(repository, {
            context: contextFor(state, "membership-teacher"),
        });
        await assertCancelledThenCanReinitiate(
            state,
            repository,
            initiated.transfer._id,
            "TARGET_MEMBERSHIP_LEFT"
        );
    }

    for (const status of ["SUSPENDED", "REMOVED"]) {
        const state = baseState();
        const repository = createRepository(state);
        const initiated = await initiatePendingTransfer(repository, state);
        await changeMembershipStatusWithRepository(repository, {
            context: contextFor(state, "membership-owner"),
            membershipId: "membership-teacher",
            payload: { status },
        });
        await assertCancelledThenCanReinitiate(
            state,
            repository,
            initiated.transfer._id,
            `TARGET_MEMBERSHIP_${status}`
        );
    }

    for (const status of ["SUSPENDED", "DEACTIVATED", "DELETED"]) {
        const state = baseState();
        const repository = createRepository(state);
        const initiated = await initiatePendingTransfer(repository, state);
        await updateAccountLifecycleWithRepository(repository, {
            context: contextFor(state, "membership-teacher"),
            payload: { status },
        });
        await assertCancelledThenCanReinitiate(
            state,
            repository,
            initiated.transfer._id,
            `TARGET_ACCOUNT_${status}`
        );
    }

    {
        const state = baseState();
        const repository = createRepository(state);
        const initiated = await initiatePendingTransfer(repository, state);
        await expectCode("LAST_ACTIVE_OWNER_PROTECTED", () => (
            leaveWorkspaceWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
            })
        ));
        assert.equal(
            state.transfers.find(
                (item) => idOf(item) === idOf(initiated.transfer._id)
            ).status,
            "PENDING_TARGET_CONFIRMATION"
        );
        assert.equal(
            state.auditEvents.filter(
                (item) => item.eventType === "OWNER_TRANSFER_CANCELLED"
            ).length,
            0
        );
    }

    for (const status of ["SUSPENDED", "REMOVED"]) {
        const state = baseState();
        const repository = createRepository(state);
        const initiated = await initiatePendingTransfer(repository, state);
        await expectCode("LAST_ACTIVE_OWNER_PROTECTED", () => (
            changeMembershipStatusWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                membershipId: "membership-owner",
                payload: { status },
            })
        ));
        assert.equal(
            state.transfers.find(
                (item) => idOf(item) === idOf(initiated.transfer._id)
            ).status,
            "PENDING_TARGET_CONFIRMATION"
        );
    }

    for (const status of ["SUSPENDED", "DEACTIVATED", "DELETED"]) {
        const state = baseState();
        const repository = createRepository(state);
        const initiated = await initiatePendingTransfer(repository, state);
        await expectCode("LAST_ACTIVE_OWNER_PROTECTED", () => (
            updateAccountLifecycleWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                payload: { status },
            })
        ));
        assert.equal(
            state.transfers.find(
                (item) => idOf(item) === idOf(initiated.transfer._id)
            ).status,
            "PENDING_TARGET_CONFIRMATION"
        );
    }

    {
        const state = baseState();
        const repository = createRepository(state);
        const initiated = await initiateOwnershipTransferWithRepository(
            repository,
            {
                context: contextFor(state, "membership-owner"),
                payload: { targetMembershipId: "membership-teacher" },
            }
        );
        assert.equal(
            initiated.transfer.status,
            "PENDING_TARGET_CONFIRMATION"
        );
        assert.equal(
            state.auditEvents[0].eventType,
            "OWNER_TRANSFER_INITIATED"
        );
        await expectCode("OWNERSHIP_TRANSFER_ALREADY_PENDING", () => (
            initiateOwnershipTransferWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                payload: { targetMembershipId: "membership-teacher" },
            })
        ));
        await expectCode("TRANSFER_TARGET_CONFIRMATION_REQUIRED", () => (
            confirmOwnershipTransferWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                transferId: initiated.transfer._id,
            })
        ));
        const completed = await confirmOwnershipTransferWithRepository(
            repository,
            {
                context: contextFor(state, "membership-teacher"),
                transferId: initiated.transfer._id,
            }
        );
        assert.equal(completed.transfer.status, "COMPLETED");
        assert.equal(completed.sourceMembership.role, "TEACHER");
        assert.equal(completed.targetMembership.role, "OWNER");
        assert.equal(
            state.auditEvents.at(-1).eventType,
            "OWNER_TRANSFER_CONFIRMED"
        );
        assert.equal(
            idOf(state.auditEvents.at(-1).actorAccount),
            "account-teacher"
        );
        assert.equal(
            state.memberships.filter(
                (item) => item.workspace === "workspace-1"
                    && item.status === "ACTIVE"
                    && item.role === "OWNER"
            ).length,
            1
        );
        await expectCode("OWNERSHIP_TRANSFER_NOT_PENDING", () => (
            confirmOwnershipTransferWithRepository(repository, {
                context: contextFor(state, "membership-teacher"),
                transferId: initiated.transfer._id,
            })
        ));
    }

    {
        const state = baseState();
        state.verifications.find(
            (item) => item.account === "account-teacher"
        ).status = "PENDING";
        const repository = createRepository(state);
        await expectCode(
            "TRANSFER_TARGET_VERIFICATION_NOT_APPROVED",
            () => initiateOwnershipTransferWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                payload: { targetMembershipId: "membership-teacher" },
            })
        );
    }

    {
        const state = baseState();
        state.accounts.find(
            (item) => item._id === "account-teacher"
        ).status = "SUSPENDED";
        const repository = createRepository(state);
        await expectCode(
            "TRANSFER_TARGET_ACCOUNT_NOT_ACTIVE",
            () => initiateOwnershipTransferWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                payload: { targetMembershipId: "membership-teacher" },
            })
        );
    }

    {
        const state = baseState();
        const repository = createRepository(state);
        await expectCode(
            "WORKSPACE_RESOURCE_FORBIDDEN",
            () => initiateOwnershipTransferWithRepository(repository, {
                context: contextFor(state, "membership-owner"),
                payload: { targetMembershipId: "membership-other-owner" },
            })
        );
    }

    console.log(
        "Task 4 Workspace access, lifecycle, last-owner and atomic transfer contract checks passed."
    );
};

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
