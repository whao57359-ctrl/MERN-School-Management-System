// P0-DEP-02 staging-only demo seed.
// Usage:
// NODE_ENV=staging \
// MONGO_URL=mongodb://127.0.0.1:27017/dance-school-staging \
// STAGING_DEMO_SEED_CONFIRM=seed-staging-demo-data \
// node scripts/seedStagingDemoData.js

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

const CONFIRM_VALUE = 'seed-staging-demo-data';
const STAGING_DB_NAME = 'dance-school-staging';
const FORBIDDEN_DB_NAMES = ['dance-school-system', 'production', 'prod'];
const DEMO_PASSWORD = process.env.STAGING_DEMO_PASSWORD || 'Staging-Demo-2026!';

const requiredEnv = (name) => {
    const value = process.env[name];
    if (!value || !value.trim()) {
        throw new Error(`${name} is required.`);
    }
    return value.trim();
};

const assertSeedAllowed = () => {
    const mongoUrl = requiredEnv('MONGO_URL');

    if (process.env.NODE_ENV !== 'staging') {
        throw new Error('NODE_ENV must be staging.');
    }

    if (process.env.STAGING_DEMO_SEED_CONFIRM !== CONFIRM_VALUE) {
        throw new Error(`STAGING_DEMO_SEED_CONFIRM must be ${CONFIRM_VALUE}.`);
    }

    if (!mongoUrl.includes(STAGING_DB_NAME)) {
        throw new Error(`MONGO_URL must target ${STAGING_DB_NAME}.`);
    }

    const lowerUrl = mongoUrl.toLowerCase();
    const forbiddenName = FORBIDDEN_DB_NAMES.find((name) => lowerUrl.includes(name));
    if (forbiddenName) {
        throw new Error(`Refusing to seed forbidden database target: ${forbiddenName}.`);
    }

    if (!/^mongodb(\+srv)?:\/\//.test(mongoUrl)) {
        throw new Error('MONGO_URL must be a MongoDB connection string.');
    }
};

const hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
};

