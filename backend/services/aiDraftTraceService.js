const {
    CLASSROOM_FACT_CONTRACT_VERSION,
    CLASSROOM_FACT_SCOPES,
    normalizeIdentity,
    normalizePersonalFactContract,
    normalizeStoredClassroomFactContract,
    normalizeText,
} = require("./classroomFactContractService.js");

const TASK_TYPES = Object.freeze({
    CLASS_GROUP_MESSAGE: "CLASS_GROUP_MESSAGE",
    INDIVIDUAL_PARENT_FEEDBACK: "INDIVIDUAL_PARENT_FEEDBACK",
});
const PROMPT_VERSIONS = Object.freeze({
    [TASK_TYPES.CLASS_GROUP_MESSAGE]: "class-group-message-prompt-v1",
    [TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK]: "individual-parent-feedback-prompt-v1",
});
const MODEL_VERSION = "internal-synthetic-rule-v1";
const SAMPLE_SET_VERSION = "synthetic-ai-draft-sample-set-v1";
const OUTPUT_POLICY = "EXTERNAL_OUTPUT_DISABLED";
const AI_DRAFT_LABEL = "AI 草稿（内部合成规则，未确认）";

class AiDraftTraceError extends Error {
    constructor(code, message, statusCode = 403) {
        super(message);
        this.code = code;
        this.statusCode = statusCode;
    }
}

const idOf = (value) => normalizeIdentity(value?._id || value?.id || value);
const fail = (code, message, statusCode = 403) => {
    throw new AiDraftTraceError(code, message, statusCode);
};
const hasOwn = (source, key) => Object.prototype.hasOwnProperty.call(source || {}, key);
const limitText = (value, limit = 2400) => normalizeText(value).slice(0, limit);
const normalizedTimestamp = (value) => {
    if (value === null || value === undefined || value === "") return "";
    const timestamp = value instanceof Date ? value.getTime() : Date.parse(value);
    return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : "INVALID_TIMESTAMP";
};
const sameTimestamp = (left, right) => normalizedTimestamp(left) === normalizedTimestamp(right);

const assertTrustedContext = (context = {}) => {
    if (context?.account?.status !== "ACTIVE") fail("ACCOUNT_NOT_ACTIVE", "账号当前不可生成内部草稿。");
    if (context?.verification?.status !== "APPROVED") fail("VERIFICATION_NOT_APPROVED", "账号核验尚未通过。");
    if (context?.membership?.status !== "ACTIVE") fail("MEMBERSHIP_NOT_ACTIVE", "当前成员身份已失效。");
    if (context?.workspace?.status !== "ACTIVE") fail("WORKSPACE_NOT_ACTIVE", "工作空间当前不可用。");
    const actor = {
        workspaceId: idOf(context?.workspace?.id),
        schoolId: idOf(context?.legacy?.schoolId),
        teacherId: idOf(context?.legacy?.teacherId),
    };
    if (!actor.workspaceId || !actor.schoolId || !actor.teacherId) {
        fail("WORKSPACE_CONTEXT_REQUIRED", "缺少经服务端解析的工作空间、校区或老师上下文。", 401);
    }
    return actor;
};

const assertClientPayload = (payload = {}, requiredKey) => {
    const forbidden = [
        "workspaceId", "school", "schoolId", "teacher", "teacherId", "accountId", "membershipId",
        "student", "studentId", "studentName", "classroomFactContract", "inheritedLessonContent",
        "factReferences", "factContractVersion", "promptVersion", "modelVersion", "sampleSetVersion",
        "taskType", "aiDraft", "teacherEditedDraft", "confirmedDraft", "lessonKey", "danceClass",
    ].find((field) => hasOwn(payload, field));
    if (forbidden) fail("AI_DRAFT_TRUSTED_FIELD_FORBIDDEN", "客户端不得提交可信身份、事实、版本或草稿字段。", 400);
    const unexpectedRecordKey = requiredKey === "classLessonRecordId" ? "studentProgressId" : "classLessonRecordId";
    if (hasOwn(payload, unexpectedRecordKey)) {
        fail("AI_DRAFT_RECORD_SCOPE_CONFLICT", "客户端只能提交当前草稿类型所需的服务端记录标识。", 400);
    }
    if (Object.keys(payload || {}).some((field) => field !== requiredKey)) {
        fail("AI_DRAFT_PAYLOAD_REJECTED", "内部草稿端点只接受服务端记录标识。", 400);
    }
    const recordId = idOf(payload?.[requiredKey]);
    if (!recordId) fail("AI_DRAFT_RECORD_REQUIRED", "缺少服务端记录标识。", 400);
    return recordId;
};

