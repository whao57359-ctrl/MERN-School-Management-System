const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const pageSource = fs.readFileSync(path.join(ROOT, "pages/training-record/index.js"), "utf8");
const pageWxml = fs.readFileSync(path.join(ROOT, "pages/training-record/index.wxml"), "utf8");
const aiDraftTraceUtils = require(path.join(ROOT, "utils/ai-draft-trace.js"));
const guidedEvaluationUtils = require(path.join(ROOT, "utils/guided-evaluation.js"));
const teacherGuidanceUtils = require(path.join(ROOT, "utils/teacher-guidance.js"));
const lessonContentUtils = require(path.join(ROOT, "utils/lesson-content.js"));
const growthAnalysisUtils = require(path.join(ROOT, "utils/growth-analysis.js"));
const teachingMemoryUtils = require(path.join(ROOT, "utils/teaching-memory.js"));
const classroomFactUtils = require(path.join(ROOT, "utils/classroom-fact-contract.js"));
const orpheusUiUtils = require(path.join(ROOT, "utils/orpheus-ui.js"));

const ERROR_CODES = {
  SESSION_EXPIRED: "SESSION_EXPIRED",
  FORBIDDEN: "FORBIDDEN",
  NETWORK_ERROR: "NETWORK_ERROR",
  OUTPUT_DISABLED: "OUTPUT_DISABLED"
};
let pageDefinition;
let requestHandler = async () => ({ data: {} });
let requestCount = 0;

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
      teacherRequest: (...args) => {
        requestCount += 1;
        return requestHandler(...args);
      }
    };
    if (requestPath === "../../utils/ai-draft-trace") return aiDraftTraceUtils;
    if (requestPath === "../../utils/guided-evaluation") return guidedEvaluationUtils;
    if (requestPath === "../../utils/teacher-guidance") return teacherGuidanceUtils;
    if (requestPath === "../../utils/lesson-content") return lessonContentUtils;
    if (requestPath === "../../utils/growth-analysis") return growthAnalysisUtils;
    if (requestPath === "../../utils/teaching-memory") return teachingMemoryUtils;
    if (requestPath === "../../utils/classroom-fact-contract") return classroomFactUtils;
    if (requestPath === "../../utils/orpheus-ui") return orpheusUiUtils;
    if (requestPath === "../../utils/runtime-config") return {
      getV1RuntimePolicy: () => ({ PARENT_FEEDBACK_AI_ENABLED: false })
    };
    throw new Error(`unexpected require: ${requestPath}`);
  },
  Page: (definition) => { pageDefinition = definition; },
  wx: {
    setNavigationBarTitle() {},
    navigateBack() {},
    switchTab() {}
  },
  console
}, { filename: "pages/training-record/index.js" });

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
    classId: "class-a",
    studentId: "student-a",
    lessonDate: "2026-07-26",
    startTime: "10:00",
    endTime: "11:00",
    student: { name: "合成学生甲" },
    danceClass: { danceClassName: "合成初级班" },
    saved: true,
    savedRecordId: "progress-a",
    readBackVerified: true,
    attendance: "present"
  });
  return page;
};

const syntheticTrace = (overrides = {}) => ({
  id: "trace-a",
  taskType: "INDIVIDUAL_PARENT_FEEDBACK",
  aiDraft: "AI 内部草稿",
  status: "DRAFT",
  contextLevel: "NORMAL",
  ...overrides
});
const errorWithCode = (code) => Object.assign(new Error(code), { code });

