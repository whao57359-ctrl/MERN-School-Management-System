const mongoose = require("mongoose");

const privateLessonActionSnapshotSchema = new mongoose.Schema({
    actionId: { type: String, default: "", maxlength: 80 },
    name: { type: String, required: true, maxlength: 120 },
    danceType: { type: String, default: "", maxlength: 80 },
    category: { type: String, default: "", maxlength: 80 },
}, { _id: false });

const privateLessonContentSchema = new mongoose.Schema({
    danceTypes: [{ type: String, maxlength: 80 }],
    actions: [privateLessonActionSnapshotSchema],
    trainingFocus: { type: String, default: "", maxlength: 500 },
    fitnessItems: [{ type: String, maxlength: 120 }],
}, { _id: false });

const privateLessonActionAssessmentSchema = new mongoose.Schema({
    actionKey: { type: String, required: true, maxlength: 360 },
    actionId: { type: String, default: "", maxlength: 80 },
    name: { type: String, required: true, maxlength: 120 },
    danceType: { type: String, default: "", maxlength: 80 },
    category: { type: String, default: "", maxlength: 80 },
    status: { type: String, enum: ["not_started", "learning", "achieved"], default: "learning" },
    hasIssue: { type: Boolean, default: false },
    needsReview: { type: Boolean, default: false },
    note: { type: String, default: "", maxlength: 240 },
}, { _id: false });

const privateLessonScoreField = {
    type: Number,
    min: 0,
    max: 100,
    default: null,
};

const privateLessonScorePresenceSchema = new mongoose.Schema({
    physical: { type: Boolean, default: false },
    flexibility: { type: Boolean, default: false },
    coordination: { type: Boolean, default: false },
    technique: { type: Boolean, default: false },
    performance: { type: Boolean, default: false },
}, { _id: false });

const privateLessonScoreEvidenceSchema = new mongoose.Schema({
    version: { type: String, enum: ["", "v1"], default: "" },
    source: { type: String, enum: ["", "teacher_explicit", "legacy_unknown"], default: "" },
    presence: { type: privateLessonScorePresenceSchema, default: () => ({}) },
}, { _id: false });

const privateLessonReportSchema = new mongoose.Schema({
    schedule: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "privateLessonSchedule",
    },
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "student",
    },
    studentName: {
        type: String,
        required: true,
    },
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "teacher",
    },
    teacherName: {
        type: String,
        default: "",
    },
    danceClass: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "danceClass",
    },
    className: {
        type: String,
        default: "",
    },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "admin",
    },
    lessonDate: {
        type: String,
        required: true,
    },
    lessonTime: {
        type: String,
        default: "",
    },
    focusArea: {
        type: String,
        default: "",
    },
    actionIssue: {
        type: String,
        default: "",
    },
    technicalDetail: {
        type: String,
        default: "",
    },
    professionalObservation: {
        type: String,
        default: "",
    },
    nextGoal: {
        type: String,
        default: "",
    },
    parentSummary: {
        type: String,
        default: "",
    },
    lessonContent: {
        type: privateLessonContentSchema,
        default: () => ({ danceTypes: [], actions: [], trainingFocus: "", fitnessItems: [] }),
    },
    actionAssessments: [privateLessonActionAssessmentSchema],
    scores: {
        physical: privateLessonScoreField,
        flexibility: privateLessonScoreField,
        coordination: privateLessonScoreField,
        technique: privateLessonScoreField,
        performance: privateLessonScoreField,
    },
    scoreEvidence: {
        type: privateLessonScoreEvidenceSchema,
        default: () => ({}),
    },
    ratings: {
        bodyControl: { type: Number, min: 1, max: 5, default: 3 },
        rhythm: { type: Number, min: 1, max: 5, default: 3 },
        detail: { type: Number, min: 1, max: 5, default: 3 },
    },
    status: {
        type: String,
        enum: ["draft", "ready", "review_pending", "approved"],
        default: "draft",
    },
}, { timestamps: true });

privateLessonReportSchema.index(
    { schedule: 1, teacher: 1, school: 1 },
    {
        unique: true,
        name: "schedule_1_teacher_1_school_1",
        partialFilterExpression: {
            schedule: { $type: "objectId" },
            teacher: { $type: "objectId" },
            school: { $type: "objectId" },
        },
    }
);

module.exports = mongoose.model("privateLessonReport", privateLessonReportSchema);
