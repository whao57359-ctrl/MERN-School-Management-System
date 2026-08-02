#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const Module = require('module');

const backendRoot = path.resolve(__dirname, '..');
const id = (value) => Number(value).toString(16).padStart(24, '0');
const ids = {
    schoolA: id(1),
    schoolB: id(2),
    teacherA: id(11),
    teacherB: id(12),
    classA: id(21),
    classOtherTeacher: id(22),
    classOtherWorkspace: id(23),
    studentA: id(31),
    studentOtherTeacher: id(32),
    studentOtherWorkspace: id(33),
};

const clone = (value) => JSON.parse(JSON.stringify(value));
const sameId = (left, right) => String(left?._id || left?.id || left || '') === String(right?._id || right?.id || right || '');
const matches = (document, query = {}) => Object.entries(query).every(([key, expected]) => {
    const actual = document?.[key];
    if (expected && typeof expected === 'object' && Array.isArray(expected.$in)) {
        return expected.$in.some((candidate) => sameId(actual, candidate));
    }
    return sameId(actual, expected) || actual === expected;
});

const populatedDocument = (document) => {
    const copy = clone(document);
    return {
        ...copy,
        populate() { return this; },
        toObject() { return clone(copy); },
    };
};

const createResponse = () => ({
    statusCode: 200,
    body: undefined,
    status(statusCode) {
        this.statusCode = statusCode;
        return this;
    },
    send(body) {
        this.body = body;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    },
});

const invoke = async (controller, request) => {
    const response = createResponse();
    await controller(request, response);
    return response;
};

const trustedContext = (teacherId = ids.teacherA, schoolId = ids.schoolA) => ({
    legacy: { teacherId, schoolId },
});

const createModels = () => {
    const state = {
        teachers: [
            { _id: ids.teacherA, school: ids.schoolA, role: 'Teacher', name: 'Teacher A' },
            { _id: ids.teacherB, school: ids.schoolA, role: 'Teacher', name: 'Teacher B' },
        ],
        classes: [
            {
                _id: ids.classA,
                danceClassName: 'Existing A',
                danceStyle: '拉丁舞',
                level: '初级',
                school: ids.schoolA,
                teacher: ids.teacherA,
                weeklyScheduleSlots: [{ dayOfWeek: '周一', startTime: '10:00', endTime: '11:00' },],
            },
            {
                _id: ids.classOtherTeacher,
                danceClassName: 'Other Teacher A',
                danceStyle: '拉丁舞',
                level: '初级',
                school: ids.schoolA,
                teacher: ids.teacherB,
                weeklyScheduleSlots: [{ dayOfWeek: '周二', startTime: '10:00', endTime: '11:00' },],
            },
            {
                _id: ids.classOtherWorkspace,
                danceClassName: 'Other Workspace B',
                danceStyle: '拉丁舞',
                level: '初级',
                school: ids.schoolB,
                teacher: ids.teacherB,
                weeklyScheduleSlots: [{ dayOfWeek: '周三', startTime: '10:00', endTime: '11:00' },],
            },
        ],
        students: [
            { _id: ids.studentA, name: 'Synthetic A', danceClass: ids.classA, school: ids.schoolA, project: '拉丁舞', status: 'active' },
            { _id: ids.studentOtherTeacher, name: 'Synthetic Other Teacher', danceClass: ids.classOtherTeacher, school: ids.schoolA, project: '拉丁舞', status: 'active' },
            { _id: ids.studentOtherWorkspace, name: 'Synthetic Other Workspace', danceClass: ids.classOtherWorkspace, school: ids.schoolB, project: '拉丁舞', status: 'active' },
        ],
        danceClassQueries: [],
    };
    let nextClass = 100;
    let nextStudent = 200;

    const DanceClass = {
        findOne: async (query) => {
            state.danceClassQueries.push(clone(query));
            const found = state.classes.find((item) => matches(item, query));
            return found ? clone(found) : null;
        },
        create: async (document) => {
            const created = { _id: id(nextClass++), ...clone(document) };
            state.classes.push(created);
            return clone(created);
        },
        findById: (classId) => {
            const found = state.classes.find((item) => sameId(item._id, classId));
            return populatedDocument(found || { _id: classId });
        },
        findOneAndUpdate: (query, update) => {
            const found = state.classes.find((item) => matches(item, query));
            if (!found) return null;
            Object.assign(found, clone(update));
            return populatedDocument(found);
        },
    };

    function Student(document) {
        Object.assign(this, clone(document));
    }
    Student.prototype.save = async function save() {
        const created = { _id: id(nextStudent++), ...clone(this) };
        delete created.save;
        state.students.push(created);
        return populatedDocument(created);
    };
    Student.findById = (studentId) => ({
        select: async () => clone(state.students.find((item) => sameId(item._id, studentId)) || null),
    });
    Student.findOneAndUpdate = (query, update) => {
        const found = state.students.find((item) => matches(item, query));
        if (!found) return null;
        Object.assign(found, clone(update?.$set || update));
        return populatedDocument(found);
    };

    const Teacher = {
        findOne: (query) => ({
            select: async () => clone(state.teachers.find((item) => matches(item, query)) || null),
        }),
        find: () => ({ select: async () => [] }),
    };

    return {
        state,
        modules: {
            mongoose: { Types: { ObjectId: { isValid: (value) => /^[0-9a-f]{24}$/i.test(String(value || '')) } } },
            DanceClass,
            Student,
            StudentProgress: {},
            Admin: { findById: async () => null },
            Teacher,
            Subject: {},
        },
    };
};

