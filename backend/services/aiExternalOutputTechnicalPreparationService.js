const {
    EXTERNAL_OUTPUT_DISABLED_CODE,
    EXTERNAL_OUTPUT_POLICY,
} = require("../security/externalOutputPolicy.js");
const {
    assertTrustedContext,
    authorizeMinorDataResourceWithRepository,
    createMongooseRepository: createMinorDataRepository,
} = require("./minorDataComplianceService.js");
const {
    CLASSROOM_FACT_CONTRACT_VERSION,
    CLASSROOM_FACT_SCOPES,
    normalizePersonalFactContract,
    normalizeStoredClassroomFactContract,
} = require("./classroomFactContractService.js");
const {
    AI_EXTERNAL_OUTPUT_CHANNELS,
} = require("../models/aiExternalOutputAuditEventSchema.js");

const TECHNICAL_PREPARATION_STATUS = "TECHNICAL_PREPARATION_ONLY";
const PENDING_LEGAL_REVIEW = "PENDING_LEGAL_REVIEW";
const UNSAFE_CLIENT_FIELDS = new Set([
    "workspace", "workspaceId", "school", "schoolId", "teacher", "teacherId", "student", "studentId",
    "lessonKey", "danceClass", "className", "studentName", "guardian", "phone", "email", "address",
    "text", "content", "message", "draftText", "prompt", "provider", "model", "apiKey", "token",
    "policy", "directUseApproved", "confirmedDraft", "confirmedBy", "confirmedAt",
]);

