const crypto = require("crypto")
const fs = require("fs")
const path = require("path")
const mongoose = require("mongoose")
const dotenv = require("dotenv")

const backendRoot = path.resolve(__dirname, "..")
const envPath = path.join(backendRoot, ".env.authz.local")
const routePath = path.join(backendRoot, "routes", "route.js")
const baseUrl = "http://127.0.0.1:5102"
const databaseName = "dance-school-authz-sandbox"
const expectedMessage = "该历史批量操作已停用，请使用受保护的单项管理流程。"
const syntheticPrefix = "AUTHZ_SYNTHETIC_"

if (!fs.existsSync(envPath)) throw new Error("backend/.env.authz.local is required")
const localEnv = dotenv.parse(fs.readFileSync(envPath))

const Admin = require("../models/adminSchema.js")
const Teacher = require("../models/teacherSchema.js")
const DanceClass = require("../models/danceClassSchema.js")
const Student = require("../models/studentSchema.js")
const Sclass = require("../models/sclassSchema.js")
const Subject = require("../models/subjectSchema.js")
const StudentProgress = require("../models/studentProgressSchema.js")
const ClassSessionReport = require("../models/classSessionReportSchema.js")

const routeDefinitions = [
    { method: "DELETE", path: "/Students/:id", idType: "school" },
    { method: "DELETE", path: "/StudentsClass/:id", idType: "class" },
    { method: "DELETE", path: "/Teachers/:id", idType: "school" },
    { method: "DELETE", path: "/TeachersClass/:id", idType: "class" },
    { method: "DELETE", path: "/Sclasses/:id", idType: "school" },
    { method: "DELETE", path: "/Sclass/:id", idType: "class" },
    { method: "DELETE", path: "/Subjects/:id", idType: "school" },
    { method: "DELETE", path: "/SubjectsClass/:id", idType: "class" },
    { method: "PUT", path: "/RemoveAllStudentsSubAtten/:id", idType: "subject" },
    { method: "PUT", path: "/RemoveAllStudentsAtten/:id", idType: "school" },
]

const request = async (method, route, { token, body } = {}) => {
    const headers = { "Content-Type": "application/json" }
    if (token) headers.Authorization = `Bearer ${token}`
    const response = await fetch(`${baseUrl}${route}`, {
        method,
        headers,
        ...(body ? { body: JSON.stringify(body) } : {}),
    })
    let data = null
    try {
        data = await response.json()
    } catch (_error) {
        data = null
    }
    return { status: response.status, data }
}

const assertRouteMounts = () => {
    const routeSource = fs.readFileSync(routePath, "utf8")
    for (const route of routeDefinitions) {
        const method = route.method.toLowerCase()
        const singleQuoted = `router.${method}('${route.path}', quarantineLegacyDestructiveRoute)`
        const doubleQuoted = `router.${method}("${route.path}", quarantineLegacyDestructiveRoute)`
        if (!routeSource.includes(singleQuoted) && !routeSource.includes(doubleQuoted)) {
            throw new Error(`${route.method} ${route.path} is not mounted to the quarantine handler`)
        }
    }
}

const normalizeForDigest = (value, key = "") => {
    if (["password", "token"].includes(key)) return "[REDACTED]"
    if (value === null || value === undefined) return value
    if (value instanceof Date) return value.toISOString()
    if (Buffer.isBuffer(value)) return value.toString("base64")
    if (value?._bsontype === "ObjectId") return value.toHexString()
    if (Array.isArray(value)) return value.map((item) => normalizeForDigest(item))
    if (typeof value === "object") {
        return Object.keys(value).sort().reduce((result, childKey) => {
            result[childKey] = normalizeForDigest(value[childKey], childKey)
            return result
        }, {})
    }
    return value
}

const digest = (value) => crypto
    .createHash("sha256")
    .update(JSON.stringify(normalizeForDigest(value)))
    .digest("hex")

const readDatabaseSnapshot = async () => {
    const collectionNames = (await mongoose.connection.db.listCollections({}, { nameOnly: true }).toArray())
        .map((item) => item.name)
        .sort()
    const collections = {}
    for (const name of collectionNames) {
        const documents = await mongoose.connection.db.collection(name).find({}).sort({ _id: 1 }).toArray()
        collections[name] = { count: documents.length, digest: digest(documents) }
    }

    const students = await Student.find({}).sort({ _id: 1 }).select("_id attendance examResult").lean()
    const progress = await StudentProgress.find({}).sort({ _id: 1 }).lean()
    const reports = await ClassSessionReport.find({}).sort({ _id: 1 }).lean()
    return {
        collections,
        semantic: {
            students: await Student.countDocuments(),
            teachers: await Teacher.countDocuments(),
            danceClasses: await DanceClass.countDocuments(),
            legacyClasses: await Sclass.countDocuments(),
            subjects: await Subject.countDocuments(),
            afterClassEvaluations: progress.length,
            classSessionReports: reports.length,
            attendanceAndExamDigest: digest(students),
            growthAndAfterClassDigest: digest(progress),
            classSessionReportDigest: digest(reports),
        },
    }
}

