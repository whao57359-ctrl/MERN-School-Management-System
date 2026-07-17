const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const backendRoot = path.resolve(__dirname, '..');
const envPath = path.join(backendRoot, '.env.authz.local');
if (!fs.existsSync(envPath)) throw new Error('backend/.env.authz.local is required');

const localEnv = dotenv.parse(fs.readFileSync(envPath));
const baseUrl = 'http://127.0.0.1:5102';
const SYNTHETIC_PREFIX = 'AUTHZ_SYNTHETIC_';

const Admin = require('../models/adminSchema.js');
const Teacher = require('../models/teacherSchema.js');
const Student = require('../models/studentSchema.js');
const DanceClass = require('../models/danceClassSchema.js');

const results = [];

const request = async (method, route, { token } = {}) => {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${baseUrl}${route}`, { method, headers });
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

const login = async (role, email) => {
    const response = await fetch(`${baseUrl}/${role}Login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: localEnv.AUTHZ_SANDBOX_TEST_PASSWORD }),
    });
    const data = await response.json();
    if (response.status !== 200 || !data?.token) throw new Error(`${role} synthetic login failed`);
    results.push({ name: `${role.toLowerCase()} login`, status: response.status });
    return data;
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

const expectNoSensitiveFields = (name, data) => {
    const serialized = JSON.stringify(data);
    for (const field of ['password', 'token', 'internalAdviceCard', 'createdAt', 'updatedAt']) {
        if (serialized.includes(`"${field}"`)) throw new Error(`${name}: response included ${field}`);
    }
};

