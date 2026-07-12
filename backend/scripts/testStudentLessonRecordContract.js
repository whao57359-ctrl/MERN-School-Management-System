const assert = require('assert');
const Module = require('module');

const ids = {
    teacher: '64a000000000000000000001',
    otherTeacher: '64a000000000000000000002',
    school: '64a000000000000000000003',
    otherSchool: '64a000000000000000000004',
    danceClass: '64a000000000000000000005',
    otherClass: '64a000000000000000000006',
    student: '64a000000000000000000007',
    classRecord: '64a000000000000000000008',
    action: '64a000000000000000000009',
};

const state = { classDoc: null, studentDoc: null, classRecord: null, saves: [] };

class FakeStudentProgress {
    constructor(payload) { this.payload = payload; }
    async save() { state.saves.push(this.payload); return this.payload; }
}

const selectable = (value) => ({ select: async () => value });
const selectLeanable = (value) => ({ select() { return { lean: async () => value }; } });
const fakeDanceClass = { findById: () => selectable(state.classDoc) };
const fakeStudent = { findById: () => selectable(state.studentDoc) };
const fakeClassSessionReport = { findById: () => selectLeanable(state.classRecord) };
const fakeMongoose = { Types: { ObjectId: { isValid: (value) => /^[a-f\d]{24}$/i.test(String(value || '')) } } };

const originalLoad = Module._load;
Module._load = function mockLoad(request, parent, isMain) {
    if (request.endsWith('/studentProgressSchema.js')) return FakeStudentProgress;
    if (request.endsWith('/danceClassSchema.js')) return fakeDanceClass;
    if (request.endsWith('/studentSchema.js')) return fakeStudent;
    if (request.endsWith('/classSessionReportSchema.js')) return fakeClassSessionReport;
    if (request === 'mongoose') return fakeMongoose;
    return originalLoad.call(this, request, parent, isMain);
};

const { normalizeProgressRecord, progressCreate } = require('../controllers/studentProgress-controller.js');

const baseBody = () => ({
    student: ids.student,
    danceClass: ids.danceClass,
    teacher: ids.otherTeacher,
    adminID: ids.otherSchool,
    classLessonRecordId: ids.classRecord,
    inheritedLessonContent: { source: 'forged', trainingFocus: 'forged' },
    attendance: { status: 'present' },
    scores: { physical: 60 },
    ratingSuggestions: { physical: 88, technique: 76, rationale: 'suggestion' },
    parentWechatCopy: 'personal parent copy',
    growthFeedback: { parentMessage: 'old forged copy' },
    saveStatus: 'confirmed',
});

const reset = () => {
    state.saves = [];
    state.classDoc = { _id: ids.danceClass, teacher: ids.teacher, school: ids.school };
    state.studentDoc = { _id: ids.student, danceClass: ids.danceClass, school: ids.school };
    state.classRecord = {
        _id: ids.classRecord,
        danceClass: ids.danceClass,
        teacher: ids.teacher,
        school: ids.school,
        reportDate: '2026-07-12',
        danceTypes: ['latin'],
        actions: [{ actionId: ids.action, name: 'class action', danceType: 'latin' }],
        trainingFocus: 'class focus',
        musicSpeed: 'slow',
        fitnessItems: ['core'],
        classObservationText: 'class observation',
    };
};

const invoke = async (body = baseBody()) => {
    const response = { statusCode: 200, body: undefined };
    const res = {
        status(code) { response.statusCode = code; return this; },
        send(value) { response.body = value; return this; },
        json(value) { response.body = value; return this; },
    };
    await progressCreate({ body, user: { id: ids.teacher, role: 'Teacher' }, headers: { authorization: 'Bearer test-token' } }, res);
    return response;
};

(async () => {
    reset();
    let response = await invoke();
    assert.equal(response.statusCode, 200);
    assert.equal(state.saves.length, 1);
    const saved = state.saves[0];
    assert.equal(saved.teacher, ids.teacher);
    assert.equal(saved.school, ids.school);
    assert.equal(saved.classLessonRecordId, ids.classRecord);
    assert.equal(saved.inheritedLessonContent.source, 'classLessonRecord');
    assert.equal(saved.inheritedLessonContent.trainingFocus, 'class focus');
    assert.equal(saved.inheritedLessonContent.actions[0].name, 'class action');
    assert.notEqual(saved.inheritedLessonContent.trainingFocus, 'forged');
    assert.equal(saved.scores.physical, 60);
    assert.equal(saved.ratingSuggestions.physical, 88);
    assert.equal(saved.ratingSuggestions.flexibility, null);
    assert.equal(saved.parentWechatCopy, 'personal parent copy');
    assert.equal(saved.growthFeedback.parentMessage, 'personal parent copy');
    assert.equal(saved.saveStatus, 'confirmed');

    reset();
    state.classRecord.danceClass = ids.otherClass;
    response = await invoke();
    assert.equal(response.statusCode, 403);

    reset();
    state.classRecord.teacher = ids.otherTeacher;
    response = await invoke();
    assert.equal(response.statusCode, 403);

    reset();
    state.classRecord.school = ids.otherSchool;
    response = await invoke();
    assert.equal(response.statusCode, 403);

    reset();
    state.classRecord = null;
    response = await invoke();
    assert.equal(response.statusCode, 404);

    reset();
    response = await invoke({ ...baseBody(), classLessonRecordId: 'bad-id' });
    assert.equal(response.statusCode, 400);

    reset();
    response = await invoke({ ...baseBody(), classLessonRecordId: '', inheritedLessonContent: { trainingFocus: 'forged' } });
    assert.equal(response.statusCode, 200);
    assert.equal(state.saves[0].classLessonRecordId, null);
    assert.equal(state.saves[0].inheritedLessonContent.source, 'legacy');
    assert.notEqual(state.saves[0].inheritedLessonContent.trainingFocus, 'forged');

    const legacy = normalizeProgressRecord({
        _id: ids.student,
        student: { _id: ids.student, name: 'Legacy Student' },
        scores: { physical: 70 },
        actions: [{ danceAction: { _id: ids.action, actionName: 'legacy action' } }],
        growthFeedback: { trainingContent: 'legacy focus', parentMessage: 'legacy parent copy' },
        internalAdviceCard: { status: 'draft', currentBlocker: 'legacy blocker' },
    });
    assert.equal(legacy.inheritedLessonContent.source, 'legacy');
    assert.equal(legacy.inheritedLessonContent.trainingFocus, 'legacy focus');
    assert.equal(legacy.parentWechatCopy, 'legacy parent copy');
    assert.equal(legacy.growthFeedback.parentMessage, 'legacy parent copy');
    assert.equal(legacy.saveStatus, 'saved');
    assert.equal(legacy.internalAdviceCard.status, 'draft');
    assert.equal(legacy.ratingSuggestions.physical, null);

    Module._load = originalLoad;
    console.log('StudentLessonRecord contract checks passed.');
})().catch((error) => {
    Module._load = originalLoad;
    console.error(error);
    process.exitCode = 1;
});
