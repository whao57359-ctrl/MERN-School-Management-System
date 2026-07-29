const mongoose = require("mongoose");

const VERIFICATION_STATUSES = Object.freeze([
    "PENDING",
    "APPROVED",
    "REJECTED",
    "EXPIRED",
]);

const accountVerificationSchema = new mongoose.Schema({
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: true,
        immutable: true,
    },
    status: {
        type: String,
        enum: VERIFICATION_STATUSES,
        required: true,
        default: "PENDING",
    },
    verifiedAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });

accountVerificationSchema.index(
    { account: 1 },
    { unique: true, name: "uniq_verification_account" }
);

module.exports = mongoose.model("AccountVerification", accountVerificationSchema);
module.exports.VERIFICATION_STATUSES = VERIFICATION_STATUSES;
