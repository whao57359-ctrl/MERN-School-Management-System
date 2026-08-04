const router = require('express').Router();

// const { adminRegister, adminLogIn, deleteAdmin, getAdminDetail, updateAdmin } = require('../controllers/admin-controller.js');

const { adminRegister, adminLogIn, getAdminDetail, adminList, createAdminCampus, updateAdminCampus, deleteAdminCampus} = require('../controllers/admin-controller.js');

const { sclassCreate, sclassList, getSclassDetail, getSclassStudents } = require('../controllers/class-controller.js');
const { complainCreate } = require('../controllers/complain-controller.js');
const { noticeCreate, noticeList, deleteNotices, deleteNotice, updateNotice } = require('../controllers/notice-controller.js');
const {
    studentRegister,
    studentLogIn,
    getDanceStudents,
    createDanceStudent,
    updateDanceStudent,
    teacherUpdateDanceStudent,
    deleteDanceStudent,
    deleteStudent,
    updateStudent,
    studentAttendance,
    updateExamResult,
    removeStudentAttendanceBySubject,
    removeStudentAttendance } = require('../controllers/student_controller.js');
const { subjectCreate, classSubjects, getSubjectDetail, deleteSubject, freeSubjectList, allSubjects } = require('../controllers/subject-controller.js');
const { teacherRegister, teacherLogIn, teacherList, createTeacher, getTeacherDetail, updateTeacherBasicInfo, deleteTeacher, updateTeacherSubject, teacherAttendance, getTeacherProfile, updateTeacherPreferences } = require('../controllers/teacher-controller.js');
const { getTeacherLessonSnapshots } = require('../controllers/lessonSnapshotController.js');
const { getTeacherClassSessionReports, upsertTeacherClassSessionReport } = require('../controllers/classSessionReport-controller.js');
const { generateTeacherParentFeedbackDraft } = require('../controllers/parentFeedbackDraft-controller.js');
const {
    createClassGroupDraft,
    createIndividualParentDraft,
    updateDraft: updateAiDraftTrace,
    confirmDraft: confirmAiDraftTrace,
} = require('../controllers/aiDraftTrace-controller.js');
const { rejectTeacherExternalOutput } = require('../controllers/externalOutput-controller.js');
const { getTeacherPrivateLessonReports, getAdminPrivateLessonReports, createPrivateLessonReport, updatePrivateLessonReport, deletePrivateLessonReport } = require('../controllers/privateLessonReport-controller.js');
const { getAdminPrivateLessonSchedules, getTeacherPrivateLessonSchedules, createPrivateLessonSchedule, updatePrivateLessonSchedule, deletePrivateLessonSchedule, createTeacherPrivateLessonSchedule, updateTeacherPrivateLessonSchedule, deleteTeacherPrivateLessonSchedule } = require('../controllers/privateLessonSchedule-controller.js');

