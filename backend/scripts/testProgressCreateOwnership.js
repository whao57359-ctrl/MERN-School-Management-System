const assert = require('assert');
const Module = require('module');

const ids = {
    teacher: '64a000000000000000000001',
    otherTeacher: '64a000000000000000000002',
    school: '64a000000000000000000003',
    spoofedSchool: '64a000000000000000000004',
    danceClass: '64a000000000000000000005',
    otherClass: '64a000000000000000000006',
    student: '64a000000000000000000007',
    progress: '64a000000000000000000008',
    classReport: '64a000000000000000000009',
    otherClassReport: '64a000000000000000000010',
    topLesson: '64a000000000000000000011',
    mismatchedLesson: '64a000000000000000000012',
};
const firstLessonKey = `native-v1|${ids.danceClass}|2026-07-18|10:00|11:00`;
const secondLessonKey = `native-v1|${ids.danceClass}|2026-07-18|11:00|12:00`;

const state = {
    classDoc: null,
    studentDoc: null,
    saves: [],
    existing: null,
    record: null,
    classLessonRecord: null,
    classLessonRecords: {},
    listQuery: null,
    listRecords: [],
    listTotal: 0,
    atomicConflict: false,
    atomicUpdateQuery: null,
};

class FakeStudentProgress {
    constructor(payload) {
        this.payload = payload;
    }

    async save() {
        state.saves.push(this.payload);
        return this.payload;
    }

    static async findOne() {
        return state.existing;
    }

    static async findById() {
        return state.record;
    }

    static async findOneAndUpdate(query, update) {
        state.atomicUpdateQuery = query;
        if (state.atomicConflict || !state.record) return null;
        const sameTimestamp = new Date(query.updatedAt).getTime() === new Date(state.record.updatedAt).getTime();
        if (String(query._id) !== String(state.record._id)
            || String(query.teacher) !== String(state.record.teacher)
            || String(query.student) !== String(state.record.student)
            || String(query.danceClass) !== String(state.record.danceClass)
            || String(query.school) !== String(state.record.school)
            || !sameTimestamp) {
            return null;
        }
        Object.assign(state.record, update.$set);
        state.record.updatedAt = new Date('2026-07-18T04:05:00.000Z');
        state.saves.push(state.record);
        return state.record;
    }

    static find(query) {
        state.listQuery = query;
        return {
            populate() { return this; },
            sort() { return this; },
            skip() { return this; },
            limit: async () => state.listRecords,
        };
    }

    static async countDocuments(query) {
        state.listQuery = query;
        return state.listTotal;
    }
}

const selectable = (value) => ({
    select: async () => value,
});

const fakeDanceClass = {
    findById: () => selectable(state.classDoc),
    find: () => ({
        select: () => ({
            lean: async () => [{ _id: ids.danceClass, danceClassName: '测试班级' }],
        }),
    }),
};

const fakeStudent = {
    findById: () => selectable(state.studentDoc),
    findOne: () => ({
        select: () => ({
            lean: async () => (state.studentDoc ? { _id: state.studentDoc._id } : null),
        }),
    }),
};

const fakeClassSessionReport = {
    findById: (id) => ({
        select: () => ({
            lean: async () => state.classLessonRecords[String(id)] || null,
        }),
    }),
};

const fakeMongoose = {
    Types: {
        ObjectId: {
            isValid: (value) => /^[a-f\d]{24}$/i.test(String(value || '')),
        },
    },
};

const originalLoad = Module._load;
Module._load = function mockLoad(request, parent, isMain) {
    if (request.endsWith('/studentProgressSchema.js')) return FakeStudentProgress;
    if (request.endsWith('/danceClassSchema.js')) return fakeDanceClass;
    if (request.endsWith('/studentSchema.js')) return fakeStudent;
    if (request.endsWith('/classSessionReportSchema.js')) return fakeClassSessionReport;
    if (request === 'mongoose') return fakeMongoose;
    return originalLoad.call(this, request, parent, isMain);
};

const {
    progressCreate,
    updateTeacherStudentProgress,
    updateMakeupStatus,
    progressListByTeacher,
    normalizeProgressRecord,
} = require('../controllers/studentProgress-controller.js');
Module._load = originalLoad;

