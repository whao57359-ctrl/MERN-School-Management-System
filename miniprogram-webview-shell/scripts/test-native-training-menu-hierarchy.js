const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const lessonContent = require(path.join(root, "utils/lesson-content"));
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const names = (primary, secondary) => lessonContent.getMenuItems(primary, secondary).map((item) => item.name);
const items = (primary, secondary) => lessonContent.getMenuItems(primary, secondary);

assert.deepEqual(
  lessonContent.getMenuPrimaryOptions().map((item) => item.label),
  ["身体基础", "舞步", "组合与表现"],
  "一级菜单必须保持用户确认的三项"
);
assert.deepEqual(
  lessonContent.getMenuSecondaryOptions("body").map((item) => item.label),
  ["站姿线条", "手位", "脚位", "胯位", "软开", "体能"],
  "身体基础的二级菜单必须完整"
);
assert.deepEqual(
  lessonContent.getMenuSecondaryOptions("dance").map((item) => item.label),
  ["伦巴", "恰恰", "牛仔", "桑巴", "斗牛"],
  "舞步的二级菜单必须完整"
);
assert.deepEqual(
  lessonContent.getMenuSecondaryOptions("performance").map((item) => item.label),
  ["组合", "表演舞", "音乐", "表情"],
  "组合与表现的二级菜单必须完整"
);

const combo = items("performance", "combo");
assert(combo.some((item) => item.dance === "牛仔" && item.name === "规定组合完成"), "牛仔必须以规定组合完成替代集体配合");
assert(!combo.some((item) => item.name === "集体配合"), "集体配合不得再作为新选项出现");
assert(!combo.some((item) => item.name === "亮相动作"), "伦巴亮相动作不得出现在组合");
assert(!combo.some((item) => item.category === "协调性" || item.category === "组合与成品舞"), "协调性和组合与成品舞不得出现在组合");
assert.equal(
  combo.find((item) => item.dance === "牛仔" && item.name === "规定组合完成")?.displayName,
  "牛仔 · 规定组合完成",
  "同名三级项必须在紧凑菜单中显示来源，不得让老师误选"
);

const show = items("performance", "show");
assert.deepEqual(
  show.filter((item) => item.source === "成品舞").map((item) => item.name),
  ["短组合记忆", "动作衔接", "规定组合完成", "队形变化", "组合流畅度"],
  "原组合与成品舞的三级内容必须迁到表演舞的成品舞来源"
);
assert.deepEqual(
  show.filter((item) => item.source === "表现力与舞台感").map((item) => item.name),
  ["身体打开", "舞台站姿", "结尾定格", "自信展示"],
  "表演舞的表现力与舞台感必须为确认的四项"
);
assert(!show.some((item) => ["恰恰", "桑巴", "表达基础"].includes(item.source)), "表演舞不得显示已删除来源");

const expression = items("performance", "expression");
assert.deepEqual(
  expression.map((item) => item.name),
  ["敢发声", "敢展示", "敢看老师", "敢表演"],
  "表情的表现力与舞台感必须为确认的四项"
);
assert(expression.every((item) => item.source === "表现力与舞台感"), "表情不应显示旧的表达基础来源");
assert(expression.every((item) => !["恰恰", "伦巴", "牛仔"].includes(item.dance)), "表情不得显示已删除舞种来源");

assert(!items("body", "line").some((item) => item.dance === "伦巴"), "站姿线条不得保留伦巴来源");
assert(!items("body", "hands").some((item) => ["恰恰", "伦巴", "桑巴"].includes(item.dance)), "手位不得保留指定舞种来源");
assert.deepEqual(names("body", "hips"), ["平胯", "开式位", "闭式位"], "胯位必须显示用户确认的三级内容");
assert.deepEqual(names("body", "stretch"), ["肩", "腰", "腿", "胯"], "软开必须显示用户确认的四项");
assert(!items("body", "fitness").some((item) => ["恰恰", "伦巴"].includes(item.dance)), "体能不得保留恰恰或伦巴来源");

assert.deepEqual(
  lessonContent.getMenuCustomScope("performance", "show"),
  { branch: "foundation", dance: "", category: "组合与成品舞" },
  "新增自定义项必须继续写入已有的表演舞存储范围"
);
assert.deepEqual(
  lessonContent.getMenuCustomScopes("dance", "rumba").map((scope) => scope.category),
  ["基本步", "复杂花步", "竞赛技巧"],
  "同一紧凑二级菜单必须继续读取其原有各分类的自定义项"
);

const newSelections = [
  items("body", "hips")[0],
  combo.find((item) => item.dance === "牛仔" && item.name === "规定组合完成"),
  expression[0]
];
const newPayload = lessonContent.buildLessonContentPayload(newSelections);
assert.deepEqual(newPayload, {
  danceTypes: ["牛仔"],
  actions: [
    { name: "平胯", danceType: "", category: "胯位" },
    { name: "规定组合完成", danceType: "牛仔", category: "竞技组合" },
    { name: "敢发声", danceType: "", category: "表达基础" }
  ],
  fitnessItems: []
}, "新选择必须继续使用既有 actions / fitnessItems payload 结构");

