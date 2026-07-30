const crypto = require("crypto");
const {
    assertNoTrustedContextFields,
    idOf,
} = require("./workspaceContextService.js");
const {
    AUTHORIZATION_BASIS_TYPES,
    DECLARATION_PURPOSE,
    DECLARATION_SCOPE_TYPES,
} = require("../models/minorDataAuthorizationDeclarationSchema.js");
const {
    PROCESSING_REQUEST_STATUSES,
    PROCESSING_REQUEST_TYPES,
} = require("../models/minorDataProcessingRequestSchema.js");
const {
    STAGING_ACCEPTANCE_SCHOOL_EMAIL,
    STAGING_ACCEPTANCE_SCHOOL_NAME,
    enabled: stagingAcceptanceEnabled,
} = require("./stagingAcceptanceProvisioningService.js");

const ACTIVE_RESTRICTION_TYPES = new Set(["STOP_PROCESSING", "DELETE"]);
const ACTIVE_RESTRICTION_STATUSES = new Set(["REQUESTED", "IN_REVIEW"]);
const HANDLED_REQUEST_STATUSES = new Set(["IN_REVIEW", "RESOLVED", "REJECTED"]);
const CONTROLLED_EVIDENCE_REFERENCE = /^AUTHREF_[A-Z0-9_-]{8,64}$/;
const STAGING_SYNTHETIC_AUTHORIZATION_MODE = "STAGING_SYNTHETIC_ACCEPTANCE";
const DECLARATION_AUTHORIZATION_MODE = "DECLARATION";

