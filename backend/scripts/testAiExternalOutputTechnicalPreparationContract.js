const assert = require("assert");
const {
    AiExternalOutputTechnicalPreparationError,
    rejectExternalOutputWithRepository,
} = require("../services/aiExternalOutputTechnicalPreparationService.js");
const { EXTERNAL_OUTPUT_DISABLED_CODE } = require("../security/externalOutputPolicy.js");
const { CLASSROOM_FACT_CONTRACT_VERSION } = require("../services/classroomFactContractService.js");
let AiExternalOutputPolicy = null;
try {
    AiExternalOutputPolicy = require("../models/aiExternalOutputPolicySchema.js");
} catch (_error) {
    // The documented command supplies the existing local Mongoose dependency path.
}

const ids = Object.freeze({
    account: "64a000000000000000000001",
    membership: "64a000000000000000000002",
    workspace: "64a000000000000000000003",
    school: "64a000000000000000000004",
    teacher: "64a000000000000000000005",
    danceClass: "64a000000000000000000006",
    classRecord: "64a000000000000000000007",
    progress: "64a000000000000000000008",
    student: "64a000000000000000000009",
    trace: "64a000000000000000000010",
});
const context = Object.freeze({
    account: { id: ids.account, status: "ACTIVE" },
    verification: { status: "APPROVED" },
    membership: { id: ids.membership, role: "OWNER", status: "ACTIVE" },
    workspace: { id: ids.workspace, type: "INDEPENDENT_TEACHER", status: "ACTIVE" },
    legacy: { schoolId: ids.school, teacherId: ids.teacher },
});
const clone = (value) => JSON.parse(JSON.stringify(value));
const confirmedAt = "2026-07-27T10:00:00.000Z";
const classUpdatedAt = "2026-07-27T10:01:00.000Z";
const progressUpdatedAt = "2026-07-27T10:02:00.000Z";
const lessonKey = "synthetic|lesson-a|sequence-01";

const classFactContract = (overrides = {}) => ({
    version: CLASSROOM_FACT_CONTRACT_VERSION,
    scope: "CLASS",
    source: "teacher_confirmed",
    confirmedAt,
    sourceClassLessonRecordId: null,
    inheritedClassFactVersion: "",
    ...overrides,
});
const personalFactContract = (overrides = {}) => ({
    version: CLASSROOM_FACT_CONTRACT_VERSION,
    scope: "PERSONAL",
    source: "teacher_confirmed",
    confirmedAt,
    sourceClassLessonRecordId: ids.classRecord,
    inheritedClassFactVersion: CLASSROOM_FACT_CONTRACT_VERSION,
    ...overrides,
});
const baseClassRecord = (overrides = {}) => ({
    _id: ids.classRecord,
    school: ids.school,
    teacher: ids.teacher,
    danceClass: ids.danceClass,
    lessonKey,
    classroomFactContract: classFactContract(),
    updatedAt: classUpdatedAt,
    ...overrides,
});
const classReference = (record) => ({
    scope: "CLASS",
    recordId: record._id,
    lessonKey: record.lessonKey,
    factContractVersion: record.classroomFactContract.version,
    source: record.classroomFactContract.source,
    confirmedAt: record.classroomFactContract.confirmedAt,
    updatedAt: record.updatedAt,
    sourceClassLessonRecordId: null,
    inheritedClassFactVersion: "",
});
const presentProgress = (overrides = {}) => ({
    _id: ids.progress,
    school: ids.school,
    teacher: ids.teacher,
    danceClass: ids.danceClass,
    student: ids.student,
    classLessonRecordId: ids.classRecord,
    lessonKey,
    classroomFactContract: personalFactContract(),
    inheritedLessonContent: {
        source: "classLessonRecord",
        classLessonRecordId: ids.classRecord,
        sourceClassroomFactContract: classFactContract(),
    },
    attendance: { status: "present" },
    updatedAt: progressUpdatedAt,
    ...overrides,
});
const personalReference = (progress) => ({
    scope: "PERSONAL",
    recordId: progress._id,
    lessonKey: progress.lessonKey,
    factContractVersion: progress.classroomFactContract.version,
    source: progress.classroomFactContract.source,
    confirmedAt: progress.classroomFactContract.confirmedAt,
    updatedAt: progress.updatedAt,
    sourceClassLessonRecordId: progress.classroomFactContract.sourceClassLessonRecordId,
    inheritedClassFactVersion: progress.classroomFactContract.inheritedClassFactVersion,
});
const baseTrace = (overrides = {}) => ({
    _id: ids.trace,
    workspace: ids.workspace,
    school: ids.school,
    teacher: ids.teacher,
    danceClass: ids.danceClass,
    lessonKey,
    classLessonRecordId: ids.classRecord,
    studentProgressId: null,
    student: null,
    taskType: "CLASS_GROUP_MESSAGE",
    status: "CONFIRMED",
    contextLevel: "NORMAL",
    externalOutputPolicy: "EXTERNAL_OUTPUT_DISABLED",
    confirmedDraft: "synthetic confirmed draft",
    confirmedBy: ids.teacher,
    confirmedAt,
    factReferences: [classReference(baseClassRecord())],
    ...overrides,
});
const individualTrace = (overrides = {}) => {
    const record = baseClassRecord();
    const progress = presentProgress();
    return baseTrace({
        taskType: "INDIVIDUAL_PARENT_FEEDBACK",
        studentProgressId: ids.progress,
        student: ids.student,
        factReferences: [classReference(record), personalReference(progress)],
        ...overrides,
    });
};
const normalPolicy = (overrides = {}) => ({
    policy: "EXTERNAL_OUTPUT_DISABLED",
    status: "TECHNICAL_PREPARATION_ONLY",
    directUseApproved: false,
    legalReviewState: "PENDING_LEGAL_REVIEW",
    ...overrides,
});
const createRepository = ({
    trace = baseTrace(),
    classRecord = baseClassRecord(),
    progress = null,
    policy = normalPolicy(),
    authorizeError = null,
    auditError = null,
} = {}) => {
    const audits = [];
    const state = {
        trace: clone(trace),
        classRecord: classRecord ? clone(classRecord) : null,
        progress: progress ? clone(progress) : null,
    };
    return {
        audits,
        getTrace: async (id) => String(id) === ids.trace ? clone(state.trace) : null,
        getClassSessionReport: async (id) => String(id) === ids.classRecord ? clone(state.classRecord) : null,
        getStudentProgress: async (id) => String(id) === ids.progress ? clone(state.progress) : null,
        getPolicy: async () => clone(policy),
        assertMinorDataAuthorized: async () => {
            if (authorizeError) throw authorizeError;
            return { allowed: true };
        },
        createAuditEvent: async (event) => {
            if (auditError) throw auditError;
            audits.push(clone(event));
            return event;
        },
    };
};
const expectReject = async (operation, code) => assert.rejects(operation, (error) => (
    error instanceof AiExternalOutputTechnicalPreparationError || Boolean(error?.code)
) && error.code === code);
const attempt = (repository, payload = { traceId: ids.trace, channel: "class_group_copy" }) => rejectExternalOutputWithRepository(
    repository,
    { context, payload }
);

