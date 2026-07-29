const mongoose = require("mongoose");

const MEMBERSHIP_ROLES = Object.freeze([
    "OWNER",
    "TEACHER",
]);
const MEMBERSHIP_STATUSES = Object.freeze([
    "INVITED",
    "PENDING_JOIN",
    "ACTIVE",
    "SUSPENDED",
    "REMOVED",
    "TRANSFERRED",
]);

const workspaceMembershipSchema = new mongoose.Schema({
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: true,
        immutable: true,
    },
    workspace: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true,
        immutable: true,
    },
    role: {
        type: String,
        enum: MEMBERSHIP_ROLES,
        required: true,
    },
    status: {
        type: String,
        enum: MEMBERSHIP_STATUSES,
        required: true,
        default: "PENDING_JOIN",
    },
}, { timestamps: true });

workspaceMembershipSchema.index(
    { workspace: 1, account: 1 },
    { unique: true, name: "uniq_workspace_account_membership" }
);
workspaceMembershipSchema.index(
    { account: 1 },
    {
        unique: true,
        partialFilterExpression: { status: "ACTIVE" },
        name: "uniq_active_workspace_per_account",
    }
);
workspaceMembershipSchema.index(
    { workspace: 1, role: 1, status: 1 },
    { name: "workspace_active_owner_lookup" }
);

module.exports = mongoose.model("WorkspaceMembership", workspaceMembershipSchema);
module.exports.MEMBERSHIP_ROLES = MEMBERSHIP_ROLES;
module.exports.MEMBERSHIP_STATUSES = MEMBERSHIP_STATUSES;
