const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const pageSource = fs.readFileSync(path.join(ROOT, "pages/training-record/index.js"), "utf8");
const pageWxml = fs.readFileSync(path.join(ROOT, "pages/training-record/index.wxml"), "utf8");
const draftUtils = require(path.join(ROOT, "utils/parent-draft.js"));
const guidedEvaluationUtils = require(path.join(ROOT, "utils/guided-evaluation.js"));
const growthAnalysisUtils = require(path.join(ROOT, "utils/growth-analysis.js"));
const lessonContentUtils = require(path.join(ROOT, "utils/lesson-content.js"));
const orpheusUiUtils = require(path.join(ROOT, "utils/orpheus-ui.js"));
const teacherGuidanceUtils = require(path.join(ROOT, "utils/teacher-guidance.js"));
const teachingMemoryUtils = require(path.join(ROOT, "utils/teaching-memory.js"));

const ERROR_CODES = {
  SESSION_EXPIRED: "SESSION_EXPIRED",
  FORBIDDEN: "FORBIDDEN",
  NETWORK_ERROR: "NETWORK_ERROR"
};

let pageDefinition;
let requestHandler = async () => ({ data: { source: "fallback", draftText: "server fallback" } });
let requestCount = 0;

vm.runInNewContext(pageSource, {
  require: (requestPath) => {
    if (requestPath === "../../utils/teacher-request") return {
      ERROR_CODES,
      getTeacherSession: () => ({ token: "test-token", teacher: { id: "teacher-a" } }),
      getMatchingLessonContext: () => null,
      teacherRequest: (...args) => {
        requestCount += 1;
        return requestHandler(...args);
      }
    };
    if (requestPath === "../../utils/parent-draft") return draftUtils;
    if (requestPath === "../../utils/guided-evaluation") return guidedEvaluationUtils;
    if (requestPath === "../../utils/growth-analysis") return growthAnalysisUtils;
    if (requestPath === "../../utils/lesson-content") return lessonContentUtils;
    if (requestPath === "../../utils/teacher-guidance") return teacherGuidanceUtils;
    if (requestPath === "../../utils/teaching-memory") return teachingMemoryUtils;
    if (requestPath === "../../utils/runtime-config") return {
      getV1RuntimePolicy: () => ({ PARENT_FEEDBACK_AI_ENABLED: true })
    };
    if (requestPath === "../../utils/orpheus-ui") return orpheusUiUtils;
    throw new Error(`unexpected require: ${requestPath}`);
  },
  Page: (definition) => { pageDefinition = definition; },
  wx: {
    setNavigationBarTitle() {},
    setClipboardData() {},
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
    lessonDate: "2026-07-13",
    startTime: "10:00",
    endTime: "11:00",
    student: { name: "学生甲" },
    danceClass: { danceClassName: "初级班" },
    classLessonRecord: { danceTypes: ["伦巴"], actions: [{ name: "基本步" }], trainingFocus: "重心转换" },
    teacherObservationText: "能够跟随口令完成动作",
    visibleChange: "重心转换比上次稳定",
    currentBlocker: "连续动作仍需放慢",
    nextLessonFocus: "慢速连接动作",
    parentSupportSuggestion: "每天慢速练习五分钟"
  });
  return page;
};

const errorWithCode = (code) => Object.assign(new Error(code), { code });

