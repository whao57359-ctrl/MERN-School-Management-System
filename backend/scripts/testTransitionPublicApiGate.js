const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const backendRoot = path.resolve(__dirname, '..');
const envPath = path.join(backendRoot, '.env.authz.local');
const staticOnly = process.argv.includes('--static-only');
let localEnv = {};
let mongoose = null;
let Admin = null;
let Teacher = null;
let Student = null;
let DanceClass = null;
const baseUrl = 'http://127.0.0.1:5102';
const SYNTHETIC_PREFIX = 'AUTHZ_SYNTHETIC_';
const routePath = path.join(backendRoot, 'routes', 'route.js');
const indexPath = path.join(backendRoot, 'index.js');
const {
    TRANSITION_PUBLIC_API_POLICY,
    TRANSITION_PUBLIC_API_STATUSES,
    assertTransitionPolicyCoversRoutes,
    buildTransitionPublicApiPolicy,
    findTransitionPublicApiPolicy,
    getTransitionPolicyStatistics,
} = require('../security/transitionPublicApiPolicy.js');
const {
    BLOCKED_TRANSITION_MESSAGE,
    getTransitionPublicApiGateEnabled,
} = require('../middleware/transitionPublicApiGate.js');

const results = [];

const request = async (method, route, { token, body } = {}) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${baseUrl}${route}`, {
        method,
        headers,
        ...((body && !['GET', 'HEAD'].includes(method)) ? { body: JSON.stringify(body) } : {}),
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
    if (response.status !== expected) throw new Error(`${name}: expected ${expected}, received ${response.status}`);
    results.push({ name, status: response.status });
    return response;
};

const expectThrows = (name, action) => {
    try {
        action();
    } catch (_error) {
        results.push({ name, status: 'rejected' });
        return;
    }
    throw new Error(`${name}: expected a fail-closed error`);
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

const login = async (role, email) => {
    const response = await expectStatus(`${role} login`, 200, () => request('POST', `/${role}Login`, {
        body: { email, password: localEnv.AUTHZ_SANDBOX_TEST_PASSWORD },
    }));
    if (!response.data?.token) throw new Error(`${role} login did not return a token`);
    return response.data;
};

const routeSourceDefinitions = () => [...fs.readFileSync(routePath, 'utf8').matchAll(/^\s*router\.(get|post|put|patch|delete)\((['"])([^'"]+)\2([^\n]*)$/gm)]
    .map((match) => ({ method: match[1].toUpperCase(), path: match[3], source: match[4] }));

const fillRouteParameters = (route, values) => route
    .replace(/:teacherId/g, values.teacherId)
    .replace(/:studentId/g, values.studentId)
    .replace(/:classId/g, values.classId)
    .replace(/:schoolId/g, values.schoolId)
    .replace(/:parentId/g, values.parentId)
    .replace(/:categoryId/g, values.categoryId)
    .replace(/:id/g, values.id);

const main = async () => {
    const definitions = routeSourceDefinitions();
    assertTransitionPolicyCoversRoutes([...definitions, { method: 'GET', path: '/health' }]);
    if (definitions.length !== 151) throw new Error(`expected 151 mounted business routes, received ${definitions.length}`);

    const stats = getTransitionPolicyStatistics();
    if (TRANSITION_PUBLIC_API_POLICY.length !== 152 || stats.PUBLIC_AUTH !== 3 || stats.SECURED_CORE !== 45 || stats.RETIRED_410 !== 21 || stats.BLOCKED_TRANSITION !== 83) {
        throw new Error(`unexpected transition policy statistics: ${JSON.stringify(stats)}`);
    }

    const betaTeacherWriteRoutes = [
        ['POST', '/Teacher/DanceClasses'],
        ['PUT', '/Teacher/DanceClasses/example/schedule'],
        ['POST', '/Teacher/DanceClass/Students/example'],
        ['PATCH', '/Teacher/DanceClasses/students/example'],
    ];
    if (!betaTeacherWriteRoutes.every(([method, route]) => (
        findTransitionPublicApiPolicy(method, route)?.status === TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE
    ))) {
        throw new Error('only the four approved teacher self-service write routes must be secured core');
    }
    const blockedPrivateRoutes = [
        ['GET', '/Teacher/PrivateLessonReports/example'],
        ['GET', '/Teacher/PrivateLessonSchedules/example'],
        ['POST', '/Teacher/PrivateLessonSchedule'], ['PUT', '/Teacher/PrivateLessonSchedule/example'], ['DELETE', '/Teacher/PrivateLessonSchedule/example'],
        ['POST', '/Teacher/PrivateLessonReport'], ['PUT', '/Teacher/PrivateLessonReport/example'], ['DELETE', '/Teacher/PrivateLessonReport/example'],
    ];
    if (findTransitionPublicApiPolicy('DELETE', '/Teacher/DanceClasses/example')?.status !== TRANSITION_PUBLIC_API_STATUSES.BLOCKED_TRANSITION
        || !blockedPrivateRoutes.every(([method, route]) => (
            findTransitionPublicApiPolicy(method, route)?.status === TRANSITION_PUBLIC_API_STATUSES.BLOCKED_TRANSITION
        ))) {
        throw new Error('class deletion and every private lesson route must remain blocked transition');
    }

    expectThrows('empty policy inventory', () => buildTransitionPublicApiPolicy([], {}));
    expectThrows('conflicting policy assignments', () => buildTransitionPublicApiPolicy(['GET /example'], {
        PUBLIC_AUTH: ['GET /example'],
        BLOCKED_TRANSITION: ['GET /example'],
    }));
    expectThrows('unclassified new mounted route', () => assertTransitionPolicyCoversRoutes([
        ...TRANSITION_PUBLIC_API_POLICY,
        { method: 'GET', path: '/new-route-without-policy' },
    ]));
    if (getTransitionPublicApiGateEnabled({}) !== false || getTransitionPublicApiGateEnabled({ TRANSITION_PUBLIC_API_GATE: 'true' }) !== true) {
        throw new Error('transition gate environment parsing is incorrect');
    }
    expectThrows('invalid gate environment value', () => getTransitionPublicApiGateEnabled({ TRANSITION_PUBLIC_API_GATE: 'false' }));

    const indexSource = fs.readFileSync(indexPath, 'utf8');
    if (indexSource.indexOf('app.use(createTransitionPublicApiGate())') >= indexSource.indexOf("app.use('/', Routes)")) {
        throw new Error('transition gate is not mounted before business routes');
    }
    if (staticOnly) {
        console.log(JSON.stringify({
            pass: true,
            mode: 'static-only',
            routeStatistics: { total: TRANSITION_PUBLIC_API_POLICY.length, ...stats, unclassified: 0 },
        }, null, 2));
        return;
    }

    const dotenv = require('dotenv');
    mongoose = require('mongoose');
    Admin = require('../models/adminSchema.js');
    Teacher = require('../models/teacherSchema.js');
    Student = require('../models/studentSchema.js');
    DanceClass = require('../models/danceClassSchema.js');
    localEnv = fs.existsSync(envPath) ? dotenv.parse(fs.readFileSync(envPath)) : {};
    if (!fs.existsSync(envPath)) throw new Error('backend/.env.authz.local is required');
    if (!localEnv.JWT_SECRET || !localEnv.AUTHZ_SANDBOX_TEST_PASSWORD) throw new Error('sandbox credentials are incomplete');
    await mongoose.connect(localEnv.MONGO_URL, { serverSelectionTimeoutMS: 3000 });
    if (mongoose.connection.name !== 'dance-school-authz-sandbox') throw new Error('unexpected database');

    const [adminA, teacherA, studentA, classA] = await Promise.all([
        Admin.findOne({ name: `${SYNTHETIC_PREFIX}ADMIN_A` }).lean(),
        Teacher.findOne({ name: `${SYNTHETIC_PREFIX}TEACHER_A1` }).lean(),
        Student.findOne({ name: `${SYNTHETIC_PREFIX}STUDENT_A1` }).lean(),
        DanceClass.findOne({ danceClassName: `${SYNTHETIC_PREFIX}CLASS_A1` }).lean(),
    ]);
    if (![adminA, teacherA, studentA, classA].every(Boolean)) throw new Error('synthetic fixture is incomplete');

    const adminLogin = await login('Admin', adminA.email);
    const teacherLogin = await login('Teacher', teacherA.email);
    const values = {
        id: String(classA._id),
        teacherId: String(teacherA._id),
        studentId: String(studentA._id),
        classId: String(classA._id),
        schoolId: String(adminA._id),
        parentId: '000000000000000000000000',
        categoryId: '000000000000000000000000',
    };

    await expectStatus('approved dynamic teacher class route', 200, () => request('GET', `/Teacher/DanceClasses/${teacherA._id}`, { token: teacherLogin.token }));
    await expectStatus('approved dynamic teacher detail route', 200, () => request('GET', `/Teacher/${teacherA._id}`, { token: teacherLogin.token }));
    await expectStatus('teacher preference route remains secured', 200, () => request('PATCH', '/Teacher/Profile/Preferences', {
        token: teacherLogin.token,
        body: { parentCopyTone: 'encouraging' },
    }));
    if (findTransitionPublicApiPolicy('GET', '/Teacher/LessonSnapshots')?.status !== TRANSITION_PUBLIC_API_STATUSES.BLOCKED_TRANSITION) {
        throw new Error('LessonSnapshots must remain blocked transition');
    }
    if (findTransitionPublicApiPolicy('PATCH', `/Teacher/StudentProgress/${classA._id}`)?.status !== TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE
        || findTransitionPublicApiPolicy('PATCH', `/Progress/${classA._id}/Makeup`)?.status !== TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE) {
        throw new Error('V1 student progress PATCH routes must remain secured core');
    }
    const workspaceLifecycleRoutes = [
        ['POST', '/Workspace/Members/Leave'],
        ['PATCH', `/Workspace/Members/${classA._id}/Status`],
        ['POST', '/Workspace/OwnershipTransfers'],
        ['POST', `/Workspace/OwnershipTransfers/${classA._id}/Confirm`],
        ['PATCH', '/Account/Lifecycle'],
    ];
    if (!workspaceLifecycleRoutes.every(([method, route]) => (
        findTransitionPublicApiPolicy(method, route)?.status === TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE
    ))) {
        throw new Error('workspace lifecycle routes must remain secured core');
    }
    const minorDataRoutes = [
        ['GET', '/Workspace/MinorData/Declaration'],
        ['PATCH', '/Workspace/MinorData/Declaration'],
        ['POST', '/Workspace/MinorData/Requests'],
        ['PATCH', `/Workspace/MinorData/Requests/${classA._id}`],
    ];
    if (!minorDataRoutes.every(([method, route]) => (
        findTransitionPublicApiPolicy(method, route)?.status === TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE
    ))) {
        throw new Error('minor-data compliance routes must remain secured core');
    }
    const firstUseRoutes = [
        ['GET', '/Workspace/FirstUse/State'],
        ['GET', '/Workspace/FirstUse/Invitations'],
        ['POST', '/Workspace/FirstUse/Invitations'],
        ['PATCH', `/Workspace/FirstUse/Invitations/ONB_INV_${classA._id}/Revoke`],
        ['POST', `/Workspace/FirstUse/Invitations/ONB_INV_${classA._id}/Reissue`],
        ['POST', '/Workspace/FirstUse/Classes'],
        ['POST', '/Workspace/FirstUse/Steps/ClassroomFact'],
        ['POST', `/Workspace/FirstUse/Steps/Trace/${classA._id}`],
        ['POST', `/Workspace/FirstUse/Steps/ExternalOutput/${classA._id}`],
    ];
    if (!firstUseRoutes.every(([method, route]) => (
        findTransitionPublicApiPolicy(method, route)?.status === TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE
    ))) {
        throw new Error('first-use onboarding routes must remain secured core');
    }
    const internalAiDraftRoutes = [
        ['POST', '/Teacher/InternalAIDraft/ClassGroup'],
        ['POST', '/Teacher/InternalAIDraft/IndividualParent'],
        ['PATCH', `/Teacher/InternalAIDraft/${classA._id}`],
        ['POST', `/Teacher/InternalAIDraft/${classA._id}/Confirm`],
    ];
    if (!internalAiDraftRoutes.every(([method, route]) => (
        findTransitionPublicApiPolicy(method, route)?.status === TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE
    ))) {
        throw new Error('internal AI draft routes must remain secured core');
    }
    if (findTransitionPublicApiPolicy('POST', '/Teacher/ExternalOutputAttempt')?.status !== TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE) {
        throw new Error('external-output rejection route must remain secured core');
    }
    await expectStatus('plural retired teacher route stays distinct', 410, () => request('GET', `/Teachers/${teacherA._id}`, { token: teacherLogin.token }));
    await expectStatus('method mismatch is blocked', 503, () => request('PUT', `/Teacher/${teacherA._id}`, { token: adminLogin.token, body: { name: 'ignored' } }));
    await expectStatus('unlisted path is default denied', 503, () => request('GET', `/Teacher/${teacherA._id}/extra`, { token: teacherLogin.token }));

    const unauthenticatedGets = definitions.filter(({ method, source }) => method === 'GET'
        && !source.includes('authenticateToken')
        && !source.includes('requireRole')
        && !source.includes('parentAuth')
        && !source.includes('requireParent')
        && !source.includes('quarantineLegacyDestructiveRoute'));
    if (unauthenticatedGets.length !== 12) throw new Error(`expected 12 unauthenticated GET routes, received ${unauthenticatedGets.length}`);

    const fallbackRoutes = definitions.filter(({ source }) => source.includes('requireRole') && !source.includes('authenticateToken'));
    if (fallbackRoutes.length !== 27) throw new Error(`expected 27 parameter-fallback routes, received ${fallbackRoutes.length}`);

    const fingerprintBefore = await databaseFingerprint();
    for (const route of unauthenticatedGets) {
        const rendered = fillRouteParameters(route.path, values);
        if (findTransitionPublicApiPolicy(route.method, rendered)?.status !== TRANSITION_PUBLIC_API_STATUSES.BLOCKED_TRANSITION) {
            throw new Error(`unauthenticated GET is not transition-blocked: ${route.method} ${route.path}`);
        }
        const blocked = await expectStatus(`blocked unauthenticated GET ${route.path}`, 503, () => request(route.method, rendered));
        if (blocked.data?.message !== BLOCKED_TRANSITION_MESSAGE) throw new Error(`blocked GET leaked an unexpected response for ${route.path}`);
    }
    for (const route of fallbackRoutes) {
        const rendered = fillRouteParameters(route.path, values);
        if (findTransitionPublicApiPolicy(route.method, rendered)?.status !== TRANSITION_PUBLIC_API_STATUSES.BLOCKED_TRANSITION) {
            throw new Error(`parameter-fallback route is not transition-blocked: ${route.method} ${route.path}`);
        }
        await expectStatus(`blocked fallback route ${route.method} ${route.path}`, 503, () => request(route.method, rendered, {
            token: adminLogin.token,
            body: { adminID: adminA._id, teacherId: teacherA._id },
        }));
    }

    const blockedMutationExamples = [
        ['POST', '/DanceStudent'],
        ['PUT', `/DanceClass/${classA._id}/basic`],
        ['DELETE', `/Teacher/DanceClasses/${classA._id}`],
        ['GET', `/Teacher/PrivateLessonReports/${teacherA._id}`],
        ['GET', `/Teacher/PrivateLessonSchedules/${teacherA._id}`],
        ['POST', '/Teacher/PrivateLessonSchedule'], ['PUT', `/Teacher/PrivateLessonSchedule/${classA._id}`], ['DELETE', `/Teacher/PrivateLessonSchedule/${classA._id}`],
        ['POST', '/Teacher/PrivateLessonReport'], ['PUT', `/Teacher/PrivateLessonReport/${classA._id}`], ['DELETE', `/Teacher/PrivateLessonReport/${classA._id}`],
    ];
    for (const [method, route] of blockedMutationExamples) {
        await expectStatus(`blocked mutation ${method} ${route}`, 503, () => request(method, route, {
            token: teacherLogin.token,
            body: { adminID: adminA._id, teacherId: teacherA._id, danceClassName: 'ignored' },
        }));
    }
    const fingerprintAfter = await databaseFingerprint();
    if (JSON.stringify(fingerprintAfter) !== JSON.stringify(fingerprintBefore)) {
        throw new Error('blocked transition requests changed synthetic data');
    }

    console.log(JSON.stringify({
        pass: true,
        routeStatistics: { total: TRANSITION_PUBLIC_API_POLICY.length, ...stats, unclassified: 0 },
        blockedChecks: { unauthenticatedGets: unauthenticatedGets.length, fallbackRoutes: fallbackRoutes.length, controllerExecution: 'blocked before Routes; database unchanged' },
        results,
    }, null, 2));
};

main()
    .catch((error) => {
        console.error(`Transition public API gate test failed: ${error.message}`);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose?.connection && mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
