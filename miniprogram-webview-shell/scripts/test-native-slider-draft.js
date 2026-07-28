#!/usr/bin/env node

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { buildLessonComposition } = require("../utils/lesson-content");

assert.deepStrictEqual(
  buildLessonComposition({ actions: [{ name: "时间步", danceType: "恰恰", category: "基本步" }], fitnessItems: ["平板支撑"] }).items.map((item) => item.value),
  [1, 0, 1],
  "classroom composition counts selected items by the accepted three training branches"
);
assert.strictEqual(buildLessonComposition({ actions: [], fitnessItems: [] }).total, 0, "empty lesson content has no fabricated composition total");

const storage = new Map();
const calls = [];
const clone = (value) => JSON.parse(JSON.stringify(value));
let savedRecord = null;
let exposeSavedRecordForReadback = true;
let exposeClassReportForReadback = true;
let useLegacyProgressReadbackShape = false;
let failProgressReadback = false;
let failGrowthImageGeneration = false;
const generatedGrowthImages = [];
const growthCanvasTexts = [];
let growthCanvasArcCount = 0;
let growthCanvasClosePathCount = 0;
const exactClassReport = {
  _id: "class-report-a",
  danceClass: "class-a",
  teacher: "teacher-a",
  reportDate: "2026-07-15",
  lessonKey: "native-v1|class-a|2026-07-15|10:00|11:00",
  scheduleText: "2026-07-15 10:00-11:00",
  actions: [{ name: "时间步", danceType: "恰恰", category: "基本步" }],
  danceTypes: ["恰恰"],
  trainingFocus: "节奏与重心"
};
global.wx = {
  getStorageSync: (key) => storage.get(key),
  setStorageSync: (key, value) => storage.set(key, value),
  removeStorageSync: (key) => storage.delete(key),
  createCanvasContext: (canvasId) => {
    const context = {
      draw: (_reserve, callback) => callback(),
      fillText: (text) => growthCanvasTexts.push(String(text)),
      arc: () => { growthCanvasArcCount += 1; },
      closePath: () => { growthCanvasClosePathCount += 1; }
    };
    return new Proxy(context, {
      get(target, property) {
        if (property in target) return target[property];
        return () => {};
      }
    });
  },
  canvasToTempFilePath: (options) => {
    if (failGrowthImageGeneration) {
      options.fail(new Error("synthetic canvas failure"));
      return;
    }
    const tempFilePath = `wxfile://training-growth-preview-${generatedGrowthImages.length + 1}.png`;
    generatedGrowthImages.push(tempFilePath);
    options.success({ tempFilePath });
  },
  showModal: ({ success }) => success({ confirm: true }),
  previewImage: () => {}
};
const requestModulePath = require.resolve(path.join(__dirname, "..", "utils", "teacher-request.js"));
require.cache[requestModulePath] = {
  id: requestModulePath,
  filename: requestModulePath,
  loaded: true,
  exports: {
    ERROR_CODES: { SESSION_EXPIRED: "SESSION_EXPIRED", FORBIDDEN: "FORBIDDEN", NETWORK_ERROR: "NETWORK_ERROR" },
    getTeacherSession: () => ({ token: "test-only", teacher: { id: "teacher-a", name: "测试老师" } }),
    getMatchingLessonContext: () => null,
    teacherRequest: async (options) => {
      const requestPath = typeof options.path === "function"
        ? options.path({ teacher: { id: "teacher-a" } })
        : options.path;
      calls.push({ ...options, path: requestPath });
      if (requestPath === "/Teacher/DanceClasses/teacher-a") {
        return { data: [{ _id: "class-a", danceClassName: "恰恰 A 班" }] };
      }
      if (requestPath === "/DanceClass/Students/class-a") {
        return { data: [{ _id: "student-a", name: "小安" }] };
      }
      if (requestPath === "/Teacher/StudentProgress" && options.method === "POST") {
        savedRecord = {
          id: "progress-a",
          student: { id: "student-a", name: "小安" },
          teacher: { id: "teacher-a", name: "测试老师" },
          classId: "class-a",
          lessonKey: options.data.lessonKey,
          courseTime: options.data.courseTime,
          updatedAt: "2026-07-15T03:05:00.000Z",
          classLessonRecordId: "class-report-a",
          inheritedLessonContent: {
            source: "classLessonRecord",
            classLessonRecordId: "class-report-a",
            lessonDate: "2026-07-15",
            danceTypes: clone(exactClassReport.danceTypes || []),
            actions: clone(exactClassReport.actions || []),
            fitnessItems: clone(exactClassReport.fitnessItems || [])
          },
          attendance: options.data.attendance,
          scores: options.data.scores,
          scoreEvidence: options.data.scoreEvidence,
          actionAssessments: options.data.actionAssessments,
          growthFeedback: options.data.growthFeedback,
          teacherObservationText: options.data.teacherObservationText,
          parentWechatCopy: options.data.parentWechatCopy,
          internalAdviceCard: {
            ...options.data.internalAdviceCard,
            source: "rule_based",
            confirmedAt: "2026-07-15T03:00:00.000Z"
          }
        };
        return { data: savedRecord };
      }
      if (requestPath === "/Teacher/StudentProgress/progress-a" && options.method === "PATCH") {
        assert.strictEqual(options.data.expectedUpdatedAt, savedRecord.updatedAt, "explicit update must carry the version being edited");
        savedRecord = {
          ...savedRecord,
          updatedAt: "2026-07-15T03:10:00.000Z",
          attendance: options.data.attendance,
          attendanceStatus: options.data.attendance.status,
          scores: options.data.scores,
          scoreEvidence: options.data.scoreEvidence,
          actionAssessments: options.data.actionAssessments,
          teacherObservationText: options.data.teacherObservationText,
          parentWechatCopy: options.data.parentWechatCopy,
          growthFeedback: options.data.growthFeedback,
          internalAdviceCard: {
            ...options.data.internalAdviceCard,
            source: "rule_based",
            confirmedAt: "2026-07-15T03:10:00.000Z"
          },
          inheritedLessonContent: {
            source: "classLessonRecord",
            classLessonRecordId: "class-report-a",
            lessonDate: "2026-07-15",
            danceTypes: clone(exactClassReport.danceTypes || []),
            actions: clone(exactClassReport.actions || []),
            fitnessItems: clone(exactClassReport.fitnessItems || [])
          }
        };
        return { data: clone(savedRecord) };
      }
      if (requestPath.startsWith("/Teacher/StudentProgress?")) {
        if (failProgressReadback) {
          const error = new Error("synthetic network failure");
          error.code = "NETWORK_ERROR";
          throw error;
        }
        if (!savedRecord || !exposeSavedRecordForReadback) return { data: { records: [] } };
        const readbackRecord = clone(savedRecord);
        if (useLegacyProgressReadbackShape) {
          delete readbackRecord.lessonKey;
          delete readbackRecord.scoreEvidence;
          delete readbackRecord.actionAssessments;
          readbackRecord.teacher = { name: "测试老师" };
        }
        return { data: { records: [readbackRecord] } };
      }
      if (requestPath.startsWith("/Teacher/ClassSessionReports/teacher-a?")) {
        return { data: { data: exposeClassReportForReadback ? [exactClassReport] : [] } };
      }
      throw new Error(`unexpected request: ${options.method || "GET"} ${requestPath}`);
    }
  }
};
let page = null;
global.Page = (definition) => { page = definition; };
require(path.join(__dirname, "..", "pages", "training-record", "index.js"));
const trainingRecordWxml = fs.readFileSync(path.join(__dirname, "..", "pages", "training-record", "index.wxml"), "utf8");
const trainingRecordSource = fs.readFileSync(path.join(__dirname, "..", "pages", "training-record", "index.js"), "utf8");
const growthPageSource = fs.readFileSync(path.join(__dirname, "..", "pages", "growth", "index.js"), "utf8");
const assertCompositionImageSafeBoundary = (source, label) => {
  const layoutMatch = source.match(/const COMPOSITION_IMAGE_LAYOUT = Object\.freeze\(\{\s*titleY: (\d+),\s*descriptionY: (\d+),\s*ringCenterY: (\d+),\s*ringRadius: (\d+),\s*ringStrokeWidth: (\d+)\s*\}\);/);
  assert(layoutMatch, `${label} must declare the accepted composition image layout`);
  const [, titleY, descriptionY, ringCenterY, ringRadius, ringStrokeWidth] = layoutMatch.map(Number);
  const ringOuterTop = ringCenterY - ringRadius - ringStrokeWidth / 2;
  const ringOuterBottom = ringCenterY + ringRadius + ringStrokeWidth / 2;
  assert(descriptionY > titleY, `${label} must keep the composition description below its title`);
  assert(ringOuterTop - descriptionY >= 16, `${label} must keep at least 16px between the description baseline and ring outer edge`);
  assert(ringOuterBottom <= 500, `${label} must keep the composition ring inside its existing section`);
};
assertCompositionImageSafeBoundary(trainingRecordSource, "training preview");
assertCompositionImageSafeBoundary(growthPageSource, "growth image");
assert(trainingRecordWxml.includes("成长图片预览"), "training record must keep a visible bottom growth preview region");
assert(trainingRecordWxml.includes("trainingGrowthCanvas"), "training record must include its own growth image canvas");
assert(trainingRecordWxml.includes("growthPreviewState === 'ready' && growthPreviewPath"), "the image must render only after the verified preview is ready");
assert(trainingRecordWxml.includes("saved && !readBackVerified") && trainingRecordWxml.includes("重试成长回读"), "pending readback must retain its retry action");
assert(trainingRecordSource.includes('title: "确认本节未到"') && trainingRecordSource.includes("wx.showModal"), "absence must require an explicit teacher confirmation");
assert(trainingRecordSource.includes("isExcusedAttendance(attendance) ? null"), "absence must submit null scores instead of five persisted zeros");
assert(trainingRecordWxml.includes("本节缺勤，未产生课堂表现评价") && trainingRecordWxml.includes("标记已补课"), "absence UI must block fabricated parent feedback and expose the makeup transition");
assert(trainingRecordWxml.includes("修改本节评价") && trainingRecordSource.includes("expectedUpdatedAt"), "saved evaluations must expose an explicit, versioned edit transition");

