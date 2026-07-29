const mongoose = require("mongoose");

const OWNERSHIP_TRANSFER_STATUSES = Object.freeze([
    "PENDING_TARGET_CONFIRMATION",
    "COMPLETED",
    "CANCELLED",
]);

const workspaceOwnershipTransferSchema = new mongoose.Schema({
    workspace: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true,
        immutable: true,
    },
    fromMembership: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkspaceMembership",
        required: true,
        immutable: true,
    },
    toMembership: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkspaceMembership",
        required: true,
        immutable: true,
    },
    initiatedByAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: true,
        immutable: true,
    },
    confirmedByAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        default: null,
    },
    status: {
        type: String,
        enum: OWNERSHIP_TRANSFER_STATUSES,
        required: true,
        default: "PENDING_TARGET_CONFIRMATION",
    },
    confirmedAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });

workspaceOwnershipTransferSchema.index(
    { workspace: 1 },
    {
        unique: true,
        partialFilterExpression: { status: "PENDING_TARGET_CONFIRMATION" },
        name: "uniq_pending_owner_transfer_per_workspace",
    }
);
workspaceOwnershipTransferSchema.index(
    { toMembership: 1, status: 1 },
    { name: "owner_transfer_target_status_lookup" }
);

module.exports = mongoose.model(
    "WorkspaceOwnershipTransfer",
    workspaceOwnershipTransferSchema
);
module.exports.OWNERSHIP_TRANSFER_STATUSES = OWNERSHIP_TRANSFER_STATUSES;