const run = async () => {
  assert.strictEqual(draftUtils.validateDraftFacts({ observation: "有观察" }), "请先填写并保存本节课班级共性内容。");
  assert.strictEqual(draftUtils.validateDraftFacts({ trainingContent: "基本步" }), "请先填写学生个人观察。");
  const firstBasic = draftUtils.buildBasicDraft({ studentName: "学生甲", trainingContent: "基本步", observation: "重心更稳定" }, 0);
  const secondBasic = draftUtils.buildBasicDraft({ studentName: "学生甲", trainingContent: "基本步", observation: "重心更稳定" }, 1);
  assert.notStrictEqual(firstBasic, secondBasic, "two local structures must differ");

  const fallbackPage = createPage();
  requestHandler = async () => ({ data: { source: "fallback", draftText: "deterministic server fallback" } });
  await fallbackPage.generateParentDraft();
  const fallbackOne = fallbackPage.data.parentWechatCopy;
  await fallbackPage.generateParentDraft();
  assert.notStrictEqual(fallbackPage.data.parentWechatCopy, fallbackOne, "fallback regeneration must change structure");
  assert.strictEqual(fallbackPage.data.parentDraftSource, "fallback");
  assert.match(fallbackPage.data.parentDraftNotice, /基础文案/);

  const savedPage = createPage();
  savedPage.data.saved = true;
  await savedPage.generateParentDraft();
  assert.ok(savedPage.data.parentWechatCopy, "saved evaluation must still allow a separate editable draft");
  savedPage.updateTextField({ currentTarget: { dataset: { field: "parentWechatCopy" } }, detail: { value: "老师修改后的草稿" } });
  assert.strictEqual(savedPage.data.parentWechatCopy, "老师修改后的草稿");
  assert.strictEqual(savedPage.data.teacherObservationText, "能够跟随口令完成动作", "formal evaluation facts must remain unchanged");

  const aiPage = createPage();
  let aiVersion = 0;
  requestHandler = async () => ({ data: { source: "ai", draftText: `AI 新草稿 ${++aiVersion}` } });
  await aiPage.generateParentDraft();
  const aiOne = aiPage.data.parentWechatCopy;
  await aiPage.generateParentDraft();
  assert.notStrictEqual(aiPage.data.parentWechatCopy, aiOne);
  assert.strictEqual(aiPage.data.parentDraftSource, "ai");

  const networkPage = createPage();
  requestHandler = async () => { throw errorWithCode(ERROR_CODES.NETWORK_ERROR); };
  await networkPage.generateParentDraft();
  assert.ok(networkPage.data.parentWechatCopy);
  assert.match(networkPage.data.parentDraftNotice, /网络异常/);
  assert.strictEqual(networkPage.data.parentDraftLoading, false);

  for (const [code, expected] of [[ERROR_CODES.SESSION_EXPIRED, /登录状态已失效/], [ERROR_CODES.FORBIDDEN, /无权/]]) {
    const errorPage = createPage();
    errorPage.data.parentWechatCopy = "保留的草稿";
    requestHandler = async () => { throw errorWithCode(code); };
    await errorPage.generateParentDraft();
    assert.strictEqual(errorPage.data.parentWechatCopy, "保留的草稿");
    assert.match(errorPage.data.parentDraftNotice, expected);
    assert.strictEqual(errorPage.data.parentDraftLoading, false);
  }

  const concurrentPage = createPage();
  requestCount = 0;
  let resolveRequest;
  requestHandler = () => new Promise((resolve) => { resolveRequest = resolve; });
  const firstRequest = concurrentPage.generateParentDraft();
  const blockedRequest = concurrentPage.generateParentDraft();
  assert.strictEqual(requestCount, 1, "rapid clicks must not create concurrent requests");
  resolveRequest({ data: { source: "ai", draftText: "单次请求草稿" } });
  await Promise.all([firstRequest, blockedRequest]);
  assert.strictEqual(concurrentPage.data.parentDraftLoading, false);

  const isolatedPage = createPage();
  requestHandler = () => new Promise((resolve) => { resolveRequest = resolve; });
  const isolatedRequest = isolatedPage.generateParentDraft();
  isolatedPage.data.studentId = "student-b";
  resolveRequest({ data: { source: "ai", draftText: "不应进入其他学生" } });
  await isolatedRequest;
  assert.notStrictEqual(isolatedPage.data.parentWechatCopy, "不应进入其他学生");
  assert.match(isolatedPage.data.parentDraftNotice, /上下文已变化/);

  assert.ok(!pageWxml.includes("parentDraftLoading || saving || saved"), "saved state must not disable draft regeneration");
  assert.ok(!pageWxml.includes('class="parent-copy-input" data-field="parentWechatCopy" value="{{parentWechatCopy}}" maxlength="2000" placeholder="可生成草稿，也可由老师手动填写。" disabled="{{saving || saved}}"'));
  console.log("原生草稿重新生成 hotfix：PASS 26/26");
};

run().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
