const mongoose = require("mongoose");

const FIRST_USE_ONBOARDING_AUDIT_EVENTS = Object.freeze([
    "TEACHER_INVITED",
    "TEACHER_INVITATION_ACCEPTED",
    "TEACHER_INVITATION_REVOKED",
    "TEACHER_INVITATION_REISSUED",
    "FIRST_CLASS_ASSIGNED",
    "FIRST_CLASS_REASSIGNED",
    "FIRST_CLASSROOM_FACT_LINKED",
    "FIRST_DRAFT_CONFIRMED",
    "EXTERNAL_OUTPUT_GATE_BLOCKED",
]);

const firstUseOnboardingAuditEventSchema = new mongoose.Schema({
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, immutable: true },
    legacySchool: { type: mongoose.Schema.Types.ObjectId, ref: "admin", required: true, immutable: true },
    actorAccount: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true, immutable: true },
    actorMembership: { type: mongoose.Schema.Types.ObjectId, ref: "WorkspaceMembership", default: null, immutable: true },
    eventType: { type: String, enum: FIRST_USE_ONBOARDING_AUDIT_EVENTS, required: true, immutable: true },
    controlledReference: { type: String, required: true, maxlength: 120, immutable: true },
    reasonCode: { type: String, required: true, maxlength: 96, immutable: true },
    occurredAt: { type: Date, required: true, default: Date.now, immutable: true },
}, { timestamps: true });

firstUseOnboardingAuditEventSchema.index(
    { workspace: 1, occurredAt: -1 },
    { name: "first_use_onboarding_audit_timeline" }
);

module.exports = mongoose.model("FirstUseOnboardingAuditEvent", firstUseOnboardingAuditEventSchema);
module.exports.FIRST_USE_ONBOARDING_AUDIT_EVENTS = FIRST_USE_ONBOARDING_AUDIT_EVENTS;
