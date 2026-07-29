const TRANSITION_PUBLIC_API_STATUSES = Object.freeze({
    PUBLIC_AUTH: 'PUBLIC_AUTH',
    SECURED_CORE: 'SECURED_CORE',
    RETIRED_410: 'RETIRED_410',
    BLOCKED_TRANSITION: 'BLOCKED_TRANSITION',
});

const ROUTE_INVENTORY = [
    'POST /AdminReg', 'POST /AdminLogin', 'GET /AdminList', 'POST /AdminCampus', 'PUT /AdminCampus/:id', 'DELETE /AdminCampus/:id',
    'GET /Admin/PrivateLessonSchedules', 'POST /Admin/PrivateLessonSchedule', 'PUT /Admin/PrivateLessonSchedule/:id', 'DELETE /Admin/PrivateLessonSchedule/:id',
    'GET /Admin/PrivateLessonReports', 'POST /Admin/PrivateLessonReport', 'PUT /Admin/PrivateLessonReport/:id', 'DELETE /Admin/PrivateLessonReport/:id', 'GET /Admin/:id',
    'POST /StudentReg', 'POST /StudentLogin', 'GET /Students/:id', 'GET /DanceStudents', 'POST /DanceStudent', 'PUT /DanceStudent/:id', 'DELETE /DanceStudent/:id', 'GET /Student/:id',
    'DELETE /Students/:id', 'DELETE /StudentsClass/:id', 'DELETE /Student/:id', 'PUT /Student/:id', 'PUT /UpdateExamResult/:id', 'PUT /StudentAttendance/:id',
    'PUT /RemoveAllStudentsSubAtten/:id', 'PUT /RemoveAllStudentsAtten/:id', 'PUT /RemoveStudentSubAtten/:id', 'PUT /RemoveStudentAtten/:id',
    'POST /TeacherReg', 'POST /TeacherLogin', 'GET /Teacher/Profile', 'PATCH /Teacher/Profile/Preferences', 'GET /TeacherList', 'POST /Teacher', 'GET /Teachers/:id',
    'POST /Workspace/Members/Leave', 'PATCH /Workspace/Members/:membershipId/Status',
    'POST /Workspace/OwnershipTransfers', 'POST /Workspace/OwnershipTransfers/:transferId/Confirm', 'PATCH /Account/Lifecycle',
    'GET /Workspace/MinorData/Declaration', 'PATCH /Workspace/MinorData/Declaration',
    'POST /Workspace/MinorData/Requests', 'PATCH /Workspace/MinorData/Requests/:requestId',
    'GET /Workspace/FirstUse/State', 'GET /Workspace/FirstUse/Invitations', 'POST /Workspace/FirstUse/Invitations',
    'PATCH /Workspace/FirstUse/Invitations/:inviteReference/Revoke', 'POST /Workspace/FirstUse/Invitations/:inviteReference/Reissue',
    'POST /Workspace/FirstUse/Classes',
    'POST /Workspace/FirstUse/Steps/ClassroomFact', 'POST /Workspace/FirstUse/Steps/Trace/:traceId',
    'POST /Workspace/FirstUse/Steps/ExternalOutput/:traceId',
    'GET /Teacher/LessonSnapshots', 'POST /Teacher/ParentFeedbackDraft',
    'POST /Teacher/InternalAIDraft/ClassGroup', 'POST /Teacher/InternalAIDraft/IndividualParent',
    'PATCH /Teacher/InternalAIDraft/:traceId', 'POST /Teacher/InternalAIDraft/:traceId/Confirm',
    'POST /Teacher/ExternalOutputAttempt',
    'GET /Teacher/ClassSessionReports/:teacherId', 'PUT /Teacher/ClassSessionReport',
    'GET /Teacher/PrivateLessonReports/:teacherId', 'GET /Teacher/PrivateLessonSchedules/:teacherId', 'GET /Teacher/StudentProgress',
    'POST /Teacher/StudentProgress', 'PATCH /Teacher/StudentProgress/:id',
    'POST /Teacher/PrivateLessonSchedule', 'PUT /Teacher/PrivateLessonSchedule/:id', 'DELETE /Teacher/PrivateLessonSchedule/:id',
    'POST /Teacher/PrivateLessonReport', 'PUT /Teacher/PrivateLessonReport/:id', 'DELETE /Teacher/PrivateLessonReport/:id', 'GET /Teacher/:id',
    'DELETE /Teachers/:id', 'DELETE /TeachersClass/:id', 'DELETE /Teacher/:id', 'PUT /TeacherSubject', 'PUT /Teacher/:id', 'POST /TeacherAttendance/:id',
    'POST /NoticeCreate', 'GET /NoticeList/:id', 'DELETE /Notices/:id', 'DELETE /Notice/:id', 'PUT /Notice/:id', 'POST /ComplainCreate', 'GET /ComplainList/:id',
    'POST /SclassCreate', 'GET /SclassList/:id', 'GET /Sclass/:id', 'GET /Sclass/Students/:id', 'DELETE /Sclasses/:id', 'DELETE /Sclass/:id',
    'POST /SubjectCreate', 'GET /AllSubjects/:id', 'GET /ClassSubjects/:id', 'GET /FreeSubjectList/:id', 'GET /Subject/:id', 'DELETE /Subject/:id', 'DELETE /Subjects/:id', 'DELETE /SubjectsClass/:id',
    'POST /DanceClassCreate', 'GET /DanceClassListAll', 'GET /DanceClassList/:id', 'GET /Teacher/DanceClasses/:teacherId', 'POST /Teacher/DanceClasses',
    'PUT /Teacher/DanceClasses/:id/schedule', 'DELETE /Teacher/DanceClasses/:id', 'POST /Teacher/DanceClass/Students/:id', 'PATCH /Teacher/DanceClasses/students/:id',
    'GET /DanceClass/Students/:id', 'POST /DanceClass/Students/:id', 'GET /DanceClass/:id', 'PUT /DanceClass/:id/basic', 'PUT /DanceClass/:id/schedule', 'DELETE /DanceClass/:id',
    'POST /SkillCategoryCreate', 'GET /SkillCategoryList/:id', 'GET /SkillCategory/:id', 'DELETE /SkillCategory/:id',
    'POST /DanceActionCreate', 'GET /DanceActionList/:id', 'GET /DanceActions/:schoolId/:categoryId', 'DELETE /DanceAction/:id',
    'POST /ParentReg', 'POST /ParentLogin', 'GET /Parents/:id', 'PUT /ParentBind/:id', 'DELETE /ParentUnbind/:parentId/:studentId',
    'GET /miniapp/parent/me', 'GET /miniapp/parent/students', 'GET /miniapp/parent/students/:studentId', 'GET /miniapp/parent/students/:studentId/progress', 'GET /miniapp/parent/students/:studentId/report',
    'GET /miniapp/dance/classes', 'GET /miniapp/dance/classes/:classId', 'GET /miniapp/dance/skill-categories', 'GET /miniapp/dance/actions',
    'POST /ProgressCreate', 'GET /Progress/Student/:studentId', 'GET /Teacher/DanceClass/:classId/StudentProgress', 'GET /Admin/DanceClass/:classId/StudentProgress',
    'PATCH /Progress/:id/InternalAdviceCard', 'PATCH /Progress/:id/Makeup', 'DELETE /Progress/:id', 'GET /Progress/Report/:studentId/:parentId', 'GET /health',
];