const loadControllers = (modules) => {
    const danceControllerPath = path.join(backendRoot, 'controllers/danceClass-controller.js');
    const studentControllerPath = path.join(backendRoot, 'controllers/student_controller.js');
    const originalLoad = Module._load;
    Module._load = function load(request, parent, isMain) {
        if (request === 'mongoose') return modules.mongoose;
        if (request === 'bcrypt') return {};
        if (request.endsWith('/models/danceClassSchema.js')) return modules.DanceClass;
        if (request.endsWith('/models/studentSchema.js')) return modules.Student;
        if (request.endsWith('/models/studentProgressSchema.js')) return modules.StudentProgress;
        if (request.endsWith('/models/adminSchema.js')) return modules.Admin;
        if (request.endsWith('/models/teacherSchema.js')) return modules.Teacher;
        if (request.endsWith('/models/subjectSchema.js')) return modules.Subject;
        if (request.endsWith('/utils/generateToken')) return () => 'synthetic-token';
        return originalLoad.call(this, request, parent, isMain);
    };
    try {
        delete require.cache[require.resolve(danceControllerPath)];
        delete require.cache[require.resolve(studentControllerPath)];
        return {
            dance: require(danceControllerPath),
            student: require(studentControllerPath),
        };
    } finally {
        Module._load = originalLoad;
        delete require.cache[require.resolve(danceControllerPath)];
        delete require.cache[require.resolve(studentControllerPath)];
    }
};