class MinorDataComplianceError extends Error {
    constructor(code, message, statusCode = 403) {
        super(message);
        this.name = "MinorDataComplianceError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

const fail = (code, message, statusCode = 403) => {
    throw new MinorDataComplianceError(code, message, statusCode);
};

const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value || {}, key);
const sameId = (left, right) => idOf(left) === idOf(right);
const unique = (values) => [...new Set(values.map((value) => idOf(value)).filter(Boolean))];

const assertTrustedContext = (context) => {
    if (context?.account?.status !== "ACTIVE") fail("MINOR_DATA_ACCOUNT_NOT_ACTIVE", "账号当前不可处理学生数据。");
    if (context?.verification?.status !== "APPROVED") fail("MINOR_DATA_VERIFICATION_NOT_APPROVED", "账号核验尚未通过。");
    if (context?.membership?.status !== "ACTIVE") fail("MINOR_DATA_MEMBERSHIP_NOT_ACTIVE", "当前成员身份已失效。");
    if (context?.workspace?.status !== "ACTIVE") fail("MINOR_DATA_WORKSPACE_NOT_ACTIVE", "当前工作空间不可用。");
    if (!["ORGANIZATION", "INDEPENDENT_TEACHER"].includes(context?.workspace?.type)) {
        fail("MINOR_DATA_WORKSPACE_TYPE_INVALID", "当前工作空间类型不可确认学生数据。", 409);
    }
    const actor = {
        accountId: idOf(context?.account?.id),
        membershipId: idOf(context?.membership?.id),
        workspaceId: idOf(context?.workspace?.id),
        schoolId: idOf(context?.legacy?.schoolId),
        teacherId: idOf(context?.legacy?.teacherId),
        membershipRole: context?.membership?.role,
        workspaceType: context?.workspace?.type,
    };
    if (Object.values(actor).some((value) => !String(value || "").trim())) {
        fail("MINOR_DATA_WORKSPACE_CONTEXT_REQUIRED", "缺少可信工作空间身份上下文。", 401);
    }
    return actor;
};

const assertOwner = (actor) => {
    if (actor.membershipRole !== "OWNER") {
        fail("MINOR_DATA_OWNER_REQUIRED", "只有当前工作空间 Owner 可以确认、撤回或处理学生数据请求。");
    }
};

const assertSafePayload = (payload = {}, allowed = []) => {
    try {
        assertNoTrustedContextFields(payload);
    } catch (error) {
        fail("MINOR_DATA_TRUSTED_FIELD_FORBIDDEN", error.message || "客户端可信字段无效。", error.statusCode || 400);
    }
    const unsafe = [
        "evidence", "evidenceText", "rawEvidence", "consentDocument", "authorizationDocument",
        "guardian", "guardianName", "guardianPhone", "contact", "phone", "email", "address",
        "note", "description", "reason", "studentName",
    ].find((key) => hasOwn(payload, key));
    if (unsafe) fail("MINOR_DATA_UNSAFE_FIELD_FORBIDDEN", "声明和处理请求不得保存个人信息、证据原件或自由文本。", 400);
    const unexpected = Object.keys(payload).find((key) => !allowed.includes(key));
    if (unexpected) fail("MINOR_DATA_PAYLOAD_FIELD_FORBIDDEN", "请求包含不受支持的字段。", 400);
    return payload;
};

const createOpaqueEvidenceReference = () => `AUTHREF_${crypto.randomBytes(18).toString("hex").toUpperCase()}`;

const normalizeDeclarationPayload = (payload = {}, now = new Date()) => {
    if (hasOwn(payload, "controlledEvidenceReference")) {
        fail("MINOR_DATA_EVIDENCE_REFERENCE_CLIENT_FORBIDDEN", "受控证据引用只能由服务端生成。", 400);
    }
    assertSafePayload(payload, ["evidenceType", "scopeType", "danceClassId", "expiresAt"]);
    const evidenceType = String(payload.evidenceType || "").trim();
    const scopeType = String(payload.scopeType || "").trim();
    const danceClassId = idOf(payload.danceClassId);
    const expiresAt = new Date(payload.expiresAt || "");
    if (!AUTHORIZATION_BASIS_TYPES.includes(evidenceType)) fail("MINOR_DATA_BASIS_TYPE_INVALID", "授权依据类型无效。", 400);
    if (!DECLARATION_SCOPE_TYPES.includes(scopeType)) fail("MINOR_DATA_SCOPE_INVALID", "声明适用范围无效。", 400);
    if ((scopeType === "WORKSPACE" && danceClassId) || (scopeType === "DANCE_CLASS" && !danceClassId)) {
        fail("MINOR_DATA_SCOPE_BINDING_INVALID", "声明范围与班级绑定不一致。", 400);
    }
    if (Number.isNaN(expiresAt.getTime()) || expiresAt <= now) {
        fail("MINOR_DATA_DECLARATION_EXPIRED", "声明有效期必须晚于当前时间。", 400);
    }
    return { evidenceType, scopeType, danceClassId, expiresAt };
};

const normalizeRequestPayload = (payload = {}) => {
    assertSafePayload(payload, ["studentId", "requestType"]);
    const studentId = idOf(payload.studentId);
    const requestType = String(payload.requestType || "").trim();
    if (!studentId) fail("MINOR_DATA_STUDENT_REQUIRED", "处理请求必须关联学生。", 400);
    if (!PROCESSING_REQUEST_TYPES.includes(requestType)) fail("MINOR_DATA_REQUEST_TYPE_INVALID", "处理请求类型无效。", 400);
    return { studentId, requestType };
};

const assertClassBelongsToActor = (danceClass, actor) => {
    if (!danceClass || !sameId(danceClass.school, actor.schoolId)) {
        fail("MINOR_DATA_RESOURCE_FORBIDDEN", "目标班级不属于当前工作空间。", 403);
    }
    return danceClass;
};

const assertTeacherOwnsClassForRequest = (danceClass, actor) => {
    if (actor.membershipRole !== "OWNER" && !sameId(danceClass?.teacher, actor.teacherId)) {
        fail("MINOR_DATA_REQUEST_CLASS_FORBIDDEN", "当前老师不能为其他老师负责的班级登记处理请求。", 403);
    }
};

const assertStudentBelongsToActor = async (repository, student, actor) => {
    if (!student || !sameId(student.school, actor.schoolId) || !idOf(student.danceClass)) {
        fail("MINOR_DATA_RESOURCE_FORBIDDEN", "目标学生不属于当前工作空间。", 403);
    }
    const danceClass = await repository.getDanceClass(idOf(student.danceClass));
    assertClassBelongsToActor(danceClass, actor);
    return { student, danceClass };
};

const declarationCoversClass = (declaration, danceClassId) => (
    declaration?.scopeType === "WORKSPACE"
    || (declaration?.scopeType === "DANCE_CLASS" && sameId(declaration?.danceClass, danceClassId))
);

const stagingSyntheticBypassEnabled = (env = process.env) => (
    stagingAcceptanceEnabled(env)
    && env.STAGING_SYNTHETIC_MINOR_DATA_BYPASS === "true"
);

const isStagingSyntheticAcceptanceScope = async (repository, actor, env = process.env) => {
    if (!stagingSyntheticBypassEnabled(env) || typeof repository?.getSchoolIdentity !== "function") return false;
    const school = await repository.getSchoolIdentity(actor.schoolId);
    return (
        sameId(school, actor.schoolId)
        && school?.email === STAGING_ACCEPTANCE_SCHOOL_EMAIL
        && school?.schoolName === STAGING_ACCEPTANCE_SCHOOL_NAME
    );
};

const activeDeclarationFor = async (repository, actor, danceClassId = "", now = new Date()) => {
    const declarations = await repository.listDeclarations({ workspaceId: actor.workspaceId, schoolId: actor.schoolId });
    const inScope = declarations.filter((declaration) => declarationCoversClass(declaration, danceClassId));
    const active = inScope.filter((declaration) => declaration.status === "ACTIVE");
    const effective = active.find((declaration) => (
        declaration.purpose === DECLARATION_PURPOSE
        && new Date(declaration.expiresAt).getTime() > now.getTime()
    ));
    if (effective) return effective;
    if (active.some((declaration) => new Date(declaration.expiresAt).getTime() <= now.getTime())) {
        fail("MINOR_DATA_DECLARATION_EXPIRED", "学生数据声明已过期。", 403);
    }
    if (inScope.some((declaration) => declaration.status === "REVOKED")) {
        fail("MINOR_DATA_DECLARATION_REVOKED", "学生数据声明已撤回。", 403);
    }
    fail("MINOR_DATA_AUTHORIZATION_REQUIRED", "未找到当前资源适用的学生数据声明。", 403);
};

const assertNoProcessingRestrictions = async (repository, actor, studentIds) => {
    const ids = unique(studentIds || []);
    if (!ids.length) return;
    const requests = await repository.listProcessingRequests({ workspaceId: actor.workspaceId, studentIds: ids });
    const restriction = requests.find((request) => (
        ACTIVE_RESTRICTION_TYPES.has(request.requestType)
        && ACTIVE_RESTRICTION_STATUSES.has(request.status)
    ));
    if (restriction) {
        fail("MINOR_DATA_PROCESSING_RESTRICTED", "目标范围内存在停止处理或删除请求，当前处理已受限。", 423);
    }
};

const viewDeclaration = (declaration) => ({
    id: idOf(declaration),
    scopeType: declaration?.scopeType,
    danceClassId: idOf(declaration?.danceClass) || null,
    purpose: declaration?.purpose,
    evidenceType: declaration?.basisType,
    status: declaration?.status,
    expiresAt: declaration?.expiresAt || null,
    confirmedAt: declaration?.confirmedAt || null,
    revokedAt: declaration?.revokedAt || null,
});

const viewProcessingRequest = (request) => ({
    id: idOf(request),
    studentId: idOf(request?.student),
    danceClassId: idOf(request?.danceClass),
    requestType: request?.requestType,
    status: request?.status,
    requestedAt: request?.requestedAt || null,
    handledAt: request?.handledAt || null,
});

const runAtomically = async (repository, work) => {
    if (typeof repository?.withTransaction !== "function") {
        fail("MINOR_DATA_TRANSACTION_REQUIRED", "学生数据声明操作必须在原子事务中完成。", 503);
    }
    try {
        return await repository.withTransaction(async (transactionRepository) => work(transactionRepository || repository));
    } catch (error) {
        if (error instanceof MinorDataComplianceError) throw error;
        if (error?.code === 11000) {
            fail("MINOR_DATA_DECLARATION_ALREADY_ACTIVE", "该范围已有有效学生数据声明。", 409);
        }
        fail("MINOR_DATA_TRANSACTION_UNAVAILABLE", "学生数据声明事务不可用，当前操作已拒绝。", 503);
    }
};

const confirmDeclarationWithRepository = async (repository, { context, payload, now = new Date() } = {}) => {
    const actor = assertTrustedContext(context);
    assertOwner(actor);
    const input = normalizeDeclarationPayload(payload, now);
    return runAtomically(repository, async (transactionRepository) => {
        const danceClass = input.scopeType === "DANCE_CLASS"
            ? assertClassBelongsToActor(await transactionRepository.getDanceClass(input.danceClassId), actor)
            : null;
        const declarations = await transactionRepository.listDeclarations({ workspaceId: actor.workspaceId, schoolId: actor.schoolId });
        if (declarations.some((declaration) => declaration.status === "ACTIVE"
            && declaration.scopeType === input.scopeType
            && sameId(declaration.danceClass, danceClass))) {
            fail("MINOR_DATA_DECLARATION_ALREADY_ACTIVE", "该范围已有有效学生数据声明。", 409);
        }
        const declaration = await transactionRepository.createDeclaration({
            workspace: actor.workspaceId,
            legacySchool: actor.schoolId,
            scopeType: input.scopeType,
            danceClass: danceClass ? idOf(danceClass) : null,
            purpose: DECLARATION_PURPOSE,
            basisType: input.evidenceType,
            controlledEvidenceReference: createOpaqueEvidenceReference(),
            expiresAt: input.expiresAt,
            status: "ACTIVE",
            confirmedByAccount: actor.accountId,
            confirmedByMembership: actor.membershipId,
            confirmedAt: now,
        });
        await transactionRepository.createAuditEvent({
            workspace: actor.workspaceId,
            legacySchool: actor.schoolId,
            eventType: "DECLARATION_CONFIRMED",
            actorAccount: actor.accountId,
            actorMembership: actor.membershipId,
            declaration: idOf(declaration),
            occurredAt: now,
        });
        return viewDeclaration(declaration);
    });
};

const revokeDeclarationWithRepository = async (repository, { context, declarationId, now = new Date() } = {}) => {
    const actor = assertTrustedContext(context);
    assertOwner(actor);
    return runAtomically(repository, async (transactionRepository) => {
        const declaration = await transactionRepository.getDeclaration(declarationId);
        if (!declaration || !sameId(declaration.workspace, actor.workspaceId) || !sameId(declaration.legacySchool, actor.schoolId)) {
            fail("MINOR_DATA_DECLARATION_FORBIDDEN", "目标声明不属于当前工作空间。", 403);
        }
        if (declaration.status !== "ACTIVE") fail("MINOR_DATA_DECLARATION_NOT_ACTIVE", "目标声明当前不可撤回。", 409);
        const updated = await transactionRepository.revokeDeclaration({
            declarationId: idOf(declaration), workspaceId: actor.workspaceId, lifecycleVersion: declaration.lifecycleVersion || 0,
            revokedByAccount: actor.accountId, revokedAt: now,
        });
        if (!updated) fail("MINOR_DATA_DECLARATION_CONFLICT", "声明状态已变化，请刷新后重试。", 409);
        await transactionRepository.createAuditEvent({
            workspace: actor.workspaceId,
            legacySchool: actor.schoolId,
            eventType: "DECLARATION_REVOKED",
            actorAccount: actor.accountId,
            actorMembership: actor.membershipId,
            declaration: idOf(updated),
            occurredAt: now,
        });
        return viewDeclaration(updated);
    });
};

const getDeclarationOverviewWithRepository = async (repository, { context, now = new Date(), env = process.env } = {}) => {
    const actor = assertTrustedContext(context);
    const syntheticAcceptance = await isStagingSyntheticAcceptanceScope(repository, actor, env);
    const declarations = await repository.listDeclarations({ workspaceId: actor.workspaceId, schoolId: actor.schoolId });
    const active = declarations.filter((item) => item.status === "ACTIVE" && new Date(item.expiresAt).getTime() > now.getTime());
    return {
        canConfirmOrHandle: actor.membershipRole === "OWNER",
        declarationManagement: "ADMINISTRATIVE",
        authorizationMode: syntheticAcceptance
            ? STAGING_SYNTHETIC_AUTHORIZATION_MODE
            : (active.length ? DECLARATION_AUTHORIZATION_MODE : "REQUIRED"),
        syntheticAcceptance,
        declarations: declarations.map(viewDeclaration),
        activeDeclarationCount: active.length,
    };
};

const recordProcessingRequestWithRepository = async (repository, { context, payload, now = new Date() } = {}) => {
    const actor = assertTrustedContext(context);
    const input = normalizeRequestPayload(payload);
    return runAtomically(repository, async (transactionRepository) => {
        const owned = await assertStudentBelongsToActor(
            transactionRepository,
            await transactionRepository.getStudent(input.studentId),
            actor
        );
        assertTeacherOwnsClassForRequest(owned.danceClass, actor);
        const request = await transactionRepository.createProcessingRequest({
            workspace: actor.workspaceId,
            legacySchool: actor.schoolId,
            student: idOf(owned.student),
            danceClass: idOf(owned.danceClass),
            requestType: input.requestType,
            status: "REQUESTED",
            requestedByAccount: actor.accountId,
            requestedByMembership: actor.membershipId,
            requestedAt: now,
        });
        await transactionRepository.createAuditEvent({
            workspace: actor.workspaceId,
            legacySchool: actor.schoolId,
            eventType: "PROCESSING_REQUEST_RECORDED",
            actorAccount: actor.accountId,
            actorMembership: actor.membershipId,
            processingRequest: idOf(request),
            student: idOf(owned.student),
            reasonCode: input.requestType,
            occurredAt: now,
        });
        return viewProcessingRequest(request);
    });
};

const handleProcessingRequestWithRepository = async (repository, { context, requestId, payload, now = new Date() } = {}) => {
    const actor = assertTrustedContext(context);
    assertOwner(actor);
    assertSafePayload(payload, ["status"]);
    const status = String(payload?.status || "").trim();
    if (!HANDLED_REQUEST_STATUSES.has(status)) fail("MINOR_DATA_REQUEST_STATUS_INVALID", "处理状态无效。", 400);
    return runAtomically(repository, async (transactionRepository) => {
        const request = await transactionRepository.getProcessingRequest(requestId);
        if (!request || !sameId(request.workspace, actor.workspaceId) || !sameId(request.legacySchool, actor.schoolId)) {
            fail("MINOR_DATA_REQUEST_FORBIDDEN", "目标处理请求不属于当前工作空间。", 403);
        }
        if (!['REQUESTED', 'IN_REVIEW'].includes(request.status)) fail("MINOR_DATA_REQUEST_NOT_PENDING", "处理请求已结束，不能再次处理。", 409);
        const updated = await transactionRepository.updateProcessingRequest({
            requestId: idOf(request), workspaceId: actor.workspaceId, lifecycleVersion: request.lifecycleVersion || 0,
            status, handledByAccount: actor.accountId, handledByMembership: actor.membershipId, handledAt: now,
        });
        if (!updated) fail("MINOR_DATA_REQUEST_CONFLICT", "处理请求状态已变化，请刷新后重试。", 409);
        await transactionRepository.createAuditEvent({
            workspace: actor.workspaceId,
            legacySchool: actor.schoolId,
            eventType: "PROCESSING_REQUEST_HANDLED",
            actorAccount: actor.accountId,
            actorMembership: actor.membershipId,
            processingRequest: idOf(updated),
            student: idOf(updated.student),
            reasonCode: status,
            occurredAt: now,
        });
        return viewProcessingRequest(updated);
    });
};

const resolveStudentsForScope = async (repository, actor, { danceClassId = "", studentId = "" } = {}) => {
    if (studentId) {
        const owned = await assertStudentBelongsToActor(repository, await repository.getStudent(studentId), actor);
        return { students: [owned.student], danceClassIds: [idOf(owned.danceClass)] };
    }
    if (danceClassId) {
        const danceClass = assertClassBelongsToActor(await repository.getDanceClass(danceClassId), actor);
        const students = await repository.listStudentsByDanceClass(idOf(danceClass));
        for (const student of students) await assertStudentBelongsToActor(repository, student, actor);
        return { students, danceClassIds: [idOf(danceClass)] };
    }
    // A list endpoint has no single student ID.  Resolve every returned-school
    // student before allowing it; a Workspace declaration alone never bypasses
    // STOP_PROCESSING or DELETE restrictions in that list.
    const students = await repository.listStudentsBySchool(actor.schoolId);
    const danceClassIds = [];
    for (const student of students) {
        const owned = await assertStudentBelongsToActor(repository, student, actor);
        danceClassIds.push(idOf(owned.danceClass));
    }
    return { students, danceClassIds: unique(danceClassIds) };
};

const authorizeMinorDataResourceWithRepository = async (repository, {
    context,
    danceClassId = "",
    studentId = "",
    now = new Date(),
    env = process.env,
} = {}) => {
    const actor = assertTrustedContext(context);
    const scope = await resolveStudentsForScope(repository, actor, { danceClassId, studentId });
    const classIds = scope.danceClassIds.length ? scope.danceClassIds : [""];
    const syntheticAcceptance = await isStagingSyntheticAcceptanceScope(repository, actor, env);
    const declarations = syntheticAcceptance
        ? []
        : await Promise.all(classIds.map((classId) => activeDeclarationFor(repository, actor, classId, now)));
    await assertNoProcessingRestrictions(repository, actor, scope.students.map((student) => idOf(student)));
    return {
        actor,
        authorizationMode: syntheticAcceptance ? STAGING_SYNTHETIC_AUTHORIZATION_MODE : DECLARATION_AUTHORIZATION_MODE,
        syntheticAcceptance,
        declaration: syntheticAcceptance ? null : viewDeclaration(declarations[0]),
        student: scope.students.length === 1 ? scope.students[0] : null,
        danceClassId: classIds.length === 1 ? classIds[0] : "",
        studentScopeCount: scope.students.length,
    };
};

const resolveGateTarget = async (repository, req, target) => {
    const body = req.body || {};
    if (target === "WORKSPACE") return {};
    if (target === "DANCE_CLASS_PARAM") return { danceClassId: req.params?.id || req.params?.classId };
    if (target === "STUDENT_PARAM") return { studentId: req.params?.id };
    if (target === "CLASS_FROM_BODY") return { danceClassId: body.classId || body.danceClass };
    if (target === "STUDENT_FROM_BODY") return { studentId: body.student || body.studentId };
    if (target === "STUDENT_QUERY_OR_WORKSPACE") return { studentId: req.query?.studentId || "" };
    if (target === "PROGRESS_PARAM") {
        const progress = await repository.getStudentProgress(req.params?.id);
        if (!progress) fail("MINOR_DATA_RESOURCE_FORBIDDEN", "目标个人评价不存在或不可访问。", 404);
        return { danceClassId: progress.danceClass, studentId: progress.student };
    }
    if (target === "CLASS_RECORD_FROM_BODY") {
        const record = await repository.getClassSessionReport(body.classLessonRecordId);
        if (!record) fail("MINOR_DATA_RESOURCE_FORBIDDEN", "班级课堂事实不存在或不可访问。", 404);
        return { danceClassId: record.danceClass };
    }
    if (target === "PROGRESS_FROM_BODY") {
        const progress = await repository.getStudentProgress(body.studentProgressId);
        if (!progress) fail("MINOR_DATA_RESOURCE_FORBIDDEN", "个人课堂事实不存在或不可访问。", 404);
        return { danceClassId: progress.danceClass, studentId: progress.student };
    }
    if (target === "TRACE_PARAM") {
        const trace = await repository.getAiDraftTrace(req.params?.traceId);
        if (!trace) fail("MINOR_DATA_RESOURCE_FORBIDDEN", "内部草稿不存在或不可访问。", 404);
        return { danceClassId: trace.danceClass, studentId: trace.student };
    }
    fail("MINOR_DATA_GATE_TARGET_INVALID", "学生数据保护目标无效。", 500);
};

const createMinorDataProtectionGate = ({ repository = null, target = "WORKSPACE", env = process.env } = {}) => async (req, res, next) => {
    try {
        const activeRepository = repository || createMongooseRepository();
        const resource = await resolveGateTarget(activeRepository, req, target);
        const authorized = await authorizeMinorDataResourceWithRepository(activeRepository, {
            context: req.workspaceContext,
            env,
            ...resource,
        });
        req.minorDataAuthorization = authorized;
        return next();
    } catch (error) {
        if (error instanceof MinorDataComplianceError) {
            return res.status(error.statusCode).json({ code: error.code, message: error.message });
        }
        return res.status(500).json({ code: "MINOR_DATA_COMPLIANCE_UNAVAILABLE", message: "学生数据保护服务暂不可用。" });
    }
};

const createMongooseRepository = ({ session = null } = {}) => {
    const mongoose = require("mongoose");
    const Declaration = require("../models/minorDataAuthorizationDeclarationSchema.js");
    const ProcessingRequest = require("../models/minorDataProcessingRequestSchema.js");
    const AuditEvent = require("../models/minorDataComplianceAuditEventSchema.js");
    const Admin = require("../models/adminSchema.js");
    const DanceClass = require("../models/danceClassSchema.js");
    const Student = require("../models/studentSchema.js");
    const ClassSessionReport = require("../models/classSessionReportSchema.js");
    const StudentProgress = require("../models/studentProgressSchema.js");
    const AiDraftTrace = require("../models/aiDraftTraceSchema.js");
    const withSession = (query) => session ? query.session(session) : query;
    const plain = (document) => document?.toObject ? document.toObject() : document;
    const create = async (Model, document) => {
        const created = await Model.create([document], session ? { session } : undefined);
        return plain(created[0]);
    };
    return {
        getSchoolIdentity: (id) => withSession(Admin.findById(id).select("email schoolName")).lean(),
        getDanceClass: (id) => withSession(DanceClass.findById(id)).lean(),
        getStudent: (id) => withSession(Student.findById(id).select("school danceClass")).lean(),
        listStudentsByDanceClass: (id) => withSession(Student.find({ danceClass: id }).select("school danceClass")).lean(),
        listStudentsBySchool: (schoolId) => withSession(Student.find({ school: schoolId }).select("school danceClass")).lean(),
        getClassSessionReport: (id) => withSession(ClassSessionReport.findById(id).select("school danceClass")).lean(),
        getStudentProgress: (id) => withSession(StudentProgress.findById(id).select("school danceClass student")).lean(),
        getAiDraftTrace: (id) => withSession(AiDraftTrace.findById(id).select("workspace school danceClass student")).lean(),
        getDeclaration: (id) => withSession(Declaration.findById(id)).lean(),
        listDeclarations: ({ workspaceId, schoolId }) => withSession(Declaration.find({ workspace: workspaceId, legacySchool: schoolId })).lean(),
        createDeclaration: (document) => create(Declaration, document),
        revokeDeclaration: async ({ declarationId, workspaceId, lifecycleVersion, revokedByAccount, revokedAt }) => withSession(Declaration.findOneAndUpdate(
            { _id: declarationId, workspace: workspaceId, status: "ACTIVE", lifecycleVersion },
            { $set: { status: "REVOKED", revokedByAccount, revokedAt }, $inc: { lifecycleVersion: 1 } },
            { new: true, runValidators: true }
        )).lean(),
        createProcessingRequest: (document) => create(ProcessingRequest, document),
        getProcessingRequest: (id) => withSession(ProcessingRequest.findById(id)).lean(),
        listProcessingRequests: ({ workspaceId, studentIds = [] }) => withSession(ProcessingRequest.find({
            workspace: workspaceId,
            student: { $in: unique(studentIds) },
        })).lean(),
        updateProcessingRequest: async ({ requestId, workspaceId, lifecycleVersion, status, handledByAccount, handledByMembership, handledAt }) => withSession(ProcessingRequest.findOneAndUpdate(
            { _id: requestId, workspace: workspaceId, status: { $in: ["REQUESTED", "IN_REVIEW"] }, lifecycleVersion },
            { $set: { status, handledByAccount, handledByMembership, handledAt }, $inc: { lifecycleVersion: 1 } },
            { new: true, runValidators: true }
        )).lean(),
        createAuditEvent: (document) => create(AuditEvent, document),
        withTransaction: async (work) => {
            if (session || typeof mongoose.startSession !== "function") {
                fail("MINOR_DATA_TRANSACTION_REQUIRED", "学生数据声明事务不可用，当前操作已拒绝。", 503);
            }
            const transactionSession = await mongoose.startSession();
            try {
                let result;
                await transactionSession.withTransaction(async () => {
                    result = await work(createMongooseRepository({ session: transactionSession }));
                });
                return result;
            } finally {
                await transactionSession.endSession();
            }
        },
    };
};

module.exports = {
    ACTIVE_RESTRICTION_STATUSES,
    ACTIVE_RESTRICTION_TYPES,
    CONTROLLED_EVIDENCE_REFERENCE,
    DECLARATION_AUTHORIZATION_MODE,
    MinorDataComplianceError,
    STAGING_SYNTHETIC_AUTHORIZATION_MODE,
    assertTrustedContext,
    authorizeMinorDataResourceWithRepository,
    confirmDeclarationWithRepository,
    createMinorDataProtectionGate,
    createMongooseRepository,
    getDeclarationOverviewWithRepository,
    handleProcessingRequestWithRepository,
    isStagingSyntheticAcceptanceScope,
    recordProcessingRequestWithRepository,
    revokeDeclarationWithRepository,
};
