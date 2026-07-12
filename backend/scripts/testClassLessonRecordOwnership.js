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

const state = {
    classDoc: null,
    reports: [],
    findQuery: null,
    upserts: [],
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
        return populatedQuery({ _id: "report-1", ...update });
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

const invokeGet = async ({ user = { id: ids.teacher, role: "Teacher" }, teacherId = ids.otherTeacher } = {}) => {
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
    };
    state.reports = [];
    state.findQuery = null;
    state.upserts = [];
};

(async () => {
    reset();
    let response = await invokeUpsert({
        classId: ids.danceClass,
        teacher: ids.otherTeacher,
        school: ids.spoofedSchool,
        reportDate: "2026-07-12",
        lessonKey: " lesson-1 ",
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
    assert.equal(saved.lessonKey, "lesson-1");
    assert.deepEqual(saved.danceTypes, ["恰恰"]);
    assert.deepEqual(saved.fitnessItems, ["核心", "平衡"]);
    assert.equal(saved.actions.length, 2);
    assert.equal(saved.actions[0].actionId, ids.action);
    assert.equal(saved.actions[1].actionId, null);
    assert.equal(saved.classObservationText.length, 1000);
    assert.equal(saved.generatedText, saved.classGroupCopy);
    assert.equal(Object.prototype.hasOwnProperty.call(saved, "draft"), false);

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