const { danceClassCreate, teacherDanceClassCreate, danceClassListAll, getDanceClassDetail, getDanceClassStudents, updateDanceClassBasicInfo, createDanceClassStudent, createTeacherDanceClassStudent, updateDanceClassSchedule, teacherUpdateDanceClassSchedule, teacherDanceClassList, teacherDeleteDanceClass, deleteDanceClass } = require('../controllers/danceClass-controller.js');
const { skillCategoryCreate, skillCategoryList, getSkillCategoryDetail, deleteSkillCategory } = require('../controllers/skillCategory-controller.js');
const { danceActionCreate, danceActionList, danceActionsByCategory, deleteDanceAction } = require('../controllers/danceAction-controller.js');
const { parentRegister, parentLogIn, getParents, bindChild, unbindChild } = require('../controllers/parent-controller.js');
const { getMiniappParentMe, getMiniappParentStudents, getMiniappParentStudentDetail, getMiniappParentStudentProgress, getMiniappParentStudentReport } = require('../controllers/miniappParentController.js');
const { getMiniappDanceClasses, getMiniappDanceClassDetail, getMiniappSkillCategories, getMiniappDanceActions } = require('../controllers/miniappDanceController.js');
const { progressCreate, updateTeacherStudentProgress, progressReport, progressListByClass, progressListByTeacher, deleteStudentProgress, updateInternalAdviceCard, updateMakeupStatus } = require('../controllers/studentProgress-controller.js');
const { parentAuth, requireRole, authenticateToken } = require('../middleware/auth.js');
const { requireParent, requireParentOwnedStudent } = require('../middleware/miniappParentAuth.js');
const { quarantineLegacyDestructiveRoute } = require('./legacyDestructiveRouteQuarantine.js');
const { createProductionAdminLoginAllowlistGate } = require('../security/productionRuntimePolicy.js');
const {
    confirmOwnershipTransferByTarget,
    createOwnershipTransfer,
    leaveCurrentWorkspace,
    updateCurrentAccountLifecycle,
    updateWorkspaceMembershipStatus,
} = require('../controllers/workspace-lifecycle-controller.js');
const {
    changeDeclaration,
    getOverview: getMinorDataComplianceOverview,
    handleProcessingRequest,
    recordProcessingRequest,
} = require('../controllers/minorDataCompliance-controller.js');
const {
    createClass: createFirstUseClass,
    createInvitation: createFirstUseInvitation,
    enterExternalOutputGate: enterFirstUseExternalOutputGate,
    getState: getFirstUseState,
    listInvitations: listFirstUseInvitations,
    linkClassroomFact: linkFirstUseClassroomFact,
    linkConfirmedTrace: linkFirstUseConfirmedTrace,
    reissueInvitation: reissueFirstUseInvitation,
    revokeInvitation: revokeFirstUseInvitation,
} = require('../controllers/firstUseOnboarding-controller.js');
const { createMinorDataProtectionGate } = require('../services/minorDataComplianceService.js');

const isStaging = process.env.NODE_ENV === 'staging';
const isProduction = process.env.NODE_ENV === 'production';
const isPublicRegisterDisabled = (
    (isStaging && process.env.STAGING_DISABLE_PUBLIC_REGISTER === 'true')
    || (isProduction && process.env.PUBLIC_REGISTER_DISABLED === 'true')
);
const isGuestLoginDisabled = (
    (isStaging && process.env.STAGING_DISABLE_GUEST_LOGIN === 'true')
    || (isProduction && process.env.GUEST_LOGIN_DISABLED === 'true')
);
const requireApprovedAdminLogin = createProductionAdminLoginAllowlistGate();
const minorDataGate = (target) => createMinorDataProtectionGate({ target });

const rejectPublicRegister = (req, res, next) => {
    if (!isPublicRegisterDisabled) {
        next();
        return;
    }

    res.status(403).json({ message: 'Public registration is disabled.' });
};

const normalizeValue = (value) => (
    typeof value === 'string' ? value.trim().toLowerCase() : ''
);

const isKnownGuestLogin = (role, body = {}) => {
    if (role === 'Admin') {
        return normalizeValue(body.email) === 'yogendra@12';
    }

    if (role === 'Teacher') {
        return normalizeValue(body.email) === 'tony@12';
    }

    if (role === 'Student') {
        return String(body.rollNum || '').trim() === '1'
            && normalizeValue(body.studentName) === 'dipesh awasthi';
    }

    return false;
};

const rejectGuestLogin = (role) => (req, res, next) => {
    if (!isGuestLoginDisabled || !isKnownGuestLogin(role, req.body)) {
        next();
        return;
    }

    res.status(403).json({ message: 'Guest login is disabled.' });
};

// Admin
router.post('/AdminReg', quarantineLegacyDestructiveRoute);
router.post('/AdminLogin', rejectGuestLogin('Admin'), requireApprovedAdminLogin, adminLogIn);