const upsertAdmin = () => (
    Admin.findOneAndUpdate(
        { email: 'staging-admin@example.invalid' },
        {
            name: 'Staging Demo Admin',
            email: 'staging-admin@example.invalid',
            password: DEMO_PASSWORD,
            role: 'Admin',
            schoolName: 'Staging Demo Latin Campus',
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
);

const upsertTeacher = async (schoolId) => (
    Teacher.findOneAndUpdate(
        { email: 'staging-teacher@example.invalid' },
        {
            name: 'Staging Demo Teacher',
            email: 'staging-teacher@example.invalid',
            password: await hashPassword(DEMO_PASSWORD),
            role: 'Teacher',
            displayColor: '#2F80ED',
            school: schoolId,
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
);

const upsertDanceClass = (schoolId, teacherId) => (
    DanceClass.findOneAndUpdate(
        { danceClassName: 'Staging Demo Latin Class', school: schoolId },
        {
            danceClassName: 'Staging Demo Latin Class',
            danceStyle: '拉丁舞',
            level: '初级',
            school: schoolId,
            teacher: teacherId,
            weeklyScheduleSlots: [
                { dayOfWeek: '周二', startTime: '18:30', endTime: '19:30' },
                { dayOfWeek: '周六', startTime: '10:00', endTime: '11:00' },
            ],
            scheduleDays: [],
            startTime: '',
            endTime: '',
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
);

const upsertStudent = ({ name, gender, age, grade, guardianName }, schoolId, danceClassId) => (
    Student.findOneAndUpdate(
        { name, school: schoolId, danceClass: danceClassId },
        {
            name,
            gender,
            age,
            grade,
            guardianName,
            project: '拉丁舞',
            status: 'active',
            school: schoolId,
            danceClass: danceClassId,
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
);

const upsertSkillCategory = (schoolId) => (
    SkillCategory.findOneAndUpdate(
        { skillName: '动作', school: schoolId },
        {
            skillName: '动作',
            description: 'Staging demo action category',
            school: schoolId,
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
);

const upsertDanceAction = (schoolId, skillCategoryId) => (
    DanceAction.findOneAndUpdate(
        { actionName: 'Staging Demo Basic Step', skillCategory: skillCategoryId, school: schoolId },
        {
            actionName: 'Staging Demo Basic Step',
            description: 'Virtual action for staging H5 classroom smoke.',
            difficulty: 2,
            skillCategory: skillCategoryId,
            school: schoolId,
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
);

const upsertProgress = ({ student, danceClass, teacher, danceAction, schoolId }) => (
    StudentProgress.findOneAndUpdate(
        {
            student: student._id,
            danceClass: danceClass._id,
            teacher: teacher._id,
            teacherComment: '[STAGING DEMO] classroom smoke record',
        },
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
            actions: [{ danceAction: danceAction._id, status: 'learning', note: 'Staging demo record' }],
            teacherComment: '[STAGING DEMO] classroom smoke record',
            growthFeedback: {
                trainingContent: 'Virtual Latin basic-step practice for staging smoke.',
                completion: 'The demo student completed the main practice flow.',
                observedChange: 'Focus and rhythm stability improved during the virtual lesson.',
                nextGoal: 'Continue practicing rhythm and hand-foot coordination next lesson.',
                parentSupport: 'Practice the basic step for five minutes at home.',
                parentMessage: 'This is virtual staging feedback for H5 acceptance only.',
            },
            school: schoolId,
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
);

const main = async () => {
    throw new Error('Legacy staging demo seed is retired because it creates non-canonical test accounts. Use npm run test-accounts:dry-run, then npm run test-accounts:apply.');
    assertSeedAllowed();
    console.log(`Target MongoDB: ${process.env.MONGO_URL}`);

    await mongoose.connect(process.env.MONGO_URL);
    const dbName = mongoose.connection.db.databaseName;
    console.log(`Connected database: ${dbName}`);

    if (dbName !== STAGING_DB_NAME) {
        throw new Error(`Connected database must be ${STAGING_DB_NAME}.`);
    }

    const admin = await upsertAdmin();
    const teacher = await upsertTeacher(admin._id);
    const danceClass = await upsertDanceClass(admin._id, teacher._id);
    const students = await Promise.all([
        upsertStudent({ name: 'Staging Student A', gender: '女', age: '7', grade: 'Demo Grade 1', guardianName: 'Demo Guardian A' }, admin._id, danceClass._id),
        upsertStudent({ name: 'Staging Student B', gender: '男', age: '8', grade: 'Demo Grade 2', guardianName: 'Demo Guardian B' }, admin._id, danceClass._id),
        upsertStudent({ name: 'Staging Student C', gender: '女', age: '9', grade: 'Demo Grade 3', guardianName: 'Demo Guardian C' }, admin._id, danceClass._id),
    ]);
    const skillCategory = await upsertSkillCategory(admin._id);
    const danceAction = await upsertDanceAction(admin._id, skillCategory._id);
    await upsertProgress({ student: students[0], danceClass, teacher, danceAction, schoolId: admin._id });

    console.log('Staging demo data is ready.');
    console.log('Admin account: staging-admin@example.invalid');
    console.log('Teacher account: staging-teacher@example.invalid');
    console.log(`Demo password: ${DEMO_PASSWORD}`);
    console.log(`Dance class: ${danceClass.danceClassName}`);
    console.log(`Virtual students: ${students.map((student) => student.name).join(', ')}`);

    await mongoose.disconnect();
};

main().catch(async (error) => {
    console.error(`seedStagingDemoData failed: ${error.message}`);
    try {
        await mongoose.disconnect();
    } catch (disconnectError) {
        console.error(`MongoDB disconnect failed: ${disconnectError.message}`);
    }
    process.exit(1);
});
