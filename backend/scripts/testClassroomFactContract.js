const assert = require('assert');
const {
    CLASSROOM_FACT_CONTRACT_VERSION,
    CLASSROOM_FACT_SCOPES,
    buildClassFactInput,
    assertPersonalFactInput,
    buildPersonalFactContract,
    buildVisibleInheritedLessonContent,
    normalizeStoredClassroomFactContract,
    normalizePersonalFactContract,
} = require('../services/classroomFactContractService.js');

const ids = {
    classRecord: '64a000000000000000000001',
    action: '64a000000000000000000002',
    topLesson: '64a000000000000000000011',
    mismatchedLesson: '64a000000000000000000012',
};

const fixedTime = new Date('2026-07-25T12:00:00.000Z');
const classFact = buildClassFactInput({
    danceTypes: [' 恰恰 ', '恰恰'],
    actions: [{ actionId: ids.action, name: ' 后退锁步 ', danceType: '恰恰', category: '基本步' }],
    trainingFocus: '重心转换',
    classGroupCopy: '这只是页面内班级群草稿',
}, {
    isObjectIdValid: (value) => value === ids.action,
    confirmedAt: fixedTime,
});

assert.deepEqual(classFact.facts, {
    danceTypes: ['恰恰'],
    actions: [{ actionId: ids.action, name: '后退锁步', danceType: '恰恰', category: '基本步' }],
    trainingFocus: '重心转换',
    musicSpeed: '',
    fitnessItems: [],
    classObservationText: '',
});
assert.equal(Object.prototype.hasOwnProperty.call(classFact.facts, 'classGroupCopy'), false);
assert.deepEqual(classFact.classroomFactContract, {
    version: CLASSROOM_FACT_CONTRACT_VERSION,
    scope: CLASSROOM_FACT_SCOPES.CLASS,
    source: 'teacher_confirmed',
    confirmedAt: fixedTime,
    sourceClassLessonRecordId: null,
    inheritedClassFactVersion: '',
});

assert.throws(() => buildClassFactInput({ classGroupCopy: '只有草稿' }), {
    code: 'CLASSROOM_FACT_REQUIRED',
});

assert.throws(() => assertPersonalFactInput({
    inheritedLessonContent: { source: 'client-spoofed' },
}), { code: 'PERSONAL_FACT_SCOPE_CONFLICT' });
assert.throws(() => assertPersonalFactInput({
    classObservationText: '班级观察不能作为个人输入',
}), { code: 'PERSONAL_FACT_SCOPE_CONFLICT' });
assert.doesNotThrow(() => assertPersonalFactInput({
    teacherObservationText: '学生个人观察',
    actionAssessments: [{ actionKey: 'synthetic-action', status: 'learning' }],
}));

const inherited = buildVisibleInheritedLessonContent({
    _id: ids.classRecord,
    reportDate: '2026-07-25',
    danceTypes: ['恰恰'],
    actions: [{ actionId: ids.action, name: '后退锁步', danceType: '恰恰', category: '基本步' }],
    trainingFocus: '重心转换',
    classroomFactContract: classFact.classroomFactContract,
});
assert.equal(inherited.source, 'classLessonRecord');
assert.equal(inherited.classLessonRecordId, ids.classRecord);
assert.equal(inherited.actions[0].actionId, ids.action);
assert.deepEqual(inherited.sourceClassroomFactContract, classFact.classroomFactContract);

const personalContract = buildPersonalFactContract({
    classLessonRecordId: ids.classRecord,
    classroomFactContract: classFact.classroomFactContract,
    confirmedAt: fixedTime,
});
assert.deepEqual(personalContract, {
    version: CLASSROOM_FACT_CONTRACT_VERSION,
    scope: CLASSROOM_FACT_SCOPES.PERSONAL,
    source: 'teacher_confirmed',
    confirmedAt: fixedTime,
    sourceClassLessonRecordId: ids.classRecord,
    inheritedClassFactVersion: CLASSROOM_FACT_CONTRACT_VERSION,
});

assert.deepEqual(normalizeStoredClassroomFactContract({}, {
    scope: CLASSROOM_FACT_SCOPES.CLASS,
}), {
    version: 'legacy-v0',
    scope: CLASSROOM_FACT_SCOPES.CLASS,
    source: 'legacy_unversioned',
    confirmedAt: null,
    sourceClassLessonRecordId: null,
    inheritedClassFactVersion: '',
});

