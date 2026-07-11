// 本地种子数据脚本 — 仅供本地开发使用
// 用法: cd backend && node scripts/seed.js
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

if (!process.env.MONGO_URL || (!process.env.MONGO_URL.includes('127.0.0.1') && !process.env.MONGO_URL.includes('localhost'))) {
  console.error('Seed script is restricted to local MongoDB only.');
  console.error('Current MONGO_URL:', process.env.MONGO_URL || '(not set)');
  process.exit(1);
}

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

require('../models/adminSchema');
require('../models/studentSchema');
require('../models/teacherSchema');
require('../models/sclassSchema');
require('../models/subjectSchema');
require('../models/noticeSchema');
require('../models/complainSchema');
require('../models/danceClassSchema');
require('../models/skillCategorySchema');
require('../models/danceActionSchema');
require('../models/parentSchema');
require('../models/studentProgressSchema');

const Admin = mongoose.model('admin');
const Student = mongoose.model('student');
const Teacher = mongoose.model('teacher');
const Sclass = mongoose.model('sclass');
const DanceClass = mongoose.model('danceClass');
const SkillCategory = mongoose.model('skillCategory');
const DanceAction = mongoose.model('danceAction');
const Parent = mongoose.model('parent');
const StudentProgress = mongoose.model('studentProgress');

