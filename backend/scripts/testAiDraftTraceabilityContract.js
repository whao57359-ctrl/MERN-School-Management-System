const assert = require("assert");
const {
    AiDraftTraceError,
    OUTPUT_POLICY,
    TASK_TYPES,
    buildLegacyCompatibilityRejection,
    confirmAiDraftTraceWithRepository,
    createAiDraftTraceWithRepository,
    updateAiDraftTraceWithRepository,
} = require("../services/aiDraftTraceService.js");
const { createAiDraftTraceController } = require("../controllers/aiDraftTrace-controller.js");
const { CLASSROOM_FACT_CONTRACT_VERSION } = require("../services/classroomFactContractService.js");
let AiDraftTrace = null;
try {
    AiDraftTrace = require("../models/aiDraftTraceSchema.js");
} catch (error) {
    // The isolated target worktree intentionally has no node_modules. The documented
    // verification command supplies the already-installed local dependency path.
}

const ids = Object.freeze({
    workspace: "64a000000000000000000001",
    school: "64a000000000000000000002",
    teacher: "64a000000000000000000003",
    danceClass: "64a000000000000000000004",
    classRecord: "64a000000000000000000005",
    studentProgress: "64a000000000000000000006",
    student: "64a000000000000000000007",
});
const confirmedAt = new Date("2026-07-26T08:00:00.000Z");
const lessonKey = "native-v1|class-a|2026-07-26|10:00|11:00";
const classContract = Object.freeze({
    version: CLASSROOM_FACT_CONTRACT_VERSION,
    scope: "CLASS",
    source: "teacher_confirmed",
    confirmedAt,
    sourceClassLessonRecordId: null,
    inheritedClassFactVersion: "",
});
const personalContract = Object.freeze({
    version: CLASSROOM_FACT_CONTRACT_VERSION,
    scope: "PERSONAL",
    source: "teacher_confirmed",
    confirmedAt,
    sourceClassLessonRecordId: ids.classRecord,
    inheritedClassFactVersion: CLASSROOM_FACT_CONTRACT_VERSION,
});
const context = Object.freeze({
    account: { status: "ACTIVE" },
    verification: { status: "APPROVED" },
    membership: { status: "ACTIVE" },
    workspace: { id: ids.workspace, status: "ACTIVE" },
    legacy: { schoolId: ids.school, teacherId: ids.teacher },
});

const clone = (value) => JSON.parse(JSON.stringify(value));
const createRepository = ({ classRecord, studentProgress } = {}) => {
    const traces = new Map();
    const sourceState = {
        classRecord: clone(classRecord),
        studentProgress: clone(studentProgress),
    };
    let sequence = 0;
    return {
        getClassSessionReport: async (id) => String(id) === ids.classRecord ? clone(sourceState.classRecord) : null,
        getStudentProgress: async (id) => String(id) === ids.studentProgress ? clone(sourceState.studentProgress) : null,
        createTrace: async (document) => {
            const stored = { ...clone(document), _id: `trace-${++sequence}` };
            traces.set(stored._id, stored);
            return clone(stored);
        },
        getTrace: async (id) => clone(traces.get(String(id)) || null),
        compareAndSetTrace: async (filter, patch) => {
            const current = traces.get(String(filter?._id));
            if (!current
                || String(current.workspace) !== String(filter.workspace)
                || String(current.school) !== String(filter.school)
                || String(current.teacher) !== String(filter.teacher)
                || current.status !== filter.status
                || current.lifecycleVersion !== filter.lifecycleVersion) return null;
            const next = {
                ...current,
                ...clone(patch),
                lifecycleVersion: current.lifecycleVersion + 1,
            };
            traces.set(String(filter._id), next);
            return clone(next);
        },
        setClassRecord: (next) => { sourceState.classRecord = clone(next); },
        setStudentProgress: (next) => { sourceState.studentProgress = clone(next); },
    };
};