const ROUTE_STATUS_ASSIGNMENTS = Object.freeze({
    [TRANSITION_PUBLIC_API_STATUSES.PUBLIC_AUTH]: [
        'POST /AdminLogin', 'POST /TeacherLogin', 'GET /health',
    ],
    [TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE]: [
        'GET /Admin/:id', 'GET /DanceStudents', 'GET /Teacher/Profile', 'PATCH /Teacher/Profile/Preferences', 'GET /TeacherList',
        'POST /Workspace/Members/Leave', 'PATCH /Workspace/Members/:membershipId/Status',
        'POST /Workspace/OwnershipTransfers', 'POST /Workspace/OwnershipTransfers/:transferId/Confirm', 'PATCH /Account/Lifecycle',
        'GET /Workspace/MinorData/Declaration', 'PATCH /Workspace/MinorData/Declaration',
        'POST /Workspace/MinorData/Requests', 'PATCH /Workspace/MinorData/Requests/:requestId',
        'GET /Workspace/FirstUse/State', 'GET /Workspace/FirstUse/Invitations', 'POST /Workspace/FirstUse/Invitations',
        'PATCH /Workspace/FirstUse/Invitations/:inviteReference/Revoke', 'POST /Workspace/FirstUse/Invitations/:inviteReference/Reissue',
        'POST /Workspace/FirstUse/Classes',
        'POST /Workspace/FirstUse/Steps/ClassroomFact', 'POST /Workspace/FirstUse/Steps/Trace/:traceId',
        'POST /Workspace/FirstUse/Steps/ExternalOutput/:traceId',
        'POST /Teacher/ParentFeedbackDraft',
        'POST /Teacher/InternalAIDraft/ClassGroup', 'POST /Teacher/InternalAIDraft/IndividualParent',
        'PATCH /Teacher/InternalAIDraft/:traceId', 'POST /Teacher/InternalAIDraft/:traceId/Confirm',
        'POST /Teacher/ExternalOutputAttempt',
        'GET /Teacher/ClassSessionReports/:teacherId', 'PUT /Teacher/ClassSessionReport',
        'GET /Teacher/StudentProgress', 'POST /Teacher/StudentProgress', 'PATCH /Teacher/StudentProgress/:id', 'PATCH /Progress/:id/Makeup', 'GET /Teacher/:id',
        'GET /Teacher/PrivateLessonReports/:teacherId', 'GET /Teacher/PrivateLessonSchedules/:teacherId',
        'POST /Teacher/PrivateLessonSchedule', 'PUT /Teacher/PrivateLessonSchedule/:id', 'DELETE /Teacher/PrivateLessonSchedule/:id',
        'POST /Teacher/PrivateLessonReport', 'PUT /Teacher/PrivateLessonReport/:id', 'DELETE /Teacher/PrivateLessonReport/:id',
        'GET /DanceClassListAll', 'GET /Teacher/DanceClasses/:teacherId', 'GET /DanceClass/Students/:id',
        'GET /DanceClass/:id', 'GET /Teacher/DanceClass/:classId/StudentProgress',
    ],
    [TRANSITION_PUBLIC_API_STATUSES.RETIRED_410]: [
        'POST /AdminReg', 'GET /AdminList', 'POST /AdminCampus', 'PUT /AdminCampus/:id', 'DELETE /AdminCampus/:id',
        'GET /Students/:id', 'GET /Student/:id', 'DELETE /Students/:id', 'DELETE /StudentsClass/:id',
        'PUT /RemoveAllStudentsSubAtten/:id', 'PUT /RemoveAllStudentsAtten/:id', 'GET /Teachers/:id',
        'DELETE /Teachers/:id', 'DELETE /TeachersClass/:id', 'GET /ComplainList/:id', 'DELETE /Sclasses/:id',
        'DELETE /Sclass/:id', 'DELETE /Subjects/:id', 'DELETE /SubjectsClass/:id', 'GET /DanceClassList/:id',
        'GET /Progress/Student/:studentId',
    ],
});

