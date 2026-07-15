#!/usr/bin/env node

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const projectRoot = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const failures = [];
let total = 0;

const check = (name, condition, detail = "") => {
  total += 1;
  if (!condition) failures.push(`${name}${detail ? `: ${detail}` : ""}`);
};

const read = (relativePath, encoding = "utf8") => fs.readFileSync(path.join(projectRoot, relativePath), encoding);
const hash = (relativePath) => crypto.createHash("sha256").update(read(relativePath, null)).digest("hex");
const walk = (directory) => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const absolute = path.join(directory, entry.name);
  return entry.isDirectory() ? walk(absolute) : [absolute];
});

const { COLORS, OBJECT_COLOR_PRESETS, TYPE_SCALE, LAYOUT } = require(path.join(projectRoot, "utils/orpheus-ui.js"));
const expectedColors = {
  brandPrimary: "#258DA8",
  brandPrimaryDark: "#1F748B",
  brandPrimarySoft: "#EAF4F6",
  growthCoral: "#F18F7E",
  growthCoralSoft: "#FFF0EC",
  textPrimary: "#17262D",
  textSecondary: "#53656D",
  textMuted: "#84939A",
  surface: "#FFFFFF",
  background: "#F5F7F8",
  border: "#DCE5E8",
  complete: "#2F8F6B",
  pending: "#B8791A",
  danger: "#C35A5A",
  info: "#258DA8"
};
const expectedPresets = [
  ["brand", "ORPHEUS 青蓝", "#258DA8", "#EAF4F6"],
  ["indigo", "靛青", "#6574B9", "#EEF0FA"],
  ["sage", "鼠尾草", "#5E8B72", "#EDF4EF"],
  ["amber", "琥珀", "#B57A27", "#FFF4DF"],
  ["violet", "紫灰", "#846B95", "#F4EFF6"],
  ["brick", "砖棕", "#A36F5F", "#F8EFEC"],
  ["slate", "石板蓝", "#607A86", "#EEF3F5"]
];

check("public color tokens match the approved contract", JSON.stringify(COLORS) === JSON.stringify(expectedColors));
check("public type and layout tokens keep the approved hierarchy", TYPE_SCALE.pageTitle.size === 36
  && TYPE_SCALE.pageTitle.weight === 600
  && TYPE_SCALE.sectionTitle.size === 31
  && LAYOUT.touchMinHeight === 88
  && LAYOUT.primaryButtonRadius === 22);
check("object palette has the seven approved presets", JSON.stringify(OBJECT_COLOR_PRESETS.map((preset) => (
  [preset.key, preset.label, preset.accent, preset.surface]
))) === JSON.stringify(expectedPresets));
check("growth coral is never an object color", !OBJECT_COLOR_PRESETS.some((preset) => (
  [preset.accent, preset.surface].includes(COLORS.growthCoral)
)));

const appConfig = JSON.parse(read("app.json"));
check("app chrome uses the approved brand tokens", appConfig.window.backgroundColor === COLORS.background
  && appConfig.window.navigationBarBackgroundColor === COLORS.surface
  && appConfig.tabBar.selectedColor === COLORS.brandPrimary
  && appConfig.tabBar.color === COLORS.textSecondary);
check("progress ring is globally reusable", appConfig.usingComponents?.["orpheus-progress-ring"] === "/components/progress-ring/index"
  && JSON.parse(read("components/progress-ring/index.json")).styleIsolation === "apply-shared");

check("frozen mark SVG is byte exact", hash("assets/orpheus/A2_brand-teal.svg") === "dc5b23ec17477d28af7480dad67f1eaf256a8e9861c6a1ad8b38696227bebefe");
check("frozen mark 180 PNG is byte exact", hash("assets/orpheus/A2_brand-teal_180.png") === "ef734b2140f236fda3cceb46fc5459f40358fd67dc885d0b50ad0ff71376fd1d");
check("frozen mark 64 PNG is byte exact", hash("assets/orpheus/A2_brand-teal_64.png") === "7c4be4261d9df04f5563c7b5084181f60eb1c342f1165d6fb9fe0617782b12b5");

const pageFiles = walk(path.join(projectRoot, "pages"));
const wxssFiles = [path.join(projectRoot, "app.wxss"), ...pageFiles.filter((file) => file.endsWith(".wxss")), ...walk(path.join(projectRoot, "components")).filter((file) => file.endsWith(".wxss"))];
const wxmlFiles = [...pageFiles.filter((file) => file.endsWith(".wxml")), ...walk(path.join(projectRoot, "components")).filter((file) => file.endsWith(".wxml"))];
const wxssSources = wxssFiles.map((file) => fs.readFileSync(file, "utf8"));
const wxmlSources = wxmlFiles.map((file) => fs.readFileSync(file, "utf8"));
const allWxss = wxssSources.join("\n");
const allWxml = wxmlSources.join("\n");

