const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

const backendRoot = path.resolve(__dirname, '..');
const envPath = path.join(backendRoot, '.env.authz.local');
if (!fs.existsSync(envPath)) throw new Error('backend/.env.authz.local is required');

const localEnv = dotenv.parse(fs.readFileSync(envPath));
const baseUrl = 'http://127.0.0.1:5102';
const SYNTHETIC_PREFIX = 'AUTHZ_SYNTHETIC_';

const Teacher = require('../models/teacherSchema.js');
const DanceClass = require('../models/danceClassSchema.js');
const Student = require('../models/studentSchema.js');
const StudentProgress = require('../models/studentProgressSchema.js');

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

const expectRejectedWriteUnchanged = async (name, action) => {
    const before = await StudentProgress.countDocuments();
    const response = await expectStatus(name, 401, action);
    const after = await StudentProgress.countDocuments();
    if (after !== before) throw new Error(`${name}: database count changed`);
    results[results.length - 1].database = `${before}->${after}`;
    return response;
};

const login = async (email) => {
    const response = await expectStatus(`login ${email.split('@')[0]}`, 200, () => request('POST', '/TeacherLogin', {
        body: { email, password: localEnv.AUTHZ_SANDBOX_TEST_PASSWORD },
    }));
    if (!response.data?.token || !response.data?._id) throw new Error('login did not return a teacher identity and token');
    return response.data;
};

