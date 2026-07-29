const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const pageSource = fs.readFileSync(path.join(ROOT, "pages/class-detail/index.js"), "utf8");
const pageWxml = fs.readFileSync(path.join(ROOT, "pages/class-detail/index.wxml"), "utf8");
const aiDraftTraceUtils = require(path.join(ROOT, "utils/ai-draft-trace.js"));
const preclassMemoryUtils = require(path.join(ROOT, "utils/preclass-memory.js"));
const classroomFactUtils = require(path.join(ROOT, "utils/classroom-fact-contract.js"));
const lessonContentUtils = require(path.join(ROOT, "utils/lesson-content.js"));
const cardPreferenceUtils = require(path.join(ROOT, "utils/card-preferences.js"));
const orpheusUiUtils = require(path.join(ROOT, "utils/orpheus-ui.js"));
const customCourseActionUtils = require(path.join(ROOT, "utils/custom-course-actions.js"));

const ERROR_CODES = { OUTPUT_DISABLED: "OUTPUT_DISABLED" };
let pageDefinition;
let requestHandler = async () => ({ data: {} });

vm.runInNewContext(pageSource, {
  require: (requestPath) => {
    if (requestPath === "../../utils/teacher-request") return {
      ERROR_CODES,
      getTeacherSession: () => ({ token: "test-token", teacher: { id: "teacher-a" } }),
      getMatchingLessonContext: () => null,
      requestExternalOutputAttempt: async () => {
        const error = new Error("当前安全基线禁止复制或导出；草稿仍可在页面内预览。");
        error.code = ERROR_CODES.OUTPUT_DISABLED;
        throw error;
      },
      teacherRequest: (...args) => requestHandler(...args)
    };
    if (requestPath === "../../utils/preclass-memory") return preclassMemoryUtils;
    if (requestPath === "../../utils/ai-draft-trace") return aiDraftTraceUtils;
    if (requestPath === "../../utils/classroom-fact-contract") return classroomFactUtils;
    if (requestPath === "../../utils/lesson-content") return lessonContentUtils;
    if (requestPath === "../../utils/card-preferences") return cardPreferenceUtils;
    if (requestPath === "../../utils/orpheus-ui") return orpheusUiUtils;
    if (requestPath === "../../utils/custom-course-actions") return customCourseActionUtils;
    throw new Error(`unexpected require: ${requestPath}`);
  },
  Page: (definition) => { pageDefinition = definition; },
  wx: { setNavigationBarTitle() {}, navigateTo() {} },
  console
}, { filename: "pages/class-detail/index.js" });

const setNestedValue = (target, key, value) => {
  const parts = key.split(".");
  let cursor = target;
  while (parts.length > 1) {
    const part = parts.shift();
    cursor[part] ||= {};
    cursor = cursor[part];
  }
  cursor[parts[0]] = value;
};
const createPage = () => {
  const page = {
    ...pageDefinition,
    data: JSON.parse(JSON.stringify(pageDefinition.data)),
    setData(patch) {
      Object.entries(patch).forEach(([key, value]) => setNestedValue(this.data, key, value));
    }
  };
  page.setData({
    classRecordLoaded: true,
    classLessonRecordId: "class-record-a",
    classRecordForm: { ...page.data.classRecordForm, classGroupCopy: "" }
  });
  return page;
};
const syntheticTrace = (overrides = {}) => ({
  id: "class-trace-a",
  taskType: "CLASS_GROUP_MESSAGE",
  aiDraft: "班级内部草稿",
  status: "DRAFT",
  contextLevel: "NORMAL",
  ...overrides
});

const run = async () => {
  const blockedPage = createPage();
  blockedPage.data.classLessonRecordId = "";
  await blockedPage.generateClassGroupDraft();
  assert.match(blockedPage.data.copyStatus, /先保存并确认/);

  const page = createPage();
  let request;
  requestHandler = async (value) => {
    request = value;
    return { data: syntheticTrace() };
  };
  await page.generateClassGroupDraft();
  assert.equal(request.path, "/Teacher/InternalAIDraft/ClassGroup");
  assert.deepEqual(request.data, { classLessonRecordId: "class-record-a" });
  assert.equal(page.data.classRecordForm.classGroupCopy, "班级内部草稿");
  assert.equal(page.data.classDraftTrace.id, "class-trace-a");

  page.updateClassRecordField({ currentTarget: { dataset: { field: "classGroupCopy" } }, detail: { value: "老师确认的班级内部稿" } });
  const confirmations = [];
  requestHandler = async (value) => {
    confirmations.push(value);
    if (value.method === "PATCH") return { data: syntheticTrace({ teacherEditedDraft: value.data.teacherEditedDraft }) };
    return { data: syntheticTrace({ status: "CONFIRMED", teacherEditedDraft: "老师确认的班级内部稿", confirmedDraft: "老师确认的班级内部稿" }) };
  };
  await page.confirmClassGroupDraft();
  assert.equal(confirmations.length, 2);
  assert.deepEqual(confirmations[0].data, { teacherEditedDraft: "老师确认的班级内部稿" });
  assert.equal(page.data.classDraftTrace.status, "CONFIRMED");
  assert.equal(page.data.classDraftTrace.aiDraft, "班级内部草稿");

  await page.copyClassGroupCopy();
  assert.match(page.data.copyStatus, /禁止复制或导出/);
  assert.doesNotMatch(pageSource, /buildClassGroupDraft/);
  assert.match(pageSource, /\/Teacher\/InternalAIDraft\/ClassGroup/);
  assert.match(pageWxml, /AI 草稿（内部合成规则，未确认）/);
  console.log("Native class-group internal draft traceability contract: PASS");
};

run().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
