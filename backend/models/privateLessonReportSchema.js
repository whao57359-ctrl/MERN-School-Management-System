const mongoose = require("mongoose");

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

module.exports = mongoose.model("privateLessonReport", privateLessonReportSchema);
