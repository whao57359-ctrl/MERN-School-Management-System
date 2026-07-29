const mongoose = require("mongoose");

const EXTERNAL_OUTPUT_POLICY_MODES = Object.freeze([
    "EXTERNAL_OUTPUT_DISABLED",
    "VISIBLE_MARK_REQUIRED",
    "UNMARKED_ALLOWED_WITH_TRACE",
]);
const EXTERNAL_OUTPUT_POLICY_STATUSES = Object.freeze([
    "TECHNICAL_PREPARATION_ONLY",
    "REVOKED",
    "FUTURE_RESERVED_DISABLED",
]);
const LEGAL_REVIEW_STATES = Object.freeze(["PENDING_LEGAL_REVIEW", "NOT_RUN"]);

const aiExternalOutputPolicySchema = new mongoose.Schema({
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, immutable: true },
    legacySchool: { type: mongoose.Schema.Types.ObjectId, ref: "admin", required: true, immutable: true },
    policy: { type: String, enum: EXTERNAL_OUTPUT_POLICY_MODES, required: true, default: "EXTERNAL_OUTPUT_DISABLED" },
    status: { type: String, enum: EXTERNAL_OUTPUT_POLICY_STATUSES, required: true, default: "TECHNICAL_PREPARATION_ONLY" },
    directUseApproved: { type: Boolean, required: true, default: false, immutable: true },
    legalReviewState: { type: String, enum: LEGAL_REVIEW_STATES, required: true, default: "PENDING_LEGAL_REVIEW", immutable: true },
    lifecycleVersion: { type: Number, required: true, default: 0, min: 0 },
}, { timestamps: true });

aiExternalOutputPolicySchema.pre("validate", function enforceTechnicalPreparationOnly(next) {
    if (this.policy !== "EXTERNAL_OUTPUT_DISABLED"
        || !["TECHNICAL_PREPARATION_ONLY", "REVOKED"].includes(this.status)
        || this.directUseApproved !== false) {
        this.invalidate("policy", "Task 8B technical preparation only permits the disabled external-output policy");
    }
    next();
});

aiExternalOutputPolicySchema.index(
    { workspace: 1, legacySchool: 1 },
    { unique: true, name: "ai_external_output_one_policy_per_workspace" }
);

module.exports = mongoose.model("AiExternalOutputPolicy", aiExternalOutputPolicySchema);
module.exports.EXTERNAL_OUTPUT_POLICY_MODES = EXTERNAL_OUTPUT_POLICY_MODES;
module.exports.EXTERNAL_OUTPUT_POLICY_STATUSES = EXTERNAL_OUTPUT_POLICY_STATUSES;
module.exports.LEGAL_REVIEW_STATES = LEGAL_REVIEW_STATES;
