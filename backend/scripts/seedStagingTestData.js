// Non-destructive staging helper for virtual classroom smoke data.
// Usage: NODE_ENV=staging STAGING_SEED_CONFIRM=seed-staging-test-data node scripts/seedStagingTestData.js
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

require('../models/adminSchema');
require('../models/teacherSchema');
require('../models/danceClassSchema');
require('../models/studentSchema');
require('../models/skillCategorySchema');
require('../models/danceActionSchema');
require('../models/studentProgressSchema');

const Admin = mongoose.model('admin');
const Teacher = mongoose.model('teacher');
const DanceClass = mongoose.model('danceClass');
const Student = mongoose.model('student');
const SkillCategory = mongoose.model('skillCategory');
const DanceAction = mongoose.model('danceAction');
const StudentProgress = mongoose.model('studentProgress');

const CONFIRM_VALUE = 'seed-staging-test-data';

const isLocalMongoUrl = (mongoUrl) => (
  /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(mongoUrl || '')
);

const requiredEnv = (name) => {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`${name} is required for staging seed.`);
  }
  return value.trim();
};

const assertStagingSeedAllowed = () => {
  const mongoUrl = requiredEnv('MONGO_URL');
  requiredEnv('STAGING_ADMIN_PASSWORD');
  requiredEnv('STAGING_TEACHER_PASSWORD');

  if (process.env.NODE_ENV !== 'staging') {
    throw new Error('NODE_ENV must be staging.');
  }

  if (process.env.STAGING_SEED_CONFIRM !== CONFIRM_VALUE) {
    throw new Error(`STAGING_SEED_CONFIRM must be ${CONFIRM_VALUE}.`);
  }

  if (isLocalMongoUrl(mongoUrl)) {
    throw new Error('seedStagingTestData refuses local MongoDB URLs.');
  }

  if (!/^mongodb(\+srv)?:\/\//.test(mongoUrl)) {
    throw new Error('MONGO_URL must be a MongoDB connection string.');
  }
};

const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