const restored = lessonContent.buildSelectionFromRecord({
  actions: [
    { name: "集体配合", danceType: "牛仔", category: "竞技组合" },
    { name: "亮相动作", danceType: "伦巴", category: "情绪表达" },
    { name: "规定组合完成", danceType: "牛仔", category: "竞技组合" }
  ],
  fitnessItems: ["平板支撑"]
});
assert.equal(restored.length, 4, "旧数据和当前菜单内容都必须共同回显");
assert.equal(restored.find((item) => item.name === "集体配合").legacy, true, "被替换的旧值必须作为历史兼容值回显");
assert.equal(restored.find((item) => item.name === "亮相动作").legacy, true, "被删除的旧值必须作为历史兼容值回显");
assert.equal(restored.find((item) => item.name === "规定组合完成").legacy, undefined, "当前值不能被错误标为历史兼容值");
assert.deepEqual(
  lessonContent.buildLessonContentPayload(restored).actions.map((item) => item.name),
  ["集体配合", "亮相动作", "规定组合完成", "平板支撑"],
  "历史三级内容必须仍进入既有文案和保存输入"
);

const classJs = read("pages/class-detail/index.js");
const privateJs = read("pages/private-lessons/index.js");
const classWxml = read("pages/class-detail/index.wxml");
const privateWxml = read("pages/private-lessons/index.wxml");
const classWxss = read("pages/class-detail/index.wxss");
const privateWxss = read("pages/private-lessons/index.wxss");

[classJs, privateJs].forEach((source) => {
  assert(source.includes("getMenuPrimaryOptions"), "页面必须使用统一的新菜单映射");
  assert(source.includes("getMenuCustomScope"), "自定义补充必须仍保存在当前三级范围内");
  assert(source.includes("getMenuCustomScopes"), "已有多个分类的自定义补充必须继续可见");
  assert(source.includes("selectedContentSecondary"), "切换一级和二级时必须保持独立选择状态");
  assert(!source.includes("selectedDance"), "旧的四层舞种状态不得残留");
  assert(!source.includes("selectedCategory"), "旧的四层类别状态不得残留");
});
[classWxml, privateWxml].forEach((source) => {
  assert(source.includes('wx:if="{{selectedContentBranch}}"'), "选择一级后才显示二级菜单");
  assert(source.includes('wx:if="{{selectedContentSecondary}}"'), "选择二级后才显示三级菜单");
  assert(source.includes("具体训练内容"), "三级菜单文案必须明确具体训练内容");
  assert(source.includes("＋ 自定义"), "补充输入必须继续是选填入口");
});
[classWxss, privateWxss].forEach((source) => {
  assert(source.includes("P1: keep the confirmed three-level menu compact"), "两处直接消费者都必须使用紧凑菜单样式");
  assert(source.includes("overflow: hidden"), "菜单容器必须保留横向溢出保护");
});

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
const makePageContext = (definition) => {
  const context = {
    ...definition,
    data: clone(definition.data),
    setData(update, callback) {
      Object.entries(update).forEach(([key, value]) => setByPath(this.data, key, value));
      if (callback) callback();
    }
  };
  Object.keys(definition).filter((key) => typeof definition[key] === "function")
    .forEach((key) => { context[key] = definition[key].bind(context); });
  return context;
};

