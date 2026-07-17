const assert = require("assert");
const fs = require("fs");
const Module = require("module");
const path = require("path");

const ids = {
    teacher: "64a000000000000000000001",
    other: "64a000000000000000000002",
    school: "64a000000000000000000003",
    schedule: "64a000000000000000000004",
    student: "64a000000000000000000005",
    danceClass: "64a000000000000000000006",
    otherSchedule: "64a000000000000000000007",
    otherSchool: "64a000000000000000000008",
};

const ownedSchedule = {
    _id: ids.schedule,
    teacher: ids.teacher,
    school: ids.school,
    student: ids.student,
    studentName: "Test Student",
    danceClass: ids.danceClass,
    className: "Test Class",
    teacherName: "Teacher",
    lessonDate: "2026-07-12",
    startTime: "10:00",
    endTime: "11:00",
};
const foreignSchedule = {
    ...ownedSchedule,
    _id: ids.otherSchedule,
    teacher: ids.other,
    school: ids.otherSchool,
};
const state = {
    schedules: [ownedSchedule, foreignSchedule],
    created: null,
    reports: [],
    storedCount: 0,
    upsertCount: 0,
    duplicateOnNext: false,
};

const matches = (value, filter = {}) => Object.entries(filter).every(([key, expected]) => (
    String(value?.[key] || "") === String(expected || "")
));
const chain = (value) => ({
    select() { return this; },
    populate() { return this; },
    sort() { return this; },
    then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
});
const fakeSchedule = {
    findOne: async (filter) => state.schedules.find((item) => matches(item, filter)) || null,
    findById: async (id) => state.schedules.find((item) => item._id === id) || null,
};
const fakeReport = {
    find: (filter) => chain(state.reports.filter((item) => matches(item, filter))),
    findOne: (filter) => chain(state.created && matches(state.created, filter) ? state.created : null),
    findOneAndUpdate: (filter, payload) => {
        state.upsertCount += 1;
        if (state.duplicateOnNext) {
            state.duplicateOnNext = false;
            const rejected = chain(null);
            rejected.then = (resolve, reject) => Promise.reject(Object.assign(new Error("duplicate"), { code: 11000 })).then(resolve, reject);
            return rejected;
        }
        if (!state.created) state.storedCount += 1;
        state.created = { _id: "64a000000000000000000009", ...state.created, ...payload };
        state.reports = [state.created];
        return chain(state.created);
    },
    create: async (payload) => {
        state.storedCount += 1;
        state.created = { _id: "64a000000000000000000009", ...payload };
        state.reports = [state.created];
        return state.created;
    },
    findById: (id) => chain(state.created && String(state.created._id) === String(id) ? state.created : null),
    findByIdAndUpdate: (id, payload) => {
        if (!state.created || String(state.created._id) !== String(id)) return chain(null);
        state.created = { ...state.created, ...payload };
        state.reports = [state.created];
        return chain(state.created);
    },
};
const fakeTeacher = { findById: () => chain({ _id: ids.teacher, name: "Teacher", school: ids.school }) };
const fakeMongoose = { Types: { ObjectId: { isValid: (value) => /^[a-f\d]{24}$/i.test(String(value || "")) } } };

