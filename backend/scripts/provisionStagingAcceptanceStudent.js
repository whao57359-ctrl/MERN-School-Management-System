#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const EXPECTED_DATABASE = 'dance-school-staging-acceptance';
const EXPECTED_MONGO_HOST = '127.0.0.1';
const EXPECTED_MONGO_PORT = '27018';
const EXPECTED_SCHOOL_EMAIL = 'staging-acceptance-admin@orpheus.invalid';
const EXPECTED_SCHOOL_NAME = 'ORPHEUS Class Staging 验收空间';
const EXPECTED_CLASS_NAME = 'Staging 验收拉丁舞班';
const SYNTHETIC_STUDENT_NAME = 'Staging 合成验收学员 01';
const APPLY_CONFIRM = 'provision-staging-acceptance-student-v1';
const BACKUP_ROOT = '/var/backups/dance-school-staging';

class StagingAcceptanceProvisionError extends Error {
    constructor(code) {
        super(code);
        this.name = 'StagingAcceptanceProvisionError';
        this.code = code;
    }
}

const fail = (code) => {
    throw new StagingAcceptanceProvisionError(code);
};

const parseArgs = (argv) => {
    let mode = '';
    let backupDir = '';
    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index];
        if (argument === '--dry-run' || argument === '--apply') {
            if (mode) fail('STAGING_STUDENT_MODE_AMBIGUOUS');
            mode = argument.slice(2);
            continue;
        }
        if (argument === '--backup-dir') {
            backupDir = argv[index + 1] || '';
            index += 1;
            continue;
        }
        fail('STAGING_STUDENT_ARGUMENT_UNSUPPORTED');
    }
    if (!mode) fail('STAGING_STUDENT_MODE_REQUIRED');
    if (mode === 'apply' && !backupDir) fail('STAGING_STUDENT_BACKUP_REQUIRED');
    if (mode === 'dry-run' && backupDir) fail('STAGING_STUDENT_DRY_RUN_BACKUP_FORBIDDEN');
    return { mode, backupDir };
};

const parseMongoTarget = (mongoUrl) => {
    let parsed;
    try {
        parsed = new URL(mongoUrl);
    } catch (_error) {
        fail('STAGING_STUDENT_MONGO_URL_INVALID');
    }
    const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
    return {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port: parsed.port,
        databaseName,
    };
};

const assertRuntime = ({ env, apply }) => {
    if (env.NODE_ENV !== 'staging') fail('STAGING_STUDENT_NODE_ENV_REFUSED');
    if (env.STAGING_REAL_DEVICE_ACCEPTANCE !== 'true') {
        fail('STAGING_STUDENT_ACCEPTANCE_FLAG_REFUSED');
    }
    if (env.STAGING_SYNTHETIC_MINOR_DATA_BYPASS !== 'true') {
        fail('STAGING_STUDENT_SYNTHETIC_GATE_REFUSED');
    }
    if (!env.MONGO_URL) fail('STAGING_STUDENT_MONGO_URL_REQUIRED');
    const target = parseMongoTarget(env.MONGO_URL);
    if (!['mongodb:', 'mongodb+srv:'].includes(target.protocol)) {
        fail('STAGING_STUDENT_MONGO_PROTOCOL_REFUSED');
    }
    if (target.hostname !== EXPECTED_MONGO_HOST || target.port !== EXPECTED_MONGO_PORT) {
        fail('STAGING_STUDENT_MONGO_LISTENER_REFUSED');
    }
    if (target.databaseName !== EXPECTED_DATABASE) {
        fail('STAGING_STUDENT_DATABASE_REFUSED');
    }
    if (apply && env.STAGING_ACCEPTANCE_STUDENT_PROVISION_CONFIRM !== APPLY_CONFIRM) {
        fail('STAGING_STUDENT_CONFIRMATION_REQUIRED');
    }
    return target;
};

const assertBackupTarget = (backupDir, backupRoot = BACKUP_ROOT) => {
    if (!path.isAbsolute(backupDir)) fail('STAGING_STUDENT_BACKUP_ABSOLUTE_REQUIRED');
    const normalizedRoot = path.resolve(backupRoot);
    const normalizedTarget = path.resolve(backupDir);
    if (normalizedTarget === normalizedRoot
        || !normalizedTarget.startsWith(`${normalizedRoot}${path.sep}`)) {
        fail('STAGING_STUDENT_BACKUP_SCOPE_REFUSED');
    }
    return normalizedTarget;
};

