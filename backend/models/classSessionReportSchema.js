const mongoose = require("mongoose");

const classSessionReportSchema = new mongoose.Schema({
    danceClass: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "danceClass",
        required: true,
    },
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "teacher",
        required: true,
    },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "admin",
        required: true,
    },
    reportDate: {
        type: String,
        required: true,
    },
    className: {
        type: String,
        default: "",
    },
    scheduleText: {
        type: String,
        default: "",
    },
    draft: {
        trainingContent: { type: String, default: "" },
        progressPoint: { type: String, default: "" },
        nextFocus: { type: String, default: "" },
        teacherNote: { type: String, default: "" },
    },
    generatedText: {
        type: String,
        default: "",
    },
    status: {
        type: String,
        enum: ["completed"],
        default: "completed",
    },
    completedAt: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true });

classSessionReportSchema.index(
    { danceClass: 1, teacher: 1, reportDate: 1 },
    { unique: true }
);

module.exports = mongoose.model("classSessionReport", classSessionReportSchema);