router.get("/AdminList", quarantineLegacyDestructiveRoute)
router.post("/AdminCampus", quarantineLegacyDestructiveRoute)
router.put("/AdminCampus/:id", quarantineLegacyDestructiveRoute)
router.delete("/AdminCampus/:id", quarantineLegacyDestructiveRoute)
router.get('/Admin/PrivateLessonSchedules', requireRole("Admin"), getAdminPrivateLessonSchedules);
router.post('/Admin/PrivateLessonSchedule', requireRole("Admin"), createPrivateLessonSchedule);
router.put('/Admin/PrivateLessonSchedule/:id', requireRole("Admin"), updatePrivateLessonSchedule);
router.delete('/Admin/PrivateLessonSchedule/:id', requireRole("Admin"), deletePrivateLessonSchedule);
router.get('/Admin/PrivateLessonReports', requireRole("Admin"), getAdminPrivateLessonReports);
router.post('/Admin/PrivateLessonReport', requireRole("Admin"), createPrivateLessonReport);
router.put('/Admin/PrivateLessonReport/:id', requireRole("Admin"), updatePrivateLessonReport);
router.delete('/Admin/PrivateLessonReport/:id', requireRole("Admin"), deletePrivateLessonReport);
router.get("/Admin/:id", authenticateToken, requireRole("Admin"), getAdminDetail)
// router.delete("/Admin/:id", deleteAdmin)

// router.put("/Admin/:id", updateAdmin)

// Student

router.post('/StudentReg', rejectPublicRegister, studentRegister);
router.post('/StudentLogin', rejectGuestLogin('Student'), studentLogIn)

router.get("/Students/:id", quarantineLegacyDestructiveRoute)
router.get("/DanceStudents", authenticateToken, requireRole("Admin"), minorDataGate("WORKSPACE"), getDanceStudents)
router.post("/DanceStudent", requireRole("Admin"), createDanceStudent)
router.put("/DanceStudent/:id", requireRole("Admin"), updateDanceStudent)
router.delete("/DanceStudent/:id", requireRole("Admin"), deleteDanceStudent)
router.get("/Student/:id", quarantineLegacyDestructiveRoute)

router.delete("/Students/:id", quarantineLegacyDestructiveRoute)
router.delete("/StudentsClass/:id", quarantineLegacyDestructiveRoute)
router.delete("/Student/:id", deleteStudent)

router.put("/Student/:id", updateStudent)

router.put('/UpdateExamResult/:id', updateExamResult)

router.put('/StudentAttendance/:id', studentAttendance)

router.put('/RemoveAllStudentsSubAtten/:id', quarantineLegacyDestructiveRoute);
router.put('/RemoveAllStudentsAtten/:id', quarantineLegacyDestructiveRoute);

router.put('/RemoveStudentSubAtten/:id', removeStudentAttendanceBySubject);
router.put('/RemoveStudentAtten/:id', removeStudentAttendance)

// Teacher