async function seed() {
  throw new Error('Legacy full-reset seed is retired because it creates non-canonical test accounts. Use npm run test-accounts:dry-run, then npm run test-accounts:apply.');
  await mongoose.connect(process.env.MONGO_URL);
  console.log('Connected to MongoDB');

  // 清理全部数据
  await Promise.all([
    StudentProgress.deleteMany({}),
    Parent.deleteMany({}),
    DanceAction.deleteMany({}),
    SkillCategory.deleteMany({}),
    DanceClass.deleteMany({}),
    Student.deleteMany({}),
    Teacher.deleteMany({}),
    Sclass.deleteMany({}),
    Admin.deleteMany({}),
  ]);
  console.log('Cleared all existing data');

  // 1. 管理员
  const admin = await Admin.create({
    name: '舞蹈学校管理员',
    email: 'admin@dance.com',
    password: '123456',
    schoolName: '星舞舞蹈培训中心',
  });
  console.log('Created Admin:', admin._id);

  // 2. 舞蹈班级
  const dc = await DanceClass.create({
    danceClassName: '拉丁舞初级A班',
    danceStyle: '拉丁舞',
    level: '初级',
    school: admin._id,
  });
  const legacyClass = await Sclass.create({
    sclassName: '少儿拉丁基础班',
    school: admin._id,
  });
  console.log('Created DanceClass + legacy Sclass');

  // 3. 技能类别
  const sc1 = await SkillCategory.create({ skillName: '体能', description: '核心力量、耐力、柔韧性', school: admin._id });
  const sc2 = await SkillCategory.create({ skillName: '协调', description: '节奏感、身体协调、步伐配合', school: admin._id });
  const sc3 = await SkillCategory.create({ skillName: '动作', description: '基本步、旋转、套路组合', school: admin._id });
  console.log('Created 3 SkillCategories');

  // 4. 动作目录
  const a1 = await DanceAction.create({ actionName: '基本步', icon: '👣', description: '拉丁舞基础步伐', skillCategory: sc3._id, difficulty: 1, school: admin._id });
  const a2 = await DanceAction.create({ actionName: '原地旋转', icon: '🔄', description: '单脚原地旋转一圈', skillCategory: sc3._id, difficulty: 3, school: admin._id });
  const a3 = await DanceAction.create({ actionName: '仰卧起坐', icon: '🏋️', description: '核心力量训练', skillCategory: sc1._id, difficulty: 2, school: admin._id });
  const a4 = await DanceAction.create({ actionName: '节奏踩点', icon: '🎵', description: '跟随音乐节拍做基础步', skillCategory: sc2._id, difficulty: 2, school: admin._id });
  const a5 = await DanceAction.create({ actionName: '恰恰前进锁步', icon: '💃', description: '恰恰基本套路', skillCategory: sc3._id, difficulty: 3, school: admin._id });
  console.log('Created 5 DanceActions');

  // 5. 教师
  const salt = await bcrypt.genSalt(10);
  const hashedPass = await bcrypt.hash('123456', salt);
  const createOrUpdateTeacher = async ({ name, email, password }) => {
    const teacherPassword = await bcrypt.hash(password, salt);
    return Teacher.findOneAndUpdate(
      { email },
      { name, email, password: teacherPassword, role: 'Teacher', school: admin._id, teachSclass: dc._id },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  };
  const teacher = await createOrUpdateTeacher({ name: '陈老师', email: 'teacher@dance.com', password: '123456' });
  const teacher01 = await createOrUpdateTeacher({ name: '课堂测试教师01', email: 'teacher01', password: 'Teacher123456' });
  const teacher02 = await createOrUpdateTeacher({ name: '课堂测试教师02', email: 'teacher02', password: 'Teacher123456' });
  console.log('Created/updated Teachers:', teacher._id, teacher01._id, teacher02._id);

  // 6. 学员
  const s1 = await Student.create({ name: '小明', rollNum: 1, password: hashedPass, sclassName: legacyClass._id, danceClass: dc._id, school: admin._id });
  const s2 = await Student.create({ name: '小红', rollNum: 2, password: hashedPass, sclassName: legacyClass._id, danceClass: dc._id, school: admin._id });
  console.log('Created 2 Students');

  // 7. 家长
  const parent = await Parent.create({
    name: '小明妈妈', phone: '13800138000', password: hashedPass,
    children: [{ student: s1._id, relationship: 'mother' }, { student: s2._id, relationship: 'mother' }],
    school: admin._id,
  });
  console.log('Created Parent:', parent._id);

  // 8. 训练记录
  const weeksAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n * 7); return d; };
  await StudentProgress.create({ student: s1._id, danceClass: dc._id, teacher: teacher._id, date: weeksAgo(2), attendance: { status: 'present' }, scores: { physical: 60, flexibility: 50, coordination: 55, technique: 45, performance: 50 }, actions: [{ danceAction: a1._id, status: 'learning' }, { danceAction: a3._id, status: 'learning' }], teacherComment: '基础体能需要加强。', school: admin._id });
  await StudentProgress.create({ student: s1._id, danceClass: dc._id, teacher: teacher._id, date: weeksAgo(1), attendance: { status: 'present' }, scores: { physical: 68, flexibility: 55, coordination: 62, technique: 50, performance: 52 }, actions: [{ danceAction: a1._id, status: 'achieved' }, { danceAction: a3._id, status: 'learning' }, { danceAction: a4._id, status: 'learning' }], teacherComment: '基本步有明显进步！', school: admin._id });
  await StudentProgress.create({ student: s1._id, danceClass: dc._id, teacher: teacher._id, date: new Date(), attendance: { status: 'present' }, scores: { physical: 75, flexibility: 62, coordination: 70, technique: 58, performance: 60 }, actions: [{ danceAction: a1._id, status: 'achieved' }, { danceAction: a3._id, status: 'achieved' }, { danceAction: a4._id, status: 'learning' }], teacherComment: '这周进步很大！', school: admin._id });
  await StudentProgress.create({ student: s2._id, danceClass: dc._id, teacher: teacher._id, date: new Date(), attendance: { status: 'late' }, scores: { physical: 80, flexibility: 85, coordination: 78, technique: 72, performance: 75 }, actions: [{ danceAction: a1._id, status: 'achieved' }, { danceAction: a4._id, status: 'achieved' }], teacherComment: '小红基础很好，迟到要注意哦。', school: admin._id });
  console.log('Created 4 StudentProgress records');

  console.log('\nSeed completed successfully.');
  console.log('Admin login: admin@dance.com / 123456');
  console.log('Teacher login: teacher@dance.com / 123456');
  console.log('Teacher test login 1: teacher01 / Teacher123456');
  console.log('Teacher test login 2: teacher02 / Teacher123456');
  console.log('Parent login: 13800138000 / 123456');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