const baseBody = () => ({
    student: ids.student,
    danceClass: ids.danceClass,
    classLessonRecordId: ids.classReport,
    lessonKey: firstLessonKey,
    teacher: ids.otherTeacher,
    adminID: ids.spoofedSchool,
    attendance: { status: 'present' },
    scores: {},
});

const invoke = async ({ body = baseBody(), user, authorization = '' } = {}) => {
    const response = { statusCode: 200, body: undefined };
    const res = {
        status(code) {
            response.statusCode = code;
            return this;
        },
        send(value) {
            response.body = value;
            return this;
        },
        json(value) {
            response.body = value;
            return this;
        },
    };

    await progressCreate({ body, user, headers: { authorization } }, res);
    return response;
};

const invokeUpdate = async ({ body, user = { id: ids.teacher, role: 'Teacher' } } = {}) => {
    const response = { statusCode: 200, body: undefined };
    const res = {
        status(code) {
            response.statusCode = code;
            return this;
        },
        send(value) {
            response.body = value;
            return this;
        },
        json(value) {
            response.body = value;
            return this;
        },
    };
    await updateTeacherStudentProgress({ params: { id: ids.progress }, body, user }, res);
    return response;
};

const invokeMakeup = async ({ body = { status: 'completed', note: '已完成补课' }, user = { id: ids.teacher, role: 'Teacher' } } = {}) => {
    const response = { statusCode: 200, body: undefined };
    const res = {
        status(code) {
            response.statusCode = code;
            return this;
        },
        send(value) {
            response.body = value;
            return this;
        },
        json(value) {
            response.body = value;
            return this;
        },
    };
    await updateMakeupStatus({ params: { id: ids.progress }, body, user }, res);
    return response;
};

const invokeTeacherList = async ({ studentId = ids.student } = {}) => {
    const response = { statusCode: 200, body: undefined };
    const res = {
        status(code) {
            response.statusCode = code;
            return this;
        },
        send(value) {
            response.body = value;
            return this;
        },
        json(value) {
            response.body = value;
            return this;
        },
    };
    await progressListByTeacher({
        user: { id: ids.teacher, role: 'Teacher' },
        query: { studentId, page: '1', limit: '200' },
    }, res);
    return response;
};

const reset = () => {
    state.saves = [];
    state.existing = null;
    state.record = null;
    state.listQuery = null;
    state.listRecords = [];
    state.listTotal = 0;
    state.atomicConflict = false;
    state.atomicUpdateQuery = null;
    state.classDoc = { _id: ids.danceClass, teacher: ids.teacher, school: ids.school };
    state.studentDoc = { _id: ids.student, danceClass: ids.danceClass, school: ids.school };
    state.classLessonRecord = {
        _id: ids.classReport,
        danceClass: ids.danceClass,
        teacher: ids.teacher,
        school: ids.school,
        reportDate: '2026-07-18',
        lessonKey: firstLessonKey,
        danceTypes: ['恰恰'],
        actions: [
            { actionKey: 'snapshot-v1|cha|basic|back-lock', name: '后退锁步', danceType: '恰恰', category: '基本步' },
            { name: '核心控制', danceType: '', category: '身体控制' },
            { name: '跳跃', danceType: '', category: '动态体能' },
        ],
        trainingFocus: '重心与体能',
        fitnessItems: ['跳跃'],
        classroomFactContract: {
            version: 'classroom-fact-v1',
            scope: 'CLASS',
            source: 'teacher_confirmed',
            confirmedAt: new Date('2026-07-18T02:00:00.000Z'),
        },
    };
    state.classLessonRecords = { [ids.classReport]: state.classLessonRecord };
};