const setByPath = (target, pathText, value) => {
  const parts = pathText.split(".");
  let cursor = target;
  parts.slice(0, -1).forEach((part) => {
    if (!cursor[part] || typeof cursor[part] !== "object") cursor[part] = {};
    cursor = cursor[part];
  });
  cursor[parts[parts.length - 1]] = value;
};
const makeContext = () => {
  const context = {
    ...page,
    data: {
      ...clone(page.data),
      loading: false,
      classId: "class-a",
      studentId: "student-a",
      lessonDate: "2026-07-15",
      startTime: "10:00",
      endTime: "11:00",
      teacherObservationText: "稳定完成",
      visibleChange: "节奏更稳",
      currentBlocker: "转身控制",
      nextLessonFocus: "继续巩固",
      parentSupportSuggestion: "听音乐数拍"
    },
    setData(update, callback) {
      Object.entries(update).forEach(([key, value]) => setByPath(this.data, key, value));
      if (callback) callback();
    }
  };
  Object.keys(page).filter((key) => typeof page[key] === "function").forEach((key) => { context[key] = page[key].bind(context); });
  return context;
};

const first = makeContext();
assert.strictEqual(first.data.growthPreviewState, "idle", "an unsaved evaluation must show the explicit not-generated preview state");
assert.deepStrictEqual(first.data.scores, { physical: "", flexibility: "", coordination: "", technique: "", performance: "" }, "new class evaluation must begin unscored even though sliders render at the visual midpoint");
first.updateScore({ currentTarget: { dataset: { key: "physical" } }, detail: { value: 120 } });
assert.strictEqual(first.data.scores.physical, 100, "slider score must clamp to 100");
first.updateScore({ currentTarget: { dataset: { key: "flexibility" } }, detail: { value: 0 } });
assert.strictEqual(first.data.scores.flexibility, 0, "slider must preserve zero rather than empty string");
first.persistEvaluationDraft();
assert.strictEqual(storage.size, 1, "one context-scoped draft should be stored");
const [draftKey, draft] = [...storage.entries()][0];
assert(draftKey.includes("class-a:student-a:2026-07-15:10:00:11:00"), "draft key must bind class, student and exact lesson");
assert.strictEqual(draft.scores.physical, 100);
assert.strictEqual(draft.scores.flexibility, 0);
first.data.saved = true;
first.updateScore({ currentTarget: { dataset: { key: "physical" } }, detail: { value: 30 } });
assert.strictEqual(first.data.scores.physical, 100, "saved evaluation must remain read-only");
first.clearEvaluationDraft();
assert.strictEqual(storage.size, 0, "server save should clear only the matching local draft");