const main = async () => {
    process.env.MONGO_URL = localEnv.MONGO_URL;
    await mongoose.connect(localEnv.MONGO_URL, { serverSelectionTimeoutMS: 3000 });
    if (mongoose.connection.name !== 'dance-school-authz-sandbox') throw new Error('unexpected database');

    const [teacherA, teacherA2, teacherB, classA, classA2, classB, studentA, studentB] = await Promise.all([
        Teacher.findOne({ name: `${SYNTHETIC_PREFIX}TEACHER_A1` }).lean(),
        Teacher.findOne({ name: `${SYNTHETIC_PREFIX}TEACHER_A2` }).lean(),
        Teacher.findOne({ name: `${SYNTHETIC_PREFIX}TEACHER_B1` }).lean(),
        DanceClass.findOne({ danceClassName: `${SYNTHETIC_PREFIX}CLASS_A1` }).lean(),
        DanceClass.findOne({ danceClassName: `${SYNTHETIC_PREFIX}CLASS_A2` }).lean(),
        DanceClass.findOne({ danceClassName: `${SYNTHETIC_PREFIX}CLASS_B1` }).lean(),
        Student.findOne({ name: `${SYNTHETIC_PREFIX}STUDENT_A1` }).lean(),
        Student.findOne({ name: `${SYNTHETIC_PREFIX}STUDENT_B1` }).lean(),
    ]);
    if (![teacherA, teacherA2, teacherB, classA, classA2, classB, studentA, studentB].every(Boolean)) {
        throw new Error('synthetic fixture is incomplete');
    }

    const loginA = await login('authz-teacher-a1@example.invalid');
    const loginB = await login('authz-teacher-b1@example.invalid');

    await expectStatus('no token teacher courses', 401, () => request('GET', `/Teacher/DanceClasses/${teacherA._id}`));
    await expectStatus('no token class students', 401, () => request('GET', `/DanceClass/Students/${classA._id}`));
    await expectRejectedWriteUnchanged('no token create progress', () => request('POST', '/Teacher/StudentProgress', {
        body: { student: studentA._id, danceClass: classA._id, teacher: teacherA._id },
    }));
    await expectRejectedWriteUnchanged('forged teacher id without token', () => request('POST', '/Teacher/StudentProgress', {
        body: { student: studentA._id, danceClass: classA._id, teacher: teacherB._id, teacherId: teacherB._id },
    }));
    await expectStatus('teacher A with teacher B path', 403, () => request('GET', `/Teacher/DanceClasses/${teacherB._id}`, { token: loginA.token }));
    await expectStatus('teacher A with same-school unassigned class', 403, () => request('GET', `/DanceClass/Students/${classA2._id}`, { token: loginA.token }));
    await expectStatus('teacher A with school B class', 403, () => request('GET', `/DanceClass/Students/${classB._id}`, { token: loginA.token }));
    await expectStatus('teacher A read school B student progress', 403, () => request('GET', `/Teacher/StudentProgress?studentId=${studentB._id}`, { token: loginA.token }));

    const crossWriteBefore = await StudentProgress.countDocuments();
    await expectStatus('teacher A create school B progress', 403, () => request('POST', '/Teacher/StudentProgress', {
        token: loginA.token,
        body: { student: studentB._id, danceClass: classB._id, teacher: teacherB._id, adminID: classB.school },
    }));
    const crossWriteAfter = await StudentProgress.countDocuments();
    if (crossWriteAfter !== crossWriteBefore) throw new Error('cross-school write changed database count');
    results[results.length - 1].database = `${crossWriteBefore}->${crossWriteAfter}`;

    await expectStatus('teacher A read non-owned class progress', 403, () => request('GET', `/Teacher/DanceClass/${classB._id}/StudentProgress`, { token: loginA.token }));
    await expectStatus('forged token', 401, () => request('GET', `/Teacher/DanceClasses/${teacherA._id}`, { token: 'not-a-valid-token' }));
    const expiredToken = jwt.sign({ id: String(teacherA._id), role: 'Teacher' }, localEnv.JWT_SECRET, { expiresIn: -1 });
    await expectStatus('expired token', 401, () => request('GET', `/Teacher/DanceClasses/${teacherA._id}`, { token: expiredToken }));

    const courses = await expectStatus('teacher A own courses', 200, () => request('GET', `/Teacher/DanceClasses/${teacherA._id}`, { token: loginA.token }));
    if (!Array.isArray(courses.data) || courses.data.length !== 1 || String(courses.data[0]._id) !== String(classA._id)) {
        throw new Error('teacher A course response crossed assignment boundary');
    }
    const students = await expectStatus('teacher A own class students', 200, () => request('GET', `/DanceClass/Students/${classA._id}`, { token: loginA.token }));
    if (!Array.isArray(students.data) || !students.data.some((item) => String(item._id) === String(studentA._id))) {
        throw new Error('teacher A student response is incomplete');
    }

    const marker = `${SYNTHETIC_PREFIX}TEACHER_WEB_COMPAT_${Date.now()}`;
    const confirmedClassFact = await expectStatus('teacher A confirm own class fact', 200, () => request('PUT', '/Teacher/ClassSessionReport', {
        token: loginA.token,
        body: {
            classId: classA._id,
            teacherId: teacherB._id,
            reportDate: '2099-01-01',
            trainingFocus: marker,
            classGroupCopy: marker,
        },
    }));
    const classLessonRecordId = confirmedClassFact.data?.data?._id;
    if (!classLessonRecordId) throw new Error('confirmed class fact did not return a record id');
    const legalBefore = await StudentProgress.countDocuments();
    const created = await expectStatus('teacher A create own progress', 200, () => request('POST', '/Teacher/StudentProgress', {
        token: loginA.token,
        body: {
            student: studentA._id,
            danceClass: classA._id,
            teacher: teacherB._id,
            adminID: classB.school,
            studentName: studentA.name,
            className: classA.danceClassName,
            courseTime: new Date().toISOString(),
            classLessonRecordId,
            attendance: { status: 'present' },
            scores: { physical: 71, flexibility: 72, coordination: 73, technique: 74, performance: 75 },
            growthFeedback: { trainingContent: marker, parentMessage: marker },
        },
    }));
    const legalAfter = await StudentProgress.countDocuments();
    if (legalAfter !== legalBefore + 1) throw new Error('legal progress write did not create exactly one record');
    if (String(created.data?.teacher) !== String(teacherA._id) || String(created.data?.school) !== String(classA.school)) {
        throw new Error('client-supplied teacher or school overrode token ownership');
    }
    results[results.length - 1].database = `${legalBefore}->${legalAfter}`;

    const readBack = await expectStatus('teacher A read own student progress', 200, () => request('GET', `/Teacher/StudentProgress?studentId=${studentA._id}`, { token: loginA.token }));
    const matchingRecord = readBack.data?.records?.find((record) => record.growthFeedback?.trainingContent === marker);
    if (!matchingRecord || String(matchingRecord.teacher?.id) !== String(teacherA._id)) {
        throw new Error('saved progress was not read back with trusted teacher identity');
    }

    await expectStatus('teacher A class report path mismatch', 403, () => request('GET', `/Teacher/ClassSessionReports/${teacherB._id}?reportDate=2099-01-01`, { token: loginA.token }));
    await expectStatus('teacher A save own class report', 200, () => request('PUT', '/Teacher/ClassSessionReport', {
        token: loginA.token,
        body: { classId: classA._id, teacherId: teacherB._id, reportDate: '2099-01-01', trainingFocus: marker, classGroupCopy: marker },
    }));
    const reportReadBack = await expectStatus('teacher A read own class report', 200, () => request('GET', `/Teacher/ClassSessionReports/${teacherA._id}?reportDate=2099-01-01`, { token: loginA.token }));
    if (!reportReadBack.data?.data?.some((report) => report.classGroupCopy === marker && String(report.teacher) === String(teacherA._id))) {
        throw new Error('class report was not read back with token teacher identity');
    }

    const teacherBVisibility = await expectStatus('teacher B own courses', 200, () => request('GET', `/Teacher/DanceClasses/${teacherB._id}`, { token: loginB.token }));
    if (!Array.isArray(teacherBVisibility.data) || teacherBVisibility.data.some((item) => String(item._id) === String(classA._id))) {
        throw new Error('teacher B response exposed teacher A class');
    }

    console.log(JSON.stringify({ pass: true, results }, null, 2));
};

main()
    .catch((error) => {
        console.error(`Teacher web authz compatibility test failed: ${error.message}`);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