const routeKey = ({ method, path }) => `${String(method).toUpperCase()} ${path}`;

const parseRouteKey = (key) => {
    const [method, path, extra] = String(key).trim().split(/\s+/);
    if (!method || !path || extra || !/^[A-Z]+$/.test(method) || !path.startsWith('/')) {
        throw new Error(`Invalid transition API route key: ${key}`);
    }
    return { method, path };
};

const buildTransitionPublicApiPolicy = (inventory = ROUTE_INVENTORY, assignments = ROUTE_STATUS_ASSIGNMENTS) => {
    if (!Array.isArray(inventory) || inventory.length === 0) throw new Error('Transition API policy inventory must not be empty');
    const inventoryByKey = new Map();
    for (const rawRoute of inventory) {
        const route = typeof rawRoute === 'string' ? parseRouteKey(rawRoute) : rawRoute;
        const key = routeKey(route);
        if (inventoryByKey.has(key)) throw new Error(`Duplicate transition API inventory route: ${key}`);
        inventoryByKey.set(key, { method: String(route.method).toUpperCase(), path: route.path });
    }

    const assignedStatuses = new Map();
    for (const [status, keys] of Object.entries(assignments || {})) {
        if (!Object.values(TRANSITION_PUBLIC_API_STATUSES).includes(status)) throw new Error(`Unknown transition API status: ${status}`);
        if (!Array.isArray(keys)) throw new Error(`Transition API assignment must be an array: ${status}`);
        for (const key of keys) {
            if (!inventoryByKey.has(key)) throw new Error(`Transition API assignment is not in inventory: ${key}`);
            if (assignedStatuses.has(key)) throw new Error(`Conflicting transition API statuses for route: ${key}`);
            assignedStatuses.set(key, status);
        }
    }

    return [...inventoryByKey.entries()].map(([key, route]) => ({
        ...route,
        status: assignedStatuses.get(key) || TRANSITION_PUBLIC_API_STATUSES.BLOCKED_TRANSITION,
    }));
};

