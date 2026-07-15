#!/usr/bin/env node

const assert = require("assert");
const path = require("path");

const storage = new Map();
global.wx = {
  getStorageSync(key) {
    return storage.get(key);
  },
  setStorageSync(key, value) {
    storage.set(key, value);
  }
};

const utilityPath = path.resolve(__dirname, "../utils/custom-course-actions.js");
delete require.cache[utilityPath];
const {
  getCustomCourseActions,
  addCustomCourseAction,
  deleteCustomCourseAction
} = require(utilityPath);

const latinScope = { teacherId: "teacher-a", branch: "latin", dance: "恰恰", category: "基本步" };
const otherDanceScope = { ...latinScope, dance: "伦巴" };
const otherTeacherScope = { ...latinScope, teacherId: "teacher-b" };

assert.deepStrictEqual(getCustomCourseActions(latinScope), []);
assert.strictEqual(addCustomCourseAction({ ...latinScope, name: " 右转身衔接 " }).ok, true);
const added = getCustomCourseActions(latinScope);
assert.strictEqual(added.length, 1);
assert.strictEqual(added[0].name, "右转身衔接");
assert.strictEqual(added[0].custom, true);
assert.strictEqual(getCustomCourseActions(otherDanceScope).length, 0);
assert.strictEqual(getCustomCourseActions(otherTeacherScope).length, 0);

assert.strictEqual(addCustomCourseAction({ ...latinScope, name: "右转身衔接" }).reason, "duplicate");
assert.strictEqual(addCustomCourseAction({ ...latinScope, name: "时间步", presetNames: ["时间步"] }).reason, "duplicate");
assert.strictEqual(addCustomCourseAction({ ...latinScope, name: "单" }).reason, "length");
assert.strictEqual(addCustomCourseAction({ ...latinScope, name: "一二三四五六七八九十十一十二三" }).reason, "length");

assert.strictEqual(deleteCustomCourseAction({ ...latinScope, itemId: added[0].id }), true);
assert.strictEqual(getCustomCourseActions(latinScope).length, 0);
assert.strictEqual(deleteCustomCourseAction({ ...latinScope, itemId: added[0].id }), false);

console.log("自定义课堂动作专项通过：老师、舞种和类别隔离；新增、去重、长度与删除均符合预期。");