router.post('/TeacherReg', rejectPublicRegister, teacherRegister);
router.post('/TeacherLogin', rejectGuestLogin('Teacher'), teacherLogIn)
router.get('/Teacher/Profile', authenticateToken, requireRole("Teacher"), getTeacherProfile);
router.patch('/Teacher/Profile/Preferences', authenticateToken, requireRole("Teacher"), updateTeacherPreferences);
router.post('/Workspace/Members/Leave', authenticateToken, requireRole("Teacher"), leaveCurrentWorkspace);
router.patch('/Workspace/Members/:membershipId/Status', authenticateToken, requireRole("Teacher"), updateWorkspaceMembershipStatus);
router.post('/Workspace/OwnershipTransfers', authenticateToken, requireRole("Teacher"), createOwnershipTransfer);
router.post('/Workspace/OwnershipTransfers/:transferId/Confirm', authenticateToken, requireRole("Teacher"), confirmOwnershipTransferByTarget);
router.patch('/Account/Lifecycle', authenticateToken, requireRole("Teacher"), updateCurrentAccountLifecycle);
router.get('/Workspace/MinorData/Declaration', authenticateToken, requireRole("Teacher"), getMinorDataComplianceOverview);
router.patch('/Workspace/MinorData/Declaration', authenticateToken, requireRole("Teacher"), changeDeclaration);
router.post('/Workspace/MinorData/Requests', authenticateToken, requireRole("Teacher"), recordProcessingRequest);
router.patch('/Workspace/MinorData/Requests/:requestId', authenticateToken, requireRole("Teacher"), handleProcessingRequest);
router.get('/Workspace/FirstUse/State', authenticateToken, requireRole("Teacher"), getFirstUseState);
router.get('/Workspace/FirstUse/Invitations', authenticateToken, requireRole("Teacher"), listFirstUseInvitations);
router.post('/Workspace/FirstUse/Invitations', authenticateToken, requireRole("Teacher"), createFirstUseInvitation);
router.patch('/Workspace/FirstUse/Invitations/:inviteReference/Revoke', authenticateToken, requireRole("Teacher"), revokeFirstUseInvitation);
router.post('/Workspace/FirstUse/Invitations/:inviteReference/Reissue', authenticateToken, requireRole("Teacher"), reissueFirstUseInvitation);
router.post('/Workspace/FirstUse/Classes', authenticateToken, requireRole("Teacher"), createFirstUseClass);
router.post('/Workspace/FirstUse/Steps/ClassroomFact', authenticateToken, requireRole("Teacher"), minorDataGate("CLASS_RECORD_FROM_BODY"), linkFirstUseClassroomFact);
router.post('/Workspace/FirstUse/Steps/Trace/:traceId', authenticateToken, requireRole("Teacher"), minorDataGate("TRACE_PARAM"), linkFirstUseConfirmedTrace);
router.post('/Workspace/FirstUse/Steps/ExternalOutput/:traceId', authenticateToken, requireRole("Teacher"), minorDataGate("TRACE_PARAM"), enterFirstUseExternalOutputGate);

router.get("/TeacherList", authenticateToken, requireRole("Admin"), teacherList)
router.post("/Teacher", createTeacher)
router.get("/Teachers/:id", quarantineLegacyDestructiveRoute)
router.get("/Teacher/LessonSnapshots", authenticateToken, requireRole("Teacher"), getTeacherLessonSnapshots)
router.post("/Teacher/ParentFeedbackDraft", authenticateToken, requireRole("Teacher"), generateTeacherParentFeedbackDraft)
router.post("/Teacher/InternalAIDraft/ClassGroup", authenticateToken, requireRole("Teacher"), minorDataGate("CLASS_RECORD_FROM_BODY"), createClassGroupDraft)
router.post("/Teacher/InternalAIDraft/IndividualParent", authenticateToken, requireRole("Teacher"), minorDataGate("PROGRESS_FROM_BODY"), createIndividualParentDraft)
router.patch("/Teacher/InternalAIDraft/:traceId", authenticateToken, requireRole("Teacher"), minorDataGate("TRACE_PARAM"), updateAiDraftTrace)
router.post("/Teacher/InternalAIDraft/:traceId/Confirm", authenticateToken, requireRole("Teacher"), minorDataGate("TRACE_PARAM"), confirmAiDraftTrace)
router.post("/Teacher/ExternalOutputAttempt", authenticateToken, requireRole("Teacher"), rejectTeacherExternalOutput)
router.get("/Teacher/ClassSessionReports/:teacherId", authenticateToken, requireRole("Teacher"), minorDataGate("WORKSPACE"), getTeacherClassSessionReports)
router.put("/Teacher/ClassSessionReport", authenticateToken, requireRole("Teacher"), minorDataGate("CLASS_FROM_BODY"), upsertTeacherClassSessionReport)
router.get("/Teacher/PrivateLessonReports/:teacherId", authenticateToken, requireRole("Teacher"), getTeacherPrivateLessonReports)
router.get("/Teacher/PrivateLessonSchedules/:teacherId", authenticateToken, requireRole("Teacher"), getTeacherPrivateLessonSchedules)
router.get('/Teacher/StudentProgress', authenticateToken, requireRole("Teacher"), minorDataGate("STUDENT_QUERY_OR_WORKSPACE"), progressListByTeacher);
router.post('/Teacher/StudentProgress', authenticateToken, requireRole("Teacher"), minorDataGate("STUDENT_FROM_BODY"), progressCreate);
router.patch('/Teacher/StudentProgress/:id', authenticateToken, requireRole("Teacher"), minorDataGate("PROGRESS_PARAM"), updateTeacherStudentProgress);
router.post("/Teacher/PrivateLessonSchedule", authenticateToken, requireRole("Teacher"), createTeacherPrivateLessonSchedule)
router.put("/Teacher/PrivateLessonSchedule/:id", authenticateToken, requireRole("Teacher"), updateTeacherPrivateLessonSchedule)
router.delete("/Teacher/PrivateLessonSchedule/:id", authenticateToken, requireRole("Teacher"), deleteTeacherPrivateLessonSchedule)
router.post("/Teacher/PrivateLessonReport", authenticateToken, requireRole("Teacher"), createPrivateLessonReport)
router.put("/Teacher/PrivateLessonReport/:id", authenticateToken, requireRole("Teacher"), updatePrivateLessonReport)
router.delete("/Teacher/PrivateLessonReport/:id", authenticateToken, requireRole("Teacher"), deletePrivateLessonReport)
router.get("/Teacher/:id", authenticateToken, requireRole("Admin", "Teacher"), getTeacherDetail)

