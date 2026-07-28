const mongoose = require("mongoose");

const studentProgressSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'student',
        required: true,
    },
    danceClass: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'danceClass',
        required: true,
    },
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'teacher',
        required: true,
    },
    date: {
        type: Date,
        required: true,
        default: Date.now,
    },
    studentName: {
        type: String,
        default: '',
    },
    className: {
        type: String,
        default: '',
    },
    courseTime: {
        type: Date,
        default: Date.now,
    },
    classLessonRecordId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'classSessionReport',
        default: null,
    },
    lessonKey: {
        type: String,
        default: '',
        maxlength: 180,
    },
    inheritedLessonContent: {
        source: {
            type: String,
            enum: ['classLessonRecord', 'legacy'],
            default: 'legacy',
        },
        classLessonRecordId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'classSessionReport',
            default: null,
        },
        lessonDate: { type: String, default: '' },
        danceTypes: [{ type: String, maxlength: 80 }],
        actions: [{
            actionId: { type: mongoose.Schema.Types.ObjectId, ref: 'danceAction', default: null },
            actionKey: { type: String, default: '', maxlength: 360 },
            name: { type: String, required: true, maxlength: 120 },
            danceType: { type: String, default: '', maxlength: 80 },
            category: { type: String, default: '', maxlength: 80 },
        }],
        trainingFocus: { type: String, default: '', maxlength: 500 },
        musicSpeed: { type: String, default: '', maxlength: 120 },
        fitnessItems: [{ type: String, maxlength: 120 }],
        classObservationText: { type: String, default: '', maxlength: 1000 },
    },
    attendance: {
        status: {
            type: String,
            enum: ['present', 'absent', 'leave', 'late'],
            required: true,
        },
    },
    scores: {
        physical: { type: Number, min: 0, max: 100, default: null },
        flexibility: { type: Number, min: 0, max: 100, default: null },
        coordination: { type: Number, min: 0, max: 100, default: null },
        technique: { type: Number, min: 0, max: 100, default: null },
        performance: { type: Number, min: 0, max: 100, default: null },
    },
    makeup: {
        status: { type: String, enum: ['none', 'pending', 'completed'], default: 'none' },
        completedAt: { type: Date, default: null },
        note: { type: String, default: '', maxlength: 500 },
    },
    scoreEvidence: {
        version: { type: String, enum: ['', 'v1'], default: '' },
        source: { type: String, enum: ['', 'teacher_explicit', 'legacy_inferred'], default: '' },
        presence: {
            physical: { type: Boolean, default: false },
            flexibility: { type: Boolean, default: false },
            coordination: { type: Boolean, default: false },
            technique: { type: Boolean, default: false },
            performance: { type: Boolean, default: false },
        },
    },
    ratingSuggestions: {
        physical: { type: Number, min: 0, max: 100, default: null },
        flexibility: { type: Number, min: 0, max: 100, default: null },
        coordination: { type: Number, min: 0, max: 100, default: null },
        technique: { type: Number, min: 0, max: 100, default: null },
        performance: { type: Number, min: 0, max: 100, default: null },
        rationale: { type: String, default: '', maxlength: 500 },
        source: { type: String, enum: ['rule_based'], default: 'rule_based' },
    },
    actions: [{
        danceAction: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'danceAction',
        },
        status: {
            type: String,
            enum: ['not_started', 'learning', 'achieved'],
            default: 'not_started',
        },
        note: {
            type: String,
            default: '',
        },
    }],
    actionAssessments: [{
        actionKey: { type: String, required: true, maxlength: 360 },
        actionId: { type: mongoose.Schema.Types.ObjectId, ref: 'danceAction', default: null },
        name: { type: String, required: true, maxlength: 120 },
        danceType: { type: String, default: '', maxlength: 80 },
        category: { type: String, default: '', maxlength: 80 },
        status: {
            type: String,
            enum: ['not_started', 'learning', 'achieved'],
            default: 'learning',
        },
        hasIssue: { type: Boolean, default: false },
        needsReview: { type: Boolean, default: false },
        note: { type: String, default: '', maxlength: 240 },
    }],
    teacherComment: {
        type: String,
        default: '',
    },
    teacherObservationText: {
        type: String,
        default: '',
    },
    internalAdviceCard: {
        lessonObservation: { type: String, default: '' },
        currentBlocker: { type: String, default: '' },
        nextLessonFocus: { type: String, default: '' },
        teachingStrategy: { type: String, default: '' },
        parentSupportSuggestion: { type: String, default: '' },
        teacherNote: { type: String, default: '' },
        status: {
            type: String,
            enum: ['draft', 'confirmed'],
            default: 'draft',
        },
        source: {
            type: String,
            enum: ['rule_based'],
            default: 'rule_based',
        },
        confirmedAt: {
            type: Date,
            default: null,
        },
    },
    growthFeedback: {
        trainingContent: { type: String, default: "" },
        completion: { type: String, default: "" },
        observedChange: { type: String, default: "" },
        nextGoal: { type: String, default: "" },
        parentSupport: { type: String, default: "" },
        parentMessage: { type: String, default: "" },
    },
    parentWechatCopy: {
        type: String,
        default: '',
        maxlength: 2000,
    },
    saveStatus: {
        type: String,
        enum: ['draft', 'confirmed', 'saved'],
        default: 'saved',
    },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'admin',
        required: true,
    },
}, { timestamps: true });

studentProgressSchema.index(
    { student: 1, teacher: 1, lessonKey: 1 },
    {
        unique: true,
        name: 'student_1_teacher_1_lessonKey_1',
        partialFilterExpression: { lessonKey: { $type: 'string', $gt: '' } },
    },
);

module.exports = mongoose.model("studentProgress", studentProgressSchema);