const buildSyntheticStudent = ({ schoolId, danceClassId }) => ({
    name: SYNTHETIC_STUDENT_NAME,
    danceClass: danceClassId,
    school: schoolId,
    gender: '',
    age: '',
    grade: '合成验收数据',
    guardianName: '合成数据，无真实监护人',
    project: '拉丁舞',
    status: 'active',
    role: 'Student',
});

const loadMongoContext = () => {
    const backendRoot = process.env.ORPHEUS_BACKEND_ROOT
        ? path.resolve(process.env.ORPHEUS_BACKEND_ROOT)
        : path.resolve(__dirname, '..');
    const requiredPaths = [
        path.join(backendRoot, 'index.js'),
        path.join(backendRoot, 'models', 'adminSchema.js'),
        path.join(backendRoot, 'models', 'teacherSchema.js'),
        path.join(backendRoot, 'models', 'danceClassSchema.js'),
        path.join(backendRoot, 'models', 'studentSchema.js'),
        path.join(backendRoot, 'node_modules', 'mongoose'),
    ];
    if (requiredPaths.some((target) => !fs.existsSync(target))) {
        fail('STAGING_STUDENT_BACKEND_ROOT_REFUSED');
    }
    const mongoose = require(path.join(backendRoot, 'node_modules', 'mongoose'));
    const Admin = require(path.join(backendRoot, 'models', 'adminSchema.js'));
    const Teacher = require(path.join(backendRoot, 'models', 'teacherSchema.js'));
    const DanceClass = require(path.join(backendRoot, 'models', 'danceClassSchema.js'));
    const Student = require(path.join(backendRoot, 'models', 'studentSchema.js'));
    return { mongoose, Admin, Teacher, DanceClass, Student };
};

const withSession = (query, session) => (session ? query.session(session) : query);

const inspectTarget = async ({ Admin, Teacher, DanceClass, Student }, session = null) => {
    const schools = await withSession(Admin.find({
        email: EXPECTED_SCHOOL_EMAIL,
        schoolName: EXPECTED_SCHOOL_NAME,
    }).select('_id email schoolName').lean(), session);
    if (schools.length !== 1) fail('STAGING_STUDENT_SCHOOL_MARKER_MISMATCH');
    const school = schools[0];

    const classes = await withSession(DanceClass.find({
        school: school._id,
        danceClassName: EXPECTED_CLASS_NAME,
    }).select('_id danceClassName danceStyle level school teacher weeklyScheduleSlots scheduleDays startTime endTime').lean(), session);
    if (classes.length !== 1) fail('STAGING_STUDENT_CLASS_MARKER_MISMATCH');
    const danceClass = classes[0];
    if (!danceClass.teacher) fail('STAGING_STUDENT_CLASS_TEACHER_REQUIRED');

    const teacherCount = await withSession(Teacher.countDocuments({
        _id: danceClass.teacher,
        school: school._id,
        role: 'Teacher',
    }), session);
    if (teacherCount !== 1) fail('STAGING_STUDENT_CLASS_TEACHER_MISMATCH');

    const targetStudents = await withSession(Student.find({
        name: SYNTHETIC_STUDENT_NAME,
        school: school._id,
        danceClass: danceClass._id,
    }).select('_id name danceClass school gender age grade guardianName project status role').lean(), session);
    if (targetStudents.length > 1) fail('STAGING_STUDENT_TARGET_DUPLICATED');

    const classStudentCount = await withSession(Student.countDocuments({
        danceClass: danceClass._id,
    }), session);
    const nonTargetStudentCount = classStudentCount - targetStudents.length;
    if (nonTargetStudentCount !== 0) fail('STAGING_STUDENT_NON_TARGET_DATA_REFUSED');

    return {
        school,
        danceClass,
        targetStudents,
        classStudentCount,
        teacherAssigned: true,
    };
};

const safeSummary = ({ mode, before, after = null, changed = false, backupCreated = false }) => ({
    ok: true,
    mode,
    environment: 'staging',
    database: EXPECTED_DATABASE,
    schoolMarkerCount: 1,
    classMarkerCount: 1,
    teacherAssigned: before.teacherAssigned,
    classStudentCountBefore: before.classStudentCount,
    targetStudentCountBefore: before.targetStudents.length,
    classStudentCountAfter: after ? after.classStudentCount : before.classStudentCount,
    targetStudentCountAfter: after ? after.targetStudents.length : before.targetStudents.length,
    changed,
    backupCreated,
    externalProviderCalls: 0,
    productionTouched: false,
});

