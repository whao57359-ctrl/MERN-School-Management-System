const mongoose = require("mongoose");

const AI_EXTERNAL_OUTPUT_AUDIT_EVENT_TYPES = Object.freeze([
    "LEGACY_ADAPTER_REJECTED",
    "EXTERNAL_OUTPUT_REJECTED",
]);
const AI_EXTERNAL_OUTPUT_CHANNELS = Object.freeze([
    "LEGACY_PARENT_FEEDBACK",
    "class_group_copy",
    "parent_wechat_copy",
    "growth_image_preview",
    "growth_image_export",
    "growth_image_album",
    "feedback_copy",
]);

const aiExternalOutputAuditEventSchema = new mongoose.Schema({
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, immutable: true },
    legacySchool: { type: mongoose.Schema.Types.ObjectId, ref: "admin", required: true, immutable: true },
    actorAccount: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true, immutable: true },
    actorMembership: { type: mongoose.Schema.Types.ObjectId, ref: "WorkspaceMembership", required: true, immutable: true },
    actorTeacher: { type: mongoose.Schema.Types.ObjectId, ref: "teacher", required: true, immutable: true },
    trace: { type: mongoose.Schema.Types.ObjectId, ref: "aiDraftTrace", default: null, immutable: true },
    eventType: { type: String, enum: AI_EXTERNAL_OUTPUT_AUDIT_EVENT_TYPES, required: true, immutable: true },
    channel: { type: String, enum: AI_EXTERNAL_OUTPUT_CHANNELS, required: true, immutable: true },
    reasonCode: { type: String, required: true, maxlength: 96, immutable: true },
    occurredAt: { type: Date, required: true, default: Date.now, immutable: true },
}, { timestamps: true });

aiExternalOutputAuditEventSchema.index(
    { workspace: 1, occurredAt: -1 },
    { name: "ai_external_output_audit_timeline" }
);

module.exports = mongoose.model("AiExternalOutputAuditEvent", aiExternalOutputAuditEventSchema);
module.exports.AI_EXTERNAL_OUTPUT_AUDIT_EVENT_TYPES = AI_EXTERNAL_OUTPUT_AUDIT_EVENT_TYPES;
module.exports.AI_EXTERNAL_OUTPUT_CHANNELS = AI_EXTERNAL_OUTPUT_CHANNELS;