router.delete("/Teachers/:id", quarantineLegacyDestructiveRoute)
router.delete("/TeachersClass/:id", quarantineLegacyDestructiveRoute)
router.delete("/Teacher/:id", deleteTeacher)

router.put("/TeacherSubject", updateTeacherSubject)
router.put("/Teacher/:id", updateTeacherBasicInfo)

router.post('/TeacherAttendance/:id', teacherAttendance)

// Notice

router.post('/NoticeCreate', noticeCreate);

router.get('/NoticeList/:id', noticeList);

router.delete("/Notices/:id", deleteNotices)
router.delete("/Notice/:id", deleteNotice)

router.put("/Notice/:id", updateNotice)

// Complain

router.post('/ComplainCreate', complainCreate);

router.get('/ComplainList/:id', quarantineLegacyDestructiveRoute);

// Sclass

router.post('/SclassCreate', sclassCreate);

router.get('/SclassList/:id', sclassList);
router.get("/Sclass/:id", getSclassDetail)

router.get("/Sclass/Students/:id", getSclassStudents)

router.delete("/Sclasses/:id", quarantineLegacyDestructiveRoute)
router.delete("/Sclass/:id", quarantineLegacyDestructiveRoute)

// Subject

router.post('/SubjectCreate', subjectCreate);

router.get('/AllSubjects/:id', allSubjects);
router.get('/ClassSubjects/:id', classSubjects);
router.get('/FreeSubjectList/:id', freeSubjectList);
router.get("/Subject/:id", getSubjectDetail)

router.delete("/Subject/:id", deleteSubject)
router.delete("/Subjects/:id", quarantineLegacyDestructiveRoute)
router.delete("/SubjectsClass/:id", quarantineLegacyDestructiveRoute)


// ====== 以下为新 API（舞蹈培训系统） ======

// DanceClass
router.post('/DanceClassCreate', requireRole("Admin"), danceClassCreate);
router.get('/DanceClassListAll', authenticateToken, requireRole("Admin"), danceClassListAll);
router.get('/DanceClassList/:id', quarantineLegacyDestructiveRoute);
router.get('/Teacher/DanceClasses/:teacherId', authenticateToken, requireRole("Teacher"), teacherDanceClassList);
router.post('/Teacher/DanceClasses', authenticateToken, requireRole("Teacher"), teacherDanceClassCreate);
router.put('/Teacher/DanceClasses/:id/schedule', authenticateToken, requireRole("Teacher"), teacherUpdateDanceClassSchedule);
router.delete('/Teacher/DanceClasses/:id', authenticateToken, requireRole("Teacher"), teacherDeleteDanceClass);
router.post('/Teacher/DanceClass/Students/:id', authenticateToken, requireRole("Teacher"), minorDataGate("DANCE_CLASS_PARAM"), createTeacherDanceClassStudent);
router.patch('/Teacher/DanceClasses/students/:id', authenticateToken, requireRole("Teacher"), minorDataGate("STUDENT_PARAM"), teacherUpdateDanceStudent);
router.get('/DanceClass/Students/:id', authenticateToken, requireRole("Teacher", "Admin"), minorDataGate("DANCE_CLASS_PARAM"), getDanceClassStudents);
router.post('/DanceClass/Students/:id', requireRole("Admin"), createDanceClassStudent);
router.get('/DanceClass/:id', authenticateToken, requireRole("Admin", "Teacher"), getDanceClassDetail);
router.put('/DanceClass/:id/basic', requireRole("Admin"), updateDanceClassBasicInfo);
router.put('/DanceClass/:id/schedule', requireRole("Admin"), updateDanceClassSchedule);
router.delete('/DanceClass/:id', requireRole("Admin"), deleteDanceClass);

