const assert = require("assert");
const Module = require("module");

const ids = {
    teacher: "64a000000000000000000001",
    otherTeacher: "64a000000000000000000002",
    school: "64a000000000000000000003",
    spoofedSchool: "64a000000000000000000004",
    danceClass: "64a000000000000000000005",
    action: "64a000000000000000000006",
};
const firstLessonKey = `native-v1|${ids.danceClass}|2026-07-12|09:00|10:00`;
const secondLessonKey = `native-v1|${ids.danceClass}|2026-07-12|10:00|11:00`;

const state = {
    classDoc: null,
    reports: [],
    findQuery: null,
    upserts: [],
    duplicateOnNext: false,
    existingReport: null,
};

const populatedQuery = (resolveValue) => {
    const query = {
        populate() { return query; },
        sort() { return Promise.resolve(resolveValue); },
        then(resolve, reject) { return Promise.resolve(resolveValue).then(resolve, reject); },
    };
    return query;
};

const fakeClassSessionReport = {
    find(query) {
        state.findQuery = query;
        return populatedQuery(state.reports);
    },
    findOneAndUpdate(filter, update, options) {
        state.upserts.push({ filter, update, options });
        if (state.duplicateOnNext) {
            const query = {
                populate() { return query; },
                then(resolve, reject) { return Promise.reject(Object.assign(new Error("duplicate"), { code: 11000 })).then(resolve, reject); },
            };
            return query;
        }
        return populatedQuery({ _id: "report-1", ...update });
    },
    findOne() {
        return populatedQuery(state.existingReport);
    },
};

const fakeDanceClass = {
    async findById() {
        return state.classDoc;
    },
};

const fakeMongoose = {
    Types: {
        ObjectId: {
            isValid: (value) => /^[a-f\d]{24}$/i.test(String(value || "")),
        },
    },
};

const originalLoad = Module._load;
Module._load = function mockLoad(request, parent, isMain) {
    if (request.endsWith("/classSessionReportSchema.js")) return fakeClassSessionReport;
    if (request.endsWith("/danceClassSchema.js")) return fakeDanceClass;
    if (request === "mongoose") return fakeMongoose;
    return originalLoad.call(this, request, parent, isMain);
};

const {
    getTeacherClassSessionReports,
    normalizeClassLessonRecord,
    upsertTeacherClassSessionReport,
} = require("../controllers/classSessionReport-controller.js");
Module._load = originalLoad;

const responseHarness = () => {
    const response = { statusCode: 200, body: undefined };
    const res = {
        status(code) { response.statusCode = code; return this; },
        send(value) { response.body = value; return this; },
        json(value) { response.body = value; return this; },
    };
    return { response, res };
};

const invokeUpsert = async (body, user = { id: ids.teacher, role: "Teacher" }) => {
    const { response, res } = responseHarness();
    await upsertTeacherClassSessionReport({ body, user }, res);
    return response;
};

const invokeGet = async ({ user = { id: ids.teacher, role: "Teacher" }, teacherId = ids.teacher } = {}) => {
    const { response, res } = responseHarness();
    await getTeacherClassSessionReports({ user, params: { teacherId }, query: { reportDate: "2026-07-12" } }, res);
    return response;
};

const reset = () => {
    state.classDoc = {
        _id: ids.danceClass,
        teacher: ids.teacher,
        school: ids.school,
        danceClassName: "测试班",
        weeklyScheduleSlots: [
            { dayOfWeek: "周日", startTime: "09:00", endTime: "10:00" },
            { dayOfWeek: "周日", startTime: "10:00", endTime: "11:00" },
        ],
        scheduleDays: [],
        startTime: "",
        endTime: "",
    };
    state.reports = [];
    state.findQuery = null;
    state.upserts = [];
    state.duplicateOnNext = false;
    state.existingReport = null;
};