const savedContext = makeContext();
savedContext.setData({
  danceClass: { _id: "class-a", danceClassName: "恰恰 A 班" },
  student: { _id: "student-a", name: "小安" },
  classLessonRecord: exactClassReport,
  scores: { physical: 0, flexibility: 50, coordination: "", technique: "", performance: "" },
  actionAssessments: [{
    actionKey: "snapshot-v1|%E6%81%B0%E6%81%B0|%E5%9F%BA%E6%9C%AC%E6%AD%A5|%E6%97%B6%E9%97%B4%E6%AD%A5",
    name: "时间步",
    danceType: "恰恰",
    category: "基本步",
    status: "learning",
    hasIssue: true,
    needsReview: true,
    note: ""
  }]
});
savedContext.persistEvaluationDraft();
assert.strictEqual(storage.size, 1, "the lesson-bound draft should exist before save and readback");

(async () => {
  failProgressReadback = true;
  await savedContext.submitRecord();
  const saveCall = calls.find((call) => call.path === "/Teacher/StudentProgress" && call.method === "POST");
  assert(saveCall, "guided class evaluation should use the secured progress endpoint");
  assert.strictEqual(saveCall.data.lessonKey, exactClassReport.lessonKey, "payload must bind the exact lesson key");
  assert.strictEqual(saveCall.data.scoreEvidence.presence.physical, true, "explicit zero must carry score evidence");
  assert.strictEqual(saveCall.data.scores.physical, 0, "explicit zero must remain zero in the payload");
  assert.strictEqual(saveCall.data.scoreEvidence.presence.flexibility, true, "explicit midpoint 50 must carry score evidence");
  assert.strictEqual(saveCall.data.scores.flexibility, 50, "explicit midpoint must remain 50 in the payload");
  assert.strictEqual(saveCall.data.scoreEvidence.presence.coordination, false, "untouched visual midpoint must remain missing");
  assert.strictEqual(saveCall.data.scores.coordination, null, "untouched dimensions must stay missing instead of being persisted as a zero score");
  assert.strictEqual(saveCall.data.actionAssessments.length, 1, "structured action assessment should be submitted");
  assert.strictEqual(saveCall.data.internalAdviceCard.status, "confirmed", "teacher save must confirm the next-lesson decision");
  assert.strictEqual(savedContext.data.readBackVerified, false, "a missing readback must not be marked verified");
  assert.strictEqual(storage.size, 1, "a successful POST without safe readback must retain the lesson-bound draft");
  assert.strictEqual(savedContext.data.saved, true, "a successful POST must block blind duplicate submission while readback is pending");
  assert.strictEqual(savedContext.data.savedRecordId, "progress-a", "pending readback must retain the exact saved record id");
  assert.strictEqual(savedContext.data.growthPreviewState, "pending", "a failed post-save readback must keep a visible pending image state");
  assert.strictEqual(savedContext.data.growthPreviewPath, "", "an unverified backend record must not be presented as a final growth image");
  assert(savedContext.data.saveError.includes("网络连接失败") && savedContext.data.saveError.includes("本地草稿已保留"), "network readback failure must state that the server save is pending confirmation and the draft is retained");
  failProgressReadback = false;
  exposeSavedRecordForReadback = false;
  await savedContext.retryReadBack();
  assert.strictEqual(savedContext.data.readBackVerified, false, "an unavailable saved record must remain in the retry state");
  assert.strictEqual(storage.size, 1, "an unavailable saved record must retain the lesson-bound draft");
  exposeSavedRecordForReadback = true;
  exposeClassReportForReadback = false;
  await savedContext.retryReadBack();
  assert.strictEqual(savedContext.data.readBackVerified, false, "a progress record without its linked class lesson context must remain unverified");
  assert.strictEqual(savedContext.data.saving, false, "a failed retry must leave the retry control usable");
  assert.strictEqual(savedContext.data.growthPreviewState, "pending", "missing lesson context must not make the bottom image region disappear");
  assert(savedContext.data.saveError.includes("同一条完整课次记录"), "a failed retry must explain that lesson context confirmation is still pending");
  assert.strictEqual(storage.size, 1, "missing class lesson context must retain the lesson-bound draft");
  exposeClassReportForReadback = true;
  exactClassReport.teacher = "teacher-b";
  await savedContext.retryReadBack();
  assert.strictEqual(savedContext.data.readBackVerified, false, "a class lesson context owned by another teacher must remain unverified");
  assert.strictEqual(storage.size, 1, "teacher context mismatch must retain the lesson-bound draft");
  exactClassReport.teacher = "teacher-a";
  useLegacyProgressReadbackShape = true;
  growthCanvasTexts.length = 0;
  await savedContext.retryReadBack();
  assert.strictEqual(savedContext.data.readBackVerified, true, "linked backend lesson context must verify a legacy progress readback that omits duplicate context fields");
  assert.strictEqual(savedContext.data.saveError, "", "a successful retry must clear the previous readback error");
  assert.strictEqual(savedContext.data.growthPreviewState, "ready", "successful retry readback must immediately expose the bottom growth image");
  assert(savedContext.data.growthPreviewPath.startsWith("wxfile://training-growth-preview-"), "verified backend data must generate a local image preview path");
  assert(growthCanvasTexts.includes("长期五维成长趋势"), "verified previews must render the long-term five-dimension trend section");
  assert(growthCanvasTexts.includes("课堂构成"), "verified previews must render the classroom composition section");
  assert(growthCanvasTexts.some((text) => text.includes("按训练项目计数")), "composition must not claim an unavailable lesson-duration ratio");
  assert(growthCanvasTexts.includes("本节能力画像"), "verified previews must render the current ability portrait section");
  assert(growthCanvasTexts.some((text) => text.includes("有效维度少于 3 项")), "fewer than three evidenced dimensions must show an honest portrait fallback");
  assert(growthCanvasTexts.includes("家长配合建议"), "verified parent images must retain the parent support section");
  ["本节五维", "老师观察", "本节可见变化", "下节课重点"].forEach((hiddenTitle) => {
    assert(!growthCanvasTexts.includes(hiddenTitle), `parent image must not expose teacher-only section: ${hiddenTitle}`);
  });
  assert.strictEqual(storage.size, 0, "the matching draft should clear only after complete safe readback");

  const reloadedContext = makeContext();
  reloadedContext.setData({
    attendance: savedContext.data.attendance,
    scores: clone(savedContext.data.scores),
    actionAssessments: clone(savedContext.data.actionAssessments),
    teacherObservationText: savedContext.data.teacherObservationText,
    visibleChange: savedContext.data.visibleChange,
    currentBlocker: savedContext.data.currentBlocker,
    nextLessonFocus: savedContext.data.nextLessonFocus,
    parentSupportSuggestion: savedContext.data.parentSupportSuggestion,
    parentWechatCopy: savedContext.data.parentWechatCopy
  });
  reloadedContext.persistEvaluationDraft();
  assert.strictEqual(storage.size, 1, "a pending local draft should be available when the page is reopened");
  await reloadedContext.loadContext();
  assert.strictEqual(reloadedContext.data.readBackVerified, true, "reopening the page must recover the linked server record and finish verification");
  assert.strictEqual(reloadedContext.data.savedRecordId, "progress-a", "reopening must retain the exact backend training record id");
  assert.strictEqual(reloadedContext.data.growthPreviewState, "ready", "reopening a verified record must regenerate the bottom growth image");
  assert.strictEqual(storage.size, 0, "reopening may clear the draft only after the linked server record and saved content both match");

  exactClassReport.actions = [
    { name: "时间步", danceType: "恰恰", category: "基本步" },
    { name: "后退锁步", danceType: "恰恰", category: "基本步" },
    { name: "核心控制", danceType: "", category: "身体控制" },
    { name: "跳跃", danceType: "", category: "动态体能" }
  ];
  exactClassReport.fitnessItems = ["跳跃"];
  await reloadedContext.loadContext();
  assert.strictEqual(reloadedContext.data.actionAssessments.length, 4, "a saved evaluation page must show the latest class actions rather than only the old snapshot");
  const lockedPhysical = reloadedContext.data.scores.physical;
  reloadedContext.updateScore({ currentTarget: { dataset: { key: "physical" } }, detail: { value: 72 } });
  assert.strictEqual(reloadedContext.data.scores.physical, lockedPhysical, "saved evaluation stays read-only until the teacher explicitly enters edit mode");
  await reloadedContext.beginEditSavedRecord();
  assert.strictEqual(reloadedContext.data.editingSavedRecord, true, "teacher confirmation must unlock the explicit edit state");
  [
    ["physical", 72],
    ["flexibility", 73],
    ["coordination", 74],
    ["technique", 75],
    ["performance", 76]
  ].forEach(([key, value]) => reloadedContext.updateScore({ currentTarget: { dataset: { key } }, detail: { value } }));
  reloadedContext.data.actionAssessments.forEach((assessment) => {
    reloadedContext.selectActionStatus({
      currentTarget: { dataset: { actionKey: assessment.actionKey, status: "learning" } }
    });
  });
  reloadedContext.setData({
    teacherObservationText: "旧观察",
    visibleChange: "旧变化",
    currentBlocker: "旧卡点",
    nextLessonFocus: "旧重点",
    parentSupportSuggestion: "旧家长建议",
    parentWechatCopy: "旧家长文案"
  });
  const expectedGuidedSummary = clone(reloadedContext.data.guidedSummary);
  reloadedContext.applyGuidedSummary();
  assert.strictEqual(reloadedContext.data.teacherObservationText, expectedGuidedSummary.teacherObservationText, "点选草稿按钮应覆盖旧的老师观察");
  assert.strictEqual(reloadedContext.data.visibleChange, expectedGuidedSummary.visibleChange, "点选草稿按钮应覆盖旧的本节变化");
  assert.strictEqual(reloadedContext.data.currentBlocker, expectedGuidedSummary.currentBlocker, "点选草稿按钮应覆盖旧的当前卡点");
  assert.strictEqual(reloadedContext.data.nextLessonFocus, expectedGuidedSummary.nextLessonFocus, "点选草稿按钮应覆盖旧的下节课重点");
  assert.strictEqual(reloadedContext.data.parentSupportSuggestion, expectedGuidedSummary.parentSupportSuggestion, "点选草稿按钮应覆盖旧的家长配合建议");
  assert.strictEqual(reloadedContext.data.parentWechatCopy, expectedGuidedSummary.parentWechatCopy, "点选草稿按钮应同步刷新家长文案");
  assert.match(reloadedContext.data.parentDraftNotice, /点选事实/, "点选草稿按钮应显示已生成提示");
  useLegacyProgressReadbackShape = false;
  growthCanvasTexts.length = 0;
  await reloadedContext.submitRecord();
  const updateCall = calls.find((call) => call.path === "/Teacher/StudentProgress/progress-a" && call.method === "PATCH");
  assert(updateCall, "editing a saved evaluation must update the same secured record instead of creating a duplicate");
  assert.strictEqual(updateCall.data.actionAssessments.length, 4, "the update must persist all latest class action assessments");
  assert.strictEqual(reloadedContext.data.editingSavedRecord, false, "safe update readback must return the page to read-only state");
  assert.strictEqual(reloadedContext.data.readBackVerified, true, "updated evaluation must complete the same safe readback");
  assert(growthCanvasTexts.includes("舞蹈动作") && growthCanvasTexts.includes("2 项"), "updated growth image must include the latest dance-action composition");
  assert(growthCanvasTexts.includes("舞蹈基本功"), "updated growth image must include the latest foundation composition");
  assert(growthCanvasTexts.includes("素质训练"), "updated growth image must include the latest physical-training composition");

  failGrowthImageGeneration = true;
  await reloadedContext.generateGrowthPreview(savedRecord);
  assert.strictEqual(reloadedContext.data.readBackVerified, true, "image generation failure must not revoke completed safe readback");
  assert.strictEqual(reloadedContext.data.growthPreviewState, "error", "image generation failure must keep an actionable preview error state");
  failGrowthImageGeneration = false;
  await reloadedContext.generateGrowthPreview(savedRecord);
  assert.strictEqual(reloadedContext.data.growthPreviewState, "ready", "confirmed records must support retrying image generation without another POST");

  const currentFiveDimensionRecord = clone(savedRecord);
  currentFiveDimensionRecord.scores = { physical: 71, flexibility: 72, coordination: 73, technique: 74, performance: 75 };
  currentFiveDimensionRecord.scoreEvidence = {
    version: "v1",
    presence: { physical: true, flexibility: true, coordination: true, technique: true, performance: true }
  };
  const longTermFiveDimensionRecords = Array.from({ length: 12 }, (_item, index) => {
    const record = clone(currentFiveDimensionRecord);
    record.id = index === 11 ? currentFiveDimensionRecord.id : `progress-history-${index + 1}`;
    record.courseTime = `2026-07-${String(index + 1).padStart(2, "0")}T10:00:00+08:00`;
    record.scores = {
      physical: 60 + index,
      flexibility: 61 + index,
      coordination: 62 + index,
      technique: 63 + index,
      performance: 64 + index
    };
    return record;
  });
  growthCanvasTexts.length = 0;
  growthCanvasArcCount = 0;
  growthCanvasClosePathCount = 0;
  await reloadedContext.generateGrowthPreview(
    currentFiveDimensionRecord,
    longTermFiveDimensionRecords
  );
  assert(growthCanvasTexts.includes("长期五维成长趋势"), "fully evidenced history must keep the long-term trend title in the generated image");
  assert(growthCanvasArcCount >= 60, "twelve fully evidenced records must draw five trend points per lesson without truncation");
  assert(growthCanvasTexts.includes("7/1") && growthCanvasTexts.includes("7/6") && growthCanvasTexts.includes("7/12"), "history beyond five lessons must label the first, middle and last dates");
  assert(!growthCanvasTexts.includes("7/2") && !growthCanvasTexts.includes("7/11"), "history beyond five lessons must suppress intermediate date labels");
  assert(growthCanvasTexts.includes("本节能力画像"), "five evidenced dimensions must keep the ability portrait title in the generated image");
  assert(growthCanvasClosePathCount >= 3, "five evidenced dimensions must draw radar grids and a closed value polygon");

  useLegacyProgressReadbackShape = false;
  savedRecord.scores.flexibility = 51;
  await assert.rejects(
    () => savedContext.verifySavedRecord("progress-a", savedRecord.courseTime),
    /保存内容尚未完整匹配/,
    "readback must reject a server score that differs from the teacher-confirmed value"
  );
  savedRecord.scores.flexibility = 50;
  await savedContext.submitRecord();
  assert.strictEqual(calls.filter((call) => call.path === "/Teacher/StudentProgress" && call.method === "POST").length, 1, "saved page should block a duplicate client submit");
  console.log("Native slider, lesson-bound draft and guided readback checks passed.");
})().catch((error) => {
  console.error(error.stack || error.message || error);
  process.exitCode = 1;
});
