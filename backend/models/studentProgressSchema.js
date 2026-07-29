const mongoose = require("mongoose");

const normalizeIdentity = (value) => (
    value === null || value === undefined ? '' : String(value).trim()
);

const isValidClassroomFactContract = (contract = {}, scope, { requireSourceLesson = false } = {}) => {
    const confirmedAt = contract.confirmedAt instanceof Date
        ? contract.confirmedAt.getTime()
        : Date.parse(contract.confirmedAt || "");
    if (contract.version === "classroom-fact-v1") {
        return contract.scope === scope
            && contract.source === "teacher_confirmed"
            && Number.isFinite(confirmedAt)
            && (!requireSourceLesson || Boolean(contract.sourceClassLessonRecordId));
    }
    return contract.version === "legacy-v0"
        && contract.scope === scope
        && contract.source === "legacy_unversioned"
        && (contract.confirmedAt === null || contract.confirmedAt === undefined);
};

const isValidPersonalFactBinding = (personalContract = {}, {
    classLessonRecordId,
    inheritedLessonContent,
} = {}) => {
    if (!isValidClassroomFactContract(personalContract, 'PERSONAL', { requireSourceLesson: true })) {
        return false;
    }
    if (personalContract.version !== 'classroom-fact-v1') return true;

    const topLevelClassLessonRecordId = normalizeIdentity(classLessonRecordId);
    const inheritedClassLessonRecordId = normalizeIdentity(
        inheritedLessonContent?.classLessonRecordId
    );
    const inheritedClassContract = inheritedLessonContent?.sourceClassroomFactContract || {};
    return Boolean(
        topLevelClassLessonRecordId
        && inheritedClassLessonRecordId
        && topLevelClassLessonRecordId === inheritedClassLessonRecordId
        && normalizeIdentity(personalContract.sourceClassLessonRecordId) === topLevelClassLessonRecordId
        && isValidClassroomFactContract(inheritedClassContract, 'CLASS')
        && personalContract.inheritedClassFactVersion
        && personalContract.inheritedClassFactVersion === inheritedClassContract.version
    );
};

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
        sourceClassroomFactContract: {
            version: { type: String, default: 'legacy-v0', maxlength: 40 },
            scope: { type: String, enum: ['CLASS'], default: 'CLASS' },
            source: { type: String, enum: ['teacher_confirmed', 'legacy_unversioned'], default: 'legacy_unversioned' },
            confirmedAt: { type: Date, default: null },
        },
    },
    classroomFactContract: {
        version: { type: String, default: 'legacy-v0', maxlength: 40 },
        scope: { type: String, enum: ['PERSONAL'], default: 'PERSONAL' },
        source: { type: String, enum: ['teacher_confirmed', 'legacy_unversioned'], default: 'legacy_unversioned' },
        confirmedAt: { type: Date, default: null },
        sourceClassLessonRecordId: { type: mongoose.Schema.Types.ObjectId, ref: 'classSessionReport', default: null },
        inheritedClassFactVersion: { type: String, default: '', maxlength: 40 },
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

studentProgressSchema.pre('validate', function validateClassroomFactProvenance(next) {
    const inheritedContract = this.inheritedLessonContent?.sourceClassroomFactContract || {};
    const personalContract = this.classroomFactContract || {};
    if (!isValidClassroomFactContract(inheritedContract, 'CLASS')) {
        this.invalidate(
            'inheritedLessonContent.sourceClassroomFactContract',
            '继承课堂事实来源版本、范围、来源或确认时间不一致'
        );
    }
    if (!isValidPersonalFactBinding(personalContract, {
        classLessonRecordId: this.classLessonRecordId,
        inheritedLessonContent: this.inheritedLessonContent,
    })) {
        this.invalidate(
            'classroomFactContract',
            '个人课堂事实来源版本、范围、来源或确认时间不一致'
        );
    }
    next();
});

module.exports = mongoose.model("studentProgress", studentProgressSchema);