(async () => {
    reset();
    let response = await invokeUpsert({
        classId: ids.danceClass,
        teacher: ids.otherTeacher,
        school: ids.spoofedSchool,
        reportDate: "2026-07-12",
        lessonKey: ` ${firstLessonKey} `,
        danceTypes: [" 恰恰 ", "恰恰", ""],
        actions: [
            { actionId: ids.action, name: " 古巴断步 ", danceType: " 恰恰 " },
            { actionId: ids.action, name: "重复动作" },
            { id: "temporary-id", name: " 自定义核心训练 ", category: " 体能 " },
            { name: " " },
        ],
        trainingFocus: " 重心转换 ",
        musicSpeed: " 慢速 ",
        fitnessItems: [" 核心 ", "核心", "平衡"],
        classObservationText: ` 全班节奏更稳定 ${"长".repeat(1200)} `,
        classGroupCopy: " 今天全班练习了重心转换。 ",
        draft: { trainingContent: "不应由新写入覆盖旧字段" },
    });
    assert.equal(response.statusCode, 200);
    assert.equal(state.upserts.length, 1);
    const saved = state.upserts[0].update;
    assert.equal(saved.teacher, ids.teacher);
    assert.equal(saved.school, ids.school);
    assert.equal(saved.lessonKey, firstLessonKey);
    assert.deepEqual(saved.danceTypes, ["恰恰"]);
    assert.deepEqual(saved.fitnessItems, ["核心", "平衡"]);
    assert.equal(saved.actions.length, 2);
    assert.equal(saved.actions[0].actionId, ids.action);
    assert.equal(saved.actions[1].actionId, null);
    assert.equal(saved.classObservationText.length, 1000);
    assert.deepEqual(saved.classroomFactContract, {
        version: 'classroom-fact-v1',
        scope: 'CLASS',
        source: 'teacher_confirmed',
        confirmedAt: saved.classroomFactContract.confirmedAt,
        sourceClassLessonRecordId: null,
        inheritedClassFactVersion: '',
    });
    assert.equal(saved.generatedText, saved.classGroupCopy);
    assert.equal(Object.prototype.hasOwnProperty.call(saved, "draft"), false);
    assert.deepEqual(state.upserts[0].filter, {
        danceClass: ids.danceClass,
        teacher: ids.teacher,
        lessonKey: firstLessonKey,
    });

    reset();
    response = await invokeUpsert({
        classId: ids.danceClass,
        reportDate: "2026-07-12",
        lessonKey: firstLessonKey,
        trainingFocus: "重心转移",
    });
    assert.equal(response.statusCode, 200);
    assert.equal(state.upserts[0].filter.lessonKey, firstLessonKey);

    reset();
    response = await invokeUpsert({
        classId: ids.danceClass,
        reportDate: "2026-07-12",
        lessonKey: secondLessonKey,
        trainingFocus: "核心稳定",
    });
    assert.equal(response.statusCode, 200);
    assert.equal(state.upserts[0].filter.lessonKey, secondLessonKey);

    reset();
    response = await invokeUpsert({
        classId: ids.danceClass,
        reportDate: "2026-07-12",
        lessonKey: firstLessonKey,
        classGroupCopy: '仅有群文案不构成课堂事实',
    });
    assert.equal(response.statusCode, 400, '班级群草稿不能绕过课堂事实门');
    assert.equal(response.body.code, 'CLASSROOM_FACT_REQUIRED');
    assert.equal(state.upserts.length, 0);

    reset();
    response = await invokeUpsert({
        classId: ids.danceClass,
        reportDate: "2026-07-12",
        lessonKey: `native-v1|${ids.danceClass}|2026-07-12|12:00|13:00`,
    });
    assert.equal(response.statusCode, 400, "a client-invented time must not become a trusted class lesson");
    assert.equal(state.upserts.length, 0);

    reset();
    response = await invokeUpsert({
        classId: ids.danceClass,
        reportDate: "2026-07-13",
        lessonKey: `native-v1|${ids.danceClass}|2026-07-13|09:00|10:00`,
    });
    assert.equal(response.statusCode, 400, "a matching time on the wrong weekday must be rejected");

    reset();
    state.classDoc.weeklyScheduleSlots = [];
    state.classDoc.scheduleDays = ["周日"];
    state.classDoc.startTime = "09:00";
    state.classDoc.endTime = "10:00";
    response = await invokeUpsert({
        classId: ids.danceClass,
        reportDate: "2026-07-12",
        lessonKey: firstLessonKey,
        trainingFocus: "重心转移",
    });
    assert.equal(response.statusCode, 200, "legacy fixed schedule fields must remain a trusted source");

    reset();
    state.duplicateOnNext = true;
    state.existingReport = { _id: "report-existing", danceClass: ids.danceClass, teacher: ids.teacher, school: ids.school, lessonKey: firstLessonKey };
    response = await invokeUpsert({
        classId: ids.danceClass,
        reportDate: "2026-07-12",
        lessonKey: firstLessonKey,
        trainingFocus: "重心转移",
    });
    assert.equal(response.statusCode, 200, "a unique-index race must resolve as an idempotent replay");
    assert.equal(response.body.data._id, "report-existing");
    assert.equal(response.body.idempotentReplay, true);

    reset();
    response = await invokeUpsert({
        classId: ids.danceClass,
        reportDate: "2026-07-12",
        trainingFocus: "重心转移",
    });
    assert.equal(response.statusCode, 200);
    assert.equal(state.upserts[0].filter.lessonKey, `legacy-v1|${ids.danceClass}|2026-07-12`);

    reset();
    response = await invokeUpsert({
        classId: ids.danceClass,
        reportDate: "2026-07-12",
        lessonKey: `native-v1|${ids.otherTeacher}|2026-07-12|09:00|10:00`,
    });
    assert.equal(response.statusCode, 400);
    assert.equal(state.upserts.length, 0);

    reset();
    state.classDoc.teacher = ids.otherTeacher;
    response = await invokeUpsert({ classId: ids.danceClass, reportDate: "2026-07-12" });
    assert.equal(response.statusCode, 403);
    assert.equal(state.upserts.length, 0);

    reset();
    state.classDoc = null;
    response = await invokeUpsert({ classId: ids.danceClass, reportDate: "2026-07-12" });
    assert.equal(response.statusCode, 404);

    reset();
    response = await invokeUpsert({ classId: "bad-id", reportDate: "2026-07-12" });
    assert.equal(response.statusCode, 400);

    reset();
    response = await invokeUpsert({ classId: ids.danceClass, reportDate: "12/07/2026" });
    assert.equal(response.statusCode, 400);

    reset();
    state.reports = [{
        _id: "legacy-report",
        draft: {
            trainingContent: "恰恰基础",
            progressPoint: "整体节奏更稳定",
            nextFocus: "重心转换",
            teacherNote: "旧备注",
        },
        generatedText: "旧班级群文案",
    }];
    response = await invokeGet();
    assert.equal(response.statusCode, 200);
    assert.deepEqual(state.findQuery, { teacher: ids.teacher, reportDate: "2026-07-12" });
    assert.equal(response.body.data[0].trainingFocus, "重心转换");
    assert.equal(response.body.data[0].classObservationText, "整体节奏更稳定");
    assert.equal(response.body.data[0].classGroupCopy, "旧班级群文案");

    response = await invokeGet({ teacherId: ids.otherTeacher });
    assert.equal(response.statusCode, 403);

    reset();
    state.reports = [{
        _id: 'corrupt-provenance-report',
        classroomFactContract: {
            version: 'classroom-fact-v1',
            scope: 'CLASS',
            source: 'legacy_unversioned',
            confirmedAt: new Date('2026-07-12T01:00:00.000Z'),
        },
    }];
    response = await invokeGet();
    assert.equal(response.statusCode, 409, '回读不能把损坏来源链伪装为老师确认');
    assert.equal(response.body.code, 'CLASSROOM_FACT_PROVENANCE_INVALID');

    const normalized = normalizeClassLessonRecord({
        classGroupCopy: "新班级群文案",
        generatedText: "旧文案",
        trainingFocus: "新重点",
        draft: { nextFocus: "旧重点" },
    });
    assert.equal(normalized.classGroupCopy, "新班级群文案");
    assert.equal(normalized.trainingFocus, "新重点");

    console.log("ClassLessonRecord ownership and compatibility checks passed.");
})().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