assert.throws(() => buildVisibleInheritedLessonContent({
    _id: ids.classRecord,
    classroomFactContract: {
        version: CLASSROOM_FACT_CONTRACT_VERSION,
        scope: CLASSROOM_FACT_SCOPES.CLASS,
        source: 'legacy_unversioned',
        confirmedAt: fixedTime,
    },
}), { code: 'CLASSROOM_FACT_PROVENANCE_INVALID' });
assert.throws(() => buildVisibleInheritedLessonContent({
    _id: ids.classRecord,
    classroomFactContract: {
        version: CLASSROOM_FACT_CONTRACT_VERSION,
        scope: CLASSROOM_FACT_SCOPES.CLASS,
        source: 'teacher_confirmed',
        confirmedAt: null,
    },
}), { code: 'CLASSROOM_FACT_PROVENANCE_INVALID' });
assert.throws(() => buildPersonalFactContract({
    classLessonRecordId: ids.classRecord,
    classroomFactContract: {
        version: CLASSROOM_FACT_CONTRACT_VERSION,
        scope: CLASSROOM_FACT_SCOPES.PERSONAL,
        source: 'teacher_confirmed',
        confirmedAt: fixedTime,
    },
    confirmedAt: fixedTime,
}), { code: 'CLASSROOM_FACT_PROVENANCE_INVALID' });

const boundInheritedLessonContent = {
    classLessonRecordId: ids.topLesson,
    sourceClassroomFactContract: classFact.classroomFactContract,
};
const boundPersonalContract = {
    version: CLASSROOM_FACT_CONTRACT_VERSION,
    scope: CLASSROOM_FACT_SCOPES.PERSONAL,
    source: 'teacher_confirmed',
    confirmedAt: fixedTime,
    sourceClassLessonRecordId: ids.topLesson,
    inheritedClassFactVersion: CLASSROOM_FACT_CONTRACT_VERSION,
};
assert.doesNotThrow(() => normalizePersonalFactContract({
    classroomFactContract: boundPersonalContract,
    classLessonRecordId: ids.topLesson,
    inheritedLessonContent: boundInheritedLessonContent,
}));
assert.throws(() => normalizePersonalFactContract({
    classroomFactContract: { ...boundPersonalContract, sourceClassLessonRecordId: ids.mismatchedLesson },
    classLessonRecordId: ids.topLesson,
    inheritedLessonContent: boundInheritedLessonContent,
}), { code: 'CLASSROOM_FACT_PROVENANCE_INVALID' });
assert.throws(() => normalizePersonalFactContract({
    classroomFactContract: boundPersonalContract,
    classLessonRecordId: ids.topLesson,
    inheritedLessonContent: { ...boundInheritedLessonContent, classLessonRecordId: ids.mismatchedLesson },
}), { code: 'CLASSROOM_FACT_PROVENANCE_INVALID' });
assert.throws(() => normalizePersonalFactContract({
    classroomFactContract: { ...boundPersonalContract, inheritedClassFactVersion: '' },
    classLessonRecordId: ids.topLesson,
    inheritedLessonContent: boundInheritedLessonContent,
}), { code: 'CLASSROOM_FACT_PROVENANCE_INVALID' });
assert.throws(() => normalizePersonalFactContract({
    classroomFactContract: { ...boundPersonalContract, inheritedClassFactVersion: 'legacy-v0' },
    classLessonRecordId: ids.topLesson,
    inheritedLessonContent: boundInheritedLessonContent,
}), { code: 'CLASSROOM_FACT_PROVENANCE_INVALID' });

const runSchemaBindingChecks = async () => {
    if (!process.env.NODE_PATH) return;
    const StudentProgress = require('../models/studentProgressSchema.js');
    const validPayload = {
        student: ids.classRecord,
        danceClass: ids.classRecord,
        teacher: ids.classRecord,
        school: ids.classRecord,
        date: fixedTime,
        attendance: { status: 'present' },
        scoreEvidence: {
            version: 'v1',
            source: 'teacher_explicit',
            presence: {},
        },
        classLessonRecordId: ids.topLesson,
        inheritedLessonContent: boundInheritedLessonContent,
        classroomFactContract: boundPersonalContract,
    };
    await new StudentProgress(validPayload).validate();
    for (const classroomFactContract of [
        { ...boundPersonalContract, sourceClassLessonRecordId: ids.mismatchedLesson },
        { ...boundPersonalContract, inheritedClassFactVersion: '' },
        { ...boundPersonalContract, inheritedClassFactVersion: 'legacy-v0' },
    ]) {
        await assert.rejects(
            new StudentProgress({ ...validPayload, classroomFactContract }).validate(),
            (error) => Boolean(error?.errors?.classroomFactContract)
        );
    }
    await assert.rejects(
        new StudentProgress({
            ...validPayload,
            inheritedLessonContent: {
                ...boundInheritedLessonContent,
                classLessonRecordId: ids.mismatchedLesson,
            },
        }).validate(),
        (error) => Boolean(error?.errors?.classroomFactContract)
    );
};

runSchemaBindingChecks().then(() => {
    console.log('Synthetic classroom fact contract checks passed.');
}).catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
