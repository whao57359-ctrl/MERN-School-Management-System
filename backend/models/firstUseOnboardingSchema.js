const mongoose = require("mongoose");

const FIRST_USE_ONBOARDING_STATUSES = Object.freeze([
    "WAITING_CLASS_ASSIGNMENT",
    "WAITING_FIRST_CLASSROOM_FACT",
    "WAITING_DRAFT_CONFIRMATION",
    "WAITING_EXTERNAL_OUTPUT_GATE",
]);

const firstUseOnboardingSchema = new mongoose.Schema({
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
    initializedByAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: true,
        immutable: true,
    },
    initializedByMembership: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkspaceMembership",
        required: true,
        immutable: true,
    },
    ownerFlow: {
        type: String,
        enum: ["INDEPENDENT_TEACHER_OWNER", "ORGANIZATION_OWNER"],
        required: true,
        immutable: true,
    },
    firstClass: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "danceClass",
        default: null,
    },
    assignedMembership: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkspaceMembership",
        default: null,
    },
    firstClassLessonRecord: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "classSessionReport",
        default: null,
    },
    firstLessonKey: {
        type: String,
        default: null,
    },
    confirmedTrace: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "aiDraftTrace",
        default: null,
    },
    status: {
        type: String,
        enum: FIRST_USE_ONBOARDING_STATUSES,
        required: true,
        default: "WAITING_CLASS_ASSIGNMENT",
    },
    lifecycleVersion: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
    },
}, { timestamps: true });

firstUseOnboardingSchema.index(
    { workspace: 1 },
    { unique: true, name: "uniq_first_use_onboarding_workspace" }
);

module.exports = mongoose.model("FirstUseOnboarding", firstUseOnboardingSchema);
module.exports.FIRST_USE_ONBOARDING_STATUSES = FIRST_USE_ONBOARDING_STATUSES;