const assertClassRecordOwnership = (record, actor) => {
    if (!record) fail("AI_DRAFT_FACT_NOT_FOUND", "未找到已确认的课堂事实。", 404);
    if (idOf(record.teacher) !== actor.teacherId || idOf(record.school) !== actor.schoolId) {
        fail("AI_DRAFT_FACT_FORBIDDEN", "课堂事实不属于当前老师或工作空间。", 403);
    }
    if (!idOf(record.danceClass) || !normalizeText(record.lessonKey)) {
        fail("AI_DRAFT_FACT_CONTEXT_INVALID", "课堂事实缺少可信班级或课次身份。", 409);
    }
    const contract = normalizeStoredClassroomFactContract(record.classroomFactContract, {
        scope: CLASSROOM_FACT_SCOPES.CLASS,
    });
    if (contract.version !== CLASSROOM_FACT_CONTRACT_VERSION) {
        fail("AI_DRAFT_FACT_PROVENANCE_REQUIRED", "只能使用已确认的课堂事实合同生成草稿。", 409);
    }
    return contract;
};

const classTrainingSummary = (record = {}) => {
    const items = [
        ...(Array.isArray(record.danceTypes) ? record.danceTypes : []),
        ...(Array.isArray(record.actions) ? record.actions.map((item) => item?.name) : []),
        record.trainingFocus,
        ...(Array.isArray(record.fitnessItems) ? record.fitnessItems : []),
    ].map((item) => limitText(item, 120)).filter(Boolean);
    return [...new Set(items)].slice(0, 3).join("、");
};

const buildLowContextDraft = ({ taskType, attendanceStatus = "" } = {}) => {
    if (taskType === TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK && ["absent", "leave"].includes(attendanceStatus)) {
        return "基于当前记录整理：本节课为缺勤或请假状态，未生成课堂表现、变化或能力结论。";
    }
    return "基于当前记录整理：本节课堂事实尚不完整，老师补充确认后再完善沟通草稿。";
};

const buildClassDraft = (record) => {
    const training = classTrainingSummary(record);
    const observation = limitText(record.classObservationText, 600);
    if (!training || !observation) return { contextLevel: "LOW_CONTEXT", aiDraft: buildLowContextDraft({ taskType: TASK_TYPES.CLASS_GROUP_MESSAGE }) };
    return {
        contextLevel: "NORMAL",
        aiDraft: `本节课我们围绕${training}进行练习。老师观察到班级整体${observation}，下节课会继续结合本节内容稳步练习。`,
    };
};

const personalObservation = (progress = {}) => {
    const direct = limitText(progress.teacherObservationText, 600);
    if (direct) return direct;
    const selected = (Array.isArray(progress.actionAssessments) ? progress.actionAssessments : [])
        .filter((item) => ["learning", "review", "improving"].includes(String(item?.status || "")))
        .map((item) => limitText(item?.actionName || item?.name, 120))
        .filter(Boolean)
        .slice(0, 2);
    return selected.length ? `正在练习${selected.join("、")}` : "";
};

const buildIndividualDraft = (record, progress) => {
    const attendanceStatus = normalizeText(progress?.attendance?.status || progress?.attendanceStatus);
    if (["absent", "leave"].includes(attendanceStatus)) {
        return { contextLevel: "LOW_CONTEXT", aiDraft: buildLowContextDraft({ taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK, attendanceStatus }) };
    }
    const training = classTrainingSummary(record);
    const observation = personalObservation(progress);
    if (!training || !observation) return { contextLevel: "LOW_CONTEXT", aiDraft: buildLowContextDraft({ taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK }) };
    const nextGoal = limitText(progress?.internalAdviceCard?.nextLessonFocus || progress?.growthFeedback?.nextGoal, 300);
    return {
        contextLevel: "NORMAL",
        aiDraft: [
            `本节课班级围绕${training}练习。`,
            `老师记录到孩子${observation}。`,
            nextGoal ? `接下来可以继续关注${nextGoal}。` : "",
        ].filter(Boolean).join(""),
    };
};

