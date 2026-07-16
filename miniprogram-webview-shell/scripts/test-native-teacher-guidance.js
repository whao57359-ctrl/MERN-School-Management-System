#!/usr/bin/env node

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { buildTeacherGuidance } = require("../utils/teacher-guidance");

const state = { page: "schedule", loading: false, error: "", count: 2 };
assert.strictEqual(buildTeacherGuidance(state), buildTeacherGuidance(state), "same state must produce stable copy");
assert(buildTeacherGuidance(state).includes("2 节"));
assert(buildTeacherGuidance({ page: "schedule", count: 0 }).includes("安心整理备课思路"));
assert(buildTeacherGuidance({ page: "classes", count: 2 }).includes("备课更从容"));
assert(buildTeacherGuidance({ page: "growth", count: 3 }).includes("更耐心地理解孩子"));
assert(buildTeacherGuidance({ page: "profile", count: 3 }).includes("教学更有把握"));
assert(buildTeacherGuidance({ page: "review-list", count: 3 }).includes("先看见孩子"));
assert(buildTeacherGuidance({ page: "training-record", completed: false }).includes("多一点耐心"));
assert(buildTeacherGuidance({ page: "training-record", completed: true }).includes("安全回读"));
assert.strictEqual(buildTeacherGuidance({ page: "classes", error: "network", count: 9 }), "", "errors must take priority over encouragement");
assert.strictEqual(buildTeacherGuidance({ page: "classes", loading: true, count: 9 }), "", "loading state must not claim completed facts");

const source = fs.readFileSync(path.join(__dirname, "../utils/teacher-guidance.js"), "utf8");
assert(!/Math\.random|new Date|Date\.now/.test(source), "guidance must not rotate randomly or by date");
assert(!/一定进步|必然提升|老师做得很好/.test(source), "guidance must not invent outcomes or evaluate the teacher");

["webview", "classes", "growth", "profile", "student-review-list", "training-record"].forEach((pageName) => {
  const js = fs.readFileSync(path.join(__dirname, `../pages/${pageName}/index.js`), "utf8");
  const wxml = fs.readFileSync(path.join(__dirname, `../pages/${pageName}/index.wxml`), "utf8");
  assert(js.includes("buildTeacherGuidance"), `${pageName} must derive guidance from real page state`);
  assert(wxml.includes("guidanceText"), `${pageName} must render the derived guidance`);
});
assert(fs.readFileSync(path.join(__dirname, "../pages/training-record/index.wxml"), "utf8")
  .includes("guidanceText && !saveError"), "training errors must take priority over encouragement");

console.log("Native deterministic teacher guidance rules passed.");