const createClassRecord = (overrides = {}) => ({
    _id: ids.classRecord,
    teacher: ids.teacher,
    school: ids.school,
    danceClass: ids.danceClass,
    lessonKey,
    danceTypes: ["伦巴"],
    actions: [{ name: "基本步" }],
    trainingFocus: "重心转换",
    classObservationText: "能跟随节奏完成组合练习",
    classroomFactContract: clone(classContract),
    updatedAt: new Date("2026-07-26T08:00:01.000Z"),
    ...overrides,
});
const createStudentProgress = (overrides = {}) => ({
    _id: ids.studentProgress,
    teacher: ids.teacher,
    school: ids.school,
    danceClass: ids.danceClass,
    student: ids.student,
    lessonKey,
    classLessonRecordId: ids.classRecord,
    attendance: { status: "present" },
    teacherObservationText: "正在练习基本步的重心转换",
    internalAdviceCard: { nextLessonFocus: "慢速连接动作" },
    classroomFactContract: clone(personalContract),
    inheritedLessonContent: {
        classLessonRecordId: ids.classRecord,
        sourceClassroomFactContract: clone(classContract),
    },
    updatedAt: new Date("2026-07-26T08:00:02.000Z"),
    ...overrides,
});

const expectsRejected = async (operation, code) => assert.rejects(operation, (error) => (
    error instanceof AiDraftTraceError || error?.code === code
) && error.code === code);

