// Non-destructive local helper for adding classroom trial teacher accounts.
// Usage: cd backend && node scripts/seedTestTeachers.js
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

require('../models/adminSchema');
require('../models/danceClassSchema');
require('../models/sclassSchema');
require('../models/teacherSchema');

const Admin = mongoose.model('admin');
const DanceClass = mongoose.model('danceClass');
const Sclass = mongoose.model('sclass');
const Teacher = mongoose.model('teacher');

const TEST_TEACHERS = [
  { name: '课堂测试教师01', email: 'teacher01', password: 'Teacher123456' },
  { name: '课堂测试教师02', email: 'teacher02', password: 'Teacher123456' },
];

const getTeacherContext = async () => {
  const referenceTeacher = await Teacher.findOne({ school: { $exists: true }, teachSclass: { $exists: true } });
  if (referenceTeacher) {
    return {
      school: referenceTeacher.school,
      teachSclass: referenceTeacher.teachSclass,
      source: `existing teacher ${referenceTeacher.email}`,
    };
  }

  const admin = await Admin.findOne();
  const danceClass = await DanceClass.findOne();
  const legacyClass = await Sclass.findOne();
  const teachSclass = danceClass?._id || legacyClass?._id;

  if (!admin?._id || !teachSclass) {
    throw new Error('Cannot create test teachers: missing existing admin or class context.');
  }

  return {
    school: admin._id,
    teachSclass,
    source: danceClass ? 'first danceClass' : 'first legacy sclass',
  };
};

const upsertTestTeacher = async ({ name, email, password }, context) => {
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  return Teacher.findOneAndUpdate(
    { email },
    {
      name,
      email,
      password: hashedPassword,
      role: 'Teacher',
      school: context.school,
      teachSclass: context.teachSclass,
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).select('name email role school teachSclass');
};

const main = async () => {
  if (!process.env.MONGO_URL) {
    throw new Error('MONGO_URL is not set.');
  }

  await mongoose.connect(process.env.MONGO_URL);
  console.log('Connected to MongoDB');

  const context = await getTeacherContext();
  console.log(`Using teacher context from: ${context.source}`);

  for (const account of TEST_TEACHERS) {
    const teacher = await upsertTestTeacher(account, context);
    console.log(`Upserted ${teacher.email}: ${teacher._id}`);
  }

  const count = await Teacher.countDocuments({ email: { $in: TEST_TEACHERS.map((item) => item.email) } });
  console.log(`Test teacher records present: ${count}/${TEST_TEACHERS.length}`);

  await mongoose.disconnect();
  console.log('Disconnected from MongoDB');
};

main().catch(async (error) => {
  console.error('seedTestTeachers failed:', error.message);
  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error('MongoDB disconnect failed:', disconnectError.message);
  }
  process.exit(1);
});
