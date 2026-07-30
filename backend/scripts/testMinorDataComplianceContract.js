const assert = require("assert");
const Module = require("module");
const Declaration = require("../models/minorDataAuthorizationDeclarationSchema.js");
const { createMinorDataComplianceController } = require("../controllers/minorDataCompliance-controller.js");
const {
    CONTROLLED_EVIDENCE_REFERENCE,
    DECLARATION_AUTHORIZATION_MODE,
    MinorDataComplianceError,
    STAGING_SYNTHETIC_AUTHORIZATION_MODE,
    authorizeMinorDataResourceWithRepository,
    confirmDeclarationWithRepository,
    createMinorDataProtectionGate,
    getDeclarationOverviewWithRepository,
    handleProcessingRequestWithRepository,
    recordProcessingRequestWithRepository,
    revokeDeclarationWithRepository,
} = require("../services/minorDataComplianceService.js");
const {
    STAGING_ACCEPTANCE_SCHOOL_EMAIL,
    STAGING_ACCEPTANCE_SCHOOL_NAME,
} = require("../services/stagingAcceptanceProvisioningService.js");

const ids = Object.freeze({
    workspaceA: "64a000000000000000000001",
    workspaceB: "64a000000000000000000002",
    schoolA: "64a000000000000000000011",
    schoolB: "64a000000000000000000012",
    accountOwner: "64a000000000000000000021",
    accountTeacherA: "64a000000000000000000022",
    accountTeacherB: "64a000000000000000000023",
    membershipOwner: "64a000000000000000000031",
    membershipTeacherA: "64a000000000000000000032",
    membershipTeacherB: "64a000000000000000000033",
    teacherOwner: "64a000000000000000000071",
    teacherA: "64a000000000000000000072",
    teacherB: "64a000000000000000000073",
    classA: "64a000000000000000000041",
    classB: "64a000000000000000000042",
    classOther: "64a000000000000000000043",
    studentA: "64a000000000000000000051",
    studentB: "64a000000000000000000052",
    studentOther: "64a000000000000000000053",
    progressA: "64a000000000000000000081",
    classRecordA: "64a000000000000000000091",
    traceA: "64a000000000000000000092",
});

const clone = (value) => JSON.parse(JSON.stringify(value));
const idOf = (value) => String(value?._id || value?.id || value || "");
const now = new Date("2026-07-27T00:00:00.000Z");
const stagingSyntheticEnv = Object.freeze({
    NODE_ENV: "staging",
    STAGING_REAL_DEVICE_ACCEPTANCE: "true",
    STAGING_SYNTHETIC_MINOR_DATA_BYPASS: "true",
});

const expectCode = async (code, action) => {
    await assert.rejects(action, (error) => error instanceof MinorDataComplianceError && error.code === code);
};

const context = ({
    role = "OWNER",
    type = "ORGANIZATION",
    accountStatus = "ACTIVE",
    verificationStatus = "APPROVED",
    membershipStatus = "ACTIVE",
    workspaceStatus = "ACTIVE",
} = {}) => {
    const teacherA = role === "TEACHER";
    const teacherB = role === "TEACHER_B";
    return {
        account: { id: teacherA ? ids.accountTeacherA : teacherB ? ids.accountTeacherB : ids.accountOwner, status: accountStatus },
        verification: { id: "64a000000000000000000061", status: verificationStatus },
        membership: {
            id: teacherA ? ids.membershipTeacherA : teacherB ? ids.membershipTeacherB : ids.membershipOwner,
            role: role === "OWNER" ? "OWNER" : "TEACHER",
            status: membershipStatus,
        },
        workspace: { id: ids.workspaceA, type, status: workspaceStatus },
        legacy: { schoolId: ids.schoolA, teacherId: teacherA ? ids.teacherA : teacherB ? ids.teacherB : ids.teacherOwner },
    };
};

