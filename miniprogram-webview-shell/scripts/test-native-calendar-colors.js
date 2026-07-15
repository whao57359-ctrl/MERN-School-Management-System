const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const storage = new Map();
global.wx = {
  getStorageSync: (key) => storage.get(key),
  setStorageSync: (key, value) => storage.set(key, value)
};
let pageDefinition = null;
global.Page = (definition) => { pageDefinition = definition; };

const preferences = require(path.join(root, "utils/card-preferences.js"));
assert.equal(preferences.getColorOptions().length, 7, "seven labeled ORPHEUS object presets should be available");
assert.equal(preferences.getColorOptions()[0].key, "brand", "ORPHEUS teal must be the default preset");
assert.equal(preferences.getColorOptions().some((item) => item.accent.toUpperCase() === "#F18F7E"), false, "growth coral must not be an object color");
assert.equal(preferences.saveCardPreference({ teacherId: "teacher-a", type: "class", entityId: "class-a", colorKey: "violet" }), true);
assert.equal(preferences.saveCardPreference({ teacherId: "teacher-a", type: "private", entityId: "private-a", colorKey: "brick" }), true);
assert.equal(preferences.getCardPalette({ teacherId: "teacher-a", type: "class", entityId: "class-a" }).key, "violet");
assert.equal(preferences.getCardPalette({ teacherId: "teacher-a", type: "private", entityId: "private-a" }).key, "brick");
assert.equal(storage.has("orpheus_ui_color_v1:teacher-b"), false);
assert.equal(preferences.saveCardPreference({ teacherId: "teacher-b", type: "class", entityId: "class-a", colorKey: "brand" }), true);
assert.equal(preferences.getCardPalette({ teacherId: "teacher-b", type: "class", entityId: "class-a" }).key, "brand");
assert.equal(preferences.getCardPalette({ teacherId: "teacher-a", type: "class", entityId: "class-a" }).key, "violet", "teacher-b changes must not overwrite teacher-a");
assert.equal(preferences.resetCardPreference({ teacherId: "teacher-a", type: "class", entityId: "class-a" }), true);
assert.equal(preferences.getCardPalette({ teacherId: "teacher-a", type: "class", entityId: "class-a" }).key, "brand", "reset must restore ORPHEUS teal");
storage.set("teacherCardPreferences:v1:legacy-teacher", { private: { "private-old": "coral" } });
assert.equal(preferences.getCardPalette({ teacherId: "legacy-teacher", type: "private", entityId: "private-old" }).key, "brick", "legacy coral preferences must migrate without using growth coral");

const calendar = require(path.join(root, "pages/webview/index.js"));
assert.ok(pageDefinition?.onShow, "home page must refresh after returning from private lessons");
const danceClasses = [{
  _id: "class-a",
  danceClassName: "测试班",
  weeklyScheduleSlots: [{ _id: "slot-a", dayOfWeek: "周四", startTime: "18:00", endTime: "19:00" }]
}];
const privateSchedules = [{
  _id: "private-a",
  studentName: "测试学员",
  lessonDate: "2026-07-16T00:00:00.000Z",
  startTime: "19:30",
  endTime: "20:30",
  status: "scheduled"
}];

assert.equal(calendar.normalizeDateKey(privateSchedules[0].lessonDate), "2026-07-16");
const lessons = calendar.buildPlannedLessons(danceClasses, privateSchedules, "周四", "2026-07-16", "teacher-a");
assert.equal(lessons.length, 2, "same-day class and private schedules must both be present");
assert.equal(lessons.filter((lesson) => lesson.privateLesson).length, 1);
assert.equal(lessons.find((lesson) => lesson.privateLesson).classCardBackground, preferences.getCardPalette({ teacherId: "teacher-a", type: "private", entityId: "private-a" }).background);
assert.equal(lessons.find((lesson) => !lesson.privateLesson).classCardBackground, preferences.getCardPalette({ teacherId: "teacher-a", type: "class", entityId: "class-a" }).background);

const selected = calendar.buildSelectedSchedule(danceClasses, privateSchedules, new Date("2026-07-16T12:00:00"), "teacher-a");
assert.equal(selected.monthCalendarDays.length, 42, "month calendar must keep a stable six-week grid");
assert.equal(new Set(selected.monthCalendarDays.map((day) => day.dateKey)).size, 42, "month grid dates must be continuous and unique");
const targetDay = selected.monthCalendarDays.find((day) => day.dateKey === "2026-07-16");
assert.equal(targetDay.hasClassLesson, true);
assert.equal(targetDay.hasPrivateLesson, true);
assert.deepEqual(new Set(targetDay.lessonMarkers.map((marker) => marker.markerType)), new Set(["class", "private"]));
assert.equal(selected.selectedClassLessonCount, 1);
assert.equal(selected.selectedPrivateLessonCount, 1);
assert.ok(selected.monthPrivateLessonCount >= 1);

const homeSource = fs.readFileSync(path.join(root, "pages/webview/index.js"), "utf8");
assert.match(homeSource, /async onShow\(\)[\s\S]*loadPlannedLessons\(\)/, "home onShow must re-read schedules");
assert.match(homeSource, /normalizeDateKey\(schedule\?\.lessonDate\) === lessonDate/, "private dates must normalize before calendar matching");

console.log("Native card preferences and class/private calendar synchronization checks passed.");
