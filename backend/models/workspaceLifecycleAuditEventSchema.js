const mongoose = require("mongoose");

const WORKSPACE_LIFECYCLE_EVENT_TYPES = Object.freeze([
    "MEMBERSHIP_LEFT",
    "MEMBERSHIP_REMOVED",
    "MEMBERSHIP_SUSPENDED",
    "ACCOUNT_SUSPENDED",
    "ACCOUNT_DEACTIVATED",
    "ACCOUNT_DELETED",
    "OWNER_TRANSFER_INITIATED",
    "OWNER_TRANSFER_CONFIRMED",
    "OWNER_TRANSFER_CANCELLED",
]);

const OWNERSHIP_TRANSFER_CANCELLATION_REASONS = Object.freeze([
    "SOURCE_MEMBERSHIP_LEFT",
    "SOURCE_MEMBERSHIP_REMOVED",
    "SOURCE_MEMBERSHIP_SUSPENDED",
    "SOURCE_ACCOUNT_SUSPENDED",
    "SOURCE_ACCOUNT_DEACTIVATED",
    "SOURCE_ACCOUNT_DELETED",
    "TARGET_MEMBERSHIP_LEFT",
    "TARGET_MEMBERSHIP_REMOVED",
    "TARGET_MEMBERSHIP_SUSPENDED",
    "TARGET_ACCOUNT_SUSPENDED",
    "TARGET_ACCOUNT_DEACTIVATED",
    "TARGET_ACCOUNT_DELETED",
]);

const workspaceLifecycleAuditEventSchema = new mongoose.Schema({
    workspace: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true,
        immutable: true,
    },
    eventType: {
        type: String,
        enum: WORKSPACE_LIFECYCLE_EVENT_TYPES,
        required: true,
        immutable: true,
    },
    actorAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: true,
        immutable: true,
    },
    targetAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        default: null,
        immutable: true,
    },
    targetMembership: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkspaceMembership",
        default: null,
        immutable: true,
    },
    ownershipTransfer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkspaceOwnershipTransfer",
        default: null,
        immutable: true,
    },
    reasonCode: {
        type: String,
        enum: ["", ...OWNERSHIP_TRANSFER_CANCELLATION_REASONS],
        default: "",
        immutable: true,
    },
    fromStatus: {
        type: String,
        default: "",
        immutable: true,
    },
    toStatus: {
        type: String,
        default: "",
        immutable: true,
    },
    occurredAt: {
        type: Date,
        required: true,
        default: Date.now,
        immutable: true,
    },
}, { timestamps: true });

workspaceLifecycleAuditEventSchema.index(
    { workspace: 1, occurredAt: -1 },
    { name: "workspace_lifecycle_audit_timeline" }
);
workspaceLifecycleAuditEventSchema.index(
    { actorAccount: 1, occurredAt: -1 },
    { name: "workspace_lifecycle_actor_timeline" }
);

module.exports = mongoose.model(
    "WorkspaceLifecycleAuditEvent",
    workspaceLifecycleAuditEventSchema
);
module.exports.WORKSPACE_LIFECYCLE_EVENT_TYPES = WORKSPACE_LIFECYCLE_EVENT_TYPES;
module.exports.OWNERSHIP_TRANSFER_CANCELLATION_REASONS = (
    OWNERSHIP_TRANSFER_CANCELLATION_REASONS
);