const assertRouteContracts = () => {
    const routeSource = fs.readFileSync(path.join(backendRoot, 'routes/route.js'), 'utf8');
    const minorDataSource = fs.readFileSync(path.join(backendRoot, 'services/minorDataComplianceService.js'), 'utf8');
    const requiredRoutes = [
        "router.post('/Teacher/DanceClasses', authenticateToken, requireRole(\"Teacher\"), teacherDanceClassCreate);",
        "router.put('/Teacher/DanceClasses/:id/schedule', authenticateToken, requireRole(\"Teacher\"), teacherUpdateDanceClassSchedule);",
        "router.post('/Teacher/DanceClass/Students/:id', authenticateToken, requireRole(\"Teacher\"), minorDataGate(\"DANCE_CLASS_PARAM\"), createTeacherDanceClassStudent);",
        "router.patch('/Teacher/DanceClasses/students/:id', authenticateToken, requireRole(\"Teacher\"), minorDataGate(\"STUDENT_PARAM\"), teacherUpdateDanceStudent);",
    ];
    if (!requiredRoutes.every((line) => routeSource.includes(line))) {
        throw new Error('teacher self-service routes lost authentication, membership context, or minor-data gate middleware');
    }
    if (routeSource.includes("router.delete('/Teacher/DanceClasses/:id', authenticateToken, requireRole(\"Teacher\"), minorDataGate")) {
        throw new Error('class deletion unexpectedly acquired an allowed self-service minor-data route');
    }
    const declarationMarkers = [
        'if (actor.membershipRole !== "OWNER")',
        'workspace: actor.workspaceId',
        'confirmedByAccount: actor.accountId',
        'confirmedByMembership: actor.membershipId',
        'confirmedAt: now',
        'status: "ACTIVE"',
        'lifecycleVersion: declaration.lifecycleVersion || 0',
        'canConfirmOrHandle: actor.membershipRole === "OWNER"',
        'MINOR_DATA_AUTHORIZATION_REQUIRED',
    ];
    if (!declarationMarkers.every((marker) => minorDataSource.includes(marker))) {
        throw new Error('minor-data declaration lost its Owner, Account, Workspace, active-state, or fail-closed contract');
    }
};

