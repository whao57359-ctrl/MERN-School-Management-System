const assert = require('assert');
const {
  buildClassroomFactPayload,
  hasClassroomFact,
  buildVisibleInheritedFacts,
  buildVisibleInheritedFactSummary,
  buildPersonalFactPayload
} = require('../utils/classroom-fact-contract');

const classFacts = buildClassroomFactPayload({
  danceTypes: [' 恰恰 ', '恰恰'],
  actions: [{ id: 'action-a', name: ' 后退锁步 ', danceType: '恰恰', category: '基本步' }],
  trainingFocus: '重心转换',
  fitnessItems: ['核心', '核心'],
  classObservationText: '全班节奏稳定',
  classGroupCopy: '不能进入事实合同的草稿'
});

assert.equal(hasClassroomFact(classFacts), true);
assert.deepEqual(classFacts, {
  danceTypes: ['恰恰'],
  actions: [{ actionId: 'action-a', name: '后退锁步', danceType: '恰恰', category: '基本步' }],
  trainingFocus: '重心转换',
  musicSpeed: '',
  fitnessItems: ['核心'],
  classObservationText: '全班节奏稳定'
});
assert.equal(Object.prototype.hasOwnProperty.call(classFacts, 'classGroupCopy'), false);
assert.equal(hasClassroomFact(buildClassroomFactPayload({ classGroupCopy: '只有草稿' })), false);

const inherited = buildVisibleInheritedFacts({
  _id: 'class-record-a',
  danceClass: { _id: 'class-a' },
  teacher: { _id: 'teacher-a' },
  reportDate: '2026-07-25',
  lessonKey: 'native-v1|class-a|2026-07-25|10:00|11:00',
  scheduleText: '周六 10:00-11:00',
  ...classFacts,
  classGroupCopy: '不得显示为继承事实',
  classroomFactContract: { version: 'classroom-fact-v1', scope: 'CLASS' }
});
assert.equal(inherited.classGroupCopy, undefined);
assert.equal(inherited.classroomFactContract.scope, 'CLASS');
assert.equal(inherited.actions[0].name, '后退锁步');
assert.equal(buildVisibleInheritedFactSummary(inherited).includes('重心转换'), true);

const personalPayload = buildPersonalFactPayload({
  student: 'student-a',
  danceClass: 'class-a',
  classLessonRecordId: 'class-record-a',
  attendance: { status: 'present' },
  actionAssessments: [{ actionKey: 'action-a', status: 'learning' }],
  teacherObservationText: '该学生转重心更稳定',
  inheritedLessonContent: inherited,
  danceTypes: ['恰恰'],
  classObservationText: '班级字段不能提交到个人评价',
  classroomFactContract: { scope: 'CLASS' }
});
assert.deepEqual(personalPayload, {
  student: 'student-a',
  danceClass: 'class-a',
  classLessonRecordId: 'class-record-a',
  attendance: { status: 'present' },
  actionAssessments: [{ actionKey: 'action-a', status: 'learning' }],
  teacherObservationText: '该学生转重心更稳定'
});

console.log('Native synthetic classroom fact contract checks passed.');
