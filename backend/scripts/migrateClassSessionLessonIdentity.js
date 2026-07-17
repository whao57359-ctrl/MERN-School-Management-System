#!/usr/bin/env node

const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const { assertAuthzSandboxEnvironment } = require("./authzSandboxGuard.js");

const OLD_DATE_INDEX = "danceClass_1_teacher_1_reportDate_1";
const DATE_LOOKUP_INDEX = "danceClass_1_teacher_1_reportDate_lookup";
const LESSON_KEY_INDEX = "danceClass_1_teacher_1_lessonKey_1";
const PRIVATE_REPORT_INDEX = "schedule_1_teacher_1_school_1";

const buildLegacyLessonKey = (record) => (
    `legacy-v1|${String(record.danceClass)}|${String(record.reportDate || "")}`
);

const inspectCollection = async (collection) => {
    const [indexes, missingLessonKey, duplicateLessonKeys] = await Promise.all([
        collection.indexes(),
        collection.find({ $or: [{ lessonKey: { $exists: false } }, { lessonKey: "" }] }, {
            projection: { _id: 1, danceClass: 1, teacher: 1, reportDate: 1 },
        }).toArray(),
        collection.aggregate([
            { $match: { lessonKey: { $type: "string", $gt: "" } } },
            { $group: { _id: { danceClass: "$danceClass", teacher: "$teacher", lessonKey: "$lessonKey" }, count: { $sum: 1 } } },
            { $match: { count: { $gt: 1 } } },
            { $limit: 20 },
        ]).toArray(),
    ]);
    const backfillKeys = missingLessonKey.map(buildLegacyLessonKey);
    const duplicateBackfillKeys = backfillKeys.filter((key, index) => backfillKeys.indexOf(key) !== index);
    return {
        indexes: indexes.map(({ name, unique = false }) => ({ name, unique })),
        missingLessonKey,
        duplicateLessonKeys,
        duplicateBackfillKeys: [...new Set(duplicateBackfillKeys)],
        safeToApply: duplicateLessonKeys.length === 0 && duplicateBackfillKeys.length === 0,
    };
};

const applyMigration = async (collection, audit) => {
    if (!audit.safeToApply) throw new Error("lesson identity audit found duplicate keys; refusing migration");
    if (audit.missingLessonKey.length) {
        await collection.bulkWrite(audit.missingLessonKey.map((record) => ({
            updateOne: {
                filter: { _id: record._id, $or: [{ lessonKey: { $exists: false } }, { lessonKey: "" }] },
                update: { $set: { lessonKey: buildLegacyLessonKey(record) } },
            },
        })), { ordered: true });
    }
    await collection.createIndex(
        { danceClass: 1, teacher: 1, lessonKey: 1 },
        { unique: true, name: LESSON_KEY_INDEX, partialFilterExpression: { lessonKey: { $type: "string", $gt: "" } } },
    );
    const indexes = await collection.indexes();
    if (indexes.some((index) => index.name === OLD_DATE_INDEX)) await collection.dropIndex(OLD_DATE_INDEX);
    await collection.createIndex(
        { danceClass: 1, teacher: 1, reportDate: 1 },
        { name: DATE_LOOKUP_INDEX },
    );
};

const inspectPrivateReportCollection = async (collection) => {
    const [indexes, duplicateSchedules] = await Promise.all([
        collection.indexes(),
        collection.aggregate([
            { $match: { schedule: { $type: "objectId" }, teacher: { $type: "objectId" }, school: { $type: "objectId" } } },
            { $group: { _id: { schedule: "$schedule", teacher: "$teacher", school: "$school" }, count: { $sum: 1 } } },
            { $match: { count: { $gt: 1 } } },
            { $limit: 20 },
        ]).toArray(),
    ]);
    return {
        indexes: indexes.map(({ name, unique = false }) => ({ name, unique })),
        duplicateSchedules,
        safeToApply: duplicateSchedules.length === 0,
    };
};

const applyPrivateReportIndex = async (collection, audit) => {
    if (!audit.safeToApply) throw new Error("private report audit found duplicate schedules; refusing migration");
    await collection.createIndex(
        { schedule: 1, teacher: 1, school: 1 },
        {
            unique: true,
            name: PRIVATE_REPORT_INDEX,
            partialFilterExpression: {
                schedule: { $type: "objectId" },
                teacher: { $type: "objectId" },
                school: { $type: "objectId" },
            },
        },
    );
};

const main = async () => {
    const apply = process.argv.includes("--apply");
    const backupVerified = process.argv.includes("--backup-verified");
    if (!process.env.MONGO_URL) {
        const configuredPath = process.env.DOTENV_CONFIG_PATH
            ? path.resolve(process.cwd(), process.env.DOTENV_CONFIG_PATH)
            : path.resolve(__dirname, "..", ".env.authz.local");
        dotenv.config({ path: configuredPath });
    }
    const sandbox = assertAuthzSandboxEnvironment(process.env);
    const mongoUrl = process.env.MONGO_URL;
    if (apply && !backupVerified) throw new Error("--apply also requires --backup-verified");
    await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 5000, autoIndex: false });
    if (mongoose.connection.name !== sandbox.databaseName) {
        throw new Error(`connected database must be ${sandbox.databaseName}`);
    }
    const collection = mongoose.connection.collection("classsessionreports");
    const privateCollection = mongoose.connection.collection("privatelessonreports");
    const audit = await inspectCollection(collection);
    const privateAudit = await inspectPrivateReportCollection(privateCollection);
    console.log(JSON.stringify({
        mode: apply ? "apply" : "audit",
        database: mongoose.connection.name,
        classReports: {
            missingLessonKeyCount: audit.missingLessonKey.length,
            duplicateLessonKeyCount: audit.duplicateLessonKeys.length,
            duplicateBackfillKeyCount: audit.duplicateBackfillKeys.length,
            indexes: audit.indexes,
            safeToApply: audit.safeToApply,
        },
        privateReports: {
            duplicateScheduleCount: privateAudit.duplicateSchedules.length,
            indexes: privateAudit.indexes,
            safeToApply: privateAudit.safeToApply,
        },
    }, null, 2));
    if (apply) {
        await applyMigration(collection, audit);
        await applyPrivateReportIndex(privateCollection, privateAudit);
        const verifiedClassAudit = await inspectCollection(collection);
        const verifiedPrivateAudit = await inspectPrivateReportCollection(privateCollection);
        console.log(JSON.stringify({
            applied: true,
            classUniqueIndex: verifiedClassAudit.indexes.find((index) => index.name === LESSON_KEY_INDEX) || null,
            privateUniqueIndex: verifiedPrivateAudit.indexes.find((index) => index.name === PRIVATE_REPORT_INDEX) || null,
        }, null, 2));
    }
};

if (require.main === module) {
    main()
        .catch((error) => {
            console.error(String(error?.message || error).replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, "[REDACTED_MONGO_URL]"));
            process.exitCode = 1;
        })
        .finally(async () => {
            if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
        });
}

module.exports = {
    applyMigration,
    applyPrivateReportIndex,
    buildLegacyLessonKey,
    inspectCollection,
    inspectPrivateReportCollection,
};