const buildClassReference = (record, contract) => ({
    scope: "CLASS",
    recordId: idOf(record),
    lessonKey: normalizeText(record.lessonKey),
    factContractVersion: contract.version,
    source: contract.source,
    confirmedAt: contract.confirmedAt,
    updatedAt: record.updatedAt || null,
    sourceClassLessonRecordId: null,
    inheritedClassFactVersion: "",
});

const createTraceDocument = ({ taskType, actor, classRecord, classContract, progress = null, personalContract = null, draft }) => ({
    taskType,
    promptVersion: PROMPT_VERSIONS[taskType],
    factContractVersion: CLASSROOM_FACT_CONTRACT_VERSION,
    modelVersion: MODEL_VERSION,
    sampleSetVersion: SAMPLE_SET_VERSION,
    generationSource: "INTERNAL_SYNTHETIC_RULE",
    contextLevel: draft.contextLevel,
    externalOutputPolicy: OUTPUT_POLICY,
    workspace: actor.workspaceId,
    school: actor.schoolId,
    teacher: actor.teacherId,
    danceClass: idOf(classRecord.danceClass),
    lessonKey: normalizeText(classRecord.lessonKey),
    classLessonRecordId: idOf(classRecord),
    studentProgressId: progress ? idOf(progress) : null,
    student: progress ? idOf(progress.student) : null,
    factReferences: [
        buildClassReference(classRecord, classContract),
        ...(personalContract ? [{
            scope: "PERSONAL",
            recordId: idOf(progress),
            lessonKey: normalizeText(progress.lessonKey),
            factContractVersion: personalContract.version,
            source: personalContract.source,
            confirmedAt: personalContract.confirmedAt,
            updatedAt: progress.updatedAt || null,
            sourceClassLessonRecordId: personalContract.sourceClassLessonRecordId,
            inheritedClassFactVersion: personalContract.inheritedClassFactVersion,
        }] : []),
    ],
    aiDraft: draft.aiDraft,
    generatedAt: new Date(),
    lifecycleVersion: 0,
    status: "DRAFT",
});

const normalizeTrace = (trace = {}) => ({
    id: idOf(trace),
    taskType: trace.taskType,
    promptVersion: trace.promptVersion,
    factContractVersion: trace.factContractVersion,
    modelVersion: trace.modelVersion,
    sampleSetVersion: trace.sampleSetVersion,
    contextLevel: trace.contextLevel,
    lifecycleVersion: Number.isSafeInteger(trace.lifecycleVersion) ? trace.lifecycleVersion : 0,
    teacherId: idOf(trace.teacher),
    generatedAt: trace.generatedAt || null,
    editedAt: trace.editedAt || null,
    editedBy: idOf(trace.editedBy),
    confirmedAt: trace.confirmedAt || null,
    confirmedBy: idOf(trace.confirmedBy),
    aiDraftLabel: AI_DRAFT_LABEL,
    aiDraft: limitText(trace.aiDraft),
    teacherEditedDraft: limitText(trace.teacherEditedDraft),
    confirmedDraft: limitText(trace.confirmedDraft),
    status: trace.status,
    externalOutputPolicy: OUTPUT_POLICY,
    factReferences: Array.isArray(trace.factReferences) ? trace.factReferences.map((item) => ({
        ...item,
        recordId: idOf(item.recordId),
        sourceClassLessonRecordId: idOf(item.sourceClassLessonRecordId) || null,
    })) : [],
});

