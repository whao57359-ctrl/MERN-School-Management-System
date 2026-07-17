const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const backendRoot = path.resolve(__dirname, '..');
const envPath = path.join(backendRoot, '.env.authz.local');
if (!fs.existsSync(envPath)) throw new Error('backend/.env.authz.local is required');

const localEnv = dotenv.parse(fs.readFileSync(envPath));
const baseUrl = 'http://127.0.0.1:5102';
const SYNTHETIC_PREFIX = 'AUTHZ_SYNTHETIC_';
const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

const Admin = require('../models/adminSchema.js');
const Teacher = require('../models/teacherSchema.js');
const DanceClass = require('../models/danceClassSchema.js');
const Student = require('../models/studentSchema.js');

const results = [];

const request = async (method, route, { token, body } = {}) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${baseUrl}${route}`, {
        method,
        headers,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
    let data = null;
    try {
        data = await response.json();
    } catch (_error) {
        data = null;
    }
    return { status: response.status, data };
};

const expectStatus = async (name, expected, action) => {
    const response = await action();
    if (response.status !== expected) {
        throw new Error(`${name}: expected ${expected}, received ${response.status}`);
    }
    results.push({ name, status: response.status });
    return response;
};

const login = async (role, email, password) => {
    const response = await request('POST', `/${role}Login`, { body: { email, password } });
    if (response.status !== 200 || !response.data?.token || !response.data?._id) {
        throw new Error(`${role} login did not return a valid identity`);
    }
    results.push({ name: `${role.toLowerCase()} login`, status: response.status });
    return response.data;
};

const databaseFingerprint = async () => {
    const collections = await mongoose.connection.db.listCollections({}, { nameOnly: true }).toArray();
    const digests = {};
    for (const { name } of collections.sort((left, right) => left.name.localeCompare(right.name))) {
        const documents = await mongoose.connection.db.collection(name).find({}).sort({ _id: 1 }).toArray();
        digests[name] = crypto.createHash('sha256').update(JSON.stringify(documents)).digest('hex');
    }
    return digests;
};

const schoolIdOf = (item) => String(item?.school?._id || item?.school || '');

const assertSchoolScoped = (label, items, expectedSchoolId, forbiddenNames) => {
    if (!Array.isArray(items) || items.length === 0) throw new Error(`${label}: response is empty`);
    if (items.some((item) => schoolIdOf(item) !== expectedSchoolId)) {
        throw new Error(`${label}: response crossed the token school boundary`);
    }
    const serialized = JSON.stringify(items);
    if (forbiddenNames.some((name) => serialized.includes(name))) {
        throw new Error(`${label}: response exposed School B data`);
    }
};

const main = async () => {
    const testPassword = String(localEnv.AUTHZ_SANDBOX_TEST_PASSWORD || '');
    if (testPassword.length < 16) throw new Error('synthetic test password is missing or too short');
    if (!localEnv.JWT_SECRET) throw new Error('JWT secret is missing');

    await mongoose.connect(localEnv.MONGO_URL, { serverSelectionTimeoutMS: 3000 });
    if (mongoose.connection.name !== 'dance-school-authz-sandbox') throw new Error('unexpected database');

    const [adminA, adminB, teacherA, classA, studentA] = await Promise.all([
        Admin.findOne({ name: `${SYNTHETIC_PREFIX}ADMIN_A` }),
        Admin.findOne({ name: `${SYNTHETIC_PREFIX}ADMIN_B` }),
        Teacher.findOne({ name: `${SYNTHETIC_PREFIX}TEACHER_A1` }).lean(),
        DanceClass.findOne({ danceClassName: `${SYNTHETIC_PREFIX}CLASS_A1` }).lean(),
        Student.findOne({ name: `${SYNTHETIC_PREFIX}STUDENT_A1` }).lean(),
    ]);
    if (![adminA, adminB, teacherA, classA, studentA].every(Boolean)) {
        throw new Error('synthetic fixture is incomplete');
    }

    adminA.password = await bcrypt.hash(testPassword, 10);
    await adminA.save();
    if (BCRYPT_HASH_PATTERN.test(String(adminB.password))) throw new Error('Admin B must begin as plaintext migration fixture');

    const wrongPassword = `${testPassword}-wrong`;
    const wrongB = await expectStatus('wrong legacy password', 401, () => request('POST', '/AdminLogin', {
        body: { email: adminB.email, password: wrongPassword },
    }));
    const afterWrongB = await Admin.findById(adminB._id).select('password').lean();
    if (BCRYPT_HASH_PATTERN.test(String(afterWrongB.password))) throw new Error('wrong password migrated legacy plaintext');
    results[results.length - 1].passwordMigrated = false;

    const missingUser = await expectStatus('missing admin account', 401, () => request('POST', '/AdminLogin', {
        body: { email: 'missing-admin@example.invalid', password: wrongPassword },
    }));
    const missingFields = await expectStatus('missing admin credentials', 401, () => request('POST', '/AdminLogin', {
        body: { email: '', password: '' },
    }));
    if (wrongB.data?.message !== missingUser.data?.message || wrongB.data?.message !== missingFields.data?.message) {
        throw new Error('invalid credential responses reveal account existence');
    }

    const loginA = await login('Admin', adminA.email, testPassword);
    const decodedA = jwt.verify(loginA.token, localEnv.JWT_SECRET);
    if (decodedA.id !== String(adminA._id) || decodedA.role !== 'Admin' || decodedA.school !== String(adminA._id)) {
        throw new Error('Admin token claims do not bind id, role, and school');
    }
    results[results.length - 1].claims = ['id', 'role', 'school'];

    await login('Admin', adminB.email, testPassword);
    const migratedB = await Admin.findById(adminB._id).select('password').lean();
    if (!BCRYPT_HASH_PATTERN.test(String(migratedB.password)) || !(await bcrypt.compare(testPassword, migratedB.password))) {
        throw new Error('successful legacy login did not migrate Admin B to bcrypt');
    }
    results[results.length - 1].passwordMigrated = true;
    await login('Admin', adminB.email, testPassword);

    const loginTeacherA = await login('Teacher', 'authz-teacher-a1@example.invalid', testPassword);
    const expiredAdminToken = jwt.sign(
        { id: String(adminA._id), role: 'Admin', school: String(adminA._id) },
        localEnv.JWT_SECRET,
        { expiresIn: -1 },
    );
    const strictReads = [
        ['admin self', `/Admin/${adminA._id}`],
        ['teacher list', '/TeacherList'],
        ['student list', '/DanceStudents'],
        ['class list', '/DanceClassListAll'],
    ];
    const unauthorizedModes = [
        ['no token', undefined, 401],
        ['Teacher token', loginTeacherA.token, 403],
        ['invalid token', 'not-a-valid-token', 401],
        ['expired token', expiredAdminToken, 401],
    ];
    for (const [readName, route] of strictReads) {
        for (const [modeName, token, status] of unauthorizedModes) {
            await expectStatus(`${readName}: ${modeName}`, status, () => request('GET', route, { token }));
        }
    }

    await expectStatus('Admin A cross-school self path', 403, () => request('GET', `/Admin/${adminB._id}`, { token: loginA.token }));
    const self = await expectStatus('Admin A self read', 200, () => request('GET', `/Admin/${adminA._id}`, { token: loginA.token }));
    if (self.data?._id !== String(adminA._id) || 'password' in self.data || 'token' in self.data) {
        throw new Error('Admin self response is not minimal and safe');
    }

    const forgedQuery = `schoolId=${adminB._id}&adminID=${adminB._id}`;
    const teachers = await expectStatus('Admin A teacher list with forged School B query', 200, () => request('GET', `/TeacherList?${forgedQuery}`, { token: loginA.token }));
    const students = await expectStatus('Admin A student list with forged School B query', 200, () => request('GET', `/DanceStudents?${forgedQuery}`, { token: loginA.token }));
    const classes = await expectStatus('Admin A class list with forged School B query', 200, () => request('GET', `/DanceClassListAll?${forgedQuery}`, { token: loginA.token }));

    assertSchoolScoped('teacher list', teachers.data, String(adminA._id), [`${SYNTHETIC_PREFIX}TEACHER_B1`]);
    assertSchoolScoped('student list', students.data, String(adminA._id), [`${SYNTHETIC_PREFIX}STUDENT_B1`]);
    assertSchoolScoped('class list', classes.data, String(adminA._id), [`${SYNTHETIC_PREFIX}CLASS_B1`]);
    if (!teachers.data.some((item) => String(item._id) === String(teacherA._id))
        || !students.data.some((item) => String(item._id) === String(studentA._id))
        || !classes.data.some((item) => String(item._id) === String(classA._id))) {
        throw new Error('Admin A scoped reads omitted expected School A data');
    }

    const baseline = await databaseFingerprint();
    const retiredRoutes = [
        ['public AdminReg', 'POST', '/AdminReg', { name: 'disabled' }],
        ['public AdminList', 'GET', '/AdminList'],
        ['public AdminCampus create', 'POST', '/AdminCampus', { schoolName: 'disabled' }],
        ['public AdminCampus update', 'PUT', `/AdminCampus/${adminB._id}`, { schoolName: 'disabled' }],
        ['public AdminCampus delete', 'DELETE', `/AdminCampus/${adminB._id}`],
    ];
    for (const [name, method, route, body] of retiredRoutes) {
        await expectStatus(`${name}: no token`, 410, () => request(method, route, { body }));
        await expectStatus(`${name}: Admin token`, 410, () => request(method, route, { token: loginA.token, body }));
    }
    const after = await databaseFingerprint();
    if (JSON.stringify(after) !== JSON.stringify(baseline)) throw new Error('strict reads or retired routes changed synthetic data');

    console.log(JSON.stringify({
        pass: true,
        results,
        scope: {
            schoolA: { teachers: teachers.data.length, students: students.data.length, classes: classes.data.length },
            schoolBExposed: false,
        },
        database: 'unchanged after strict-read and 410 verification',
    }, null, 2));
};

main()
    .catch((error) => {
        console.error(`Admin web auth/read test failed: ${error.message}`);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