const main = async () => {
    assertRouteContracts();
    const { state, modules } = createModels();
    const { dance, student } = loadControllers(modules);
    const forgedTeacherFields = {
        teacherId: ids.teacherB,
        teacherEmail: 'forged@example.invalid',
        teacherName: 'Forged Teacher',
        teacher: ids.teacherB,
        school: ids.schoolB,
        workspaceId: 'forged-workspace',
    };

    const createdClass = await invoke(dance.teacherDanceClassCreate, {
        workspaceContext: trustedContext(),
        user: { id: ids.teacherB, school: ids.schoolB },
        body: { danceClassName: 'Synthetic First Class', danceStyle: '拉丁舞', level: '初级', ...forgedTeacherFields },
    });
    if (createdClass.statusCode !== 201) throw new Error(`trusted empty-teacher class creation expected 201, received ${createdClass.statusCode}`);
    const ownClass = state.classes.find((item) => item.danceClassName === 'Synthetic First Class');
    if (!ownClass || !sameId(ownClass.teacher, ids.teacherA) || !sameId(ownClass.school, ids.schoolA)) {
        throw new Error('class creation trusted a client teacher or workspace field');
    }

    const ownSchedule = await invoke(dance.teacherUpdateDanceClassSchedule, {
        workspaceContext: trustedContext(),
        body: { weeklyScheduleSlots: [{ dayOfWeek: '周四', startTime: '15:00', endTime: '16:00' }], ...forgedTeacherFields },
        params: { id: ids.classA },
    });
    if (ownSchedule.statusCode !== 200 || state.classes.find((item) => sameId(item._id, ids.classA)).weeklyScheduleSlots[0].dayOfWeek !== '周四') {
        throw new Error('current teacher could not update only the owned fixed schedule');
    }
    const otherTeacherSchedule = await invoke(dance.teacherUpdateDanceClassSchedule, {
        workspaceContext: trustedContext(),
        body: { weeklyScheduleSlots: [{ dayOfWeek: '周四', startTime: '15:00', endTime: '16:00' }], ...forgedTeacherFields },
        params: { id: ids.classOtherTeacher },
    });
    const otherWorkspaceSchedule = await invoke(dance.teacherUpdateDanceClassSchedule, {
        workspaceContext: trustedContext(),
        body: { weeklyScheduleSlots: [{ dayOfWeek: '周四', startTime: '15:00', endTime: '16:00' }], ...forgedTeacherFields },
        params: { id: ids.classOtherWorkspace },
    });
    if (otherTeacherSchedule.statusCode !== 403 || otherWorkspaceSchedule.statusCode !== 403) {
        throw new Error('schedule update crossed teacher or Workspace ownership');
    }

    const createdStudent = await invoke(dance.createTeacherDanceClassStudent, {
        workspaceContext: trustedContext(),
        user: { id: ids.teacherB, school: ids.schoolB },
        params: { id: ids.classA },
        body: { name: 'Synthetic New Student', project: '拉丁舞', status: 'active', ...forgedTeacherFields },
    });
    const ownStudent = state.students.find((item) => item.name === 'Synthetic New Student');
    if (createdStudent.statusCode !== 201 || !ownStudent || !sameId(ownStudent.danceClass, ids.classA) || !sameId(ownStudent.school, ids.schoolA)) {
        throw new Error('student creation did not bind to the owned class and trusted Workspace school');
    }
    const createQuery = state.danceClassQueries.at(-1);
    if (!sameId(createQuery?.teacher, ids.teacherA) || !sameId(createQuery?.school, ids.schoolA) || createQuery?.teacher?.$in) {
        throw new Error('student creation query did not use exact trusted teacher and Workspace school ownership');
    }
    const otherTeacherStudent = await invoke(dance.createTeacherDanceClassStudent, {
        workspaceContext: trustedContext(),
        params: { id: ids.classOtherTeacher },
        body: { name: 'Rejected Other Teacher', ...forgedTeacherFields },
    });
    const otherWorkspaceStudent = await invoke(dance.createTeacherDanceClassStudent, {
        workspaceContext: trustedContext(),
        params: { id: ids.classOtherWorkspace },
        body: { name: 'Rejected Other Workspace', ...forgedTeacherFields },
    });
    if (otherTeacherStudent.statusCode !== 403 || otherWorkspaceStudent.statusCode !== 403) {
        throw new Error('student creation crossed teacher or Workspace ownership');
    }

    const ownStudentUpdate = await invoke(student.teacherUpdateDanceStudent, {
        workspaceContext: trustedContext(),
        params: { id: ids.studentA },
        body: { name: 'Synthetic A Updated', status: 'paused', danceClass: ids.classOtherWorkspace, school: ids.schoolB, ...forgedTeacherFields },
    });
    const savedStudent = state.students.find((item) => sameId(item._id, ids.studentA));
    if (ownStudentUpdate.statusCode !== 200 || savedStudent.status !== 'paused' || !sameId(savedStudent.danceClass, ids.classA)) {
        throw new Error('owned student edit or pause regressed its class binding');
    }
    const otherTeacherStudentUpdate = await invoke(student.teacherUpdateDanceStudent, {
        workspaceContext: trustedContext(),
        params: { id: ids.studentOtherTeacher },
        body: { name: 'Must Not Update', status: 'paused', ...forgedTeacherFields },
    });
    const otherWorkspaceStudentUpdate = await invoke(student.teacherUpdateDanceStudent, {
        workspaceContext: trustedContext(),
        params: { id: ids.studentOtherWorkspace },
        body: { name: 'Must Not Update', status: 'paused', ...forgedTeacherFields },
    });
    if (otherTeacherStudentUpdate.statusCode !== 403 || otherWorkspaceStudentUpdate.statusCode !== 403) {
        throw new Error('student edit crossed teacher or Workspace ownership');
    }

    const missingContextChecks = await Promise.all([
        invoke(dance.teacherDanceClassCreate, { body: { danceClassName: 'No Context', danceStyle: '拉丁舞', level: '初级' } }),
        invoke(dance.teacherUpdateDanceClassSchedule, { body: { weeklyScheduleSlots: [{ dayOfWeek: '周一', startTime: '10:00', endTime: '11:00' }] }, params: { id: ids.classA } }),
        invoke(dance.createTeacherDanceClassStudent, { body: { name: 'No Context' }, params: { id: ids.classA } }),
        invoke(student.teacherUpdateDanceStudent, { body: { name: 'No Context' }, params: { id: ids.studentA } }),
    ]);
    if (!missingContextChecks.every((response) => response.statusCode === 401)) {
        throw new Error('missing Workspace/Membership context did not fail closed before any self-service write');
    }

    console.log('Teacher self-management controller contract passed: trusted ownership, forged identity rejection, and cross-Workspace denial.');
};

main().catch((error) => {
    console.error(`Teacher self-management controller contract failed: ${error.message}`);
    process.exitCode = 1;
});
