const mongoose = require("mongoose");

const FIRST_USE_INVITATION_STATUSES = Object.freeze([
    "INVITED",
    "ACCEPTED",
    "REVOKED",
    "EXPIRED",
    "ISSUED",
    "CONSUMED",
]);
const FIRST_USE_INVITATION_KINDS = Object.freeze([
    "TEACHER_INVITATION",
    "ORGANIZATION_OWNER_SETUP",
    "INDEPENDENT_TEACHER_OWNER_SETUP",
]);

const firstUseInvitationSchema = new mongoose.Schema({
    workspace: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required() { return this.kind === "TEACHER_INVITATION"; },
        immutable: true,
    },
    legacySchool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "admin",
        required() { return this.kind === "TEACHER_INVITATION"; },
        immutable: true,
    },
    targetAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: true,
        immutable: true,
    },
    membership: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkspaceMembership",
        required() { return this.kind === "TEACHER_INVITATION"; },
        immutable: true,
    },
    inviteReference: {
        type: String,
        required: true,
        immutable: true,
        unique: true,
        match: /^ONB_(?:INV|ORG|IND)_[A-Z0-9_-]{16,96}$/,
    },
    kind: {
        type: String,
        enum: FIRST_USE_INVITATION_KINDS,
        required: true,
        default: "TEACHER_INVITATION",
        immutable: true,
    },
    role: {
        type: String,
        enum: ["TEACHER", "OWNER"],
        required: true,
        immutable: true,
    },
    status: {
        type: String,
        enum: FIRST_USE_INVITATION_STATUSES,
        required: true,
        default: "INVITED",
    },
    createdByAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required() { return this.kind === "TEACHER_INVITATION"; },
        immutable: true,
    },
    issuedBy: {
        type: String,
        enum: ["WORKSPACE_OWNER", "SERVER_CONTROLLED"],
        required: true,
        immutable: true,
        validate: {
            validator(value) {
                if (["ORGANIZATION_OWNER_SETUP", "INDEPENDENT_TEACHER_OWNER_SETUP"].includes(this.kind)) {
                    return value === "SERVER_CONTROLLED";
                }
                return value === "WORKSPACE_OWNER";
            },
            message: "Owner 设置资格只能由 SERVER_CONTROLLED 签发。",
        },
    },
    expiresAt: { type: Date, required: true, immutable: true },
    acceptedAt: { type: Date, default: null },
    consumedAt: { type: Date, default: null },
    terminalizedAt: { type: Date, default: null },
    lifecycleVersion: { type: Number, required: true, default: 0, min: 0 },
}, { timestamps: true });

firstUseInvitationSchema.index(
    { workspace: 1, targetAccount: 1 },
    {
        unique: true,
        partialFilterExpression: { kind: "TEACHER_INVITATION", status: "INVITED" },
        name: "uniq_open_first_use_invitation",
    }
);

module.exports = mongoose.model("FirstUseInvitation", firstUseInvitationSchema);
module.exports.FIRST_USE_INVITATION_STATUSES = FIRST_USE_INVITATION_STATUSES;
module.exports.FIRST_USE_INVITATION_KINDS = FIRST_USE_INVITATION_KINDS;