const main = async () => {
    if (!localEnv.JWT_SECRET || !localEnv.AUTHZ_SANDBOX_TEST_PASSWORD) throw new Error('sandbox credentials are incomplete');
    await mongoose.connect(localEnv.MONGO_URL, { serverSelectionTimeoutMS: 3000 });
    if (mongoose.connection.name !== 'dance-school-authz-sandbox') throw new Error('unexpected database');

    const [adminA, adminB, teacherA, teacherA2, teacherB, studentA, classA, classA2, classB] = await Promise.all([
        Admin.findOne({ name: `${SYNTHETIC_PREFIX}ADMIN_A` }).lean(),
        Admin.findOne({ name: `${SYNTHETIC_PREFIX}ADMIN_B` }).lean(),
        Teacher.findOne({ name: `${SYNTHETIC_PREFIX}TEACHER_A1` }).lean(),
        Teacher.findOne({ name: `${SYNTHETIC_PREFIX}TEACHER_A2` }).lean(),
        Teacher.findOne({ name: `${SYNTHETIC_PREFIX}TEACHER_B1` }).lean(),
        Student.findOne({ name: `${SYNTHETIC_PREFIX}STUDENT_A1` }).lean(),
        DanceClass.findOne({ danceClassName: `${SYNTHETIC_PREFIX}CLASS_A1` }).lean(),
        DanceClass.findOne({ danceClassName: `${SYNTHETIC_PREFIX}CLASS_A2` }).lean(),
        DanceClass.findOne({ danceClassName: `${SYNTHETIC_PREFIX}CLASS_B1` }).lean(),
    ]);
    if (![adminA, adminB, teacherA, teacherA2, teacherB, studentA, classA, classA2, classB].every(Boolean)) {
        throw new Error('synthetic fixture is incomplete');
    }

    const adminLogin = await login('Admin', adminA.email);
    const teacherLoginA = await login('Teacher', teacherA.email);
    const teacherLoginB = await login('Teacher', teacherB.email);
    const studentToken = jwt.sign(
        { id: String(studentA._id), role: 'Student', school: String(adminA._id) },
        localEnv.JWT_SECRET,
        { expiresIn: '1h' },
    );
    const expiredAdminToken = jwt.sign(
        { id: String(adminA._id), role: 'Admin', school: String(adminA._id) },
        localEnv.JWT_SECRET,
        { expiresIn: -1 },
    );
    const baseline = await databaseFingerprint();

    const protectedRoutes = [
        ['teacher detail', `/Teacher/${teacherA._id}`],
        ['dance class detail', `/DanceClass/${classA._id}`],
    ];
    for (const [name, route] of protectedRoutes) {
        await expectStatus(`${name}: no token`, 401, () => request('GET', route));
        await expectStatus(`${name}: forged token`, 401, () => request('GET', route, { token: 'not-a-valid-token' }));
        await expectStatus(`${name}: expired token`, 401, () => request('GET', route, { token: expiredAdminToken }));
        await expectStatus(`${name}: Student token`, 403, () => request('GET', route, { token: studentToken }));
    }

    await expectStatus('Teacher A reads Teacher B', 403, () => request('GET', `/Teacher/${teacherB._id}`, { token: teacherLoginA.token }));
    await expectStatus('Admin A reads School B teacher', 403, () => request('GET', `/Teacher/${teacherB._id}`, { token: adminLogin.token }));
    const adminTeacher = await expectStatus('Admin A reads School A teacher', 200, () => request('GET', `/Teacher/${teacherA2._id}`, { token: adminLogin.token }));
    const selfTeacher = await expectStatus('Teacher A reads self', 200, () => request('GET', `/Teacher/${teacherA._id}`, { token: teacherLoginA.token }));
    expectNoSensitiveFields('Admin teacher detail', adminTeacher.data);
    expectNoSensitiveFields('Teacher self detail', selfTeacher.data);

    await expectStatus('Teacher B reads School A class', 403, () => request('GET', `/DanceClass/${classA._id}`, { token: teacherLoginB.token }));
    await expectStatus('Teacher A reads unassigned School A class', 403, () => request('GET', `/DanceClass/${classA2._id}`, { token: teacherLoginA.token }));
    await expectStatus('Admin A reads School B class', 403, () => request('GET', `/DanceClass/${classB._id}`, { token: adminLogin.token }));
    const adminClass = await expectStatus('Admin A reads School A class', 200, () => request('GET', `/DanceClass/${classA._id}`, { token: adminLogin.token }));
    const teacherClass = await expectStatus('Teacher A reads assigned class', 200, () => request('GET', `/DanceClass/${classA._id}`, { token: teacherLoginA.token }));
    expectNoSensitiveFields('Admin dance class detail', adminClass.data);
    expectNoSensitiveFields('Teacher dance class detail', teacherClass.data);

    const retiredRoutes = [
        ['legacy school student list', `/Students/${adminA._id}`],
        ['legacy student detail', `/Student/${studentA._id}`],
        ['legacy school teacher list', `/Teachers/${adminA._id}`],
        ['legacy school class list', `/DanceClassList/${adminA._id}`],
        ['legacy student progress', `/Progress/Student/${studentA._id}`],
        ['legacy school complain list', `/ComplainList/${adminA._id}`],
    ];
    for (const [name, route] of retiredRoutes) {
        await expectStatus(`${name}: no token`, 410, () => request('GET', route));
        await expectStatus(`${name}: Teacher token`, 410, () => request('GET', route, { token: teacherLoginA.token }));
        await expectStatus(`${name}: Admin token`, 410, () => request('GET', route, { token: adminLogin.token }));
    }

    const routeSource = fs.readFileSync(path.join(backendRoot, 'routes/route.js'), 'utf8');
    for (const [, route] of retiredRoutes) {
        const escapedRoute = route.replace(/\/[0-9a-f]{24}$/i, '/:id').replace('/Progress/Student/:id', '/Progress/Student/:studentId');
        if (!routeSource.includes(`router.get('${escapedRoute}', quarantineLegacyDestructiveRoute)`)
            && !routeSource.includes(`router.get("${escapedRoute}", quarantineLegacyDestructiveRoute)`)) {
            throw new Error(`retired route is not directly mounted to quarantine: ${escapedRoute}`);
        }
    }

    const after = await databaseFingerprint();
    if (JSON.stringify(after) !== JSON.stringify(baseline)) {
        throw new Error('protected reads or retired routes changed synthetic data');
    }

    console.log(JSON.stringify({
        pass: true,
        protectedRoutes: 2,
        retiredRoutes: retiredRoutes.length,
        requests: results.length,
        results,
        database: 'unchanged after protected-read and 410 verification',
    }, null, 2));
};

main()
    .catch((error) => {
        console.error(`Public sensitive read closure test failed: ${error.message}`);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