const createRepository = () => {
    let transactionTail = Promise.resolve();
    const state = {
        declarations: [], requests: [], audits: [], sequence: 0, failAudit: false,
        schools: {
            [ids.schoolA]: {
                _id: ids.schoolA,
                email: STAGING_ACCEPTANCE_SCHOOL_EMAIL,
                schoolName: STAGING_ACCEPTANCE_SCHOOL_NAME,
            },
            [ids.schoolB]: {
                _id: ids.schoolB,
                email: "other-school@orpheus.invalid",
                schoolName: "Other School",
            },
        },
        classes: {
            [ids.classA]: { _id: ids.classA, school: ids.schoolA, teacher: ids.teacherA },
            [ids.classB]: { _id: ids.classB, school: ids.schoolA, teacher: ids.teacherB },
            [ids.classOther]: { _id: ids.classOther, school: ids.schoolB, teacher: ids.teacherB },
        },
        students: {
            [ids.studentA]: { _id: ids.studentA, school: ids.schoolA, danceClass: ids.classA },
            [ids.studentB]: { _id: ids.studentB, school: ids.schoolA, danceClass: ids.classB },
            [ids.studentOther]: { _id: ids.studentOther, school: ids.schoolB, danceClass: ids.classOther },
        },
        progresses: {
            [ids.progressA]: { _id: ids.progressA, school: ids.schoolA, danceClass: ids.classA, student: ids.studentA },
        },
        classReports: {
            [ids.classRecordA]: { _id: ids.classRecordA, school: ids.schoolA, danceClass: ids.classA },
        },
        traces: {
            [ids.traceA]: { _id: ids.traceA, workspace: ids.workspaceA, school: ids.schoolA, danceClass: ids.classA, student: ids.studentA },
        },
    };
    const nextId = (prefix) => `${prefix}-${++state.sequence}`;
    const restore = (snapshot) => {
        for (const key of Object.keys(state)) delete state[key];
        Object.assign(state, clone(snapshot));
    };
    const repository = {
        state,
        getSchoolIdentity: async (id) => clone(state.schools[id] || null),
        getDanceClass: async (id) => clone(state.classes[id] || null),
        getStudent: async (id) => clone(state.students[id] || null),
        listStudentsByDanceClass: async (classId) => clone(Object.values(state.students).filter((student) => student.danceClass === String(classId))),
        listStudentsBySchool: async (schoolId) => clone(Object.values(state.students).filter((student) => student.school === String(schoolId))),
        getClassSessionReport: async (id) => clone(state.classReports[id] || null),
        getStudentProgress: async (id) => clone(state.progresses[id] || null),
        getAiDraftTrace: async (id) => clone(state.traces[id] || null),
        getDeclaration: async (id) => clone(state.declarations.find((item) => idOf(item) === String(id)) || null),
        listDeclarations: async ({ workspaceId, schoolId }) => clone(state.declarations.filter((item) => (
            String(item.workspace) === String(workspaceId) && String(item.legacySchool) === String(schoolId)
        ))),
        createDeclaration: async (document) => {
            if (state.declarations.some((item) => item.status === "ACTIVE"
                && item.scopeType === document.scopeType
                && idOf(item.danceClass) === idOf(document.danceClass)
                && idOf(item.workspace) === idOf(document.workspace)
                && idOf(item.legacySchool) === idOf(document.legacySchool))) {
                const duplicate = new Error("duplicate active declaration");
                duplicate.code = 11000;
                throw duplicate;
            }
            const created = { _id: nextId("declaration"), lifecycleVersion: 0, ...clone(document) };
            state.declarations.push(created);
            return clone(created);
        },
        revokeDeclaration: async ({ declarationId, workspaceId, lifecycleVersion, revokedByAccount, revokedAt }) => {
            const item = state.declarations.find((value) => idOf(value) === String(declarationId)
                && String(value.workspace) === String(workspaceId)
                && value.status === "ACTIVE"
                && value.lifecycleVersion === lifecycleVersion);
            if (!item) return null;
            Object.assign(item, { status: "REVOKED", revokedByAccount, revokedAt, lifecycleVersion: item.lifecycleVersion + 1 });
            return clone(item);
        },
        createProcessingRequest: async (document) => {
            const created = { _id: nextId("request"), lifecycleVersion: 0, ...clone(document) };
            state.requests.push(created);
            return clone(created);
        },
        getProcessingRequest: async (id) => clone(state.requests.find((item) => idOf(item) === String(id)) || null),
        listProcessingRequests: async ({ workspaceId, studentIds = [] }) => clone(state.requests.filter((item) => (
            String(item.workspace) === String(workspaceId) && studentIds.map(String).includes(String(item.student))
        ))),
        updateProcessingRequest: async ({ requestId, workspaceId, lifecycleVersion, status, handledByAccount, handledByMembership, handledAt }) => {
            const item = state.requests.find((value) => idOf(value) === String(requestId)
                && String(value.workspace) === String(workspaceId)
                && ["REQUESTED", "IN_REVIEW"].includes(value.status)
                && value.lifecycleVersion === lifecycleVersion);
            if (!item) return null;
            Object.assign(item, { status, handledByAccount, handledByMembership, handledAt, lifecycleVersion: item.lifecycleVersion + 1 });
            return clone(item);
        },
        createAuditEvent: async (document) => {
            if (state.failAudit) {
                throw new MinorDataComplianceError("MINOR_DATA_AUDIT_WRITE_FAILED", "合成审计写入失败。", 503);
            }
            const event = { _id: nextId("audit"), ...clone(document) };
            state.audits.push(event);
            return clone(event);
        },
        withTransaction: (work) => {
            const execute = async () => {
                const snapshot = clone(state);
                try {
                    return await work(repository);
                } catch (error) {
                    restore(snapshot);
                    throw error;
                }
            };
            const result = transactionTail.then(execute, execute);
            transactionTail = result.catch(() => undefined);
            return result;
        },
    };
    return repository;
};

