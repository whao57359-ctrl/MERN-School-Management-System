const mongoose = require("mongoose");

const FACT_REFERENCE_SCOPES = ["CLASS", "PERSONAL"];
const AI_DRAFT_TASK_TYPES = ["CLASS_GROUP_MESSAGE", "INDIVIDUAL_PARENT_FEEDBACK"];
const AI_DRAFT_STATUSES = ["DRAFT", "CONFIRMED"];

const factReferenceSchema = new mongoose.Schema({
    scope: { type: String, enum: FACT_REFERENCE_SCOPES, required: true },
    recordId: { type: String, required: true, maxlength: 120 },
    lessonKey: { type: String, required: true, maxlength: 160 },
    factContractVersion: { type: String, required: true, maxlength: 60 },
    source: { type: String, enum: ["teacher_confirmed"], required: true },
    confirmedAt: { type: Date, required: true },
    updatedAt: { type: Date, default: null },
    sourceClassLessonRecordId: { type: String, default: null, maxlength: 120 },
    inheritedClassFactVersion: { type: String, default: "", maxlength: 60 },
}, { _id: false });

const aiDraftTraceSchema = new mongoose.Schema({
    taskType: { type: String, enum: AI_DRAFT_TASK_TYPES, required: true },
    promptVersion: { type: String, required: true, maxlength: 80 },
    factContractVersion: { type: String, required: true, maxlength: 60 },
    modelVersion: { type: String, required: true, maxlength: 80 },
    sampleSetVersion: { type: String, required: true, maxlength: 80 },
    generationSource: { type: String, enum: ["INTERNAL_SYNTHETIC_RULE"], required: true },
    contextLevel: { type: String, enum: ["NORMAL", "LOW_CONTEXT"], required: true },
    externalOutputPolicy: { type: String, enum: ["EXTERNAL_OUTPUT_DISABLED"], required: true },
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "workspace", required: true },
    school: { type: mongoose.Schema.Types.ObjectId, ref: "admin", required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "teacher", required: true },
    danceClass: { type: mongoose.Schema.Types.ObjectId, ref: "danceClass", required: true },
    lessonKey: { type: String, required: true, maxlength: 160 },
    classLessonRecordId: { type: mongoose.Schema.Types.ObjectId, ref: "classSessionReport", required: true },
    studentProgressId: { type: mongoose.Schema.Types.ObjectId, ref: "studentProgress", default: null },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "student", default: null },
    factReferences: { type: [factReferenceSchema], validate: [(items) => items.length > 0, "至少需要一条可信事实引用"] },
    aiDraft: { type: String, required: true, maxlength: 2400 },
    teacherEditedDraft: { type: String, default: "", maxlength: 2400 },
    confirmedDraft: { type: String, default: "", maxlength: 2400 },
    status: { type: String, enum: AI_DRAFT_STATUSES, default: "DRAFT" },
    lifecycleVersion: { type: Number, required: true, default: 0, min: 0 },
    generatedAt: { type: Date, required: true },
    editedAt: { type: Date, default: null },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: "teacher", default: null },
    confirmedAt: { type: Date, default: null },
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "teacher", default: null },
}, { timestamps: true });