const classDetailPath = require.resolve(path.join(root, "pages", "class-detail", "index.js"));
const teacherRequestPath = require.resolve(path.join(root, "utils", "teacher-request.js"));
const originalTeacherRequest = require.cache[teacherRequestPath];
const originalWx = global.wx;
const originalPage = global.Page;
const localStorage = new Map([
  ["teacherCustomCourseActions:v1:teacher-a", { "latin|伦巴|复杂花步": ["历史自定义步"] }]
]);
let classDetailPage = null;
let savedClassRecord = null;
const classRequests = [];
const verifyClassDetailInteraction = async () => {
try {
  global.wx = {
    getStorageSync: (key) => localStorage.get(key),
    setStorageSync: (key, value) => localStorage.set(key, value),
    removeStorageSync: (key) => localStorage.delete(key),
    showModal: ({ success }) => success({ confirm: true }),
    showToast: () => {}
  };
  require.cache[teacherRequestPath] = {
    id: teacherRequestPath,
    filename: teacherRequestPath,
    loaded: true,
    exports: {
      ERROR_CODES: { SESSION_EXPIRED: "SESSION_EXPIRED", FORBIDDEN: "FORBIDDEN", NETWORK_ERROR: "NETWORK_ERROR" },
      getTeacherSession: () => ({ teacher: { id: "teacher-a" } }),
      getMatchingLessonContext: () => null,
      requestExternalOutputAttempt: async () => ({}),
      teacherRequest: async (options = {}) => {
        const requestPath = typeof options.path === "function"
          ? options.path({ teacher: { id: "teacher-a" } })
          : options.path;
        classRequests.push({ path: requestPath, method: options.method || "GET", data: options.data });
        if (requestPath === "/Teacher/ClassSessionReport" && options.method === "PUT") {
          savedClassRecord = { _id: "class-record-a", danceClass: options.data.classId, ...options.data };
          return { data: { data: savedClassRecord } };
        }
        if (String(requestPath).startsWith("/Teacher/ClassSessionReports/teacher-a?")) {
          return { data: { data: savedClassRecord ? [savedClassRecord] : [] } };
        }
        if (requestPath === "/Workspace/FirstUse/State") return { data: { data: { status: "DONE" } } };
        if (requestPath === "/Teacher/StudentProgress?page=1&limit=200") return { data: { records: [] } };
        return { data: [] };
      }
    }
  };
  global.Page = (definition) => { classDetailPage = definition; };
  delete require.cache[classDetailPath];
  require(classDetailPath);
  const classContext = makePageContext(classDetailPage);

  assert.equal(classContext.data.selectedContentBranch, "", "班级记录默认只能看到一级菜单");
  assert.equal(classContext.data.visibleCourseItems.length, 0, "未选择二级前不得铺开三级菜单");
  classContext.selectContentBranch({ currentTarget: { dataset: { branch: "body" } } });
  assert.deepEqual(classContext.data.secondaryOptions.map((item) => item.key), ["line", "hands", "feet", "hips", "stretch", "fitness"], "班级记录必须显示所选一级对应的二级菜单");
  assert.equal(classContext.data.visibleCourseItems.length, 0, "选择一级后仍不得提前显示三级菜单");
  classContext.selectContentSecondary({ currentTarget: { dataset: { secondary: "hips" } } });
  assert.deepEqual(classContext.data.visibleCourseItems.map((item) => item.name), ["平胯", "开式位", "闭式位"], "班级记录必须显示胯位的正确三级菜单");
  const hipItem = classContext.data.visibleCourseItems[0];
  classContext.toggleCourseItem({ currentTarget: { dataset: { itemId: hipItem.id } } });

  classContext.selectContentBranch({ currentTarget: { dataset: { branch: "dance" } } });
  classContext.selectContentSecondary({ currentTarget: { dataset: { secondary: "rumba" } } });
  const historicCustom = classContext.data.visibleCourseItems.find((item) => item.name === "历史自定义步");
  assert(historicCustom?.custom, "紧凑化后必须继续读取原复杂花步范围中的自定义项");
  classContext.deleteCustomAction({ currentTarget: { dataset: { itemId: historicCustom.id } } });
  assert.equal(
    classContext.data.visibleCourseItems.some((item) => item.name === "历史自定义步"),
    false,
    "删除自定义项必须仍命中其原始存储范围"
  );
  classContext.selectContentBranch({ currentTarget: { dataset: { branch: "body" } } });
  classContext.selectContentSecondary({ currentTarget: { dataset: { secondary: "hips" } } });
  assert.equal(classContext.data.selectedCourseItems.length, 1, "切换一级或二级后已选三级项不得丢失");
  assert.equal(classContext.data.visibleCourseItems.find((item) => item.id === hipItem.id)?.selected, true, "返回原二级菜单时三级选中状态必须回显");

  classContext.setData({
    classId: "class-a",
    danceClass: { danceClassName: "测试班" },
    hasLessonContext: true,
    classRecordDate: "2026-08-02",
    lessonContext: { classId: "class-a", lessonDate: "2026-08-02", startTime: "18:00", endTime: "19:00" }
  });
  await classContext.submitClassRecord();
  assert(classRequests.some((request) => request.path === "/Teacher/ClassSessionReport" && request.method === "PUT"), "班级三级选择必须仍通过原有保存接口提交");
  assert.equal(savedClassRecord.actions[0].name, "平胯", "班级保存必须保留选择的三级训练内容");

  const reopenedClassContext = makePageContext(classDetailPage);
  reopenedClassContext.setData({
    classId: "class-a",
    hasLessonContext: true,
    classRecordDate: "2026-08-02",
    lessonContext: { classId: "class-a", lessonDate: "2026-08-02", startTime: "18:00", endTime: "19:00" }
  });
  await reopenedClassContext.loadClassRecord("class-a");
  reopenedClassContext.selectContentBranch({ currentTarget: { dataset: { branch: "body" } } });
  reopenedClassContext.selectContentSecondary({ currentTarget: { dataset: { secondary: "hips" } } });
  assert.equal(reopenedClassContext.data.selectedCourseItems.length, 1, "重新进入班级记录后三级选择必须从旧协议回显");
  assert.equal(reopenedClassContext.data.visibleCourseItems.find((item) => item.id === hipItem.id)?.selected, true, "重新进入后当前三级选项必须显示已选状态");
} finally {
  if (originalTeacherRequest) require.cache[teacherRequestPath] = originalTeacherRequest;
  else delete require.cache[teacherRequestPath];
  if (originalWx === undefined) delete global.wx;
  else global.wx = originalWx;
  if (originalPage === undefined) delete global.Page;
  else global.Page = originalPage;
  delete require.cache[classDetailPath];
}
};

verifyClassDetailInteraction()
  .then(() => console.log("Native training menu hierarchy checks passed."))
  .catch((error) => {
    console.error(error.stack || error.message || error);
    process.exitCode = 1;
  });
