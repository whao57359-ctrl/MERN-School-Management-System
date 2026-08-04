const bcrypt = require("bcrypt")
const mongoose = require("mongoose")
const {
    DATABASE_NAME,
    assertAuthzSandboxEnvironment,
    loadAuthzSandboxEnv,
} = require("./authzSandboxGuard.js")

const Admin = require("../models/adminSchema.js")
const Teacher = require("../models/teacherSchema.js")
const DanceClass = require("../models/danceClassSchema.js")
const Student = require("../models/studentSchema.js")
const Parent = require("../models/parentSchema.js")
const StudentProgress = require("../models/studentProgressSchema.js")
const PrivateLessonSchedule = require("../models/privateLessonScheduleSchema.js")
const PrivateLessonReport = require("../models/privateLessonReportSchema.js")
const Account = require("../models/accountSchema.js")
const AccountVerification = require("../models/accountVerificationSchema.js")
const Workspace = require("../models/workspaceSchema.js")
const WorkspaceMembership = require("../models/workspaceMembershipSchema.js")
const WorkspaceLegacySchoolMapping = require("../models/workspaceLegacySchoolMappingSchema.js")
const MinorDataAuthorizationDeclaration = require("../models/minorDataAuthorizationDeclarationSchema.js")
const { hashProviderSubject } = require("../services/wechatIdentityService.js")

const RESET_CONFIRMATION = "RESET_AUTHZ_SYNTHETIC_SANDBOX"
const SYNTHETIC_PREFIX = "AUTHZ_SYNTHETIC_"

const connect = async () => {
    loadAuthzSandboxEnv()
    assertAuthzSandboxEnvironment(process.env)
    await mongoose.connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 3000 })
    if (mongoose.connection.name !== DATABASE_NAME) {
        throw new Error("connected database name does not match the sandbox whitelist")
    }
}

const close = async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
}

const countAllDocuments = async () => {
    const collections = await mongoose.connection.db.listCollections({}, { nameOnly: true }).toArray()
    let total = 0
    for (const collection of collections) {
        total += await mongoose.connection.db.collection(collection.name).estimatedDocumentCount()
    }
    return total
}

const readCounts = async () => ({
    accounts: await Account.countDocuments(),
    accountVerifications: await AccountVerification.countDocuments(),
    workspaces: await Workspace.countDocuments(),
    workspaceMemberships: await WorkspaceMembership.countDocuments(),
    workspaceMappings: await WorkspaceLegacySchoolMapping.countDocuments(),
    minorDataDeclarations: await MinorDataAuthorizationDeclaration.countDocuments(),
    schools: await Admin.countDocuments({ schoolName: new RegExp(`^${SYNTHETIC_PREFIX}`) }),
    admins: await Admin.countDocuments({ name: new RegExp(`^${SYNTHETIC_PREFIX}`) }),
    teachers: await Teacher.countDocuments({ name: new RegExp(`^${SYNTHETIC_PREFIX}`) }),
    classes: await DanceClass.countDocuments({ danceClassName: new RegExp(`^${SYNTHETIC_PREFIX}`) }),
    students: await Student.countDocuments({ name: new RegExp(`^${SYNTHETIC_PREFIX}`) }),
    parents: await Parent.countDocuments({ name: new RegExp(`^${SYNTHETIC_PREFIX}`) }),
    afterClassEvaluations: await StudentProgress.countDocuments({ studentName: new RegExp(`^${SYNTHETIC_PREFIX}`) }),
    growthRecords: await StudentProgress.countDocuments({ "growthFeedback.parentMessage": { $ne: "" } }),
    privateLessonSchedules: await PrivateLessonSchedule.countDocuments({ studentName: new RegExp(`^${SYNTHETIC_PREFIX}`) }),
    privateLessonReports: await PrivateLessonReport.countDocuments({ studentName: new RegExp(`^${SYNTHETIC_PREFIX}`) }),
    disposableStudents: await Student.countDocuments({ name: `${SYNTHETIC_PREFIX}DISPOSABLE_STUDENT_A` }),
})