const assertTraceOwnership = (trace, actor) => {
    if (!trace) fail("AI_DRAFT_TRACE_NOT_FOUND", "未找到内部草稿追溯记录。", 404);
    if (idOf(trace.workspace) !== actor.workspaceId || idOf(trace.school) !== actor.schoolId || idOf(trace.teacher) !== actor.teacherId) {
        fail("AI_DRAFT_TRACE_FORBIDDEN", "当前老师无权修改或确认该草稿。", 403);
    }
};

const staleSource = (message = "草稿引用的课堂事实已变化或不可访问，请重新生成草稿。") => {
    fail("AI_DRAFT_SOURCE_STALE", message, 409);
};

const assertDraftState = (trace) => {
    if (trace.status !== "DRAFT") fail("AI_DRAFT_ALREADY_CONFIRMED", "该草稿已确认，不能再次修改或确认。", 409);
    if (limitText(trace.confirmedDraft) || trace.confirmedAt || idOf(trace.confirmedBy)) {
        fail("AI_DRAFT_TRACE_STATE_INVALID", "未确认草稿含有确认状态字段，已拒绝继续使用。", 409);
    }
    if (!Number.isSafeInteger(trace.lifecycleVersion) || trace.lifecycleVersion < 0) {
        fail("AI_DRAFT_LIFECYCLE_VERSION_INVALID", "草稿版本状态无效，已拒绝继续写入。", 409);
    }
};

const assertReferenceMatches = (stored, current) => {
    if (!stored
        || stored.scope !== current.scope
        || idOf(stored.recordId) !== idOf(current.recordId)
        || normalizeText(stored.lessonKey) !== normalizeText(current.lessonKey)
        || normalizeText(stored.factContractVersion) !== normalizeText(current.factContractVersion)
        || normalizeText(stored.source) !== normalizeText(current.source)
        || !sameTimestamp(stored.confirmedAt, current.confirmedAt)
        || !sameTimestamp(stored.updatedAt, current.updatedAt)
        || idOf(stored.sourceClassLessonRecordId) !== idOf(current.sourceClassLessonRecordId)
        || normalizeText(stored.inheritedClassFactVersion) !== normalizeText(current.inheritedClassFactVersion)) {
        staleSource();
    }
};

const assertCurrentTraceSources = async (repository, trace, actor) => {
    const classRecordId = idOf(trace.classLessonRecordId);
    if (!classRecordId) staleSource();
    const classRecord = await repository.getClassSessionReport(classRecordId);
    if (!classRecord) staleSource();
    const classContract = assertClassRecordOwnership(classRecord, actor);
    if (idOf(trace.danceClass) !== idOf(classRecord.danceClass)
        || normalizeText(trace.lessonKey) !== normalizeText(classRecord.lessonKey)) {
        staleSource();
    }

    const references = Array.isArray(trace.factReferences) ? trace.factReferences : [];
    assertReferenceMatches(references.find((item) => item?.scope === "CLASS"), buildClassReference(classRecord, classContract));

    if (trace.taskType === TASK_TYPES.CLASS_GROUP_MESSAGE) {
        if (references.length !== 1 || idOf(trace.studentProgressId) || idOf(trace.student)) staleSource();
        return { attendanceStatus: "" };
    }
    if (trace.taskType !== TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK) {
        fail("AI_DRAFT_TASK_INVALID", "内部草稿任务类型无效。", 409);
    }

    const progressId = idOf(trace.studentProgressId);
    if (!progressId || !idOf(trace.student)) staleSource();
    const progress = await repository.getStudentProgress(progressId);
    if (!progress) staleSource();
    if (idOf(progress.teacher) !== actor.teacherId || idOf(progress.school) !== actor.schoolId
        || idOf(progress.danceClass) !== idOf(classRecord.danceClass)
        || idOf(progress.classLessonRecordId) !== classRecordId
        || idOf(progress.student) !== idOf(trace.student)
        || normalizeText(progress.lessonKey) !== normalizeText(classRecord.lessonKey)) {
        staleSource();
    }
    const personalContract = normalizePersonalFactContract({
        classroomFactContract: progress.classroomFactContract,
        classLessonRecordId: progress.classLessonRecordId,
        inheritedLessonContent: progress.inheritedLessonContent,
    });
    if (personalContract.version !== CLASSROOM_FACT_CONTRACT_VERSION) {
        staleSource();
    }
    assertReferenceMatches(references.find((item) => item?.scope === "PERSONAL"), {
        scope: "PERSONAL",
        recordId: idOf(progress),
        lessonKey: normalizeText(progress.lessonKey),
        factContractVersion: personalContract.version,
        source: personalContract.source,
        confirmedAt: personalContract.confirmedAt,
        updatedAt: progress.updatedAt || null,
        sourceClassLessonRecordId: personalContract.sourceClassLessonRecordId,
        inheritedClassFactVersion: personalContract.inheritedClassFactVersion,
    });
    if (references.length !== 2) staleSource();
    return { attendanceStatus: normalizeText(progress?.attendance?.status || progress?.attendanceStatus) };
};