class AiExternalOutputTechnicalPreparationError extends Error {
    constructor(code, message, statusCode = 403) {
        super(message);
        this.name = "AiExternalOutputTechnicalPreparationError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

const fail = (code, message, statusCode = 403) => {
    throw new AiExternalOutputTechnicalPreparationError(code, message, statusCode);
};
const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value || {}, key);
const idOf = (value) => String(value?._id || value?.id || value || "").trim();
const sameId = (left, right) => idOf(left) === idOf(right);
const text = (value) => typeof value === "string" ? value.trim() : "";
const sameTimestamp = (left, right) => {
    const leftTime = left instanceof Date ? left.getTime() : Date.parse(left || "");
    const rightTime = right instanceof Date ? right.getTime() : Date.parse(right || "");
    return Number.isFinite(leftTime) && Number.isFinite(rightTime) && leftTime === rightTime;
};

const staleSource = () => fail(
    "AI_EXTERNAL_OUTPUT_SOURCE_STALE",
    "草稿引用的课堂事实已变化、删除或不可访问，请重新生成草稿。",
    409,
);

const assertClassContract = (record) => {
    try {
        const contract = normalizeStoredClassroomFactContract(record?.classroomFactContract, {
            scope: CLASSROOM_FACT_SCOPES.CLASS,
        });
        if (contract.version !== CLASSROOM_FACT_CONTRACT_VERSION) staleSource();
        return contract;
    } catch (_error) {
        staleSource();
    }
};

const assertPersonalContract = (progress) => {
    try {
        const contract = normalizePersonalFactContract({
            classroomFactContract: progress?.classroomFactContract,
            classLessonRecordId: progress?.classLessonRecordId,
            inheritedLessonContent: progress?.inheritedLessonContent,
        });
        if (contract.version !== CLASSROOM_FACT_CONTRACT_VERSION) staleSource();
        return contract;
    } catch (_error) {
        staleSource();
    }
};

const buildClassReference = (record, contract) => ({
    scope: CLASSROOM_FACT_SCOPES.CLASS,
    recordId: idOf(record),
    lessonKey: text(record?.lessonKey),
    factContractVersion: contract.version,
    source: contract.source,
    confirmedAt: contract.confirmedAt,
    updatedAt: record?.updatedAt || null,
    sourceClassLessonRecordId: null,
    inheritedClassFactVersion: "",
});

const buildPersonalReference = (progress, contract) => ({
    scope: CLASSROOM_FACT_SCOPES.PERSONAL,
    recordId: idOf(progress),
    lessonKey: text(progress?.lessonKey),
    factContractVersion: contract.version,
    source: contract.source,
    confirmedAt: contract.confirmedAt,
    updatedAt: progress?.updatedAt || null,
    sourceClassLessonRecordId: contract.sourceClassLessonRecordId,
    inheritedClassFactVersion: contract.inheritedClassFactVersion,
});

const assertReferenceMatches = (stored, current) => {
    if (!stored
        || stored.scope !== current.scope
        || !sameId(stored.recordId, current.recordId)
        || text(stored.lessonKey) !== text(current.lessonKey)
        || text(stored.factContractVersion) !== text(current.factContractVersion)
        || text(stored.source) !== text(current.source)
        || !sameTimestamp(stored.confirmedAt, current.confirmedAt)
        || !sameTimestamp(stored.updatedAt, current.updatedAt)
        || !sameId(stored.sourceClassLessonRecordId, current.sourceClassLessonRecordId)
        || text(stored.inheritedClassFactVersion) !== text(current.inheritedClassFactVersion)) {
        staleSource();
    }
};

const assertSafeAdapterPayload = (payload = {}) => {
    const unsafe = Object.keys(payload || {}).find((field) => UNSAFE_CLIENT_FIELDS.has(field));
    if (unsafe) fail("AI_EXTERNAL_OUTPUT_LEGACY_INPUT_UNPARSABLE", "旧输出输入不含可安全解析的服务器端引用。", 400);
    const unexpected = Object.keys(payload || {}).find((field) => !["traceId", "channel"].includes(field));
    if (unexpected) fail("AI_EXTERNAL_OUTPUT_LEGACY_INPUT_UNPARSABLE", "旧输出输入包含不受支持的字段。", 400);
    const channel = text(payload.channel);
    if (channel && !AI_EXTERNAL_OUTPUT_CHANNELS.includes(channel)) {
        fail("AI_EXTERNAL_OUTPUT_CHANNEL_FORBIDDEN", "外部输出渠道不在受控清单中。", 400);
    }
    return { traceId: idOf(payload.traceId), channel: channel || "LEGACY_PARENT_FEEDBACK" };
};

const assertTraceForTechnicalPreparation = async (repository, trace, actor) => {
    if (!trace) fail("AI_EXTERNAL_OUTPUT_TRACE_NOT_FOUND", "内部草稿追溯记录不存在或不可访问。", 404);
    if (!sameId(trace.workspace, actor.workspaceId)
        || !sameId(trace.school, actor.schoolId)
        || !sameId(trace.teacher, actor.teacherId)) {
        fail("AI_EXTERNAL_OUTPUT_TRACE_FORBIDDEN", "内部草稿不属于当前工作空间或老师。", 403);
    }
    if (trace.status !== "CONFIRMED" || !text(trace.confirmedDraft) || !trace.confirmedBy || !trace.confirmedAt) {
        fail("AI_EXTERNAL_OUTPUT_TRACE_NOT_CONFIRMED", "只有当前老师已确认的内部草稿才可进入输出策略检查。", 409);
    }
    if (!sameId(trace.confirmedBy, actor.teacherId)) {
        fail("AI_EXTERNAL_OUTPUT_CONFIRMATION_FORBIDDEN", "已确认草稿必须由当前已认证老师确认。", 403);
    }
    if (trace.contextLevel !== "NORMAL") {
        fail("AI_EXTERNAL_OUTPUT_LOW_CONTEXT_FORBIDDEN", "低上下文草稿不能形成外部输出。", 409);
    }
    if (trace.externalOutputPolicy !== EXTERNAL_OUTPUT_POLICY
        || !idOf(trace.danceClass)
        || !text(trace.lessonKey)
        || !idOf(trace.classLessonRecordId)) {
        fail("AI_EXTERNAL_OUTPUT_TRACE_PROVENANCE_INVALID", "草稿缺少可信课堂事实或输出策略绑定。", 409);
    }
    if (typeof repository.getClassSessionReport !== "function") {
        fail("AI_EXTERNAL_OUTPUT_REPOSITORY_REQUIRED", "输出适配器缺少班级课堂事实查询能力。", 503);
    }
    const classRecord = await repository.getClassSessionReport(idOf(trace.classLessonRecordId));
    if (!classRecord
        || !sameId(classRecord.school, actor.schoolId)
        || !sameId(classRecord.teacher, actor.teacherId)
        || !sameId(classRecord.danceClass, trace.danceClass)
        || text(classRecord.lessonKey) !== text(trace.lessonKey)) {
        staleSource();
    }
    const classContract = assertClassContract(classRecord);
    const references = Array.isArray(trace.factReferences) ? trace.factReferences : [];
    assertReferenceMatches(
        references.find((item) => item?.scope === CLASSROOM_FACT_SCOPES.CLASS),
        buildClassReference(classRecord, classContract),
    );
    if (trace.taskType === "CLASS_GROUP_MESSAGE") {
        if (references.length !== 1 || idOf(trace.student) || idOf(trace.studentProgressId)) {
            staleSource();
        }
        return { danceClassId: idOf(trace.danceClass), studentId: "" };
    }
    if (trace.taskType !== "INDIVIDUAL_PARENT_FEEDBACK" || !idOf(trace.student) || !idOf(trace.studentProgressId)) {
        fail("AI_EXTERNAL_OUTPUT_TRACE_PROVENANCE_INVALID", "个人草稿缺少可信学生范围。", 409);
    }
    if (typeof repository.getStudentProgress !== "function") {
        fail("AI_EXTERNAL_OUTPUT_REPOSITORY_REQUIRED", "输出适配器缺少个人课堂事实查询能力。", 503);
    }
    const progress = await repository.getStudentProgress(idOf(trace.studentProgressId));
    if (!progress
        || !sameId(progress.school, actor.schoolId)
        || !sameId(progress.teacher, actor.teacherId)
        || !sameId(progress.danceClass, classRecord.danceClass)
        || !sameId(progress.student, trace.student)
        || !sameId(progress.classLessonRecordId, classRecord)
        || text(progress.lessonKey) !== text(classRecord.lessonKey)) {
        staleSource();
    }
    const personalContract = assertPersonalContract(progress);
    assertReferenceMatches(
        references.find((item) => item?.scope === CLASSROOM_FACT_SCOPES.PERSONAL),
        buildPersonalReference(progress, personalContract),
    );
    if (references.length !== 2) staleSource();
    const attendanceStatus = text(progress?.attendance?.status || progress?.attendanceStatus);
    if (["absent", "leave"].includes(attendanceStatus)) {
        fail("AI_EXTERNAL_OUTPUT_ATTENDANCE_FORBIDDEN", "缺勤或请假记录不能形成外部输出。", 409);
    }
    return { danceClassId: idOf(trace.danceClass), studentId: idOf(trace.student) };
};

const assertPolicyIsDisabled = (policy) => {
    if (!policy) return {
        policy: EXTERNAL_OUTPUT_POLICY,
        status: TECHNICAL_PREPARATION_STATUS,
        directUseApproved: false,
        legalReviewState: PENDING_LEGAL_REVIEW,
    };
    if (policy.status === "REVOKED") {
        fail("AI_EXTERNAL_OUTPUT_POLICY_REVOKED", "当前工作空间的外部输出策略已撤销。", 403);
    }
    if (!sameId(policy.policy, EXTERNAL_OUTPUT_POLICY)
        || policy.status !== TECHNICAL_PREPARATION_STATUS
        || policy.directUseApproved !== false
        || ![PENDING_LEGAL_REVIEW, "NOT_RUN"].includes(policy.legalReviewState)) {
        fail("AI_EXTERNAL_OUTPUT_POLICY_NOT_EXECUTABLE", "外部输出策略未满足技术准备默认关闭条件。", 403);
    }
    return policy;
};

const createAuditEvent = async (repository, actor, trace, { channel, reasonCode, eventType }) => {
    if (typeof repository?.createAuditEvent !== "function") {
        fail("AI_EXTERNAL_OUTPUT_AUDIT_UNAVAILABLE", "外部输出审计不可用，已拒绝请求。", 503);
    }
    try {
        await repository.createAuditEvent({
            workspace: actor.workspaceId,
            legacySchool: actor.schoolId,
            actorAccount: actor.accountId,
            actorMembership: actor.membershipId,
            actorTeacher: actor.teacherId,
            trace: trace ? idOf(trace) : null,
            eventType,
            channel,
            reasonCode: String(reasonCode || "EXTERNAL_OUTPUT_DISABLED").slice(0, 96),
            occurredAt: new Date(),
        });
    } catch (error) {
        fail("AI_EXTERNAL_OUTPUT_AUDIT_UNAVAILABLE", "外部输出审计不可用，已拒绝请求。", 503);
    }
};

const rejectExternalOutputWithRepository = async (repository, { context, payload = {}, legacy = false } = {}) => {
    let actor = null;
    let trace = null;
    let channel = "LEGACY_PARENT_FEEDBACK";
    let audited = false;
    try {
        actor = assertTrustedContext(context);
        const input = assertSafeAdapterPayload(payload);
        channel = input.channel;
        if (input.traceId) {
            if (typeof repository?.getTrace !== "function" || typeof repository?.getPolicy !== "function"
                || typeof repository?.assertMinorDataAuthorized !== "function") {
                fail("AI_EXTERNAL_OUTPUT_REPOSITORY_REQUIRED", "输出适配器缺少受控仓储能力。", 503);
            }
            trace = await repository.getTrace(input.traceId);
            const scope = await assertTraceForTechnicalPreparation(repository, trace, actor);
            await repository.assertMinorDataAuthorized({ context, ...scope });
            assertPolicyIsDisabled(await repository.getPolicy({ workspaceId: actor.workspaceId, schoolId: actor.schoolId }));
        }
        await createAuditEvent(repository, actor, trace, {
            channel,
            reasonCode: input.traceId ? EXTERNAL_OUTPUT_DISABLED_CODE : "LEGACY_REFERENCE_REQUIRED",
            eventType: legacy ? "LEGACY_ADAPTER_REJECTED" : "EXTERNAL_OUTPUT_REJECTED",
        });
        audited = true;
        fail(EXTERNAL_OUTPUT_DISABLED_CODE, "当前技术准备安全基线禁止复制、导出、发送或调用外部 AI。", 403);
    } catch (error) {
        if (actor && !audited && error?.code !== "AI_EXTERNAL_OUTPUT_AUDIT_UNAVAILABLE") {
            await createAuditEvent(repository, actor, trace, {
                channel,
                reasonCode: error?.code || "AI_EXTERNAL_OUTPUT_REJECTED",
                eventType: legacy ? "LEGACY_ADAPTER_REJECTED" : "EXTERNAL_OUTPUT_REJECTED",
            });
        }
        throw error;
    }
};

const createMongooseRepository = () => {
    const AiDraftTrace = require("../models/aiDraftTraceSchema.js");
    const AiExternalOutputPolicy = require("../models/aiExternalOutputPolicySchema.js");
    const AiExternalOutputAuditEvent = require("../models/aiExternalOutputAuditEventSchema.js");
    const ClassSessionReport = require("../models/classSessionReportSchema.js");
    const StudentProgress = require("../models/studentProgressSchema.js");
    const minorDataRepository = createMinorDataRepository();
    return {
        getTrace: (id) => AiDraftTrace.findById(id).select(
            "workspace school teacher danceClass lessonKey classLessonRecordId student studentProgressId taskType status contextLevel externalOutputPolicy confirmedDraft confirmedBy confirmedAt factReferences"
        ).lean(),
        getClassSessionReport: (id) => ClassSessionReport.findById(id).select(
            "school teacher danceClass lessonKey classroomFactContract updatedAt"
        ).lean(),
        getStudentProgress: (id) => StudentProgress.findById(id).select(
            "school teacher danceClass student classLessonRecordId lessonKey classroomFactContract inheritedLessonContent attendance attendanceStatus updatedAt"
        ).lean(),
        getPolicy: ({ workspaceId, schoolId }) => AiExternalOutputPolicy.findOne({ workspace: workspaceId, legacySchool: schoolId }).lean(),
        assertMinorDataAuthorized: ({ context, danceClassId, studentId }) => authorizeMinorDataResourceWithRepository(
            minorDataRepository,
            { context, danceClassId, studentId }
        ),
        createAuditEvent: async (document) => (await AiExternalOutputAuditEvent.create(document)).toObject(),
    };
};

const buildTechnicalPreparationTrace = (error) => ({
    status: "REJECTED_TECHNICAL_PREPARATION_ONLY",
    externalOutputPolicy: EXTERNAL_OUTPUT_POLICY,
    directUseApproved: false,
    legalReviewState: PENDING_LEGAL_REVIEW,
    reasonCode: error?.code || EXTERNAL_OUTPUT_DISABLED_CODE,
});

module.exports = {
    AiExternalOutputTechnicalPreparationError,
    PENDING_LEGAL_REVIEW,
    TECHNICAL_PREPARATION_STATUS,
    assertSafeAdapterPayload,
    buildTechnicalPreparationTrace,
    createMongooseRepository,
    rejectExternalOutputWithRepository,
};