const run = async () => {
  const prerequisitePage = createPage();
  prerequisitePage.data.readBackVerified = false;
  requestCount = 0;
  await prerequisitePage.generateParentDraft();
  assert.equal(requestCount, 0);
  assert.match(prerequisitePage.data.parentDraftNotice, /安全回读/);

  const generatedPage = createPage();
  let receivedRequest;
  requestHandler = async (request) => {
    receivedRequest = request;
    return { data: syntheticTrace() };
  };
  await generatedPage.generateParentDraft();
  assert.equal(receivedRequest.path, "/Teacher/InternalAIDraft/IndividualParent");
  assert.deepEqual(receivedRequest.data, { studentProgressId: "progress-a" });
  assert.equal(generatedPage.data.parentWechatCopy, "AI 内部草稿");
  assert.equal(generatedPage.data.parentDraftTrace.id, "trace-a");
  assert.equal(generatedPage.data.parentDraftSource, "internal_synthetic_rule");
  assert.match(generatedPage.data.parentDraftNotice, /内部草稿/);

  generatedPage.updateTextField({ currentTarget: { dataset: { field: "parentWechatCopy" } }, detail: { value: "老师修改后的草稿" } });
  const confirmationRequests = [];
  requestHandler = async (request) => {
    if (request.path === "/Workspace/FirstUse/State") {
      return { data: { data: { status: "WAITING_CLASS_ASSIGNMENT", firstClassId: "another-class" } } };
    }
    confirmationRequests.push(request);
    if (request.method === "PATCH") return { data: syntheticTrace({ teacherEditedDraft: request.data.teacherEditedDraft }) };
    return { data: syntheticTrace({ status: "CONFIRMED", teacherEditedDraft: "老师修改后的草稿", confirmedDraft: "老师修改后的草稿" }) };
  };
  await generatedPage.confirmParentDraft();
  assert.equal(confirmationRequests.length, 2);
  assert.equal(confirmationRequests[0].method, "PATCH");
  assert.deepEqual(confirmationRequests[0].data, { teacherEditedDraft: "老师修改后的草稿" });
  assert.equal(confirmationRequests[1].method, "POST");
  assert.equal(generatedPage.data.parentDraftTrace.status, "CONFIRMED");
  assert.equal(generatedPage.data.parentWechatCopy, "老师修改后的草稿");
  assert.equal(generatedPage.data.parentDraftTrace.aiDraft, "AI 内部草稿", "老师修改不得抹掉 AI 草稿来源");

  const absentPage = createPage();
  absentPage.data.attendance = "absent";
  requestHandler = async () => ({ data: syntheticTrace({ contextLevel: "LOW_CONTEXT", aiDraft: "本节课为缺勤或请假状态，未生成课堂表现、变化或能力结论。" }) });
  await absentPage.generateParentDraft();
  assert.doesNotMatch(absentPage.data.parentWechatCopy, /孩子.*(?:表现|变化|能力)|能力有所/);
  assert.match(absentPage.data.parentDraftNotice, /最低课堂事实/);

  const failurePage = createPage();
  failurePage.data.parentWechatCopy = "保留的内部草稿";
  requestHandler = async () => { throw errorWithCode(ERROR_CODES.NETWORK_ERROR); };
  await failurePage.generateParentDraft();
  assert.equal(failurePage.data.parentWechatCopy, "保留的内部草稿");
  assert.equal(failurePage.data.parentDraftLoading, false);
  assert.match(failurePage.data.parentDraftNotice, /网络连接失败/);

  const concurrentPage = createPage();
  requestCount = 0;
  let resolveRequest;
  requestHandler = () => new Promise((resolve) => { resolveRequest = resolve; });
  const firstRequest = concurrentPage.generateParentDraft();
  const blockedRequest = concurrentPage.generateParentDraft();
  assert.equal(requestCount, 1, "rapid clicks must not create concurrent draft traces");
  resolveRequest({ data: syntheticTrace() });
  await Promise.all([firstRequest, blockedRequest]);
  assert.equal(concurrentPage.data.parentDraftLoading, false);

  const isolatedPage = createPage();
  requestHandler = () => new Promise((resolve) => { resolveRequest = resolve; });
  const isolatedRequest = isolatedPage.generateParentDraft();
  isolatedPage.data.savedRecordId = "progress-b";
  resolveRequest({ data: syntheticTrace({ aiDraft: "不得写入其他记录" }) });
  await isolatedRequest;
  assert.notEqual(isolatedPage.data.parentWechatCopy, "不得写入其他记录");
  assert.match(isolatedPage.data.parentDraftNotice, /上下文已变化/);

  await generatedPage.copyParentWechatCopy();
  assert.match(generatedPage.data.parentDraftNotice, /禁止复制或导出/);
  assert.doesNotMatch(pageSource, /\/Teacher\/ParentFeedbackDraft/);
  assert.match(pageSource, /\/Teacher\/InternalAIDraft\/IndividualParent/);
  assert.match(pageWxml, /AI 草稿（内部合成规则，未确认）/);
  console.log("Native internal draft regeneration contract: PASS");
};

run().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