const assertTraceMayBeEditedOrConfirmed = (trace, { attendanceStatus = "" } = {}) => {
    if (trace.contextLevel === "LOW_CONTEXT" || ["absent", "leave"].includes(attendanceStatus)) {
        fail(
            "AI_DRAFT_LOW_CONTEXT_LOCKED",
            "低上下文、缺勤或请假草稿必须在事实补足后重新生成，不能编辑或确认。",
            409
        );
    }
};

const compareAndSetTrace = async (repository, trace, actor, patch) => {
    if (typeof repository?.compareAndSetTrace !== "function") {
        fail("AI_DRAFT_ATOMIC_REPOSITORY_REQUIRED", "内部草稿存储未提供原子条件更新，已拒绝写入。", 503);
    }
    const updated = await repository.compareAndSetTrace({
        _id: idOf(trace),
        workspace: actor.workspaceId,
        school: actor.schoolId,
        teacher: actor.teacherId,
        status: "DRAFT",
        lifecycleVersion: trace.lifecycleVersion,
    }, patch);
    if (!updated) fail("AI_DRAFT_CONFLICT", "草稿已被其他操作更新，请刷新后重试。", 409);
    return updated;
};

const createAiDraftTraceWithRepository = async (repository, { context, taskType, payload } = {}) => {
    const actor = assertTrustedContext(context);
    if (taskType === TASK_TYPES.CLASS_GROUP_MESSAGE) {
        const classRecordId = assertClientPayload(payload, "classLessonRecordId");
        const classRecord = await repository.getClassSessionReport(classRecordId);
        const classContract = assertClassRecordOwnership(classRecord, actor);
        const trace = await repository.createTrace(createTraceDocument({
            taskType, actor, classRecord, classContract, draft: buildClassDraft(classRecord),
        }));
        return normalizeTrace(trace);
    }
    if (taskType === TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK) {
        const progressId = assertClientPayload(payload, "studentProgressId");
        const progress = await repository.getStudentProgress(progressId);
        if (!progress || idOf(progress.teacher) !== actor.teacherId || idOf(progress.school) !== actor.schoolId) {
            fail("AI_DRAFT_FACT_FORBIDDEN", "学生课堂事实不属于当前老师或工作空间。", 403);
        }
        const classRecordId = idOf(progress.classLessonRecordId);
        if (!classRecordId || !normalizeText(progress.lessonKey)) fail("AI_DRAFT_FACT_CONTEXT_INVALID", "学生记录缺少可信课次身份。", 409);
        const classRecord = await repository.getClassSessionReport(classRecordId);
        const classContract = assertClassRecordOwnership(classRecord, actor);
        if (idOf(progress.danceClass) !== idOf(classRecord.danceClass) || normalizeText(progress.lessonKey) !== normalizeText(classRecord.lessonKey)) {
            fail("AI_DRAFT_LESSON_CONTEXT_CONFLICT", "学生记录与班级课堂事实课次不一致。", 409);
        }
        const personalContract = normalizePersonalFactContract({
            classroomFactContract: progress.classroomFactContract,
            classLessonRecordId: progress.classLessonRecordId,
            inheritedLessonContent: progress.inheritedLessonContent,
        });
        if (personalContract.version !== CLASSROOM_FACT_CONTRACT_VERSION) {
            fail("AI_DRAFT_FACT_PROVENANCE_REQUIRED", "只能使用已确认的个人课堂事实合同生成草稿。", 409);
        }
        const trace = await repository.createTrace(createTraceDocument({
            taskType, actor, classRecord, classContract, progress, personalContract,
            draft: buildIndividualDraft(classRecord, progress),
        }));
        return normalizeTrace(trace);
    }
    fail("AI_DRAFT_TASK_INVALID", "内部草稿任务类型无效。", 400);
};