const assertSchemaStateInvariants = async () => {
    assert.ok(AiDraftTrace, "Task 7 schema contract requires the existing local mongoose dependency path");
    const base = {
        taskType: TASK_TYPES.CLASS_GROUP_MESSAGE,
        promptVersion: "class-group-message-prompt-v1",
        factContractVersion: CLASSROOM_FACT_CONTRACT_VERSION,
        modelVersion: "internal-synthetic-rule-v1",
        sampleSetVersion: "synthetic-ai-draft-sample-set-v1",
        generationSource: "INTERNAL_SYNTHETIC_RULE",
        contextLevel: "NORMAL",
        externalOutputPolicy: OUTPUT_POLICY,
        workspace: ids.workspace,
        school: ids.school,
        teacher: ids.teacher,
        danceClass: ids.danceClass,
        lessonKey,
        classLessonRecordId: ids.classRecord,
        factReferences: [{
            scope: "CLASS",
            recordId: ids.classRecord,
            lessonKey,
            factContractVersion: CLASSROOM_FACT_CONTRACT_VERSION,
            source: "teacher_confirmed",
            confirmedAt,
            updatedAt: new Date("2026-07-26T08:00:01.000Z"),
            sourceClassLessonRecordId: null,
            inheritedClassFactVersion: "",
        }],
        aiDraft: "由内部合成规则生成的班级草稿",
        generatedAt: confirmedAt,
        lifecycleVersion: 0,
    };
    await new AiDraftTrace({ ...base, status: "DRAFT" }).validate();
    await assert.rejects(
        () => new AiDraftTrace({
            ...base,
            status: "DRAFT",
            confirmedDraft: "不应存在的确认稿",
            confirmedBy: ids.teacher,
            confirmedAt,
        }).validate(),
        (error) => error?.code === "AI_DRAFT_DOCUMENT_SAVE_FORBIDDEN" && error?.statusCode === 409
    );
    await assert.rejects(
        () => new AiDraftTrace({ ...base, status: "CONFIRMED" }).validate(),
        (error) => error?.code === "AI_DRAFT_DOCUMENT_SAVE_FORBIDDEN" && error?.statusCode === 409
    );
    await assert.rejects(
        () => new AiDraftTrace({
            ...base,
            status: "CONFIRMED",
            confirmedDraft: "被替换的确认稿",
            confirmedBy: ids.teacher,
            confirmedAt,
        }).validate(),
        (error) => error?.code === "AI_DRAFT_DOCUMENT_SAVE_FORBIDDEN" && error?.statusCode === 409
    );

    const executeDocumentPreMiddleware = (hook, document) => new Promise((resolve, reject) => {
        AiDraftTrace.schema.s.hooks.execPre(hook, document, (error) => {
            if (error) return reject(error);
            return resolve();
        });
    });
    const createCollectionMock = () => ({
        writes: [],
        persist(document) {
            this.writes.push(document.toObject({ depopulate: true }));
        },
    });
    const executeDocumentSaveWithCollectionMock = async (document, collection) => {
        await executeDocumentPreMiddleware("validate", document);
        await executeDocumentPreMiddleware("save", document);
        collection.persist(document);
    };
    const assertDocumentSaveForbidden = async (document, description) => {
        const collection = createCollectionMock();
        await assert.rejects(
            () => executeDocumentSaveWithCollectionMock(document, collection),
            (error) => error?.code === "AI_DRAFT_DOCUMENT_SAVE_FORBIDDEN" && error?.statusCode === 409,
            description
        );
        assert.equal(collection.writes.length, 0, `${description}: collection mock cannot receive a lifecycle update`);
    };
    const persistedDraft = (overrides = {}) => AiDraftTrace.hydrate({
        ...base,
        _id: "64a000000000000000000008",
        status: "DRAFT",
        ...overrides,
    });
    const persistedConfirmed = (overrides = {}) => AiDraftTrace.hydrate({
        ...base,
        _id: "64a000000000000000000009",
        status: "CONFIRMED",
        confirmedDraft: base.aiDraft,
        confirmedBy: ids.teacher,
        confirmedAt,
        lifecycleVersion: 1,
        ...overrides,
    });

    const newDraft = new AiDraftTrace({ ...base, status: "DRAFT" });
    const newDraftCollection = createCollectionMock();
    await executeDocumentSaveWithCollectionMock(newDraft, newDraftCollection);
    assert.equal(newDraftCollection.writes.length, 1, "new DRAFT may pass document save middleware and create once");

    const draftDirectConfirmation = persistedDraft();
    assert.equal(draftDirectConfirmation.isNew, false, "hydrate creates a persisted-document save fixture");
    draftDirectConfirmation.status = "CONFIRMED";
    draftDirectConfirmation.confirmedDraft = base.aiDraft;
    draftDirectConfirmation.confirmedBy = ids.teacher;
    draftDirectConfirmation.confirmedAt = confirmedAt;
    draftDirectConfirmation.lifecycleVersion = 1;
    await assertDocumentSaveForbidden(draftDirectConfirmation, "persisted DRAFT cannot confirm via document.save");

    const confirmedTeacherEdit = persistedConfirmed();
    confirmedTeacherEdit.teacherEditedDraft = "绕过原子编辑的文本";
    await assertDocumentSaveForbidden(confirmedTeacherEdit, "persisted CONFIRMED cannot edit teacherEditedDraft via document.save");

    const confirmedCoupledEdit = persistedConfirmed();
    confirmedCoupledEdit.teacherEditedDraft = "看似同步的绕过编辑";
    confirmedCoupledEdit.confirmedDraft = "看似同步的绕过编辑";
    await assertDocumentSaveForbidden(confirmedCoupledEdit, "persisted CONFIRMED cannot edit paired teacher/confirmed drafts via document.save");

    const confirmedByEdit = persistedConfirmed();
    confirmedByEdit.confirmedBy = "64a000000000000000000099";
    await assertDocumentSaveForbidden(confirmedByEdit, "persisted CONFIRMED cannot edit confirmedBy via document.save");

    const confirmedAtEdit = persistedConfirmed();
    confirmedAtEdit.confirmedAt = new Date("2026-07-26T09:00:00.000Z");
    await assertDocumentSaveForbidden(confirmedAtEdit, "persisted CONFIRMED cannot edit confirmedAt via document.save");

    const confirmedVersionEdit = persistedConfirmed();
    confirmedVersionEdit.lifecycleVersion = 2;
    await assertDocumentSaveForbidden(confirmedVersionEdit, "persisted CONFIRMED cannot edit lifecycleVersion via document.save");

    const casFilter = {
        _id: "64a000000000000000000008",
        workspace: ids.workspace,
        school: ids.school,
        teacher: ids.teacher,
        status: "DRAFT",
        lifecycleVersion: 0,
    };
    const executeFindOneAndUpdateMiddleware = (update) => new Promise((resolve, reject) => {
        const query = AiDraftTrace.findOneAndUpdate(casFilter, update);
        AiDraftTrace.schema.s.hooks.execPre("findOneAndUpdate", query, (error) => {
            if (error) return reject(error);
            return resolve({ query });
        });
    });
    const expectsQueryMiddlewareRejected = async (update, message) => assert.rejects(
        () => executeFindOneAndUpdateMiddleware(update),
        (error) => error instanceof Error && message.test(error.message)
    );
    const completeConfirmation = (confirmedDraft = base.aiDraft) => ({
        $set: {
            status: "CONFIRMED",
            confirmedDraft,
            confirmedBy: "64a000000000000000000099",
            confirmedAt,
        },
        $inc: { lifecycleVersion: 1 },
    });
    const confirmationLiteral = (expression) => {
        if (expression?.$eq?.[0]?.$literal !== undefined) return expression.$eq[0].$literal;
        const nested = Array.isArray(expression?.$and) ? expression.$and : [];
        return nested.map(confirmationLiteral).find((value) => value !== undefined);
    };
    await expectsQueryMiddlewareRejected({
        $set: {
            confirmedDraft: base.aiDraft,
            confirmedBy: ids.teacher,
            confirmedAt,
        },
        $inc: { lifecycleVersion: 1 },
    }, /确认状态字段只能作为完整 DRAFT → CONFIRMED/);
    await expectsQueryMiddlewareRejected({
        $set: {
            status: "CONFIRMED",
            confirmedDraft: base.aiDraft,
            confirmedBy: ids.teacher,
        },
        $inc: { lifecycleVersion: 1 },
    }, /确认状态字段只能作为完整 DRAFT → CONFIRMED/);
    await expectsQueryMiddlewareRejected({
        $set: {
            status: "DRAFT",
            confirmedDraft: base.aiDraft,
            confirmedBy: ids.teacher,
            confirmedAt,
        },
        $inc: { lifecycleVersion: 1 },
    }, /确认状态字段只能作为完整 DRAFT → CONFIRMED/);
    await expectsQueryMiddlewareRejected({
        $unset: { confirmedDraft: 1 },
        $inc: { lifecycleVersion: 1 },
    }, /确认状态字段只能作为完整 DRAFT → CONFIRMED/);
    await expectsQueryMiddlewareRejected({
        confirmedDraft: base.aiDraft,
        $inc: { lifecycleVersion: 1 },
    }, /确认状态字段只能作为完整 DRAFT → CONFIRMED/);

    const draftEdit = (await executeFindOneAndUpdateMiddleware({
        $set: { teacherEditedDraft: "合法 DRAFT 编辑" },
        $inc: { lifecycleVersion: 1 },
    })).query;
    assert.match(
        JSON.stringify(draftEdit.getQuery().$expr),
        /confirmedDraft/,
        "DRAFT 编辑只匹配没有任何确认字段的原始记录，不能保留损坏确认状态"
    );

    const mismatchedConfirmation = (await executeFindOneAndUpdateMiddleware(
        completeConfirmation("不匹配的确认稿")
    )).query;
    const mismatchExpression = mismatchedConfirmation.getQuery().$expr;
    assert.equal(confirmationLiteral(mismatchExpression), "不匹配的确认稿");
    assert.match(JSON.stringify(mismatchExpression), /teacherEditedDraft/);
    assert.notEqual(
        confirmationLiteral(mismatchExpression),
        base.aiDraft,
        "不匹配确认稿的 $expr 不能匹配 CAS 看到的当前有效草稿"
    );

    const validConfirmation = (await executeFindOneAndUpdateMiddleware(completeConfirmation())).query;
    const validUpdate = validConfirmation.getUpdate().$set;
    assert.equal(validUpdate.confirmedBy, ids.teacher, "确认老师由 CAS 的服务端 teacher 条件派生");
    assert.ok(validUpdate.confirmedAt instanceof Date, "确认时间由 query middleware 服务端生成");
    assert.equal(confirmationLiteral(validConfirmation.getQuery().$expr), base.aiDraft);
};