const hasText = (value) => typeof value === "string" && Boolean(value.trim());
const stateValidationError = (document, path, message) => document.invalidate(path, message);
const hasOwn = (source, key) => Object.prototype.hasOwnProperty.call(source || {}, key);
const CONFIRMATION_FIELDS = ["confirmedDraft", "confirmedBy", "confirmedAt"];
// Persisted traces are lifecycle records. Their create/edit/confirm transitions must
// use the service's `findOneAndUpdate` CAS, never a hydrated document's `save()`.
const DOCUMENT_SAVE_LIFECYCLE_FIELDS = [
    "status",
    "lifecycleVersion",
    "teacherEditedDraft",
    ...CONFIRMATION_FIELDS,
    "aiDraft",
    "factReferences",
    "workspace",
    "school",
    "teacher",
    "danceClass",
    "lessonKey",
    "classLessonRecordId",
    "studentProgressId",
    "student",
    "taskType",
    "promptVersion",
    "factContractVersion",
    "modelVersion",
    "sampleSetVersion",
    "generationSource",
    "contextLevel",
    "externalOutputPolicy",
    "generatedAt",
    "editedAt",
    "editedBy",
];
const isFieldPath = (path, field) => path === field || path.startsWith(`${field}.`);
const hasConfirmationState = (document) => (
    hasText(document.confirmedDraft) || Boolean(document.confirmedBy) || Boolean(document.confirmedAt)
);
const documentSaveLifecycleError = () => {
    const error = new Error("AiDraftTrace 已持久化生命周期字段只能通过服务端原子 CAS 更新。");
    error.code = "AI_DRAFT_DOCUMENT_SAVE_FORBIDDEN";
    error.statusCode = 409;
    return error;
};
const documentSaveTouchesLifecycle = (document) => {
    const modifiedPaths = document.modifiedPaths();
    return DOCUMENT_SAVE_LIFECYCLE_FIELDS.some((field) => (
        document.isModified(field) || modifiedPaths.some((path) => isFieldPath(path, field))
    ));
};
const validateDocumentSavePath = (document) => {
    if (document.isNew) {
        return document.status !== "DRAFT" || hasConfirmationState(document)
            ? documentSaveLifecycleError()
            : null;
    }
    return documentSaveTouchesLifecycle(document) ? documentSaveLifecycleError() : null;
};
const operationTouchesField = (operation, fields) => (
    operation && typeof operation === "object"
        ? Object.keys(operation).some((path) => fields.some((field) => isFieldPath(path, field)))
        : false
);
const updateTouchesFieldOutsideSet = (update, fields) => Object.entries(update || {}).some(([operator, value]) => (
    operator === "$set"
        ? false
        : fields.some((field) => isFieldPath(operator, field)) || operationTouchesField(value, fields)
));
const updateTouchesLifecycleOutsideIncrement = (update) => Object.entries(update || {}).some(([operator, value]) => (
    operator === "$inc"
        ? false
        : isFieldPath(operator, "lifecycleVersion") || operationTouchesField(value, ["lifecycleVersion"])
));
const requiredCasQuery = (query = {}) => (
    hasOwn(query, "_id")
    && hasOwn(query, "workspace")
    && hasOwn(query, "school")
    && hasOwn(query, "teacher")
    && query.status === "DRAFT"
    && Number.isSafeInteger(query.lifecycleVersion)
);
const expectedConfirmedDraftExpression = (confirmedDraft) => ({
    $eq: [
        { $literal: confirmedDraft },
        {
            $cond: [
                { $gt: [{ $strLenCP: { $ifNull: ["$teacherEditedDraft", ""] } }, 0] },
                "$teacherEditedDraft",
                "$aiDraft",
            ],
        },
    ],
});
const draftConfirmationFieldsEmptyExpression = () => ({
    $and: [
        { $eq: [{ $ifNull: ["$confirmedDraft", ""] }, ""] },
        { $eq: [{ $ifNull: ["$confirmedBy", null] }, null] },
        { $eq: [{ $ifNull: ["$confirmedAt", null] }, null] },
    ],
});
const appendQueryExpression = (query, expression) => ({
    ...query,
    $expr: query.$expr ? { $and: [query.$expr, expression] } : expression,
});

const guardDocumentSavePath = function guardDocumentSavePath(next) {
    const error = validateDocumentSavePath(this);
    return error ? next(error) : next();
};