const updateAiDraftTraceWithRepository = async (repository, { context, traceId, teacherEditedDraft } = {}) => {
    const actor = assertTrustedContext(context);
    const trace = await repository.getTrace(traceId);
    assertTraceOwnership(trace, actor);
    assertDraftState(trace);
    const sourceState = await assertCurrentTraceSources(repository, trace, actor);
    assertTraceMayBeEditedOrConfirmed(trace, sourceState);
    const text = limitText(teacherEditedDraft);
    if (!text) fail("AI_DRAFT_EDIT_REQUIRED", "老师修改稿不能为空。", 400);
    return normalizeTrace(await compareAndSetTrace(repository, trace, actor, {
        teacherEditedDraft: text,
        editedAt: new Date(),
        editedBy: actor.teacherId,
    }));
};

const confirmAiDraftTraceWithRepository = async (repository, { context, traceId } = {}) => {
    const actor = assertTrustedContext(context);
    const trace = await repository.getTrace(traceId);
    assertTraceOwnership(trace, actor);
    assertDraftState(trace);
    const sourceState = await assertCurrentTraceSources(repository, trace, actor);
    assertTraceMayBeEditedOrConfirmed(trace, sourceState);
    const confirmedDraft = limitText(trace.teacherEditedDraft || trace.aiDraft);
    if (!confirmedDraft) fail("AI_DRAFT_CONFIRMATION_REQUIRED", "没有可确认的草稿内容。", 400);
    return normalizeTrace(await compareAndSetTrace(repository, trace, actor, {
        confirmedDraft,
        confirmedAt: new Date(),
        confirmedBy: actor.teacherId,
        status: "CONFIRMED",
    }));
};

const createMongooseRepository = () => {
    const AiDraftTrace = require("../models/aiDraftTraceSchema.js");
    const ClassSessionReport = require("../models/classSessionReportSchema.js");
    const StudentProgress = require("../models/studentProgressSchema.js");
    return {
        getClassSessionReport: (id) => ClassSessionReport.findById(id).lean(),
        getStudentProgress: (id) => StudentProgress.findById(id).lean(),
        createTrace: async (document) => (await AiDraftTrace.create(document)).toObject(),
        getTrace: (id) => AiDraftTrace.findById(id).lean(),
        compareAndSetTrace: (filter, patch) => AiDraftTrace.findOneAndUpdate(
            filter,
            { $set: patch, $inc: { lifecycleVersion: 1 } },
            { new: true, runValidators: true }
        ).lean(),
    };
};

const buildLegacyCompatibilityRejection = () => ({
    code: "AI_PROVIDER_DISABLED",
    source: "disabled",
    deprecation: {
        code: "PARENT_FEEDBACK_DRAFT_DEPRECATED",
        message: "旧家长草稿接口仅保留合成兼容契约，真实流量与外部输出保持关闭。",
    },
    compatibilityTrace: {
        taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
        modelVersion: MODEL_VERSION,
        externalOutputPolicy: OUTPUT_POLICY,
        status: "REJECTED_PROVIDER_DISABLED",
    },
});

module.exports = {
    AI_DRAFT_LABEL,
    AiDraftTraceError,
    MODEL_VERSION,
    OUTPUT_POLICY,
    PROMPT_VERSIONS,
    SAMPLE_SET_VERSION,
    TASK_TYPES,
    buildLegacyCompatibilityRejection,
    createAiDraftTraceWithRepository,
    createMongooseRepository,
    confirmAiDraftTraceWithRepository,
    normalizeTrace,
    updateAiDraftTraceWithRepository,
};