const makeStoredRecord = (attendanceStatus = 'present') => ({
    _id: ids.progress,
    student: ids.student,
    danceClass: ids.danceClass,
    teacher: ids.teacher,
    school: ids.school,
    courseTime: new Date('2026-07-18T10:00:00+08:00'),
    date: new Date('2026-07-18T10:00:00+08:00'),
    classLessonRecordId: ids.classReport,
    lessonKey: firstLessonKey,
    updatedAt: new Date('2026-07-18T04:00:00.893Z'),
    attendance: { status: attendanceStatus },
    scores: { physical: 72, flexibility: null, coordination: null, technique: null, performance: null },
    scoreEvidence: {
        version: 'v1',
        presence: { physical: true, flexibility: false, coordination: false, technique: false, performance: false },
    },
    makeup: { status: attendanceStatus === 'absent' ? 'pending' : 'none', completedAt: null, note: '' },
    inheritedLessonContent: {
        source: 'classLessonRecord',
        classLessonRecordId: ids.classReport,
        lessonDate: '2026-07-18',
        actions: [{ name: '后退锁步', danceType: '恰恰', category: '基本步' }],
        sourceClassroomFactContract: {
            version: 'classroom-fact-v1',
            scope: 'CLASS',
            source: 'teacher_confirmed',
            confirmedAt: new Date('2026-07-18T02:00:00.000Z'),
        },
    },
    classroomFactContract: {
        version: 'classroom-fact-v1',
        scope: 'PERSONAL',
        source: 'teacher_confirmed',
        confirmedAt: new Date('2026-07-18T02:01:00.000Z'),
        sourceClassLessonRecordId: ids.classReport,
        inheritedClassFactVersion: 'classroom-fact-v1',
    },
    async save() {
        state.saves.push(this);
        return this;
    },
});

const baseUpdateBody = () => ({
    student: ids.student,
    danceClass: ids.danceClass,
    classLessonRecordId: ids.classReport,
    courseTime: '2026-07-18T10:00:00+08:00',
    expectedUpdatedAt: '2026-07-18T04:00:00.893Z',
    attendance: { status: 'present' },
    scores: { physical: 72, flexibility: 73, coordination: 74, technique: 75, performance: 76 },
    scoreEvidence: {
        version: 'v1',
        presence: { physical: true, flexibility: true, coordination: true, technique: true, performance: true },
    },
    actionAssessments: [
        {
            actionKey: 'snapshot-v1|cha|basic|back-lock',
            name: '后退锁步',
            danceType: '恰恰',
            category: '基本步',
            status: 'learning',
            needsReview: true,
        },
    ],
    teacherObservationText: '动作已重新确认',
    internalAdviceCard: { lessonObservation: '更稳定', nextLessonFocus: '继续巩固', status: 'confirmed' },
    growthFeedback: { trainingContent: '恰恰、后退锁步、核心控制、跳跃', observedChange: '更稳定', nextGoal: '继续巩固' },
    parentWechatCopy: '本节评价已由老师重新确认。',
});

