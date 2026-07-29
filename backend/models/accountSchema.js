const mongoose = require("mongoose");

const ACCOUNT_STATUSES = Object.freeze([
    "ACTIVE",
    "SUSPENDED",
    "DEACTIVATED",
    "DELETED",
]);

const accountSchema = new mongoose.Schema({
    identityProvider: {
        type: String,
        enum: ["WECHAT"],
        required: true,
        default: "WECHAT",
    },
    providerSubjectHash: {
        type: String,
        required: true,
        immutable: true,
    },
    status: {
        type: String,
        enum: ACCOUNT_STATUSES,
        required: true,
        default: "ACTIVE",
    },
    legacyTeacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "teacher",
        default: null,
    },
}, { timestamps: true });

accountSchema.index(
    { identityProvider: 1, providerSubjectHash: 1 },
    { unique: true, name: "uniq_account_provider_subject" }
);
accountSchema.index(
    { legacyTeacher: 1 },
    {
        unique: true,
        partialFilterExpression: { legacyTeacher: { $type: "objectId" } },
        name: "uniq_account_legacy_teacher",
    }
);

module.exports = mongoose.model("Account", accountSchema);
module.exports.ACCOUNT_STATUSES = ACCOUNT_STATUSES;
