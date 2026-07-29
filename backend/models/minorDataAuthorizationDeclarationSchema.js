const mongoose = require("mongoose");

const DECLARATION_STATUSES = Object.freeze(["ACTIVE", "REVOKED"]);
const DECLARATION_SCOPE_TYPES = Object.freeze(["WORKSPACE", "DANCE_CLASS"]);
const DECLARATION_PURPOSE = "TEACHING_AND_AFTER_CLASS_SERVICE";
const AUTHORIZATION_BASIS_TYPES = Object.freeze([
    "PAPER_GUARDIAN_AUTHORIZATION",
    "ELECTRONIC_GUARDIAN_AUTHORIZATION",
    "OTHER_VERIFIABLE_GUARDIAN_AUTHORIZATION",
]);

const minorDataAuthorizationDeclarationSchema = new mongoose.Schema({
    workspace: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true,
        immutable: true,
    },
    legacySchool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "admin",
        required: true,
        immutable: true,
    },
    scopeType: {
        type: String,
        enum: DECLARATION_SCOPE_TYPES,
        required: true,
        immutable: true,
    },
    danceClass: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "danceClass",
        default: null,
        immutable: true,
    },
    purpose: {
        type: String,
        enum: [DECLARATION_PURPOSE],
        required: true,
        immutable: true,
    },
    basisType: {
        type: String,
        enum: AUTHORIZATION_BASIS_TYPES,
        required: true,
        immutable: true,
    },
    controlledEvidenceReference: {
        type: String,
        required: true,
        immutable: true,
        match: /^AUTHREF_[A-Z0-9_-]{8,64}$/,
    },
    expiresAt: {
        type: Date,
        required: true,
        immutable: true,
    },
    status: {
        type: String,
        enum: DECLARATION_STATUSES,
        required: true,
        default: "ACTIVE",
    },
    confirmedByAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: true,
        immutable: true,
    },
    confirmedByMembership: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkspaceMembership",
        required: true,
        immutable: true,
    },
    confirmedAt: {
        type: Date,
        required: true,
        immutable: true,
    },
    revokedByAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        default: null,
    },
    revokedAt: { type: Date, default: null },
    lifecycleVersion: { type: Number, required: true, default: 0, min: 0 },
}, { timestamps: true });

minorDataAuthorizationDeclarationSchema.pre("validate", function validateScope(next) {
    const hasClass = Boolean(this.danceClass);
    if ((this.scopeType === "WORKSPACE" && hasClass)
        || (this.scopeType === "DANCE_CLASS" && !hasClass)) {
        this.invalidate("danceClass", "声明范围与班级绑定不一致");
    }
    next();
});

minorDataAuthorizationDeclarationSchema.index(
    { workspace: 1, legacySchool: 1, scopeType: 1, danceClass: 1, status: 1 },
    { name: "minor_data_declaration_scope_lookup" }
);

// A scoped ACTIVE declaration is the authority record itself.  Keep the
// uniqueness guarantee in Mongo as well as in the service's pre-check so two
// concurrent confirms cannot create two usable declarations for one scope.
minorDataAuthorizationDeclarationSchema.index(
    { workspace: 1, legacySchool: 1, scopeType: 1, danceClass: 1 },
    {
        unique: true,
        partialFilterExpression: { status: "ACTIVE" },
        name: "minor_data_one_active_declaration_per_scope",
    }
);

module.exports = mongoose.model(
    "MinorDataAuthorizationDeclaration",
    minorDataAuthorizationDeclarationSchema
);
module.exports.AUTHORIZATION_BASIS_TYPES = AUTHORIZATION_BASIS_TYPES;
module.exports.DECLARATION_PURPOSE = DECLARATION_PURPOSE;
module.exports.DECLARATION_SCOPE_TYPES = DECLARATION_SCOPE_TYPES;
module.exports.DECLARATION_STATUSES = DECLARATION_STATUSES;