const assertSchemaDefaultOff = async () => {
    assert.ok(AiExternalOutputPolicy, "Task 8B policy schema requires the existing local Mongoose dependency path");
    const document = new AiExternalOutputPolicy({ workspace: ids.workspace, legacySchool: ids.school });
    await document.validate();
    await assert.rejects(
        () => new AiExternalOutputPolicy({
            workspace: ids.workspace,
            legacySchool: ids.school,
            policy: "VISIBLE_MARK_REQUIRED",
            status: "TECHNICAL_PREPARATION_ONLY",
            directUseApproved: false,
        }).validate(),
        /technical preparation only/i,
    );
    await new AiExternalOutputPolicy({
        workspace: ids.workspace,
        legacySchool: ids.school,
        status: "REVOKED",
        directUseApproved: false,
    }).validate();
    await assert.rejects(
        () => new AiExternalOutputPolicy({
            workspace: ids.workspace,
            legacySchool: ids.school,
            directUseApproved: true,
        }).validate(),
        /technical preparation only/i,
    );
};

(async () => {
    await assertSchemaDefaultOff();

    const acceptedFacts = createRepository();
    await expectReject(() => attempt(acceptedFacts), EXTERNAL_OUTPUT_DISABLED_CODE);
    assert.equal(acceptedFacts.audits.length, 1);
    assert.deepEqual(Object.keys(acceptedFacts.audits[0]).sort(), [
        "actorAccount", "actorMembership", "actorTeacher", "channel", "eventType", "legacySchool",
        "occurredAt", "reasonCode", "trace", "workspace",
    ]);

    await expectReject(() => attempt(createRepository({
        trace: baseTrace({ workspace: "64a000000000000000000099" }),
    })), "AI_EXTERNAL_OUTPUT_TRACE_FORBIDDEN");
    await expectReject(() => attempt(createRepository({
        trace: baseTrace({ school: "64a000000000000000000099" }),
    })), "AI_EXTERNAL_OUTPUT_TRACE_FORBIDDEN");
    await expectReject(() => attempt(createRepository({
        trace: baseTrace({ teacher: "64a000000000000000000099" }),
    })), "AI_EXTERNAL_OUTPUT_TRACE_FORBIDDEN");
    await expectReject(() => attempt(createRepository({
        trace: baseTrace({ confirmedBy: "64a000000000000000000099" }),
    })), "AI_EXTERNAL_OUTPUT_CONFIRMATION_FORBIDDEN");
    await expectReject(() => attempt(createRepository({
        trace: baseTrace({ status: "DRAFT", confirmedDraft: "", confirmedBy: null, confirmedAt: null }),
    })), "AI_EXTERNAL_OUTPUT_TRACE_NOT_CONFIRMED");
    await expectReject(() => attempt(createRepository({
        trace: baseTrace({ contextLevel: "LOW_CONTEXT" }),
    })), "AI_EXTERNAL_OUTPUT_LOW_CONTEXT_FORBIDDEN");
    await expectReject(() => attempt(createRepository({ policy: normalPolicy({ policy: "VISIBLE_MARK_REQUIRED" }) })), "AI_EXTERNAL_OUTPUT_POLICY_NOT_EXECUTABLE");
    await expectReject(() => attempt(createRepository({ policy: normalPolicy({ directUseApproved: true }) })), "AI_EXTERNAL_OUTPUT_POLICY_NOT_EXECUTABLE");
    await expectReject(() => attempt(createRepository({ policy: normalPolicy({ status: "REVOKED" }) })), "AI_EXTERNAL_OUTPUT_POLICY_REVOKED");
    await expectReject(() => attempt(createRepository({
        authorizeError: Object.assign(new Error("synthetic declaration revoked"), { code: "MINOR_DATA_DECLARATION_REVOKED", statusCode: 403 }),
    })), "MINOR_DATA_DECLARATION_REVOKED");
    await expectReject(() => attempt(createRepository({
        authorizeError: Object.assign(new Error("synthetic stop processing"), { code: "MINOR_DATA_PROCESSING_RESTRICTED", statusCode: 423 }),
    })), "MINOR_DATA_PROCESSING_RESTRICTED");
    await expectReject(() => attempt(createRepository({
        authorizeError: Object.assign(new Error("synthetic delete"), { code: "MINOR_DATA_DELETE_RESTRICTED", statusCode: 423 }),
    })), "MINOR_DATA_DELETE_RESTRICTED");

    await expectReject(() => attempt(createRepository({ classRecord: null })), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");
    await expectReject(() => attempt(createRepository({
        classRecord: baseClassRecord({ updatedAt: "2026-07-27T10:01:01.000Z" }),
    })), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");
    await expectReject(() => attempt(createRepository({
        classRecord: baseClassRecord({ teacher: "64a000000000000000000099" }),
    })), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");
    await expectReject(() => attempt(createRepository({
        classRecord: baseClassRecord({ classroomFactContract: classFactContract({ source: "legacy_unversioned" }) }),
    })), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");

    const individual = individualTrace();
    const present = presentProgress();
    await expectReject(() => attempt(createRepository({ trace: individual, progress: present }), {
        traceId: ids.trace,
        channel: "parent_wechat_copy",
    }), EXTERNAL_OUTPUT_DISABLED_CODE);
    await expectReject(() => attempt(createRepository({
        trace: individual,
        progress: { ...present, student: "64a000000000000000000099" },
    }), { traceId: ids.trace, channel: "parent_wechat_copy" }), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");
    await expectReject(() => attempt(createRepository({
        trace: individual,
        progress: { ...present, lessonKey: "synthetic|other-lesson" },
    }), { traceId: ids.trace, channel: "parent_wechat_copy" }), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");
    await expectReject(() => attempt(createRepository({ trace: individual, progress: null }), {
        traceId: ids.trace,
        channel: "parent_wechat_copy",
    }), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");
    await expectReject(() => attempt(createRepository({
        trace: individualTrace({ factReferences: [classReference(baseClassRecord())] }),
        progress: present,
    }), { traceId: ids.trace, channel: "parent_wechat_copy" }), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");
    await expectReject(() => attempt(createRepository({
        trace: individual,
        progress: { ...present, updatedAt: "2026-07-27T10:02:01.000Z" },
    }), { traceId: ids.trace, channel: "parent_wechat_copy" }), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");
    await expectReject(() => attempt(createRepository({
        trace: individual,
        progress: {
            ...present,
            classroomFactContract: personalFactContract({ source: "legacy_unversioned" }),
        },
    }), { traceId: ids.trace, channel: "parent_wechat_copy" }), "AI_EXTERNAL_OUTPUT_SOURCE_STALE");
    await expectReject(() => attempt(createRepository({
        trace: individual,
        progress: { ...present, attendance: { status: "absent" } },
    }), { traceId: ids.trace, channel: "parent_wechat_copy" }), "AI_EXTERNAL_OUTPUT_ATTENDANCE_FORBIDDEN");
    await expectReject(() => attempt(createRepository({
        trace: individual,
        progress: { ...present, attendance: { status: "leave" } },
    }), { traceId: ids.trace, channel: "parent_wechat_copy" }), "AI_EXTERNAL_OUTPUT_ATTENDANCE_FORBIDDEN");

    await expectReject(() => attempt(createRepository(), {
        traceId: ids.trace,
        channel: "class_group_copy",
        studentName: "synthetic-only",
    }), "AI_EXTERNAL_OUTPUT_LEGACY_INPUT_UNPARSABLE");
    await expectReject(() => attempt(createRepository({ auditError: new Error("synthetic audit failure") })), "AI_EXTERNAL_OUTPUT_AUDIT_UNAVAILABLE");
    console.log("Task 8B technical-preparation external-output contract checks passed.");
})().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