// SkillCategory
router.post('/SkillCategoryCreate', requireRole("Admin"), skillCategoryCreate);
router.get('/SkillCategoryList/:id', skillCategoryList);
router.get('/SkillCategory/:id', getSkillCategoryDetail);
router.delete('/SkillCategory/:id', requireRole("Admin"), deleteSkillCategory);

// DanceAction
router.post('/DanceActionCreate', requireRole("Admin"), danceActionCreate);
router.get('/DanceActionList/:id', danceActionList);
router.get('/DanceActions/:schoolId/:categoryId', danceActionsByCategory);
router.delete('/DanceAction/:id', requireRole("Admin"), deleteDanceAction);

// Parent
router.post('/ParentReg', rejectPublicRegister, parentRegister);
router.post('/ParentLogin', parentLogIn);
router.get('/Parents/:id', requireRole("Admin"), getParents);
router.put('/ParentBind/:id', requireRole("Admin"), bindChild);
router.delete('/ParentUnbind/:parentId/:studentId', requireRole("Admin"), unbindChild);

// Miniapp Parent
router.get('/miniapp/parent/me', requireParent, getMiniappParentMe);
router.get('/miniapp/parent/students', requireParent, getMiniappParentStudents);
router.get('/miniapp/parent/students/:studentId', requireParent, requireParentOwnedStudent, getMiniappParentStudentDetail);
router.get('/miniapp/parent/students/:studentId/progress', requireParent, requireParentOwnedStudent, getMiniappParentStudentProgress);
router.get('/miniapp/parent/students/:studentId/report', requireParent, requireParentOwnedStudent, getMiniappParentStudentReport);

// Miniapp Dance
router.get('/miniapp/dance/classes', requireParent, getMiniappDanceClasses);
router.get('/miniapp/dance/classes/:classId', requireParent, getMiniappDanceClassDetail);
router.get('/miniapp/dance/skill-categories', requireParent, getMiniappSkillCategories);
router.get('/miniapp/dance/actions', requireParent, getMiniappDanceActions);

// StudentProgress
router.post('/ProgressCreate', requireRole("Admin", "Teacher"), progressCreate);
router.get('/Progress/Student/:studentId', quarantineLegacyDestructiveRoute);
router.get('/Teacher/DanceClass/:classId/StudentProgress', authenticateToken, requireRole("Teacher"), minorDataGate("DANCE_CLASS_PARAM"), progressListByClass);
router.get('/Admin/DanceClass/:classId/StudentProgress', requireRole("Admin"), minorDataGate("DANCE_CLASS_PARAM"), progressListByClass);
router.patch('/Progress/:id/InternalAdviceCard', requireRole("Admin", "Teacher"), updateInternalAdviceCard);
router.patch('/Progress/:id/Makeup', authenticateToken, requireRole("Teacher"), minorDataGate("PROGRESS_PARAM"), updateMakeupStatus);
router.delete('/Progress/:id', requireRole("Admin", "Teacher"), deleteStudentProgress);
router.get('/Progress/Report/:studentId/:parentId', parentAuth, progressReport);
module.exports = router;