const declarationPayload = (overrides = {}) => ({
    evidenceType: "PAPER_GUARDIAN_AUTHORIZATION",
    scopeType: "DANCE_CLASS",
    danceClassId: ids.classA,
    expiresAt: "2030-01-01T00:00:00.000Z",
    ...overrides,
});

const workspaceDeclarationPayload = () => declarationPayload({ scopeType: "WORKSPACE", danceClassId: "" });
const confirmWorkspace = (repository, owner = context()) => confirmDeclarationWithRepository(repository, {
    context: owner, payload: workspaceDeclarationPayload(), now,
});

const response = () => ({
    statusCode: 0,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
});

const invokeGate = async (repository, target, req) => {
    const result = { next: false, response: response() };
    await createMinorDataProtectionGate({ repository, target })(
        { workspaceContext: context(), params: {}, query: {}, body: {}, ...req },
        result.response,
        () => { result.next = true; },
    );
    return result;
};

const createMountedRouteHarness = (repository) => {
    const originalLoad = Module._load;
    const routePath = require.resolve("../routes/route.js");
    let controllerReached = 0;
    const controller = (_req, res) => {
        controllerReached += 1;
        return res.status(200).json({ controllerReached });
    };
    delete require.cache[routePath];
    Module._load = function loadSyntheticRouteDependencies(request, parent, isMain) {
        if (request.endsWith("/middleware/auth.js")) {
            return {
                authenticateToken: (req, _res, next) => {
                    req.workspaceContext = context();
                    req.user = { role: "Teacher" };
                    return next();
                },
                requireRole: () => (_req, _res, next) => next(),
                parentAuth: (_req, _res, next) => next(),
            };
        }
        if (request.endsWith("/services/minorDataComplianceService.js")) {
            return {
                createMinorDataProtectionGate: ({ target }) => createMinorDataProtectionGate({ repository, target }),
            };
        }
        const loaded = originalLoad.call(this, request, parent, isMain);
        if (request.endsWith("/controllers/classSessionReport-controller.js")) {
            return { ...loaded, getTeacherClassSessionReports: controller, upsertTeacherClassSessionReport: controller };
        }
        if (request.endsWith("/controllers/aiDraftTrace-controller.js")) {
            return { ...loaded, createClassGroupDraft: controller, createIndividualParentDraft: controller, updateDraft: controller, confirmDraft: controller };
        }
        if (request.endsWith("/controllers/danceClass-controller.js")) {
            return { ...loaded, createTeacherDanceClassStudent: controller, teacherUpdateDanceStudent: controller, getDanceClassStudents: controller };
        }
        if (request.endsWith("/controllers/studentProgress-controller.js")) {
            return { ...loaded, progressCreate: controller, progressListByClass: controller, progressListByTeacher: controller, updateMakeupStatus: controller };
        }
        return loaded;
    };
    try {
        const router = require("../routes/route.js");
        return { router, controllerReached: () => controllerReached };
    } finally {
        Module._load = originalLoad;
        delete require.cache[routePath];
    }
};

const invokeMountedRoute = ({ router, controllerReached }, { method, url, body = {}, query = {} }) => new Promise((resolve, reject) => {
    let settled = false;
    const finish = (result) => {
        if (settled) return;
        settled = true;
        resolve({ ...result, controllerReached: controllerReached() });
    };
    const res = {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(bodyValue) { finish({ statusCode: this.statusCode, body: bodyValue }); return this; },
        send(bodyValue) { finish({ statusCode: this.statusCode, body: bodyValue }); return this; },
    };
    const req = {
        method,
        url,
        originalUrl: url,
        baseUrl: "",
        headers: {},
        body,
        query,
    };
    router.handle(req, res, (error) => {
        if (error) return reject(error);
        return finish({ statusCode: res.statusCode, body: null });
    });
});