const TRANSITION_PUBLIC_API_POLICY = Object.freeze(buildTransitionPublicApiPolicy());

const assertTransitionPolicyCoversRoutes = (mountedRoutes, policy = TRANSITION_PUBLIC_API_POLICY) => {
    if (!Array.isArray(mountedRoutes) || mountedRoutes.length === 0) throw new Error('Mounted transition API routes must not be empty');
    const mounted = new Set(mountedRoutes.map(routeKey));
    const classified = new Set(policy.map(routeKey));
    const missing = [...mounted].filter((key) => !classified.has(key));
    const stale = [...classified].filter((key) => !mounted.has(key));
    if (missing.length > 0 || stale.length > 0) {
        throw new Error(`Transition API policy coverage mismatch: missing=${missing.join(',') || 'none'} stale=${stale.join(',') || 'none'}`);
    }
    return true;
};

const routePathMatches = (pattern, requestPath) => {
    const patternSegments = pattern.split('/').filter(Boolean);
    const requestSegments = requestPath.split('/').filter(Boolean);
    if (patternSegments.length !== requestSegments.length) return false;
    return patternSegments.every((segment, index) => segment.startsWith(':')
        ? requestSegments[index].length > 0
        : segment === requestSegments[index]);
};

const findTransitionPublicApiPolicy = (method, requestPath, policy = TRANSITION_PUBLIC_API_POLICY) => (
    policy.find((entry) => entry.method === String(method).toUpperCase()
        && routePathMatches(entry.path, requestPath)) || null
);

const getTransitionPolicyStatistics = (policy = TRANSITION_PUBLIC_API_POLICY) => policy.reduce((stats, entry) => {
    stats[entry.status] = (stats[entry.status] || 0) + 1;
    return stats;
}, Object.fromEntries(Object.values(TRANSITION_PUBLIC_API_STATUSES).map((status) => [status, 0])));

module.exports = {
    TRANSITION_PUBLIC_API_STATUSES,
    ROUTE_INVENTORY,
    ROUTE_STATUS_ASSIGNMENTS,
    TRANSITION_PUBLIC_API_POLICY,
    buildTransitionPublicApiPolicy,
    assertTransitionPolicyCoversRoutes,
    findTransitionPublicApiPolicy,
    getTransitionPolicyStatistics,
    routePathMatches,
};