const seed = async () => {
    const password = String(process.env.AUTHZ_SANDBOX_TEST_PASSWORD || "")
    if (password.length < 16) throw new Error("local synthetic test password is missing or too short")
    if ((await countAllDocuments()) !== 0) {
        throw new Error("sandbox database is not empty; run the guarded reset before seeding")
    }

    const [schoolA, schoolB] = await Admin.create([
        { name: `${SYNTHETIC_PREFIX}ADMIN_A`, email: "authz-admin-a@example.invalid", password, schoolName: `${SYNTHETIC_PREFIX}SCHOOL_A` },
        { name: `${SYNTHETIC_PREFIX}ADMIN_B`, email: "authz-admin-b@example.invalid", password, schoolName: `${SYNTHETIC_PREFIX}SCHOOL_B` },
    ])
    const passwordHash = await bcrypt.hash(password, 10)
    const [teacherA1, teacherA2, teacherB1] = await Teacher.create([
        { name: `${SYNTHETIC_PREFIX}TEACHER_A1`, email: "authz-teacher-a1@example.invalid", password: passwordHash, school: schoolA._id },
        { name: `${SYNTHETIC_PREFIX}TEACHER_A2`, email: "authz-teacher-a2@example.invalid", password: passwordHash, school: schoolA._id },
        { name: `${SYNTHETIC_PREFIX}TEACHER_B1`, email: "authz-teacher-b1@example.invalid", password: passwordHash, school: schoolB._id },
    ])
    const [workspaceA, workspaceB] = await Workspace.create([
        { name: `${SYNTHETIC_PREFIX}WORKSPACE_A`, type: "ORGANIZATION", status: "ACTIVE" },
        { name: `${SYNTHETIC_PREFIX}WORKSPACE_B`, type: "ORGANIZATION", status: "ACTIVE" },
    ])
    const [accountA1, accountA2, accountB1] = await Account.create([
        {
            identityProvider: "WECHAT",
            providerSubjectHash: hashProviderSubject("synthetic:authz-teacher-a1"),
            status: "ACTIVE",
            legacyTeacher: teacherA1._id,
        },
        {
            identityProvider: "WECHAT",
            providerSubjectHash: hashProviderSubject("synthetic:authz-teacher-a2"),
            status: "ACTIVE",
            legacyTeacher: teacherA2._id,
        },
        {
            identityProvider: "WECHAT",
            providerSubjectHash: hashProviderSubject("synthetic:authz-teacher-b1"),
            status: "ACTIVE",
            legacyTeacher: teacherB1._id,
        },
    ])
    await AccountVerification.create([accountA1, accountA2, accountB1].map((account) => ({
        account: account._id,
        status: "APPROVED",
        verifiedAt: new Date(),
    })))
    const [membershipA1, , membershipB1] = await WorkspaceMembership.create([
        { account: accountA1._id, workspace: workspaceA._id, role: "OWNER", status: "ACTIVE" },
        { account: accountA2._id, workspace: workspaceA._id, role: "TEACHER", status: "ACTIVE" },
        { account: accountB1._id, workspace: workspaceB._id, role: "OWNER", status: "ACTIVE" },
    ])
    await WorkspaceLegacySchoolMapping.create([
        { workspace: workspaceA._id, legacySchool: schoolA._id },
        { workspace: workspaceB._id, legacySchool: schoolB._id },
    ])
    await MinorDataAuthorizationDeclaration.create([
        {
            workspace: workspaceA._id,
            legacySchool: schoolA._id,
            scopeType: "WORKSPACE",
            purpose: "TEACHING_AND_AFTER_CLASS_SERVICE",
            basisType: "ELECTRONIC_GUARDIAN_AUTHORIZATION",
            controlledEvidenceReference: "AUTHREF_SYNTHETIC_WORKSPACE_A",
            expiresAt: new Date("2099-12-31T23:59:59.000Z"),
            status: "ACTIVE",
            confirmedByAccount: accountA1._id,
            confirmedByMembership: membershipA1._id,
            confirmedAt: new Date(),
        },
        {
            workspace: workspaceB._id,
            legacySchool: schoolB._id,
            scopeType: "WORKSPACE",
            purpose: "TEACHING_AND_AFTER_CLASS_SERVICE",
            basisType: "ELECTRONIC_GUARDIAN_AUTHORIZATION",
            controlledEvidenceReference: "AUTHREF_SYNTHETIC_WORKSPACE_B",
            expiresAt: new Date("2099-12-31T23:59:59.000Z"),
            status: "ACTIVE",
            confirmedByAccount: accountB1._id,
            confirmedByMembership: membershipB1._id,
            confirmedAt: new Date(),
        },
    ])
    const [classA1, classA2, classB1] = await DanceClass.create([
        { danceClassName: `${SYNTHETIC_PREFIX}CLASS_A1`, danceStyle: "拉丁舞", level: "初级", scheduleDays: ["周一"], startTime: "10:00", endTime: "11:00", school: schoolA._id, teacher: teacherA1._id },
        { danceClassName: `${SYNTHETIC_PREFIX}CLASS_A2`, danceStyle: "拉丁舞", level: "中级", scheduleDays: ["周二"], startTime: "11:00", endTime: "12:00", school: schoolA._id, teacher: teacherA2._id },
        { danceClassName: `${SYNTHETIC_PREFIX}CLASS_B1`, danceStyle: "拉丁舞", level: "初级", scheduleDays: ["周三"], startTime: "14:00", endTime: "15:00", school: schoolB._id, teacher: teacherB1._id },
    ])
    const [studentA1, studentA2, studentB1] = await Student.create([
        { name: `${SYNTHETIC_PREFIX}STUDENT_A1`, danceClass: classA1._id, school: schoolA._id, guardianName: `${SYNTHETIC_PREFIX}PARENT_A`, project: "拉丁舞" },
        { name: `${SYNTHETIC_PREFIX}STUDENT_A2`, danceClass: classA2._id, school: schoolA._id, guardianName: `${SYNTHETIC_PREFIX}PARENT_A`, project: "拉丁舞" },
        { name: `${SYNTHETIC_PREFIX}STUDENT_B1`, danceClass: classB1._id, school: schoolB._id, guardianName: `${SYNTHETIC_PREFIX}PARENT_B`, project: "拉丁舞" },
    ])
    await Student.create({
        name: `${SYNTHETIC_PREFIX}DISPOSABLE_STUDENT_A`, danceClass: classA1._id, school: schoolA._id, guardianName: `${SYNTHETIC_PREFIX}PARENT_A`, project: "拉丁舞",
    })
    await Parent.create([
        { name: `${SYNTHETIC_PREFIX}PARENT_A`, phone: "00000000001", email: "authz-parent-a@example.invalid", password: passwordHash, school: schoolA._id, children: [{ student: studentA1._id, relationship: "guardian" }, { student: studentA2._id, relationship: "guardian" }] },
        { name: `${SYNTHETIC_PREFIX}PARENT_B`, phone: "00000000002", email: "authz-parent-b@example.invalid", password: passwordHash, school: schoolB._id, children: [{ student: studentB1._id, relationship: "guardian" }] },
    ])
    await StudentProgress.create([
        {
            student: studentA1._id, danceClass: classA1._id, teacher: teacherA1._id, school: schoolA._id,
            studentName: studentA1.name, className: classA1.danceClassName, attendance: { status: "present" },
            scores: { physical: 60, flexibility: 61, coordination: 62, technique: 63, performance: 64 },
            teacherComment: `${SYNTHETIC_PREFIX}AFTER_CLASS_FEEDBACK_A1`,
            internalAdviceCard: { lessonObservation: `${SYNTHETIC_PREFIX}INTERNAL_ONLY_A1`, status: "confirmed", source: "rule_based", confirmedAt: new Date() },
            growthFeedback: { trainingContent: `${SYNTHETIC_PREFIX}TRAINING_A1`, observedChange: `${SYNTHETIC_PREFIX}GROWTH_A1`, parentMessage: `${SYNTHETIC_PREFIX}PARENT_MESSAGE_A1` },
            saveStatus: "confirmed",
        },
        {
            student: studentB1._id, danceClass: classB1._id, teacher: teacherB1._id, school: schoolB._id,
            studentName: studentB1.name, className: classB1.danceClassName, attendance: { status: "present" },
            teacherComment: `${SYNTHETIC_PREFIX}AFTER_CLASS_FEEDBACK_B1`, saveStatus: "saved",
        },
    ])
    const privateSchedule = await PrivateLessonSchedule.create({
        student: studentA1._id, studentName: studentA1.name, teacher: teacherA1._id, teacherName: teacherA1.name,
        danceClass: classA1._id, className: classA1.danceClassName, school: schoolA._id,
        lessonDate: "2099-01-01", startTime: "16:00", endTime: "17:00", note: `${SYNTHETIC_PREFIX}PRIVATE_SCHEDULE_A1`,
    })
    await PrivateLessonReport.create({
        schedule: privateSchedule._id, student: studentA1._id, studentName: studentA1.name,
        teacher: teacherA1._id, teacherName: teacherA1.name, danceClass: classA1._id,
        className: classA1.danceClassName, school: schoolA._id, lessonDate: "2099-01-01",
        lessonTime: "16:00-17:00", focusArea: `${SYNTHETIC_PREFIX}PRIVATE_FOCUS_A1`, status: "draft",
    })

    console.log(JSON.stringify({
        action: "seed",
        aliases: ["SCHOOL_A", "SCHOOL_B", "ADMIN_A", "ADMIN_B", "TEACHER_A1", "TEACHER_A2", "TEACHER_B1", "PARENT_A", "PARENT_B"],
        counts: await readCounts(),
    }))
}