const run = async () => {
    await assertSchemaStateInvariants();
    const repository = createRepository({
        classRecord: createClassRecord(),
        studentProgress: createStudentProgress(),
    });
    const classTrace = await createAiDraftTraceWithRepository(repository, {
        context,
        taskType: TASK_TYPES.CLASS_GROUP_MESSAGE,
        payload: { classLessonRecordId: ids.classRecord },
    });
    assert.equal(classTrace.taskType, TASK_TYPES.CLASS_GROUP_MESSAGE);
    assert.equal(classTrace.promptVersion, "class-group-message-prompt-v1");
    assert.equal(classTrace.factContractVersion, CLASSROOM_FACT_CONTRACT_VERSION);
    assert.equal(classTrace.modelVersion, "internal-synthetic-rule-v1");
    assert.equal(classTrace.sampleSetVersion, "synthetic-ai-draft-sample-set-v1");
    assert.equal(classTrace.externalOutputPolicy, OUTPUT_POLICY);
    assert.equal(classTrace.teacherId, ids.teacher);
    assert.ok(classTrace.generatedAt);
    assert.equal(classTrace.factReferences.length, 1);
    assert.equal(classTrace.factReferences[0].recordId, ids.classRecord);
    assert.equal(classTrace.lifecycleVersion, 0);
    assert.match(classTrace.aiDraftLabel, /AI 草稿/);

    const controllerRepository = createRepository({
        classRecord: createClassRecord(),
        studentProgress: createStudentProgress(),
    });
    const controller = createAiDraftTraceController({ repository: controllerRepository });
    const controllerResponse = {
        statusCode: 200,
        body: null,
        status(code) { this.statusCode = code; return this; },
        send(body) { this.body = body; return this; },
    };
    await controller.createClassGroupDraft({
        workspaceContext: context,
        body: { classLessonRecordId: ids.classRecord },
    }, controllerResponse);
    assert.equal(controllerResponse.statusCode, 200);
    assert.equal(controllerResponse.body.data.taskType, TASK_TYPES.CLASS_GROUP_MESSAGE);
    const controllerTraceId = controllerResponse.body.data.id;
    await controller.updateDraft({
        workspaceContext: context,
        params: { traceId: controllerTraceId },
        body: { teacherEditedDraft: "控制器忽略客户端伪造版本", lifecycleVersion: 999 },
    }, controllerResponse);
    assert.equal(controllerResponse.statusCode, 200);
    assert.equal(controllerResponse.body.data.lifecycleVersion, 1, "客户端不能伪造或跳跃 lifecycleVersion");

    const lowContextTrace = await createAiDraftTraceWithRepository(createRepository({
        classRecord: createClassRecord({ classObservationText: "" }),
        studentProgress: createStudentProgress(),
    }), {
        context,
        taskType: TASK_TYPES.CLASS_GROUP_MESSAGE,
        payload: { classLessonRecordId: ids.classRecord },
    });
    assert.equal(lowContextTrace.contextLevel, "LOW_CONTEXT");
    assert.doesNotMatch(lowContextTrace.aiDraft, /孩子.*(?:表现|变化|能力)|能力有所/);

    await expectsRejected(() => createAiDraftTraceWithRepository(repository, {
        context,
        taskType: TASK_TYPES.CLASS_GROUP_MESSAGE,
        payload: { classLessonRecordId: ids.classRecord, schoolId: "forged" },
    }), "AI_DRAFT_TRUSTED_FIELD_FORBIDDEN");
    await expectsRejected(() => createAiDraftTraceWithRepository(repository, {
        context,
        taskType: TASK_TYPES.CLASS_GROUP_MESSAGE,
        payload: { classLessonRecordId: ids.classRecord, studentProgressId: ids.studentProgress },
    }), "AI_DRAFT_RECORD_SCOPE_CONFLICT");
    await expectsRejected(() => createAiDraftTraceWithRepository(repository, {
        context,
        taskType: TASK_TYPES.CLASS_GROUP_MESSAGE,
        payload: { classLessonRecordId: ids.classRecord, role: "OWNER" },
    }), "AI_DRAFT_PAYLOAD_REJECTED");
    await expectsRejected(() => createAiDraftTraceWithRepository(createRepository({
        classRecord: createClassRecord({ school: "64a000000000000000000099" }),
        studentProgress: createStudentProgress(),
    }), {
        context,
        taskType: TASK_TYPES.CLASS_GROUP_MESSAGE,
        payload: { classLessonRecordId: ids.classRecord },
    }), "AI_DRAFT_FACT_FORBIDDEN");

    const individualTrace = await createAiDraftTraceWithRepository(repository, {
        context,
        taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
        payload: { studentProgressId: ids.studentProgress },
    });
    assert.equal(individualTrace.taskType, TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK);
    assert.equal(individualTrace.factReferences.length, 2);
    assert.equal(individualTrace.factReferences[1].recordId, ids.studentProgress);
    assert.doesNotMatch(individualTrace.aiDraft, /学生甲|家长姓名/);

    const absenceTrace = await createAiDraftTraceWithRepository(createRepository({
        classRecord: createClassRecord(),
        studentProgress: createStudentProgress({ attendance: { status: "absent" } }),
    }), {
        context,
        taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
        payload: { studentProgressId: ids.studentProgress },
    });
    assert.equal(absenceTrace.contextLevel, "LOW_CONTEXT");
    assert.doesNotMatch(absenceTrace.aiDraft, /孩子.*(?:表现|变化|能力)|能力有所/);

    await expectsRejected(() => createAiDraftTraceWithRepository(createRepository({
        classRecord: createClassRecord(),
        studentProgress: createStudentProgress({
            classroomFactContract: { ...personalContract, inheritedClassFactVersion: "legacy-v0" },
        }),
    }), {
        context,
        taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
        payload: { studentProgressId: ids.studentProgress },
    }), "CLASSROOM_FACT_PROVENANCE_INVALID");
    await expectsRejected(() => createAiDraftTraceWithRepository(repository, {
        context: { ...context, membership: { status: "SUSPENDED" } },
        taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
        payload: { studentProgressId: ids.studentProgress },
    }), "MEMBERSHIP_NOT_ACTIVE");

    const edited = await updateAiDraftTraceWithRepository(repository, {
        context,
        traceId: individualTrace.id,
        teacherEditedDraft: "老师修改后的内部确认稿",
    });
    assert.equal(edited.aiDraft, individualTrace.aiDraft, "老师修改不得抹掉 AI 来源草稿");
    assert.equal(edited.teacherEditedDraft, "老师修改后的内部确认稿");
    assert.equal(edited.editedBy, ids.teacher);
    assert.ok(edited.editedAt);
    assert.equal(edited.lifecycleVersion, 1, "版本只能由服务端条件更新递增");
    const confirmed = await confirmAiDraftTraceWithRepository(repository, { context, traceId: individualTrace.id });
    assert.equal(confirmed.status, "CONFIRMED");
    assert.equal(confirmed.confirmedDraft, "老师修改后的内部确认稿");
    assert.equal(confirmed.confirmedBy, ids.teacher);
    assert.ok(confirmed.confirmedAt);
    assert.equal(confirmed.lifecycleVersion, 2);
    await expectsRejected(() => confirmAiDraftTraceWithRepository(repository, { context, traceId: individualTrace.id }), "AI_DRAFT_ALREADY_CONFIRMED");

    const atomicRepository = createRepository({
        classRecord: createClassRecord(),
        studentProgress: createStudentProgress(),
    });
    const atomicTrace = await createAiDraftTraceWithRepository(atomicRepository, {
        context,
        taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
        payload: { studentProgressId: ids.studentProgress },
    });
    const doubleConfirm = await Promise.allSettled([
        confirmAiDraftTraceWithRepository(atomicRepository, { context, traceId: atomicTrace.id }),
        confirmAiDraftTraceWithRepository(atomicRepository, { context, traceId: atomicTrace.id }),
    ]);
    assert.equal(doubleConfirm.filter((result) => result.status === "fulfilled").length, 1, "双确认至多一个成功");
    const doubleConfirmFailure = doubleConfirm.find((result) => result.status === "rejected")?.reason;
    assert.equal(doubleConfirmFailure?.statusCode, 409, "双确认竞争失败稳定返回 409");

    const editConfirmRepository = createRepository({
        classRecord: createClassRecord(),
        studentProgress: createStudentProgress(),
    });
    const editConfirmTrace = await createAiDraftTraceWithRepository(editConfirmRepository, {
        context,
        taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
        payload: { studentProgressId: ids.studentProgress },
    });
    const editConfirmRace = await Promise.allSettled([
        updateAiDraftTraceWithRepository(editConfirmRepository, {
            context,
            traceId: editConfirmTrace.id,
            teacherEditedDraft: "竞争中的老师修改稿",
            lifecycleVersion: 999,
        }),
        confirmAiDraftTraceWithRepository(editConfirmRepository, { context, traceId: editConfirmTrace.id }),
    ]);
    assert.equal(editConfirmRace.filter((result) => result.status === "fulfilled").length, 1, "编辑与确认竞争至多一个成功");
    const editConfirmFailure = editConfirmRace.find((result) => result.status === "rejected")?.reason;
    assert.equal(editConfirmFailure?.statusCode, 409, "编辑与确认竞争失败稳定返回 409");

    const staleSourceRepository = createRepository({
        classRecord: createClassRecord(),
        studentProgress: createStudentProgress(),
    });
    const staleSourceTrace = await createAiDraftTraceWithRepository(staleSourceRepository, {
        context,
        taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
        payload: { studentProgressId: ids.studentProgress },
    });
    staleSourceRepository.setClassRecord(createClassRecord({ updatedAt: new Date("2026-07-26T09:00:00.000Z") }));
    await expectsRejected(() => updateAiDraftTraceWithRepository(staleSourceRepository, {
        context,
        traceId: staleSourceTrace.id,
        teacherEditedDraft: "不得重放已过期来源",
    }), "AI_DRAFT_SOURCE_STALE");
    staleSourceRepository.setClassRecord(null);
    await expectsRejected(() => confirmAiDraftTraceWithRepository(staleSourceRepository, {
        context,
        traceId: staleSourceTrace.id,
    }), "AI_DRAFT_SOURCE_STALE");

    const provenanceReplayRepository = createRepository({
        classRecord: createClassRecord(),
        studentProgress: createStudentProgress(),
    });
    const provenanceReplayTrace = await createAiDraftTraceWithRepository(provenanceReplayRepository, {
        context,
        taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
        payload: { studentProgressId: ids.studentProgress },
    });
    provenanceReplayRepository.setStudentProgress(createStudentProgress({
        classroomFactContract: { ...personalContract, source: "legacy_unversioned" },
    }));
    await expectsRejected(() => confirmAiDraftTraceWithRepository(provenanceReplayRepository, {
        context,
        traceId: provenanceReplayTrace.id,
    }), "CLASSROOM_FACT_PROVENANCE_INVALID");

    const lowContextRepository = createRepository({
        classRecord: createClassRecord({ classObservationText: "" }),
        studentProgress: createStudentProgress(),
    });
    const lockedLowContextTrace = await createAiDraftTraceWithRepository(lowContextRepository, {
        context,
        taskType: TASK_TYPES.CLASS_GROUP_MESSAGE,
        payload: { classLessonRecordId: ids.classRecord },
    });
    await expectsRejected(() => updateAiDraftTraceWithRepository(lowContextRepository, {
        context,
        traceId: lockedLowContextTrace.id,
        teacherEditedDraft: "不得改写为能力结论",
    }), "AI_DRAFT_LOW_CONTEXT_LOCKED");
    await expectsRejected(() => confirmAiDraftTraceWithRepository(lowContextRepository, {
        context,
        traceId: lockedLowContextTrace.id,
    }), "AI_DRAFT_LOW_CONTEXT_LOCKED");

    for (const attendanceStatus of ["absent", "leave"]) {
        const attendanceRepository = createRepository({
            classRecord: createClassRecord(),
            studentProgress: createStudentProgress({ attendance: { status: attendanceStatus } }),
        });
        const attendanceTrace = await createAiDraftTraceWithRepository(attendanceRepository, {
            context,
            taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
            payload: { studentProgressId: ids.studentProgress },
        });
        await expectsRejected(() => updateAiDraftTraceWithRepository(attendanceRepository, {
            context,
            traceId: attendanceTrace.id,
            teacherEditedDraft: "不得通过编辑形成表现结论",
        }), "AI_DRAFT_LOW_CONTEXT_LOCKED");
        await expectsRejected(() => confirmAiDraftTraceWithRepository(attendanceRepository, {
            context,
            traceId: attendanceTrace.id,
        }), "AI_DRAFT_LOW_CONTEXT_LOCKED");
    }

    const compatibility = buildLegacyCompatibilityRejection();
    assert.equal(compatibility.code, "AI_PROVIDER_DISABLED");
    assert.equal(compatibility.compatibilityTrace.externalOutputPolicy, OUTPUT_POLICY);
    assert.match(compatibility.deprecation.message, /仅保留合成兼容契约/);
    console.log("Task 7 synthetic AI draft traceability contract: PASS");
};

run().catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
});