const assertSameSnapshot = (before, after, label) => {
    if (JSON.stringify(before) !== JSON.stringify(after)) {
        throw new Error(`${label}: synthetic database changed`)
    }
}

const login = async (role, email) => {
    const response = await request("POST", `/${role}Login`, {
        body: { email, password: localEnv.AUTHZ_SANDBOX_TEST_PASSWORD },
    })
    if (response.status !== 200 || !response.data?.token) {
        throw new Error(`${role} synthetic login failed`)
    }
    return response.data.token
}

const assertGone = async (route, token, identityLabel, ids) => {
    const requestPath = route.path.replace(":id", ids[route.idType])
    const response = await request(route.method, requestPath, { token })
    if (response.status !== 410) {
        throw new Error(`${identityLabel} ${route.method} ${route.path}: expected 410, received ${response.status}`)
    }
    if (response.data?.message !== expectedMessage) {
        throw new Error(`${identityLabel} ${route.method} ${route.path}: unexpected response body`)
    }
    return { identity: identityLabel, status: response.status }
}

const ensureTargetCriticalFixture = async ({ school, teacher, student }) => {
    let legacyClass = await Sclass.findOne({ sclassName: `${syntheticPrefix}LEGACY_CLASS_A1` })
    if (!legacyClass) {
        legacyClass = await Sclass.create({
            sclassName: `${syntheticPrefix}LEGACY_CLASS_A1`,
            school: school._id,
        })
    }

    let subject = await Subject.findOne({ subCode: `${syntheticPrefix}LEGACY_SUBJECT_A1` })
    if (!subject) {
        subject = await Subject.create({
            subName: `${syntheticPrefix}LEGACY_SUBJECT_A1`,
            subCode: `${syntheticPrefix}LEGACY_SUBJECT_A1`,
            sessions: "12",
            sclassName: legacyClass._id,
            school: school._id,
            teacher: teacher._id,
        })
    }

    const hasAttendance = await Student.exists({
        _id: student._id,
        "attendance.subName": subject._id,
    })
    if (!hasAttendance) {
        await Student.updateOne(
            { _id: student._id },
            {
                $push: {
                    attendance: {
                        date: new Date("2099-01-01T00:00:00.000Z"),
                        status: "Present",
                        subName: subject._id,
                    },
                },
            },
        )
    }

    return { legacyClass, subject }
}

const main = async () => {
    assertRouteMounts()
    process.env.MONGO_URL = localEnv.MONGO_URL
    await mongoose.connect(localEnv.MONGO_URL, { serverSelectionTimeoutMS: 3000 })
    if (mongoose.connection.name !== databaseName) throw new Error("unexpected database")

    const [school, teacher, danceClass, student] = await Promise.all([
        Admin.findOne({ schoolName: `${syntheticPrefix}SCHOOL_A` }).lean(),
        Teacher.findOne({ email: "authz-teacher-a1@example.invalid" }).lean(),
        DanceClass.findOne({ danceClassName: `${syntheticPrefix}CLASS_A1` }).lean(),
        Student.findOne({ name: `${syntheticPrefix}STUDENT_A1` }),
    ])
    if (!school || !teacher || !danceClass || !student) throw new Error("synthetic fixture is incomplete")
    const { legacyClass, subject } = await ensureTargetCriticalFixture({ school, teacher, student })

    const [teacherToken, adminToken] = await Promise.all([
        login("Teacher", teacher.email),
        login("Admin", school.email),
    ])
    const ids = {
        school: String(school._id),
        class: String(legacyClass._id),
        subject: String(subject._id),
    }
    const identities = [
        { label: "no-token", token: null },
        { label: "teacher", token: teacherToken },
        { label: "admin", token: adminToken },
    ]

    const originalSnapshot = await readDatabaseSnapshot()
    const results = []
    for (const route of routeDefinitions) {
        const beforeRoute = await readDatabaseSnapshot()
        for (const identity of identities) {
            results.push(await assertGone(route, identity.token, identity.label, ids))
        }
        const afterRoute = await readDatabaseSnapshot()
        assertSameSnapshot(beforeRoute, afterRoute, `${route.method} ${route.path}`)
        results[results.length - 1].database = "unchanged"
    }
    const finalSnapshot = await readDatabaseSnapshot()
    assertSameSnapshot(originalSnapshot, finalSnapshot, "full quarantine matrix")

    console.log(JSON.stringify({
        pass: true,
        routes: routeDefinitions.length,
        requests: results.length,
        results,
        databaseBefore: originalSnapshot.semantic,
        databaseAfter: finalSnapshot.semantic,
        originalControllersReached: false,
    }, null, 2))
}

main()
    .catch((error) => {
        console.error(`Legacy destructive route quarantine test failed: ${error.message}`)
        process.exitCode = 1
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
    })