(async () => {
    reset();
    let listResponse = await invokeTeacherList();
    assert.equal(listResponse.statusCode, 200);
    assert.equal(state.listQuery.student, ids.student, 'teacher history query must stay scoped to the requested student');
    assert.equal(listResponse.body.limit, 200, 'teacher history query must support the maximum page size for long-term trends');

    reset();
    listResponse = await invokeTeacherList({ studentId: 'bad-id' });
    assert.equal(listResponse.statusCode, 400);

    reset();
    let response = await invoke({ user: { id: ids.teacher, role: 'Teacher' }, authorization: 'Bearer test-token' });
    assert.equal(response.statusCode, 200);
    assert.equal(state.saves.length, 1);
    assert.equal(state.saves[0].teacher, ids.teacher);
    assert.equal(state.saves[0].school, ids.school);
    assert.equal(state.saves[0].lessonKey, state.classLessonRecord.lessonKey);
    assert.equal(state.saves[0].scoreEvidence.source, 'legacy_inferred');
    assert.equal(state.saves[0].classroomFactContract.scope, 'PERSONAL');
    assert.equal(String(state.saves[0].classLessonRecordId), ids.classReport);
    assert.equal(String(state.saves[0].classroomFactContract.sourceClassLessonRecordId), ids.classReport);
    assert.equal(String(state.saves[0].inheritedLessonContent.classLessonRecordId), ids.classReport);
    assert.equal(state.saves[0].classroomFactContract.inheritedClassFactVersion, 'classroom-fact-v1');
    assert.equal(
        state.saves[0].classroomFactContract.inheritedClassFactVersion,
        state.saves[0].inheritedLessonContent.sourceClassroomFactContract.version
    );

    reset();
    response = await invoke({ user: { _id: ids.teacher, role: 'Teacher' } });
    assert.equal(response.statusCode, 401);
    assert.equal(state.saves.length, 0);

    reset();
    state.classDoc.teacher = ids.otherTeacher;
    response = await invoke({ user: { id: ids.teacher, role: 'Teacher' }, authorization: 'Bearer test-token' });
    assert.equal(response.statusCode, 403);
    assert.equal(state.saves.length, 0);

    reset();
    state.studentDoc.danceClass = ids.otherClass;
    response = await invoke({ user: { id: ids.teacher, role: 'Teacher' }, authorization: 'Bearer test-token' });
    assert.equal(response.statusCode, 403);
    assert.equal(state.saves.length, 0);

    reset();
    response = await invoke({
        body: { ...baseBody(), danceClass: 'bad-id' },
        user: { id: ids.teacher, role: 'Teacher' },
        authorization: 'Bearer test-token',
    });
    assert.equal(response.statusCode, 400);
    assert.equal(state.saves.length, 0);

    reset();
    state.classDoc = null;
    response = await invoke({ user: { id: ids.teacher, role: 'Teacher' }, authorization: 'Bearer test-token' });
    assert.equal(response.statusCode, 404);
    assert.equal(state.saves.length, 0);

    reset();
    state.studentDoc = null;
    response = await invoke({ user: { id: ids.teacher, role: 'Teacher' }, authorization: 'Bearer test-token' });
    assert.equal(response.statusCode, 404);
    assert.equal(state.saves.length, 0);

    reset();
    response = await invoke({
        body: { ...baseBody(), classLessonRecordId: undefined },
        user: { _id: ids.spoofedSchool, role: 'Admin' },
    });
    assert.equal(response.statusCode, 200);
    assert.equal(state.saves.length, 1);
    assert.equal(state.saves[0].teacher, ids.otherTeacher);
    assert.equal(state.saves[0].school, ids.spoofedSchool);

    reset();
    response = await invoke({
        body: {
            ...baseBody(),
            inheritedLessonContent: { source: 'client-spoofed' },
        },
        user: { id: ids.teacher, role: 'Teacher' },
        authorization: 'Bearer test-token',
    });
    assert.equal(response.statusCode, 400, '个人评价不能提交客户端继承事实');
    assert.equal(response.body.code, 'PERSONAL_FACT_SCOPE_CONFLICT');
    assert.equal(state.saves.length, 0);

    reset();
    response = await invoke({
        body: {
            ...baseBody(),
            classObservationText: '客户端不应把班级观察混入个人评价',
        },
        user: { id: ids.teacher, role: 'Teacher' },
        authorization: 'Bearer test-token',
    });
    assert.equal(response.statusCode, 400, '个人输入与班级事实必须独立');
    assert.equal(response.body.code, 'PERSONAL_FACT_SCOPE_CONFLICT');
    assert.equal(state.saves.length, 0);

    reset();
    response = await invoke({
        body: {
            ...baseBody(),
            attendance: { status: 'absent' },
            scores: { physical: 0, flexibility: 0, coordination: 0, technique: 0, performance: 0 },
            scoreEvidence: { presence: { physical: true, flexibility: true, coordination: true, technique: true, performance: true } },
            teacherObservationText: '不应保存的课堂观察',
            parentWechatCopy: '不应生成的家长课堂表现',
            actions: [{ status: 'learning' }],
            ratingSuggestions: { physical: 99, flexibility: 98, rationale: '客户端恶意提交的缺勤评分' },
        },
        user: { id: ids.teacher, role: 'Teacher' },
        authorization: 'Bearer test-token',
    });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(state.saves[0].scores, { physical: null, flexibility: null, coordination: null, technique: null, performance: null });
    assert.deepEqual(state.saves[0].scoreEvidence.presence, { physical: false, flexibility: false, coordination: false, technique: false, performance: false });
    assert.equal(state.saves[0].makeup.status, 'pending');
    assert.equal(state.saves[0].teacherObservationText, '');
    assert.equal(state.saves[0].parentWechatCopy, '');
    assert.deepEqual(state.saves[0].actions, []);
    assert.deepEqual(state.saves[0].ratingSuggestions, {
        physical: null, flexibility: null, coordination: null, technique: null, performance: null,
        rationale: '', source: 'rule_based',
    });

    reset();
    response = await invoke({
        body: {
            ...baseBody(),
            attendance: { status: 'leave' },
            ratingSuggestions: { physical: 99, performance: 98, rationale: '请假也不应保留建议分' },
        },
        user: { id: ids.teacher, role: 'Teacher' },
        authorization: 'Bearer test-token',
    });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(state.saves[0].ratingSuggestions, {
        physical: null, flexibility: null, coordination: null, technique: null, performance: null,
        rationale: '', source: 'rule_based',
    });

    reset();
    response = await invoke({
        body: { ...baseBody(), attendance: { status: 'unknown' } },
        user: { id: ids.teacher, role: 'Teacher' },
        authorization: 'Bearer test-token',
    });
    assert.equal(response.statusCode, 400);
    assert.equal(state.saves.length, 0);

    reset();
    state.existing = {
        ...makeStoredRecord('absent'),
        ratingSuggestions: { physical: 99, performance: 98, rationale: '遗留恶意建议分不得经重试回显' },
    };
    response = await invoke({
        body: { ...baseBody(), attendance: { status: 'absent' } },
        user: { id: ids.teacher, role: 'Teacher' },
        authorization: 'Bearer test-token',
    });
    assert.equal(response.statusCode, 200);
    assert.notEqual(response.body, state.existing, 'same absence retry must return a safe normalized readback');
    assert.deepEqual(response.body.ratingSuggestions, {
        physical: null, flexibility: null, coordination: null, technique: null, performance: null,
        rationale: '', source: 'rule_based',
    });
    assert.equal(state.saves.length, 0, 'same absence retry does not create a duplicate record');

    reset();
    state.existing = { _id: 'existing-present', attendance: { status: 'present' } };
    response = await invoke({
        body: { ...baseBody(), attendance: { status: 'absent' } },
        user: { id: ids.teacher, role: 'Teacher' },
        authorization: 'Bearer test-token',
    });
    assert.equal(response.statusCode, 409, 'create may not silently overwrite an existing normal evaluation with absence');
    assert.equal(state.saves.length, 0);

    const legacyRecord = normalizeProgressRecord({
        _id: ids.student,
        student: { _id: ids.student, name: '历史学生' },
        teacher: { _id: ids.teacher },
        danceClass: ids.danceClass,
        attendance: { status: 'present' },
        scores: { physical: 72, flexibility: 64, coordination: 60, technique: 66, performance: 70 },
    });
    assert.equal(legacyRecord.scoreEvidence.presence.physical, true, 'legacy normal scores stay normal historical trend data');
    assert.equal(legacyRecord.attendanceStatus, 'present', 'legacy missing fields are not inferred as absence');

    reset();
    state.record = makeStoredRecord('present');
    response = await invokeUpdate({ body: baseUpdateBody() });
    assert.equal(response.statusCode, 200);
    assert.equal(state.saves.length, 1, 'explicit update saves the existing record exactly once');
    assert.equal(String(state.record.classLessonRecordId), ids.classReport);
    assert.equal(state.record.inheritedLessonContent.actions.length, 3, 'update rebinds the latest trusted class content');
    assert.equal(state.record.inheritedLessonContent.fitnessItems[0], '跳跃');
    assert.equal(state.record.actionAssessments[0].name, '后退锁步', 'structured action evidence is persisted');
    assert.equal(state.record.scores.performance, 76, 'all explicitly edited dimensions are persisted');
    assert.equal(response.body.actionAssessments[0].needsReview, true, 'safe readback exposes the persisted action evidence');

    reset();
    state.record = makeStoredRecord('present');
    state.record.classLessonRecordId = ids.topLesson;
    state.record.inheritedLessonContent.classLessonRecordId = ids.topLesson;
    state.record.classroomFactContract.sourceClassLessonRecordId = ids.mismatchedLesson;
    response = await invokeUpdate({ body: baseUpdateBody() });
    assert.equal(response.statusCode, 409, '更新不能修复或接受 PERSONAL 来源课次与顶层课次错配');
    assert.equal(response.body.code, 'CLASSROOM_FACT_PROVENANCE_INVALID');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('present');
    state.classLessonRecords[ids.otherClassReport] = {
        ...state.classLessonRecord,
        _id: ids.otherClassReport,
        lessonKey: secondLessonKey,
        trainingFocus: '同班另一课次不得重绑',
    };
    response = await invokeUpdate({
        body: {
            ...baseUpdateBody(),
            classLessonRecordId: ids.otherClassReport,
            lessonKey: secondLessonKey,
        },
    });
    assert.equal(response.statusCode, 409, '同班另一课次不能重绑既有个人评价');
    assert.equal(state.saves.length, 0);
    assert.equal(String(state.record.classLessonRecordId), ids.classReport);

    reset();
    state.classLessonRecord.classroomFactContract = {
        version: 'classroom-fact-v1',
        scope: 'CLASS',
        source: 'legacy_unversioned',
        confirmedAt: new Date('2026-07-18T02:00:00.000Z'),
    };
    response = await invoke({ user: { id: ids.teacher, role: 'Teacher' }, authorization: 'Bearer test-token' });
    assert.equal(response.statusCode, 409, '创建不能把损坏课堂来源链标为老师确认');
    assert.equal(response.body.code, 'CLASSROOM_FACT_PROVENANCE_INVALID');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('present');
    state.classLessonRecord.classroomFactContract = {
        version: 'classroom-fact-v1',
        scope: 'CLASS',
        source: 'teacher_confirmed',
        confirmedAt: null,
    };
    response = await invokeUpdate({ body: baseUpdateBody() });
    assert.equal(response.statusCode, 409, '更新不能继承缺少确认时间的课堂事实');
    assert.equal(response.body.code, 'CLASSROOM_FACT_PROVENANCE_INVALID');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('present');
    response = await invokeUpdate({ body: baseUpdateBody(), user: { id: ids.otherTeacher, role: 'Teacher' } });
    assert.equal(response.statusCode, 403, 'another teacher cannot edit the saved evaluation');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('present');
    response = await invokeUpdate({ body: { ...baseUpdateBody(), expectedUpdatedAt: '2026-07-18T04:30:00.000Z' } });
    assert.equal(response.statusCode, 409, 'a stale page cannot overwrite a newer evaluation');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('present');
    state.atomicConflict = true;
    response = await invokeUpdate({ body: baseUpdateBody() });
    assert.equal(response.statusCode, 409, 'a concurrent update must fail at the atomic compare-and-set boundary');
    assert.equal(state.saves.length, 0);
    assert.equal(state.atomicUpdateQuery.updatedAt.toISOString(), baseUpdateBody().expectedUpdatedAt);

    reset();
    state.record = makeStoredRecord('present');
    state.studentDoc.school = ids.spoofedSchool;
    response = await invokeUpdate({ body: baseUpdateBody() });
    assert.equal(response.statusCode, 403, 'student and class school ownership must remain aligned during an edit');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('present');
    response = await invokeUpdate({
        body: {
            ...baseUpdateBody(),
            attendance: { status: 'absent' },
            scores: { physical: 0, flexibility: 0, coordination: 0, technique: 0, performance: 0 },
            actionAssessments: baseUpdateBody().actionAssessments,
            parentWechatCopy: '不得保留',
            ratingSuggestions: { physical: 99, flexibility: 98, rationale: '缺勤更新不能保留建议评分' },
        },
    });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(state.record.scores, { physical: null, flexibility: null, coordination: null, technique: null, performance: null });
    assert.deepEqual(state.record.actionAssessments, []);
    assert.equal(state.record.parentWechatCopy, '');
    assert.equal(state.record.makeup.status, 'pending');
    assert.deepEqual(state.record.ratingSuggestions, {
        physical: null, flexibility: null, coordination: null, technique: null, performance: null,
        rationale: '', source: 'rule_based',
    });

    const leaveReadback = normalizeProgressRecord({
        ...makeStoredRecord('leave'),
        ratingSuggestions: { physical: 99, performance: 98, rationale: '损坏旧数据不得回显为评分' },
    });
    assert.deepEqual(leaveReadback.ratingSuggestions, {
        physical: null, flexibility: null, coordination: null, technique: null, performance: null,
        rationale: '', source: 'rule_based',
    });

    assert.throws(() => normalizeProgressRecord({
        ...makeStoredRecord('present'),
        classroomFactContract: {
            version: 'classroom-fact-v1',
            scope: 'PERSONAL',
            source: 'legacy_unversioned',
            confirmedAt: new Date('2026-07-18T02:01:00.000Z'),
            sourceClassLessonRecordId: ids.classReport,
        },
    }), { code: 'CLASSROOM_FACT_PROVENANCE_INVALID' });

    const mismatchedReadback = makeStoredRecord('present');
    mismatchedReadback.classLessonRecordId = ids.topLesson;
    mismatchedReadback.inheritedLessonContent.classLessonRecordId = ids.mismatchedLesson;
    mismatchedReadback.classroomFactContract.sourceClassLessonRecordId = ids.topLesson;
    assert.throws(() => normalizeProgressRecord(mismatchedReadback), {
        code: 'CLASSROOM_FACT_PROVENANCE_INVALID',
    });

    const missingInheritedVersionReadback = makeStoredRecord('present');
    missingInheritedVersionReadback.classroomFactContract.inheritedClassFactVersion = '';
    assert.throws(() => normalizeProgressRecord(missingInheritedVersionReadback), {
        code: 'CLASSROOM_FACT_PROVENANCE_INVALID',
    });

    reset();
    const listProvenanceMismatch = makeStoredRecord('present');
    listProvenanceMismatch.classLessonRecordId = ids.topLesson;
    listProvenanceMismatch.inheritedLessonContent.classLessonRecordId = ids.mismatchedLesson;
    listProvenanceMismatch.classroomFactContract.sourceClassLessonRecordId = ids.topLesson;
    state.listRecords = [listProvenanceMismatch];
    state.listTotal = 1;
    listResponse = await invokeTeacherList();
    assert.equal(listResponse.statusCode, 409, '教师成长记录列表必须保留 provenance 拒绝状态');
    assert.equal(listResponse.body.code, 'CLASSROOM_FACT_PROVENANCE_INVALID');

    reset();
    state.record = makeStoredRecord('absent');
    response = await invokeUpdate({ body: baseUpdateBody() });
    assert.equal(response.statusCode, 200, 'explicit edit can restore an absence to an ordinary evaluation');
    assert.equal(state.record.attendance.status, 'present');
    assert.equal(state.record.makeup.status, 'none');
    assert.equal(state.record.scores.physical, 72);

    reset();
    state.record = makeStoredRecord('absent');
    response = await invokeMakeup();
    assert.equal(response.statusCode, 200, 'owning teacher can complete an absence makeup');
    assert.equal(state.record.makeup.status, 'completed');
    assert(state.record.makeup.completedAt, 'completed makeup records a completion timestamp');

    reset();
    state.record = makeStoredRecord('absent');
    response = await invokeMakeup({ user: { id: ids.otherTeacher, role: 'Teacher' } });
    assert.equal(response.statusCode, 403, 'another teacher cannot complete the makeup');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('absent');
    state.classDoc.teacher = ids.otherTeacher;
    response = await invokeMakeup();
    assert.equal(response.statusCode, 403, 'a former teacher cannot complete makeup after the class is reassigned');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('absent');
    state.classDoc.school = ids.spoofedSchool;
    response = await invokeMakeup();
    assert.equal(response.statusCode, 403, 'makeup cannot cross the current class school boundary');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('absent');
    response = await invokeMakeup({ user: { id: ids.spoofedSchool, role: 'Admin' } });
    assert.equal(response.statusCode, 403, 'an admin from another school cannot complete the makeup');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('present');
    response = await invokeMakeup();
    assert.equal(response.statusCode, 409, 'makeup transition only applies to explicit absence records');
    assert.equal(state.saves.length, 0);

    reset();
    state.record = makeStoredRecord('absent');
    response = await invokeMakeup({ body: { status: 'done' } });
    assert.equal(response.statusCode, 400, 'unknown makeup transition is rejected');
    assert.equal(state.saves.length, 0);

    console.log('ProgressCreate ownership checks passed.');
})().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
