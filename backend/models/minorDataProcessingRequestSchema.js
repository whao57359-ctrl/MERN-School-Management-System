const mongoose = require("mongoose");

const PROCESSING_REQUEST_TYPES = Object.freeze([
    "STOP_PROCESSING",
    "CORRECTION",
    "DELETE",
]);
const PROCESSING_REQUEST_STATUSES = Object.freeze([
    "REQUESTED",
    "IN_REVIEW",
    "RESOLVED",
    "REJECTED",
]);

const minorDataProcessingRequestSchema = new mongoose.Schema({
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
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "student",
        required: true,
        immutable: true,
    },
    danceClass: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "danceClass",
        required: true,
        immutable: true,
    },
    requestType: {
        type: String,
        enum: PROCESSING_REQUEST_TYPES,
        required: true,
        immutable: true,
    },
    status: {
        type: String,
        enum: PROCESSING_REQUEST_STATUSES,
        required: true,
        default: "REQUESTED",
    },
    requestedByAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: true,
        immutable: true,
    },
    requestedByMembership: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkspaceMembership",
        required: true,
        immutable: true,
    },
    requestedAt: { type: Date, required: true, immutable: true },
    handledByAccount: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null },
    handledByMembership: { type: mongoose.Schema.Types.ObjectId, ref: "WorkspaceMembership", default: null },
    handledAt: { type: Date, default: null },
    lifecycleVersion: { type: Number, required: true, default: 0, min: 0 },
}, { timestamps: true });

minorDataProcessingRequestSchema.index(
    { workspace: 1, student: 1, status: 1, requestType: 1 },
    { name: "minor_data_processing_restriction_lookup" }
);

module.exports = mongoose.model(
    "MinorDataProcessingRequest",
    minorDataProcessingRequestSchema
);
module.exports.PROCESSING_REQUEST_STATUSES = PROCESSING_REQUEST_STATUSES;
module.exports.PROCESSING_REQUEST_TYPES = PROCESSING_REQUEST_TYPES;
