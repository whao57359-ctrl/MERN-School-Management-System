const mongoose = require("mongoose");

const MINOR_DATA_AUDIT_EVENT_TYPES = Object.freeze([
    "DECLARATION_CONFIRMED",
    "DECLARATION_REVOKED",
    "PROCESSING_REQUEST_RECORDED",
    "PROCESSING_REQUEST_HANDLED",
]);

const minorDataComplianceAuditEventSchema = new mongoose.Schema({
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, immutable: true },
    legacySchool: { type: mongoose.Schema.Types.ObjectId, ref: "admin", required: true, immutable: true },
    eventType: { type: String, enum: MINOR_DATA_AUDIT_EVENT_TYPES, required: true, immutable: true },
    actorAccount: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true, immutable: true },
    actorMembership: { type: mongoose.Schema.Types.ObjectId, ref: "WorkspaceMembership", required: true, immutable: true },
    declaration: { type: mongoose.Schema.Types.ObjectId, ref: "MinorDataAuthorizationDeclaration", default: null, immutable: true },
    processingRequest: { type: mongoose.Schema.Types.ObjectId, ref: "MinorDataProcessingRequest", default: null, immutable: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "student", default: null, immutable: true },
    reasonCode: { type: String, maxlength: 80, default: "", immutable: true },
    occurredAt: { type: Date, required: true, default: Date.now, immutable: true },
}, { timestamps: true });

minorDataComplianceAuditEventSchema.index(
    { workspace: 1, occurredAt: -1 },
    { name: "minor_data_compliance_audit_timeline" }
);

module.exports = mongoose.model("MinorDataComplianceAuditEvent", minorDataComplianceAuditEventSchema);
module.exports.MINOR_DATA_AUDIT_EVENT_TYPES = MINOR_DATA_AUDIT_EVENT_TYPES;
