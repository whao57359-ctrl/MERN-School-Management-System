const mongoose = require("mongoose");

const privateLessonScheduleSchema = new mongoose.Schema({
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
        required: true,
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
        required: true,
    },
    lessonDate: {
        type: String,
        required: true,
    },
    startTime: {
        type: String,
        required: true,
    },
    endTime: {
        type: String,
        required: true,
    },
    status: {
        type: String,
        enum: ["scheduled", "report_pending", "review_pending", "approved"],
        default: "scheduled",
    },
    note: {
        type: String,
        default: "",
    },
}, { timestamps: true });

privateLessonScheduleSchema.index({ teacher: 1, lessonDate: 1, startTime: 1 });

module.exports = mongoose.model("privateLessonSchedule", privateLessonScheduleSchema);