aiDraftTraceSchema.pre("validate", guardDocumentSavePath);
aiDraftTraceSchema.pre("validate", function validateTraceState(next) {
    const confirmedFieldsPresent = hasText(this.confirmedDraft) || Boolean(this.confirmedAt) || Boolean(this.confirmedBy);
    if (this.status === "DRAFT" && confirmedFieldsPresent) {
        stateValidationError(this, "status", "DRAFT 草稿不得包含确认稿、确认老师或确认时间");
    }
    if (this.status === "CONFIRMED") {
        if (!hasText(this.confirmedDraft) || !this.confirmedAt || !this.confirmedBy) {
            stateValidationError(this, "status", "CONFIRMED 草稿必须包含一致的确认稿、确认老师和确认时间");
        }
        const expectedDraft = hasText(this.teacherEditedDraft) ? this.teacherEditedDraft : this.aiDraft;
        if (hasText(this.confirmedDraft) && this.confirmedDraft !== expectedDraft) {
            stateValidationError(this, "confirmedDraft", "确认稿必须来自当前 AI 初稿或老师修改稿");
        }
    }
    next();
});
aiDraftTraceSchema.pre("save", guardDocumentSavePath);

aiDraftTraceSchema.pre("findOneAndUpdate", function validateAtomicTraceUpdate(next) {
    const query = this.getQuery() || {};
    const update = this.getUpdate() || {};
    if (Array.isArray(update)) {
        return next(new Error("AiDraftTrace 不接受 aggregation pipeline 查询更新。"));
    }
    const patch = update.$set || {};
    const increment = update.$inc || {};
    if (!requiredCasQuery(query)
        || increment.lifecycleVersion !== 1
        || updateTouchesLifecycleOutsideIncrement(update)
        || hasOwn(patch, "lifecycleVersion")) {
        return next(new Error("AiDraftTrace 更新必须使用完整 DRAFT + lifecycleVersion 的服务端原子条件。"));
    }

    const confirmationTouched = operationTouchesField(patch, CONFIRMATION_FIELDS)
        || updateTouchesFieldOutsideSet(update, CONFIRMATION_FIELDS);
    const statusTouchedOutsideSet = updateTouchesFieldOutsideSet(update, ["status"]);
    if (statusTouchedOutsideSet) {
        return next(new Error("AiDraftTrace 状态只能通过服务端 $set 原子转换。"));
    }
    if (!confirmationTouched) {
        if (hasOwn(patch, "status") && patch.status !== "DRAFT") {
            return next(new Error("CONFIRMED 转换必须同时写入完整确认状态字段。"));
        }
        this.setQuery(appendQueryExpression(query, draftConfirmationFieldsEmptyExpression()));
        return next();
    }

    if (updateTouchesFieldOutsideSet(update, CONFIRMATION_FIELDS)
        || CONFIRMATION_FIELDS.some((field) => !hasOwn(patch, field))
        || patch.status !== "CONFIRMED") {
        return next(new Error("确认状态字段只能作为完整 DRAFT → CONFIRMED 的 $set 原子转换写入。"));
    }
    if (!hasText(patch.confirmedDraft) || !patch.confirmedBy || !patch.confirmedAt) {
        return next(new Error("确认草稿必须同时写入确认稿、确认老师和确认时间。"));
    }
    if (operationTouchesField(patch, ["aiDraft", "teacherEditedDraft"])
        || updateTouchesFieldOutsideSet(update, ["aiDraft", "teacherEditedDraft"])) {
        return next(new Error("确认转换不得同时改写 AI 初稿或老师修改稿。"));
    }
    this.setQuery(appendQueryExpression(
        appendQueryExpression(query, draftConfirmationFieldsEmptyExpression()),
        expectedConfirmedDraftExpression(patch.confirmedDraft)
    ));
    patch.confirmedBy = query.teacher;
    patch.confirmedAt = new Date();
    this.setUpdate({ ...update, $set: patch });
    return next();
});

aiDraftTraceSchema.index({ workspace: 1, teacher: 1, lessonKey: 1, createdAt: -1 });

module.exports = mongoose.model("aiDraftTrace", aiDraftTraceSchema);
module.exports.AI_DRAFT_TASK_TYPES = AI_DRAFT_TASK_TYPES;
module.exports.AI_DRAFT_STATUSES = AI_DRAFT_STATUSES;
