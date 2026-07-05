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
    attendance: {
        status: {
            type: String,
            enum: ['present', 'absent', 'leave', 'late'],
            required: true,
        },
    },
    scores: {
        physical: { type: Number, min: 0, max: 100, default: 0 },
        flexibility: { type: Number, min: 0, max: 100, default: 0 },
        coordination: { type: Number, min: 0, max: 100, default: 0 },
        technique: { type: Number, min: 0, max: 100, default: 0 },
        performance: { type: Number, min: 0, max: 100, default: 0 },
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
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'admin',
        required: true,
    },
}, { timestamps: true });

module.exports = mongoose.model("studentProgress", studentProgressSchema);