const reset = async () => {
    if (process.argv[3] !== RESET_CONFIRMATION) throw new Error("exact reset confirmation phrase is required")
    const marker = await Admin.findOne({ schoolName: `${SYNTHETIC_PREFIX}SCHOOL_A` }).select("_id").lean()
    if (!marker) throw new Error("synthetic database marker is missing; reset refused")
    await mongoose.connection.dropDatabase()
    console.log(JSON.stringify({ action: "reset", database: DATABASE_NAME, dropped: true }))
}

const main = async () => {
    const command = process.argv[2]
    if (!['seed', 'reset', 'count'].includes(command)) throw new Error("expected seed, reset, or count")
    if (command === 'reset' && process.argv[3] !== RESET_CONFIRMATION) {
        throw new Error("exact reset confirmation phrase is required")
    }
    await connect()
    if (command === "seed") await seed()
    if (command === "reset") await reset()
    if (command === "count") console.log(JSON.stringify({ action: "count", counts: await readCounts() }))
}

main()
    .catch((error) => {
        const safeMessage = String(error.message || "unknown error").replace(/mongodb:\/\/[^\s]+/gi, "[REDACTED_MONGO_URL]")
        console.error(`AUTHZ sandbox data command failed: ${safeMessage}`)
        process.exitCode = 1
    })
    .finally(close)