const schemaSource = fs.readFileSync(path.join(__dirname, "..", "models", "privateLessonReportSchema.js"), "utf8");
assert.match(schemaSource, /privateLessonScoreEvidenceSchema/);
assert.match(schemaSource, /enum: \["", "teacher_explicit", "legacy_unknown"\]/);
assert.match(schemaSource, /scoreEvidence:\s*\{[\s\S]*type: privateLessonScoreEvidenceSchema/);
assert.match(schemaSource, /physical:\s*\{ type: Boolean, default: false \}/);
assert.match(schemaSource, /schedule_1_teacher_1_school_1/);
assert.match(schemaSource, /partialFilterExpression/);

const original = Module._load;
Module._load = function loadMock(request, parent, isMain) {
    if (request.endsWith("/privateLessonReportSchema.js")) return fakeReport;
    if (request.endsWith("/privateLessonScheduleSchema.js")) return fakeSchedule;
    if (request.endsWith("/teacherSchema.js")) return fakeTeacher;
    if (request.endsWith("/privateLessonSchedule-controller.js")) return { updatePrivateLessonScheduleStatus: async () => null };
    if (request === "mongoose") return fakeMongoose;
    return original.call(this, request, parent, isMain);
};
const {
    createPrivateLessonReport,
    getAdminPrivateLessonReports,
    getTeacherPrivateLessonReports,
    normalizeActionAssessments,
    normalizePrivateLessonReportForResponse,
    normalizeScoresAndEvidence,
    updatePrivateLessonReport,
} = require("../controllers/privateLessonReport-controller.js");
Module._load = original;

const response = () => {
    const out = { statusCode: 200 };
    out.res = {
        status(code) { out.statusCode = code; return this; },
        send(value) { out.body = value; return this; },
        json(value) { out.body = value; return this; },
    };
    return out;
};
const teacherUser = { id: ids.teacher, role: "Teacher", school: ids.school };
const invokeCreate = async (body) => {
    const out = response();
    await createPrivateLessonReport({ body, user: teacherUser }, out.res);
    return out;
};
const invokeUpdate = async (id, body) => {
    const out = response();
    await updatePrivateLessonReport({ params: { id }, body, user: teacherUser }, out.res);
    return out;
};
const invokeTeacherList = async () => {
    const out = response();
    await getTeacherPrivateLessonReports({ params: {}, query: {}, user: teacherUser }, out.res);
    return out;
};
const invokeAdminList = async () => {
    const out = response();
    await getAdminPrivateLessonReports({ user: { role: "Admin" } }, out.res);
    return out;
};

(async () => {
    const actionKey = "snapshot-v1|%E6%81%B0%E6%81%B0|%E5%A4%8D%E6%9D%82%E8%8A%B1%E6%AD%A5|%E7%BA%BD%E7%BA%A6%E6%AD%A5";
    const lessonContent = {
        danceTypes: [" 恰恰 ", "恰恰", ""],
        actions: [
            { name: " 纽约步 ", danceType: " 恰恰 ", category: " 复杂花步 " },
            { name: "纽约步", danceType: "恰恰", category: "复杂花步" },
            { name: "" },
        ],
        trainingFocus: " 节奏和重心 ",
        fitnessItems: [" 核心保持 ", "核心保持"],
    };
    const actionAssessments = [
        { actionKey, status: "learning", hasIssue: true, needsReview: true, note: "重心仍需提示" },
        { actionKey: "forged-action", status: "achieved" },
    ];
    const explicitScores = { physical: 0, flexibility: 50, coordination: 100, technique: 75, performance: 88 };
    const explicitEvidence = {
        version: "v1",
        source: "legacy_unknown",
        presence: { physical: true, flexibility: true, coordination: true, technique: false, performance: true },
    };

    let result = await invokeCreate({
        scheduleId: ids.schedule,
        student: ids.other,
        studentName: "forged",
        school: ids.other,
        lessonDate: "2020-01-01",
        focusArea: "focus",
        lessonContent,
        actionAssessments,
        scores: explicitScores,
        scoreEvidence: explicitEvidence,
    });
    assert.equal(result.statusCode, 201);
    assert.equal(state.created.student, ids.student);
    assert.equal(state.created.school, ids.school);
    assert.equal(state.created.lessonDate, "2026-07-12");
    assert.deepEqual(state.created.lessonContent.danceTypes, ["恰恰"]);
    assert.equal(state.created.lessonContent.actions.length, 1);
    assert.deepEqual(state.created.lessonContent.fitnessItems, ["核心保持"]);
    assert.equal(state.created.actionAssessments.length, 1);
    assert.equal(state.created.actionAssessments[0].actionKey, actionKey);
    assert.equal(state.created.actionAssessments[0].hasIssue, true);
    assert.deepEqual(state.created.scores, { physical: 0, flexibility: 50, coordination: 100, technique: null, performance: 88 });
    assert.deepEqual(state.created.scoreEvidence, {
        version: "v1",
        source: "teacher_explicit",
        presence: { physical: true, flexibility: true, coordination: true, technique: false, performance: true },
    });
    assert.equal(state.storedCount, 1);

    const mixed = normalizeScoresAndEvidence(
        { physical: -1, flexibility: 101, coordination: "bad", technique: "42.7", performance: 50 },
        { version: "v1", source: "teacher_explicit", presence: { physical: true, flexibility: true, coordination: true, technique: true, performance: false } }
    );
    assert.deepEqual(mixed.scores, { physical: null, flexibility: null, coordination: null, technique: 43, performance: null });
    assert.deepEqual(mixed.scoreEvidence.presence, { physical: false, flexibility: false, coordination: false, technique: true, performance: false });
    assert.equal(mixed.scoreEvidence.source, "teacher_explicit");
    assert.deepEqual(
        normalizeActionAssessments(
            [{ actionKey, status: "", hasIssue: true, needsReview: true, note: "flag only" }],
            [{ name: "纽约步", danceType: "恰恰", category: "复杂花步" }]
        ),
        [],
        "private flag-only input must not be inferred as learning"
    );

    const untouched = normalizeScoresAndEvidence(
        { physical: 50, flexibility: 50, coordination: "bad", technique: 101, performance: null },
        { version: "v1", presence: { physical: false, flexibility: false, coordination: true, technique: true, performance: false } }
    );
    assert.deepEqual(untouched.scores, { physical: null, flexibility: null, coordination: null, technique: null, performance: null });
    assert.deepEqual(untouched.scoreEvidence.presence, { physical: false, flexibility: false, coordination: false, technique: false, performance: false });
    assert.equal(untouched.scoreEvidence.version, "v1");
    assert.equal(untouched.scoreEvidence.source, "", "all-unconfirmed input must not claim teacher_explicit evidence");

    result = await invokeCreate({
        scheduleId: ids.schedule,
        professionalObservation: "second save",
        scores: explicitScores,
        scoreEvidence: explicitEvidence,
    });
    assert.equal(result.statusCode, 201);
    assert.equal(state.storedCount, 1);
    assert.equal(state.upsertCount, 2);
    assert.equal(state.created.professionalObservation, "second save");
    assert.equal(state.created.scoreEvidence.presence.flexibility, true);
    assert.equal(state.created.scores.flexibility, 50);

    state.duplicateOnNext = true;
    result = await invokeCreate({
        scheduleId: ids.schedule,
        professionalObservation: "second save",
        scores: explicitScores,
        scoreEvidence: explicitEvidence,
    });
    assert.equal(result.statusCode, 201, "a private report unique-index race must resolve as an idempotent replay");
    assert.equal(result.body.data._id, "64a000000000000000000009");
    assert.equal(result.body.idempotentReplay, true);
    assert.equal(state.storedCount, 1);

    const saved = state.created;
    const legacyStored = { _id: "legacy", teacher: ids.teacher, school: ids.school, scores: { physical: 0, flexibility: 50, coordination: 100, technique: 73, performance: null } };
    const explicitStored = {
        _id: "explicit",
        teacher: ids.teacher,
        school: ids.school,
        scores: { physical: 0, flexibility: 50, coordination: 100, technique: 50, performance: null },
        scoreEvidence: { version: "v1", presence: { physical: true, flexibility: true, coordination: true, technique: false, performance: true } },
    };
    state.reports = [legacyStored, explicitStored];
    const legacyBefore = JSON.stringify(legacyStored);
    result = await invokeTeacherList();
    assert.equal(result.statusCode, 200);
    assert.equal(result.body.data[0].scoreEvidence.source, "legacy_unknown");
    assert.deepEqual(result.body.data[0].scoreEvidence.presence, { physical: false, flexibility: false, coordination: false, technique: false, performance: false });
    assert.deepEqual(result.body.data[0].scores, legacyStored.scores);
    assert.equal(JSON.stringify(legacyStored), legacyBefore, "legacy GET must not mutate or backfill stored data");
    assert.equal(result.body.data[1].scores.technique, null);
    assert.equal(result.body.data[1].scoreEvidence.presence.technique, false);
    result = await invokeAdminList();
    assert.equal(result.body.data[0].scoreEvidence.source, "legacy_unknown");
    assert.equal(JSON.stringify(legacyStored), legacyBefore, "repeated/Admin GET must remain read-only");

    state.created = saved;
    state.reports = [saved];
    result = await invokeUpdate(saved._id, {
        scheduleId: ids.schedule,
        student: ids.other,
        school: ids.other,
        lessonContent,
        actionAssessments,
        scores: { physical: 100, flexibility: 50, coordination: 0, technique: 101, performance: "bad" },
        scoreEvidence: { version: "v1", presence: { physical: true, flexibility: false, coordination: true, technique: true, performance: true } },
    });
    assert.equal(result.statusCode, 200);
    assert.equal(state.created.student, ids.student);
    assert.equal(state.created.school, ids.school);
    assert.deepEqual(state.created.scores, { physical: 100, flexibility: null, coordination: 0, technique: null, performance: null });
    assert.deepEqual(state.created.scoreEvidence.presence, { physical: true, flexibility: false, coordination: true, technique: false, performance: false });
    assert.equal(state.created.actionAssessments.length, 1);

    const legacyScoresBeforeTextUpdate = { physical: 50, flexibility: 50, coordination: 50, technique: 50, performance: 50 };
    const legacyRatingsBeforeTextUpdate = { bodyControl: 4, rhythm: 2, detail: 5 };
    state.created = {
        ...state.created,
        scores: { ...legacyScoresBeforeTextUpdate },
        scoreEvidence: undefined,
        ratings: { ...legacyRatingsBeforeTextUpdate },
    };
    state.reports = [state.created];
    result = await invokeUpdate(saved._id, {
        scheduleId: ids.schedule,
        professionalObservation: "legacy text-only update",
    });
    assert.equal(result.statusCode, 200);
    assert.deepEqual(state.created.scores, legacyScoresBeforeTextUpdate, "text-only PUT must not overwrite historical unknown scores");
    assert.equal(state.created.scoreEvidence, undefined, "text-only PUT must not fabricate historical evidence");
    assert.deepEqual(state.created.ratings, legacyRatingsBeforeTextUpdate, "text-only PUT must not overwrite historical ratings");

    result = await invokeUpdate(saved._id, { scheduleId: ids.otherSchedule });
    assert.equal(result.statusCode, 403);
    result = await invokeUpdate(saved._id, { scheduleId: "bad" });
    assert.equal(result.statusCode, 400);
    const ownedSnapshot = state.created;
    state.created = { ...ownedSnapshot, teacher: ids.other };
    result = await invokeUpdate(ownedSnapshot._id, { scheduleId: ids.schedule });
    assert.equal(result.statusCode, 404);
    state.created = ownedSnapshot;

    result = await invokeCreate({ scheduleId: ids.otherSchedule });
    assert.equal(result.statusCode, 403);
    result = await invokeCreate({ scheduleId: "bad" });
    assert.equal(result.statusCode, 400);

    const legacy = normalizePrivateLessonReportForResponse({ _id: "legacy", scores: { physical: 50, flexibility: 0, coordination: null, technique: 73, performance: 88 } });
    assert.equal(legacy.scoreEvidence.source, "legacy_unknown");
    assert.deepEqual(legacy.scoreEvidence.presence, { physical: false, flexibility: false, coordination: false, technique: false, performance: false });
    console.log("PrivateLessonReport ownership, evidence, legacy GET and PUT checks passed.");
})().catch((error) => {
    console.error(error.stack || error.message || error);
    process.exitCode = 1;
});