const declaredTokens = new Set([...read("app.wxss").matchAll(/(--orpheus-[a-z0-9-]+)\s*:/g)].map((match) => match[1]));
const usedTokens = new Set([...allWxss.matchAll(/var\((--orpheus-[a-z0-9-]+)/g)].map((match) => match[1]));
const missingTokens = [...usedTokens].filter((token) => !declaredTokens.has(token));
check("every consumed style token is declared", missingTokens.length === 0, missingTokens.join(", "));
check("runtime styles have no gradients", !/(?:linear|radial|conic)-gradient\s*\(/i.test(allWxss));
check("runtime styles have no keyframe loading or looping animation", !/@keyframes\b|animation\s*:/i.test(allWxss));

const r6Sections = wxssSources.flatMap((source) => source.split(/\/\* ORPHEUS R6:/).slice(1));
check("R6 page overrides add no scattered raw colors", r6Sections.every((section) => !/#[0-9a-f]{3,8}\b/i.test(section)));
check("feedback and progress component consume tokens only", !/#[0-9a-f]{3,8}\b/i.test(read("pages/feedback/index.wxss"))
  && !/#[0-9a-f]{3,8}\b/i.test(read("components/progress-ring/index.wxss")));

const ringWxml = read("components/progress-ring/index.wxml");
const ringJs = read("components/progress-ring/index.js");
check("zero-total progress ring stays hidden", ringWxml.includes('wx:if="{{total > 0}}"'));
check("progress ring expresses only value over total", ringWxml.includes("{{value}}") && ringWxml.includes("{{total}}")
  && ringJs.includes("const ratio = value / total") && !/score|forecast|estimate/i.test(ringJs));
check("completion node appears only at a real complete ratio", ringJs.includes("this.data.completionNode && ratio >= 1")
  && ringJs.includes("COLORS.growthCoral"));
check("progress ring contains no logo, gradient or rotation animation", !/A2_brand|<image|createLinearGradient|rotate\s*\(|requestAnimationFrame/i.test(`${ringWxml}\n${ringJs}`));

const ringUsageByPage = wxmlFiles.map((file) => ({
  file,
  count: (fs.readFileSync(file, "utf8").match(/<orpheus-progress-ring\b/g) || []).length
}));
check("each page has at most one main progress ring", ringUsageByPage.every(({ count }) => count <= 1));
check("student review ring is backed by real completion counts", read("pages/student-review-list/index.wxml").includes('value="{{completedCount}}" total="{{studentCards.length}}"'));

const homeWxss = read("pages/webview/index.wxss");
const homeWxml = read("pages/webview/index.wxml");
check("calendar today and selected states remain distinct without the redundant today underline",
  !homeWxss.includes(".date-button.today .date-number::after")
  && homeWxss.includes(".date-button.today")
  && homeWxss.includes(".date-button.selected")
  && homeWxss.includes("background: var(--orpheus-brand-primary-soft)")
  && homeWxml.includes('class="month-date-state">今</view>'));
check("class and private calendar markers share geometry and private retains a dot", /\.class-marker,\s*\n\.private-marker\s*\{[\s\S]*width:\s*24rpx;[\s\S]*height:\s*6rpx;/.test(homeWxss)
  && /\.private-marker::after\s*\{/.test(homeWxss)
  && homeWxml.includes("班课") && homeWxml.includes("私教"));

const preferenceSource = read("utils/card-preferences.js");
check("object colors are local, teacher scoped and resettable", preferenceSource.includes('const STORAGE_PREFIX = "orpheus_ui_color_v1"')
  && preferenceSource.includes('const LEGACY_STORAGE_PREFIX = "teacherCardPreferences:v1"')
  && preferenceSource.includes("resetCardPreference")
  && !/teacherRequest|wx\.request/.test(preferenceSource));
check("class private and student panels expose restore default", [
  "pages/classes/index.wxml",
  "pages/class-detail/index.wxml",
  "pages/private-lessons/index.wxml"
].every((file) => read(file).includes("恢复默认 ORPHEUS 青蓝")));

const logoReferences = wxmlFiles.filter((file) => /A2_brand-teal/.test(fs.readFileSync(file, "utf8")))
  .map((file) => path.relative(projectRoot, file)).sort();
check("brand mark appears only on login and about surfaces", JSON.stringify(logoReferences) === JSON.stringify([
  "pages/profile/index.wxml",
  "pages/webview/index.wxml"
]));
check("about surface preserves the approved story and taglines", read("pages/profile/index.wxml").includes("每一节课，都留下成长轨迹。")
  && read("pages/profile/index.wxml").includes("Every lesson leaves a trace.")
  && read("pages/profile/index.wxml").includes("ORPHEUS 来自音乐，也代表课堂记忆的延续"));
check("brand lockup preserves the approved product name", /ORPHEUS<\/text>\s+Class/.test(homeWxml)
  && homeWxml.includes("舞蹈教师教务与教学记录工具"));

if (failures.length > 0) {
  console.error(`ORPHEUS R6 UI 守卫失败：${total - failures.length}/${total}`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`ORPHEUS R6 UI 守卫通过：${total}/${total}`);
}