(async () => {
    const owner = context();
    const teacherA = context({ role: "TEACHER" });
    const teacherB = context({ role: "TEACHER_B" });

    // Owner and realtime identity gates, including all independently invalid state dimensions.
    const identityRepository = createRepository();
    for (const [expected, invalidContext] of [
        ["MINOR_DATA_ACCOUNT_NOT_ACTIVE", context({ accountStatus: "SUSPENDED" })],
        ["MINOR_DATA_VERIFICATION_NOT_APPROVED", context({ verificationStatus: "PENDING" })],
        ["MINOR_DATA_MEMBERSHIP_NOT_ACTIVE", context({ membershipStatus: "SUSPENDED" })],
        ["MINOR_DATA_WORKSPACE_NOT_ACTIVE", context({ workspaceStatus: "SUSPENDED" })],
    ]) {
        await expectCode(expected, () => confirmDeclarationWithRepository(identityRepository, {
            context: invalidContext, payload: declarationPayload(), now,
        }));
    }
    await confirmWorkspace(identityRepository, owner);
    for (const [expected, invalidContext] of [
        ["MINOR_DATA_ACCOUNT_NOT_ACTIVE", context({ accountStatus: "SUSPENDED" })],
        ["MINOR_DATA_VERIFICATION_NOT_APPROVED", context({ verificationStatus: "PENDING" })],
        ["MINOR_DATA_MEMBERSHIP_NOT_ACTIVE", context({ membershipStatus: "SUSPENDED" })],
        ["MINOR_DATA_WORKSPACE_NOT_ACTIVE", context({ workspaceStatus: "SUSPENDED" })],
    ]) {
        await expectCode(expected, () => authorizeMinorDataResourceWithRepository(identityRepository, {
            context: invalidContext, studentId: ids.studentA,
        }));
    }
    await expectCode("MINOR_DATA_OWNER_REQUIRED", () => confirmDeclarationWithRepository(identityRepository, {
        context: teacherA, payload: declarationPayload(), now,
    }));
    const independentRepository = createRepository();
    assert.equal((await confirmDeclarationWithRepository(independentRepository, {
        context: context({ type: "INDEPENDENT_TEACHER" }), payload: declarationPayload(), now,
    })).status, "ACTIVE");

    // Client evidence is never persisted: only a finite evidence type reaches the service,
    // and the opaque handle is generated after owner/context validation.
    const evidenceRepository = createRepository();
    await expectCode("MINOR_DATA_TRUSTED_FIELD_FORBIDDEN", () => confirmDeclarationWithRepository(evidenceRepository, {
        context: owner, payload: declarationPayload({ role: "OWNER" }), now,
    }));
    await expectCode("MINOR_DATA_UNSAFE_FIELD_FORBIDDEN", () => confirmDeclarationWithRepository(evidenceRepository, {
        context: owner, payload: declarationPayload({ guardianName: "SYNTHETIC_GUARDIAN" }), now,
    }));
    for (const reference of ["12345678901", "synthetic@example.invalid", "64a000000000000000000099", "synthetic-account-20260727", "synthetic free text"]) {
        await expectCode("MINOR_DATA_EVIDENCE_REFERENCE_CLIENT_FORBIDDEN", () => confirmDeclarationWithRepository(evidenceRepository, {
            context: owner, payload: declarationPayload({ controlledEvidenceReference: reference }), now,
        }));
    }
    assert.equal(evidenceRepository.state.declarations.length, 0);
    const evidenceDeclaration = await confirmDeclarationWithRepository(evidenceRepository, { context: owner, payload: declarationPayload(), now });
    assert.equal(evidenceDeclaration.evidenceType, "PAPER_GUARDIAN_AUTHORIZATION");
    assert.ok(CONTROLLED_EVIDENCE_REFERENCE.test(evidenceRepository.state.declarations[0].controlledEvidenceReference));
    assert.equal(evidenceRepository.state.declarations[0].controlledEvidenceReference.includes("SYNTHETIC"), false);

    // Workspace/school/resource and declaration scope checks remain fail-closed.
    await expectCode("MINOR_DATA_RESOURCE_FORBIDDEN", () => confirmDeclarationWithRepository(createRepository(), {
        context: owner, payload: declarationPayload({ danceClassId: ids.classOther }), now,
    }));
    await expectCode("MINOR_DATA_DECLARATION_EXPIRED", () => confirmDeclarationWithRepository(createRepository(), {
        context: owner, payload: declarationPayload({ expiresAt: "2026-07-26T00:00:00.000Z" }), now,
    }));
    const scopeRepository = createRepository();
    await expectCode("MINOR_DATA_AUTHORIZATION_REQUIRED", () => authorizeMinorDataResourceWithRepository(scopeRepository, {
        context: owner, studentId: ids.studentA,
    }));
    await confirmDeclarationWithRepository(scopeRepository, { context: owner, payload: declarationPayload(), now });
    await authorizeMinorDataResourceWithRepository(scopeRepository, { context: owner, studentId: ids.studentA });
    await expectCode("MINOR_DATA_AUTHORIZATION_REQUIRED", () => authorizeMinorDataResourceWithRepository(scopeRepository, {
        context: owner, studentId: ids.studentB,
    }));
    await expectCode("MINOR_DATA_RESOURCE_FORBIDDEN", () => authorizeMinorDataResourceWithRepository(scopeRepository, {
        context: owner, studentId: ids.studentOther,
    }));

    // The acceptance bypass is deliberately narrower than a generic staging
    // flag: all three environment gates plus the server-controlled school
    // identity must match. Production, unmarked schools and restrictions stay
    // fail-closed.
    const stagingRepository = createRepository();
    const stagingAuthorization = await authorizeMinorDataResourceWithRepository(stagingRepository, {
        context: teacherA,
        danceClassId: ids.classA,
        env: stagingSyntheticEnv,
        now,
    });
    assert.equal(stagingAuthorization.authorizationMode, STAGING_SYNTHETIC_AUTHORIZATION_MODE);
    assert.equal(stagingAuthorization.syntheticAcceptance, true);
    assert.equal(stagingAuthorization.declaration, null);
    assert.equal(stagingRepository.state.declarations.length, 0);
    const stagingOverview = await getDeclarationOverviewWithRepository(stagingRepository, {
        context: teacherA,
        env: stagingSyntheticEnv,
        now,
    });
    assert.equal(stagingOverview.authorizationMode, STAGING_SYNTHETIC_AUTHORIZATION_MODE);
    assert.equal(stagingOverview.syntheticAcceptance, true);
    assert.equal(stagingOverview.declarationManagement, "ADMINISTRATIVE");

    for (const env of [
        { ...stagingSyntheticEnv, NODE_ENV: "production" },
        { ...stagingSyntheticEnv, STAGING_REAL_DEVICE_ACCEPTANCE: "false" },
        { ...stagingSyntheticEnv, STAGING_SYNTHETIC_MINOR_DATA_BYPASS: "false" },
    ]) {
        await expectCode("MINOR_DATA_AUTHORIZATION_REQUIRED", () => authorizeMinorDataResourceWithRepository(
            createRepository(),
            { context: teacherA, danceClassId: ids.classA, env, now }
        ));
    }
    const unmarkedRepository = createRepository();
    unmarkedRepository.state.schools[ids.schoolA].email = "unmarked@orpheus.invalid";
    await expectCode("MINOR_DATA_AUTHORIZATION_REQUIRED", () => authorizeMinorDataResourceWithRepository(
        unmarkedRepository,
        { context: teacherA, danceClassId: ids.classA, env: stagingSyntheticEnv, now }
    ));
    const missingMarkerRepository = createRepository();
    delete missingMarkerRepository.getSchoolIdentity;
    await expectCode("MINOR_DATA_AUTHORIZATION_REQUIRED", () => authorizeMinorDataResourceWithRepository(
        missingMarkerRepository,
        { context: teacherA, danceClassId: ids.classA, env: stagingSyntheticEnv, now }
    ));
    await expectCode("MINOR_DATA_RESOURCE_FORBIDDEN", () => authorizeMinorDataResourceWithRepository(
        createRepository(),
        { context: teacherA, studentId: ids.studentOther, env: stagingSyntheticEnv, now }
    ));
    const restrictedSyntheticRepository = createRepository();
    await recordProcessingRequestWithRepository(restrictedSyntheticRepository, {
        context: teacherA,
        payload: { studentId: ids.studentA, requestType: "STOP_PROCESSING" },
        now,
    });
    await expectCode("MINOR_DATA_PROCESSING_RESTRICTED", () => authorizeMinorDataResourceWithRepository(
        restrictedSyntheticRepository,
        { context: teacherA, studentId: ids.studentA, env: stagingSyntheticEnv, now }
    ));
    const declaredOverviewRepository = createRepository();
    await confirmWorkspace(declaredOverviewRepository, owner);
    const declaredOverview = await getDeclarationOverviewWithRepository(declaredOverviewRepository, {
        context: owner,
        env: { NODE_ENV: "production" },
        now,
    });
    assert.equal(declaredOverview.authorizationMode, DECLARATION_AUTHORIZATION_MODE);
    assert.equal(declaredOverview.syntheticAcceptance, false);

    // A regular teacher can only register a request for their own real class;
    // same-school, other-teacher class scope is rejected while an Owner can act.
    const requestRepository = createRepository();
    await confirmWorkspace(requestRepository, owner);
    const ownerRequest = await recordProcessingRequestWithRepository(requestRepository, {
        context: owner, payload: { studentId: ids.studentB, requestType: "CORRECTION" }, now,
    });
    assert.equal(ownerRequest.status, "REQUESTED");
    await expectCode("MINOR_DATA_REQUEST_CLASS_FORBIDDEN", () => recordProcessingRequestWithRepository(requestRepository, {
        context: teacherA, payload: { studentId: ids.studentB, requestType: "STOP_PROCESSING" }, now,
    }));
    const ownClassRequest = await recordProcessingRequestWithRepository(requestRepository, {
        context: teacherA, payload: { studentId: ids.studentA, requestType: "STOP_PROCESSING" }, now,
    });
    assert.equal(ownClassRequest.status, "REQUESTED");
    await expectCode("MINOR_DATA_RESOURCE_FORBIDDEN", () => recordProcessingRequestWithRepository(requestRepository, {
        context: teacherA, payload: { studentId: ids.studentOther, requestType: "STOP_PROCESSING" }, now,
    }));

    // All list-style paths resolve the complete affected student scope instead
    // of silently treating an omitted studentId as an unrestricted Workspace.
    const listGateRepository = createRepository();
    await confirmWorkspace(listGateRepository, owner);
    await recordProcessingRequestWithRepository(listGateRepository, {
        context: teacherA, payload: { studentId: ids.studentA, requestType: "STOP_PROCESSING" }, now,
    });
    for (const [target, request] of [
        ["STUDENT_QUERY_OR_WORKSPACE", {}],
        ["WORKSPACE", {}],
        ["DANCE_CLASS_PARAM", { params: { id: ids.classA } }],
        ["PROGRESS_PARAM", { params: { id: ids.progressA } }],
    ]) {
        const result = await invokeGate(listGateRepository, target, request);
        assert.equal(result.next, false, `${target} must fail closed when any included student is restricted`);
        assert.equal(result.response.statusCode, 423);
        assert.equal(result.response.body.code, "MINOR_DATA_PROCESSING_RESTRICTED");
    }
    const unrestrictedGateRepository = createRepository();
    await confirmWorkspace(unrestrictedGateRepository, owner);
    assert.equal((await invokeGate(unrestrictedGateRepository, "STUDENT_QUERY_OR_WORKSPACE", {})).next, true);

    // Exercise the actual mounted Express chains with injected synthetic
    // authentication and repository.  Every gate target must stop before its
    // real controller when either restriction type applies to student A.
    const restrictedRouteCases = [
        { target: "WORKSPACE", method: "GET", url: `/Teacher/ClassSessionReports/${ids.teacherA}` },
        { target: "STUDENT_QUERY_OR_WORKSPACE", method: "GET", url: "/Teacher/StudentProgress" },
        { target: "DANCE_CLASS_PARAM", method: "GET", url: `/DanceClass/Students/${ids.classA}` },
        { target: "PROGRESS_PARAM", method: "PATCH", url: `/Progress/${ids.progressA}/Makeup` },
        { target: "STUDENT_PARAM", method: "PATCH", url: `/Teacher/DanceClasses/students/${ids.studentA}` },
        { target: "STUDENT_FROM_BODY", method: "POST", url: "/Teacher/StudentProgress", body: { studentId: ids.studentA } },
        { target: "CLASS_FROM_BODY", method: "PUT", url: "/Teacher/ClassSessionReport", body: { classId: ids.classA } },
        { target: "CLASS_RECORD_FROM_BODY", method: "POST", url: "/Teacher/InternalAIDraft/ClassGroup", body: { classLessonRecordId: ids.classRecordA } },
        { target: "PROGRESS_FROM_BODY", method: "POST", url: "/Teacher/InternalAIDraft/IndividualParent", body: { studentProgressId: ids.progressA } },
        { target: "TRACE_PARAM", method: "PATCH", url: `/Teacher/InternalAIDraft/${ids.traceA}` },
    ];
    for (const requestType of ["STOP_PROCESSING", "DELETE"]) {
        const routeRepository = createRepository();
        await confirmWorkspace(routeRepository, owner);
        await recordProcessingRequestWithRepository(routeRepository, {
            context: teacherA, payload: { studentId: ids.studentA, requestType }, now,
        });
        const routeHarness = createMountedRouteHarness(routeRepository);
        for (const routeCase of restrictedRouteCases) {
            const result = await invokeMountedRoute(routeHarness, routeCase);
            assert.equal(result.statusCode, 423, `${requestType} ${routeCase.target} must fail closed`);
            assert.equal(result.body?.code, "MINOR_DATA_PROCESSING_RESTRICTED", `${requestType} ${routeCase.target} must expose the stable restriction code`);
            assert.equal(result.controllerReached, 0, `${requestType} ${routeCase.target} must not reach its controller`);
        }
    }

    // Each mutation and audit event shares the same simulated transaction.
    const auditRollbackRepository = createRepository();
    auditRollbackRepository.state.failAudit = true;
    await expectCode("MINOR_DATA_AUDIT_WRITE_FAILED", () => confirmDeclarationWithRepository(auditRollbackRepository, {
        context: owner, payload: declarationPayload(), now,
    }));
    assert.equal(auditRollbackRepository.state.declarations.length, 0);
    assert.equal(auditRollbackRepository.state.audits.length, 0);
    auditRollbackRepository.state.failAudit = false;
    const rollbackDeclaration = await confirmDeclarationWithRepository(auditRollbackRepository, { context: owner, payload: declarationPayload(), now });
    auditRollbackRepository.state.failAudit = true;
    await expectCode("MINOR_DATA_AUDIT_WRITE_FAILED", () => revokeDeclarationWithRepository(auditRollbackRepository, {
        context: owner, declarationId: rollbackDeclaration.id, now,
    }));
    assert.equal(auditRollbackRepository.state.declarations[0].status, "ACTIVE");

    const noTransactionRepository = createRepository();
    delete noTransactionRepository.withTransaction;
    await expectCode("MINOR_DATA_TRANSACTION_REQUIRED", () => confirmDeclarationWithRepository(noTransactionRepository, {
        context: owner, payload: declarationPayload(), now,
    }));
    const duplicateKeyRepository = createRepository();
    duplicateKeyRepository.withTransaction = async (work) => work(duplicateKeyRepository);
    duplicateKeyRepository.createDeclaration = async () => {
        const duplicate = new Error("synthetic duplicate key");
        duplicate.code = 11000;
        throw duplicate;
    };
    const duplicateError = await confirmDeclarationWithRepository(duplicateKeyRepository, {
        context: owner, payload: declarationPayload(), now,
    }).catch((error) => error);
    assert.equal(duplicateError?.code, "MINOR_DATA_DECLARATION_ALREADY_ACTIVE");
    assert.equal(duplicateError?.statusCode, 409);
    const concurrentRepository = createRepository();
    const confirmations = await Promise.allSettled([
        confirmDeclarationWithRepository(concurrentRepository, { context: owner, payload: declarationPayload(), now }),
        confirmDeclarationWithRepository(concurrentRepository, { context: owner, payload: declarationPayload(), now }),
    ]);
    assert.equal(confirmations.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(confirmations.filter((result) => result.status === "rejected").length, 1);
    assert.equal(concurrentRepository.state.declarations.length, 1);
    assert.equal(concurrentRepository.state.audits.length, 1);

    const requestCasRepository = createRepository();
    await confirmWorkspace(requestCasRepository, owner);
    const request = await recordProcessingRequestWithRepository(requestCasRepository, {
        context: teacherA, payload: { studentId: ids.studentA, requestType: "CORRECTION" }, now,
    });
    const handles = await Promise.allSettled([
        handleProcessingRequestWithRepository(requestCasRepository, { context: owner, requestId: request.id, payload: { status: "RESOLVED" }, now }),
        handleProcessingRequestWithRepository(requestCasRepository, { context: owner, requestId: request.id, payload: { status: "REJECTED" }, now }),
    ]);
    assert.equal(handles.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(handles.filter((result) => result.status === "rejected").length, 1);
    assert.equal(requestCasRepository.state.requests.find((item) => idOf(item) === request.id).lifecycleVersion, 1);
    requestCasRepository.state.failAudit = true;
    const retryRequest = await recordProcessingRequestWithRepository(requestCasRepository, {
        context: teacherA, payload: { studentId: ids.studentA, requestType: "CORRECTION" }, now,
    }).catch((error) => error);
    assert.ok(retryRequest instanceof MinorDataComplianceError);
    requestCasRepository.state.failAudit = false;

    // Controller behavior covers all four newly mounted internal declaration/request routes.
    const controllerRepository = createRepository();
    const controller = createMinorDataComplianceController({ repository: controllerRepository });
    const teacherOverviewRes = response();
    await controller.getOverview({ workspaceContext: teacherA }, teacherOverviewRes);
    assert.equal(teacherOverviewRes.statusCode, 200);
    assert.equal(teacherOverviewRes.body.data.canConfirmOrHandle, false);
    const teacherConfirmRes = response();
    await controller.changeDeclaration({ workspaceContext: teacherA, body: { action: "CONFIRM", ...declarationPayload() } }, teacherConfirmRes);
    assert.equal(teacherConfirmRes.statusCode, 403);
    assert.equal(teacherConfirmRes.body.code, "MINOR_DATA_OWNER_REQUIRED");
    const ownerConfirmRes = response();
    await controller.changeDeclaration({ workspaceContext: owner, body: { action: "CONFIRM", ...workspaceDeclarationPayload() } }, ownerConfirmRes);
    assert.equal(ownerConfirmRes.statusCode, 201);
    const crossClassRequestRes = response();
    await controller.recordProcessingRequest({ workspaceContext: teacherA, body: { studentId: ids.studentB, requestType: "STOP_PROCESSING" } }, crossClassRequestRes);
    assert.equal(crossClassRequestRes.statusCode, 403);
    assert.equal(crossClassRequestRes.body.code, "MINOR_DATA_REQUEST_CLASS_FORBIDDEN");
    const requestRes = response();
    await controller.recordProcessingRequest({ workspaceContext: teacherA, body: { studentId: ids.studentA, requestType: "CORRECTION" } }, requestRes);
    assert.equal(requestRes.statusCode, 201);
    const nonOwnerHandleRes = response();
    await controller.handleProcessingRequest({ workspaceContext: teacherB, params: { requestId: requestRes.body.data.id }, body: { status: "RESOLVED" } }, nonOwnerHandleRes);
    assert.equal(nonOwnerHandleRes.statusCode, 403);
    assert.equal(nonOwnerHandleRes.body.code, "MINOR_DATA_OWNER_REQUIRED");
    const ownerHandleRes = response();
    await controller.handleProcessingRequest({ workspaceContext: owner, params: { requestId: requestRes.body.data.id }, body: { status: "RESOLVED" } }, ownerHandleRes);
    assert.equal(ownerHandleRes.statusCode, 200);

    const validSchemaDocument = new Declaration({
        workspace: ids.workspaceA, legacySchool: ids.schoolA, scopeType: "DANCE_CLASS", danceClass: ids.classA,
        purpose: "TEACHING_AND_AFTER_CLASS_SERVICE", basisType: "PAPER_GUARDIAN_AUTHORIZATION",
        controlledEvidenceReference: "AUTHREF_SCHEMA_20260727", expiresAt: new Date("2030-01-01"),
        confirmedByAccount: ids.accountOwner, confirmedByMembership: ids.membershipOwner, confirmedAt: now,
    });
    await validSchemaDocument.validate();
    assert.ok(Declaration.schema.indexes().some(([, options]) => options.name === "minor_data_one_active_declaration_per_scope" && options.unique));
    await assert.rejects(() => new Declaration({
        workspace: ids.workspaceA, legacySchool: ids.schoolA, scopeType: "WORKSPACE", danceClass: ids.classA,
        purpose: "TEACHING_AND_AFTER_CLASS_SERVICE", basisType: "PAPER_GUARDIAN_AUTHORIZATION",
        controlledEvidenceReference: "raw-evidence", expiresAt: new Date("2030-01-01"),
        confirmedByAccount: ids.accountOwner, confirmedByMembership: ids.membershipOwner, confirmedAt: now,
    }).validate());

    console.log("Task 5 synthetic minor-data authorization, full-scope restriction, opaque-evidence and atomic-CAS contract checks passed.");
})().catch((error) => {
    console.error(error?.stack || error);
    process.exitCode = 1;
});
