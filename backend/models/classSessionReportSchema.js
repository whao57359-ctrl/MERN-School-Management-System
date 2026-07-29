const mongoose = require("mongoose");

const isValidClassroomFactContract = (contract = {}) => {
    const confirmedAt = contract.confirmedAt instanceof Date
        ? contract.confirmedAt.getTime()
        : Date.parse(contract.confirmedAt || "");
    if (contract.version === "classroom-fact-v1") {
        return contract.scope === "CLASS"
            && contract.source === "teacher_confirmed"
            && Number.isFinite(confirmedAt);
    }
    return contract.version === "legacy-v0"
        && contract.scope === "CLASS"
        && contract.source === "legacy_unversioned"
        && (contract.confirmedAt === null || contract.confirmedAt === undefined);
};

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
    lessonKey: {
        type: String,
        default: "",
        maxlength: 120,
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
    danceTypes: [{ type: String, maxlength: 80 }],
    actions: [{
        actionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "danceAction",
            default: null,
        },
        name: { type: String, required: true, maxlength: 120 },
        danceType: { type: String, default: "", maxlength: 80 },
        category: { type: String, default: "", maxlength: 80 },
    }],
    trainingFocus: {
        type: String,
        default: "",
        maxlength: 500,
    },
    musicSpeed: {
        type: String,
        default: "",
        maxlength: 120,
    },
    fitnessItems: [{ type: String, maxlength: 120 }],
    classObservationText: {
        type: String,
        default: "",
        maxlength: 1000,
    },
    classroomFactContract: {
        version: { type: String, default: "legacy-v0", maxlength: 40 },
        scope: { type: String, enum: ["CLASS"], default: "CLASS" },
        source: { type: String, enum: ["teacher_confirmed", "legacy_unversioned"], default: "legacy_unversioned" },
        confirmedAt: { type: Date, default: null },
    },
    classGroupCopy: {
        type: String,
        default: "",
        maxlength: 2000,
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
    { danceClass: 1, teacher: 1, lessonKey: 1 },
    {
        unique: true,
        name: "danceClass_1_teacher_1_lessonKey_1",
        partialFilterExpression: { lessonKey: { $type: "string", $gt: "" } },
    }
);

classSessionReportSchema.pre("validate", function validateClassroomFactProvenance(next) {
    if (!isValidClassroomFactContract(this.classroomFactContract || {})) {
        this.invalidate(
            "classroomFactContract",
            "课堂事实来源版本、范围、来源或确认时间不一致"
        );
    }
    next();
});

classSessionReportSchema.index(
    { danceClass: 1, teacher: 1, reportDate: 1 },
    { name: "danceClass_1_teacher_1_reportDate_lookup" }
);

module.exports = mongoose.model("classSessionReport", classSessionReportSchema);
