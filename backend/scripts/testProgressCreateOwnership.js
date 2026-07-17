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
};

const state = {
    classDoc: null,
    studentDoc: null,
    saves: [],
};

class FakeStudentProgress {
    constructor(payload) {
        this.payload = payload;
    }

    async save() {
        state.saves.push(this.payload);
        return this.payload;
    }
}

const selectable = (value) => ({
    select: async () => value,
});

const fakeDanceClass = {
    findById: () => selectable(state.classDoc),
};

const fakeStudent = {
    findById: () => selectable(state.studentDoc),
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
    if (request === 'mongoose') return fakeMongoose;
    return originalLoad.call(this, request, parent, isMain);
};

const { progressCreate } = require('../controllers/studentProgress-controller.js');
Module._load = originalLoad;

const baseBody = () => ({
    student: ids.student,
    danceClass: ids.danceClass,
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

const reset = () => {
    state.saves = [];
    state.classDoc = { _id: ids.danceClass, teacher: ids.teacher, school: ids.school };
    state.studentDoc = { _id: ids.student, danceClass: ids.danceClass, school: ids.school };
};

(async () => {
    reset();
    let response = await invoke({ user: { id: ids.teacher, role: 'Teacher' }, authorization: 'Bearer test-token' });
    assert.equal(response.statusCode, 200);
    assert.equal(state.saves.length, 1);
    assert.equal(state.saves[0].teacher, ids.teacher);
    assert.equal(state.saves[0].school, ids.school);
    assert(state.saves[0].lessonKey.startsWith(`legacy-progress-v1|${ids.danceClass}|`));
    assert.equal(state.saves[0].scoreEvidence.source, 'legacy_inferred');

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
    response = await invoke({ user: { _id: ids.spoofedSchool, role: 'Admin' } });
    assert.equal(response.statusCode, 200);
    assert.equal(state.saves.length, 1);
    assert.equal(state.saves[0].teacher, ids.otherTeacher);
    assert.equal(state.saves[0].school, ids.spoofedSchool);

    console.log('ProgressCreate ownership checks passed.');
})().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