const writeJsonExclusive = (target, payload) => {
    fs.writeFileSync(target, `${JSON.stringify(payload, null, 2)}\n`, {
        encoding: 'utf8',
        flag: 'wx',
        mode: 0o600,
    });
    fs.chmodSync(target, 0o600);
};

const createBackup = ({ backupDir, before }) => {
    const normalizedTarget = assertBackupTarget(backupDir);
    const rootStat = fs.lstatSync(BACKUP_ROOT);
    if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) {
        fail('STAGING_STUDENT_BACKUP_ROOT_REFUSED');
    }
    fs.mkdirSync(normalizedTarget, { mode: 0o700 });
    fs.chmodSync(normalizedTarget, 0o700);
    writeJsonExclusive(path.join(normalizedTarget, 'pre-mutation.json'), {
        schemaVersion: 1,
        createdAt: new Date().toISOString(),
        purpose: 'staging-synthetic-student-provision-backup',
        environment: 'staging',
        database: EXPECTED_DATABASE,
        school: before.school,
        danceClass: before.danceClass,
        targetStudents: before.targetStudents,
        productionTouched: false,
    });
    return normalizedTarget;
};

const provision = async ({ context, before, backupDir }) => {
    const { mongoose, Student } = context;
    const session = await mongoose.startSession();
    let createdStudentId = '';
    try {
        await session.withTransaction(async () => {
            const current = await inspectTarget(context, session);
            if (current.targetStudents.length === 0) {
                const created = await Student.create([
                    buildSyntheticStudent({
                        schoolId: current.school._id,
                        danceClassId: current.danceClass._id,
                    }),
                ], { session });
                createdStudentId = String(created[0]._id);
            }
        });

        const after = await inspectTarget(context);
        if (after.classStudentCount !== 1 || after.targetStudents.length !== 1) {
            fail('STAGING_STUDENT_POSTCONDITION_FAILED');
        }

        writeJsonExclusive(path.join(backupDir, 'receipt.json'), {
            schemaVersion: 1,
            createdAt: new Date().toISOString(),
            purpose: 'staging-synthetic-student-provision-receipt',
            changed: Boolean(createdStudentId),
            createdStudentId: createdStudentId || null,
            targetStudentId: String(after.targetStudents[0]._id),
            productionTouched: false,
        });

        return { after, changed: Boolean(createdStudentId) };
    } catch (error) {
        if (createdStudentId) {
            await Student.deleteOne({
                _id: createdStudentId,
                name: SYNTHETIC_STUDENT_NAME,
                school: before.school._id,
                danceClass: before.danceClass._id,
            }).catch(() => undefined);
        }
        throw error;
    } finally {
        await session.endSession();
    }
};

const main = async () => {
    const args = parseArgs(process.argv.slice(2));
    assertRuntime({ env: process.env, apply: args.mode === 'apply' });
    const context = loadMongoContext();
    const { mongoose } = context;
    try {
        await mongoose.connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 5000 });
        if (mongoose.connection.db.databaseName !== EXPECTED_DATABASE) {
            fail('STAGING_STUDENT_CONNECTED_DATABASE_REFUSED');
        }
        const before = await inspectTarget(context);
        if (args.mode === 'dry-run') {
            console.log(JSON.stringify(safeSummary({ mode: 'dry-run', before })));
            return;
        }
        const backupDir = createBackup({ backupDir: args.backupDir, before });
        const result = await provision({ context, before, backupDir });
        console.log(JSON.stringify(safeSummary({
            mode: 'apply',
            before,
            after: result.after,
            changed: result.changed,
            backupCreated: true,
        })));
    } finally {
        await mongoose.disconnect().catch(() => undefined);
    }
};

if (require.main === module) {
    main().catch((error) => {
        console.error(JSON.stringify({
            ok: false,
            errorCode: error instanceof StagingAcceptanceProvisionError
                ? error.code
                : 'STAGING_STUDENT_PROVISION_FAILED',
            externalProviderCalls: 0,
            productionTouched: false,
        }));
        process.exitCode = 1;
    });
}

module.exports = {
    APPLY_CONFIRM,
    BACKUP_ROOT,
    EXPECTED_CLASS_NAME,
    EXPECTED_DATABASE,
    EXPECTED_SCHOOL_EMAIL,
    EXPECTED_SCHOOL_NAME,
    SYNTHETIC_STUDENT_NAME,
    StagingAcceptanceProvisionError,
    assertBackupTarget,
    assertRuntime,
    buildSyntheticStudent,
    parseArgs,
    parseMongoTarget,
};
