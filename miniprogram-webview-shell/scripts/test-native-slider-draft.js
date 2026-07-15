#!/usr/bin/env node

const assert = require("assert");
const path = require("path");

const storage = new Map();
global.wx = {
  getStorageSync: (key) => storage.get(key),
  setStorageSync: (key, value) => storage.set(key, value),
  removeStorageSync: (key) => storage.delete(key)
};
let page = null;
global.Page = (definition) => { page = definition; };
require(path.join(__dirname, "..", "pages", "training-record", "index.js"));

const clone = (value) => JSON.parse(JSON.stringify(value));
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

console.log("Native slider and evaluation draft checks passed.");