const upsertAdmin = async () => {
  const email = process.env.STAGING_ADMIN_EMAIL || 'staging-admin@example.invalid';
  const schoolName = process.env.STAGING_SCHOOL_NAME || '公网测试拉丁舞校区';

  return Admin.findOneAndUpdate(
    { email },
    {
      name: '公网测试管理员',
      email,
      password: requiredEnv('STAGING_ADMIN_PASSWORD'),
      role: 'Admin',
      schoolName,
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
};

const upsertTeacher = async ({ name, email }, schoolId, passwordHash) => (
  Teacher.findOneAndUpdate(
    { email },
    {
      name,
      email,
      password: passwordHash,
      role: 'Teacher',
      school: schoolId,
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )
);

const upsertDanceClass = async ({ danceClassName, teacher, weeklyScheduleSlots }, schoolId) => (
  DanceClass.findOneAndUpdate(
    { danceClassName, school: schoolId },
    {
      danceClassName,
      danceStyle: '拉丁舞',
      level: '初级',
      school: schoolId,
      teacher: teacher._id,
      weeklyScheduleSlots,
      scheduleDays: [],
      startTime: '',
      endTime: '',
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )
);

const upsertStudent = async ({ name, gender, age, grade, guardianName, danceClass }, schoolId) => (
  Student.findOneAndUpdate(
    { name, danceClass: danceClass._id, school: schoolId },
    {
      name,
      gender,
      age,
      grade,
      guardianName,
      project: '拉丁舞',
      status: 'active',
      danceClass: danceClass._id,
      school: schoolId,
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )
);

const upsertSkillCategory = async (skillName, description, schoolId) => (
  SkillCategory.findOneAndUpdate(
    { skillName, school: schoolId },
    { skillName, description, school: schoolId },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )
);

const upsertDanceAction = async ({ actionName, description, skillCategory, difficulty }, schoolId) => (
  DanceAction.findOneAndUpdate(
    { actionName, skillCategory: skillCategory._id, school: schoolId },
    {
      actionName,
      description,
      difficulty,
      skillCategory: skillCategory._id,
      school: schoolId,
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )
);

const upsertProgress = async ({ student, danceClass, teacher, action, teacherComment }, schoolId) => (
  StudentProgress.findOneAndUpdate(
    { student: student._id, danceClass: danceClass._id, teacher: teacher._id, teacherComment },
    {
      student: student._id,
      danceClass: danceClass._id,
      teacher: teacher._id,
      studentName: student.name,
      className: danceClass.danceClassName,
      date: new Date(),
      courseTime: new Date(),
      attendance: { status: 'present' },
      scores: {
        physical: 76,
        flexibility: 72,
        coordination: 78,
        technique: 74,
        performance: 80,
      },
      actions: [{ danceAction: action._id, status: 'learning', note: '公网 staging 测试记录' }],
      teacherComment,
      growthFeedback: {
        trainingContent: '本节课复习拉丁舞基本步和节奏踩点。',
        completion: '能跟随老师完成主要练习。',
        observedChange: '课堂专注度和节奏稳定性有提升。',
        nextGoal: '下节课继续加强手脚配合。',
        parentSupport: '请家长在家帮助孩子复习 5 分钟基本步。',
        parentMessage: '今天课堂状态稳定，适合用于公网 H5 主链测试。',
      },
      school: schoolId,
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )
);

const main = async () => {
  throw new Error('Legacy staging test seed is retired because it creates non-canonical test accounts. Use npm run test-accounts:dry-run, then npm run test-accounts:apply.');
  assertStagingSeedAllowed();

  await mongoose.connect(process.env.MONGO_URL);
  console.log('Connected to staging MongoDB');

  const admin = await upsertAdmin();
  const teacherPasswordHash = await hashPassword(requiredEnv('STAGING_TEACHER_PASSWORD'));
  const teacher01 = await upsertTeacher(
    { name: '公网测试教师01', email: process.env.STAGING_TEACHER_EMAIL_1 || 'staging-teacher01@example.invalid' },
    admin._id,
    teacherPasswordHash
  );
  const teacher02 = await upsertTeacher(
    { name: '公网测试教师02', email: process.env.STAGING_TEACHER_EMAIL_2 || 'staging-teacher02@example.invalid' },
    admin._id,
    teacherPasswordHash
  );

  const classA = await upsertDanceClass({
    danceClassName: '公网测试拉丁舞初级A班',
    teacher: teacher01,
    weeklyScheduleSlots: [
      { dayOfWeek: '周二', startTime: '18:30', endTime: '19:30' },
      { dayOfWeek: '周六', startTime: '10:00', endTime: '11:00' },
    ],
  }, admin._id);
  const classB = await upsertDanceClass({
    danceClassName: '公网测试拉丁舞初级B班',
    teacher: teacher02,
    weeklyScheduleSlots: [
      { dayOfWeek: '周三', startTime: '18:30', endTime: '19:30' },
      { dayOfWeek: '周日', startTime: '10:00', endTime: '11:00' },
    ],
  }, admin._id);

  const students = await Promise.all([
    upsertStudent({ name: '测试学员小安', gender: '女', age: '7', grade: '一年级', guardianName: '测试家长A', danceClass: classA }, admin._id),
    upsertStudent({ name: '测试学员小北', gender: '男', age: '8', grade: '二年级', guardianName: '测试家长B', danceClass: classA }, admin._id),
    upsertStudent({ name: '测试学员小晨', gender: '女', age: '7', grade: '一年级', guardianName: '测试家长C', danceClass: classB }, admin._id),
    upsertStudent({ name: '测试学员小冬', gender: '男', age: '9', grade: '三年级', guardianName: '测试家长D', danceClass: classB }, admin._id),
  ]);

  const actionCategory = await upsertSkillCategory('动作', '公网 staging 拉丁舞动作测试分类', admin._id);
  const danceAction = await upsertDanceAction({
    actionName: '公网测试基本步',
    description: '用于公网 H5 staging 主链测试的虚拟动作',
    skillCategory: actionCategory,
    difficulty: 2,
  }, admin._id);

  await upsertProgress({
    student: students[0],
    danceClass: classA,
    teacher: teacher01,
    action: danceAction,
    teacherComment: '[STAGING] 公网测试课堂记录',
  }, admin._id);

  console.log('Staging test data is ready.');
  console.log(`Admin account: ${admin.email}`);
  console.log(`Teacher accounts: ${teacher01.email}, ${teacher02.email}`);
  console.log(`Dance classes: ${classA.danceClassName}, ${classB.danceClassName}`);
  console.log(`Virtual students: ${students.map((student) => student.name).join(', ')}`);

  await mongoose.disconnect();
};

main().catch(async (error) => {
  console.error('seedStagingTestData failed:', error.message);
  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error('MongoDB disconnect failed:', disconnectError.message);
  }
  process.exit(1);
});
