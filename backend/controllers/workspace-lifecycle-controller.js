const {
    WorkspaceLifecycleError,
    changeMembershipStatus,
    confirmOwnershipTransfer,
    initiateOwnershipTransfer,
    leaveWorkspace,
    updateAccountLifecycle,
} = require("../services/workspaceLifecycleService.js");

const idOf = (value) => String(value?._id || value?.id || value || "");

const membershipView = (membership) => ({
    id: idOf(membership),
    role: membership?.role,
    status: membership?.status,
});

const accountView = (account) => ({
    id: idOf(account),
    status: account?.status,
});

const transferView = (transfer) => ({
    id: idOf(transfer),
    status: transfer?.status,
    fromMembershipId: idOf(transfer?.fromMembership),
    toMembershipId: idOf(transfer?.toMembership),
    confirmedAt: transfer?.confirmedAt || null,
});

const sendLifecycleFailure = (res, error) => {
    if (error instanceof WorkspaceLifecycleError
        || error?.name === "WorkspaceContextError") {
        return res.status(error.statusCode || 403).json({
            code: error.code || "WORKSPACE_LIFECYCLE_REJECTED",
            message: error.message || "工作空间生命周期操作被拒绝。",
        });
    }
    return res.status(500).json({
        code: "WORKSPACE_LIFECYCLE_UNAVAILABLE",
        message: "工作空间生命周期服务暂不可用。",
    });
};

const leaveCurrentWorkspace = async (req, res) => {
    try {
        const result = await leaveWorkspace({
            context: req.workspaceContext,
            payload: req.body || {},
        });
        return res.status(200).json({
            membership: membershipView(result.membership),
        });
    } catch (error) {
        return sendLifecycleFailure(res, error);
    }
};

const updateWorkspaceMembershipStatus = async (req, res) => {
    try {
        const result = await changeMembershipStatus({
            context: req.workspaceContext,
            membershipId: req.params.membershipId,
            payload: req.body || {},
        });
        return res.status(200).json({
            membership: membershipView(result.membership),
        });
    } catch (error) {
        return sendLifecycleFailure(res, error);
    }
};

const updateCurrentAccountLifecycle = async (req, res) => {
    try {
        const result = await updateAccountLifecycle({
            context: req.workspaceContext,
            payload: req.body || {},
        });
        return res.status(200).json({
            account: accountView(result.account),
            membership: membershipView(result.membership),
        });
    } catch (error) {
        return sendLifecycleFailure(res, error);
    }
};

const createOwnershipTransfer = async (req, res) => {
    try {
        const result = await initiateOwnershipTransfer({
            context: req.workspaceContext,
            payload: req.body || {},
        });
        return res.status(201).json({
            transfer: transferView(result.transfer),
        });
    } catch (error) {
        return sendLifecycleFailure(res, error);
    }
};

const confirmOwnershipTransferByTarget = async (req, res) => {
    try {
        const result = await confirmOwnershipTransfer({
            context: req.workspaceContext,
            transferId: req.params.transferId,
            payload: req.body || {},
        });
        return res.status(200).json({
            transfer: transferView(result.transfer),
            sourceMembership: membershipView(result.sourceMembership),
            targetMembership: membershipView(result.targetMembership),
        });
    } catch (error) {
        return sendLifecycleFailure(res, error);
    }
};

module.exports = {
    confirmOwnershipTransferByTarget,
    createOwnershipTransfer,
    leaveCurrentWorkspace,
    sendLifecycleFailure,
    updateCurrentAccountLifecycle,
    updateWorkspaceMembershipStatus,
};
