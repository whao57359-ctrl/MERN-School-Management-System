'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {
    APPLY_CONFIRM,
    BACKUP_ROOT,
    EXPECTED_DATABASE,
    StagingAcceptanceProvisionError,
    assertBackupTarget,
    assertRuntime,
    buildSyntheticStudent,
    parseArgs,
} = require('./provisionStagingAcceptanceStudent.js');

const expectCode = (code, action) => {
    assert.throws(action, (error) => (
        error instanceof StagingAcceptanceProvisionError && error.code === code
    ));
};

const validEnv = {
    NODE_ENV: 'staging',
    STAGING_REAL_DEVICE_ACCEPTANCE: 'true',
    STAGING_SYNTHETIC_MINOR_DATA_BYPASS: 'true',
    STAGING_ACCEPTANCE_STUDENT_PROVISION_CONFIRM: APPLY_CONFIRM,
    MONGO_URL: `mongodb://user:secret@127.0.0.1:27018/${EXPECTED_DATABASE}?authSource=admin`,
};

assert.deepStrictEqual(parseArgs(['--dry-run']), { mode: 'dry-run', backupDir: '' });
assert.deepStrictEqual(
    parseArgs(['--apply', '--backup-dir', `${BACKUP_ROOT}/acceptance-student-20260801T000000Z`]),
    { mode: 'apply', backupDir: `${BACKUP_ROOT}/acceptance-student-20260801T000000Z` }
);
expectCode('STAGING_STUDENT_MODE_REQUIRED', () => parseArgs([]));
expectCode('STAGING_STUDENT_MODE_AMBIGUOUS', () => parseArgs(['--dry-run', '--apply']));
expectCode('STAGING_STUDENT_BACKUP_REQUIRED', () => parseArgs(['--apply']));
expectCode('STAGING_STUDENT_DRY_RUN_BACKUP_FORBIDDEN', () => (
    parseArgs(['--dry-run', '--backup-dir', `${BACKUP_ROOT}/unexpected`])
));

assert.deepStrictEqual(assertRuntime({ env: validEnv, apply: true }), {
    protocol: 'mongodb:',
    hostname: '127.0.0.1',
    port: '27018',
    databaseName: EXPECTED_DATABASE,
});
expectCode('STAGING_STUDENT_NODE_ENV_REFUSED', () => (
    assertRuntime({ env: { ...validEnv, NODE_ENV: 'production' }, apply: true })
));
expectCode('STAGING_STUDENT_SYNTHETIC_GATE_REFUSED', () => (
    assertRuntime({ env: { ...validEnv, STAGING_SYNTHETIC_MINOR_DATA_BYPASS: 'false' }, apply: true })
));
expectCode('STAGING_STUDENT_MONGO_LISTENER_REFUSED', () => (
    assertRuntime({
        env: { ...validEnv, MONGO_URL: `mongodb://user:secret@127.0.0.1:27017/${EXPECTED_DATABASE}` },
        apply: true,
    })
));
expectCode('STAGING_STUDENT_DATABASE_REFUSED', () => (
    assertRuntime({
        env: { ...validEnv, MONGO_URL: 'mongodb://user:secret@127.0.0.1:27018/production' },
        apply: true,
    })
));
expectCode('STAGING_STUDENT_CONFIRMATION_REQUIRED', () => (
    assertRuntime({
        env: { ...validEnv, STAGING_ACCEPTANCE_STUDENT_PROVISION_CONFIRM: '' },
        apply: true,
    })
));

assert.strictEqual(
    assertBackupTarget(`${BACKUP_ROOT}/acceptance-student-20260801T000000Z`),
    `${BACKUP_ROOT}/acceptance-student-20260801T000000Z`
);
expectCode('STAGING_STUDENT_BACKUP_SCOPE_REFUSED', () => (
    assertBackupTarget('/var/backups/production/acceptance-student')
));
expectCode('STAGING_STUDENT_BACKUP_SCOPE_REFUSED', () => assertBackupTarget(BACKUP_ROOT));

assert.deepStrictEqual(buildSyntheticStudent({ schoolId: 'school-a', danceClassId: 'class-a' }), {
    name: 'Staging 合成验收学员 01',
    danceClass: 'class-a',
    school: 'school-a',
    gender: '',
    age: '',
    grade: '合成验收数据',
    guardianName: '合成数据，无真实监护人',
    project: '拉丁舞',
    status: 'active',
    role: 'Student',
});

const source = fs.readFileSync(path.join(__dirname, 'provisionStagingAcceptanceStudent.js'), 'utf8');
assert(source.includes("fail('STAGING_STUDENT_NON_TARGET_DATA_REFUSED')"));
assert(source.includes('productionTouched: false'));
assert(source.includes('externalProviderCalls: 0'));
assert(!source.includes('console.log(process.env'));
assert(!source.includes('console.log(process.env.MONGO_URL'));

console.log('Staging acceptance synthetic student provisioning contract passed.');
