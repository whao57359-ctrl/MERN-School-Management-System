// Public H5 smoke seed. Defaults to dry-run and refuses non-smoke databases.
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

const APPLY_CONFIRM = 'seed-public-smoke-data';
const SMOKE_DB_EXAMPLE = 'dance-school-smoke';
const DISALLOWED_DB_PATTERNS = [
  /dance-school-system/i,
  /production/i,
  /prod/i,
  /staging/i,
];

const isApply = process.argv.includes('--apply');
const isDryRun = !isApply || process.argv.includes('--dry-run');

const maskMongoHost = (url) => {
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.hostname}/${parsed.pathname.replace(/^\//, '')}`;
  } catch (error) {
    return '(invalid Mongo URL)';
  }
};

const getMongoInfo = () => {
  const mongoUrl = process.env.MONGO_URL;
  if (!mongoUrl) {
    throw new Error(`MONGO_URL is required and must target local ${SMOKE_DB_EXAMPLE}.`);
  }

  const parsed = new URL(mongoUrl);
  const dbName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  const isLocalHost = ['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname);

  if (!isLocalHost) {
    throw new Error('Public smoke seed only allows local MongoDB hosts.');
  }

  if (!dbName || !/smoke/i.test(dbName)) {
    throw new Error('Public smoke seed only allows database names containing "smoke".');
  }

  if (DISALLOWED_DB_PATTERNS.some((pattern) => pattern.test(dbName))) {
    throw new Error('Public smoke seed refused a protected database name.');
  }

  return { mongoUrl, dbName };
};

const requireApplyEnv = () => {
  if (process.env.SMOKE_SEED_CONFIRM !== APPLY_CONFIRM) {
    throw new Error(`SMOKE_SEED_CONFIRM must be ${APPLY_CONFIRM} when using --apply.`);
  }

  if (!process.env.SMOKE_ADMIN_PASSWORD || !process.env.SMOKE_TEACHER_PASSWORD) {
    throw new Error('SMOKE_ADMIN_PASSWORD and SMOKE_TEACHER_PASSWORD are required when using --apply.');
  }
};

const objectIdFor = (label) => (
  new mongoose.Types.ObjectId(crypto.createHash('md5').update(label).digest('hex').slice(0, 24))
);

const smokeIds = {
  admin: objectIdFor('p1ops08f-admin'),
  teacher: objectIdFor('p1ops08f-teacher'),
  danceClass: objectIdFor('p1ops08f-dance-class'),
  category: objectIdFor('p1ops08f-category'),
  action: objectIdFor('p1ops08f-action'),
  students: [1, 2, 3, 4].map((index) => objectIdFor(`p1ops08f-student-${index}`)),
};

const weeklyScheduleSlots = [
  { dayOfWeek: '周一', startTime: '15:00', endTime: '16:30' },
  { dayOfWeek: '周三', startTime: '18:00', endTime: '19:30' },
  { dayOfWeek: '周六', startTime: '10:00', endTime: '11:30' },
];

const buildDocs = async () => {
  const adminPassword = isApply
    ? await bcrypt.hash(process.env.SMOKE_ADMIN_PASSWORD, 10)
    : '(dry-run-admin-password-hash)';
  const teacherPassword = isApply
    ? await bcrypt.hash(process.env.SMOKE_TEACHER_PASSWORD, 10)
    : '(dry-run-teacher-password-hash)';

  return {
    admin: {
      _id: smokeIds.admin,
      name: '测试校区管理员',
      email: 'admin@dance.test',
      password: adminPassword,
      role: 'Admin',
      schoolName: '念舞测试校区',
    },
    teacher: {
      _id: smokeIds.teacher,
      name: '测试老师',
      email: 'teacher@dance.test',
      password: teacherPassword,
      role: 'Teacher',
      school: smokeIds.admin,
    },
    danceClass: {
      _id: smokeIds.danceClass,
      danceClassName: '拉丁舞初级A班',
      danceStyle: '拉丁舞',
      level: '初级',
      scheduleDays: ['周一', '周三', '周六'],
      weeklyScheduleSlots,
      startTime: '',
      endTime: '',
      school: smokeIds.admin,
      teacher: smokeIds.teacher,
    },
    skillCategory: {
      _id: smokeIds.category,
      skillName: '动作',
      description: 'Public smoke virtual dance action category',
      school: smokeIds.admin,
      teacher: smokeIds.teacher,
    },
    danceAction: {
      _id: smokeIds.action,
      actionName: 'Smoke Basic Step',
      icon: 'S',
      description: 'Virtual action for public H5 smoke only',
      skillCategory: smokeIds.category,
      difficulty: 1,
      school: smokeIds.admin,
    },
    students: smokeIds.students.map((studentId, index) => ({
      _id: studentId,
      name: `测试学生${index + 1}`,
      danceClass: smokeIds.danceClass,
      gender: '',
      age: '',
      grade: '',
      project: '拉丁舞',
      status: 'active',
      school: smokeIds.admin,
      role: 'Student',
    })),
  };
};

const replaceById = (collection, doc) => (
  collection.replaceOne({ _id: doc._id }, doc, { upsert: true })
);

const seed = async () => {
  throw new Error('Legacy public-smoke seed is retired because it creates non-canonical test accounts. Use npm run test-accounts:dry-run, then npm run test-accounts:apply.');
  const { mongoUrl, dbName } = getMongoInfo();
  if (isApply) requireApplyEnv();

  const docs = await buildDocs();

  console.log(`Mode: ${isApply ? 'apply' : 'dry-run'}`);
  console.log(`Mongo target: ${maskMongoHost(mongoUrl)}`);
  console.log(`Database: ${dbName}`);
  console.log('Planned documents: admins=1, teachers=1, danceclasses=1, students=4, skillcategories=1, danceactions=1');

  if (isDryRun && !isApply) {
    console.log('Dry-run only. No database writes were made.');
    return;
  }

  await mongoose.connect(mongoUrl);
  const db = mongoose.connection.db;

  await replaceById(db.collection('admins'), docs.admin);
  await replaceById(db.collection('teachers'), docs.teacher);
  await replaceById(db.collection('danceclasses'), docs.danceClass);
  await replaceById(db.collection('skillcategories'), docs.skillCategory);
  await replaceById(db.collection('danceactions'), docs.danceAction);
  for (const student of docs.students) {
    await replaceById(db.collection('students'), student);
  }

  console.log('Smoke seed completed. Password values were not printed.');
  await mongoose.disconnect();
};

seed().catch(async (error) => {
  console.error(`seedPublicSmokeData failed: ${error.message}`);
  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error(`MongoDB disconnect failed: ${disconnectError.message}`);
  }
  process.exit(1);
});
