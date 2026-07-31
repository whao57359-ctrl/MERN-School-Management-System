const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const wxmlPages = [
  "pages/webview/index.wxml",
  "pages/classes/index.wxml",
  "pages/class-detail/index.wxml",
  "pages/student-review-list/index.wxml",
  "pages/training-record/index.wxml",
  "pages/growth/index.wxml",
  "pages/profile/index.wxml"
];
const visualSources = [
  ...wxmlPages,
  ...fs.readdirSync(path.join(root, "pages")).flatMap((pageName) => {
    const wxss = `pages/${pageName}/index.wxss`;
    return fs.existsSync(path.join(root, wxss)) ? [wxss] : [];
  }),
  "utils/card-preferences.js"
].map(read).join("\n");
const homeWxml = read("pages/webview/index.wxml");
const classWxml = read("pages/class-detail/index.wxml");
const classWxss = read("pages/class-detail/index.wxss");
const privateWxml = read("pages/private-lessons/index.wxml");
const privateWxss = read("pages/private-lessons/index.wxss");
const classesJs = read("pages/classes/index.js");
const classesWxml = read("pages/classes/index.wxml");
const classesWxss = read("pages/classes/index.wxss");
const profileJs = read("pages/profile/index.js");
const profileWxml = read("pages/profile/index.wxml");
const profileWxss = read("pages/profile/index.wxss");
const homeJs = read("pages/webview/index.js");
const homeWxss = read("pages/webview/index.wxss");
const trainingJs = read("pages/training-record/index.js");
const trainingWxml = read("pages/training-record/index.wxml");
const trainingWxss = read("pages/training-record/index.wxss");
const appConfig = JSON.parse(read("app.json"));
const tabbarItems = appConfig.tabBar?.list || [];
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const requirements = [
  ["V1 registers only the seven accepted teaching pages", JSON.stringify([...appConfig.pages].sort()) === JSON.stringify(wxmlPages.map((file) => file.replace(/\.wxml$/, "")).sort()) && !appConfig.pages.some((page) => /private|feedback/.test(page))],
  ["no card left stripe", !/border-left(?:-color|-width|-style)?\s*:/.test(visualSources)],
  ["ORPHEUS teal label remains the class color default", read("pages/classes/index.wxml").includes("恢复默认 ORPHEUS 青蓝") && read("utils/orpheus-ui.js").includes('label: "ORPHEUS 青蓝"')],
  ["V1 profile omits the unaccepted parent-copy tone control", !profileWxml.includes("preference-picker") && !profileJs.includes("updateParentCopyTone")],
  ["today task card and its report requests are removed", !homeWxml.includes("老师今日任务") && !homeJs.includes("todayTask") && !homeJs.includes("/Teacher/ClassSessionReports/") && !homeJs.includes("/Teacher/PrivateLessonReports/")],
  ["calendar glyph occupies the Sunday column", homeWxml.includes('class="calendar-toggle-slot"') && /\.calendar-toggle-slot[\s\S]*flex:\s*0 0 14\.285714%;/.test(homeWxss) && /\.calendar-toggle[\s\S]*position:\s*static;/.test(homeWxss) && /\.calendar-icon[\s\S]*width:\s*58rpx;/.test(homeWxss)],
  ["V1 calendar renders class markers only", /\.class-marker,\s*\n\.private-marker\s*\{[\s\S]*width:\s*24rpx;[\s\S]*height:\s*6rpx;/.test(homeWxss) && homeWxml.includes("class-marker") && !homeWxml.includes("private-marker") && !homeWxml.includes("私教")],
  ["weekly today underline is removed and calendar stays compact", !homeWxml.includes('class="today-text"') && !/\.date-button\.today \.date-number::after/.test(homeWxss) && /\.date-button[\s\S]*min-height:\s*106rpx;/.test(homeWxss)],
  ["daily markers stack vertically and expose four lessons", /\.date-markers[\s\S]*flex-direction:\s*column;/.test(homeWxss) && (homeWxml.match(/markerIndex < 4/g) || []).length === 2 && (homeWxml.match(/lessonCount > 4/g) || []).length === 2],
  ["class type label stays in the title flow", classWxml.includes('<view class="title">{{danceClass.danceClassName}}<text class="class-type-label">班课</text></view>') && /\.class-type-label[\s\S]*vertical-align:\s*middle;/.test(classWxss)],
  ["class action buttons are direct separated peers", !classWxml.includes("content-item-shell") && classWxml.includes("content-action-list") && /\.content-action-list[\s\S]*gap:\s*12rpx 3%;/.test(classWxss) && /\.content-action-list \.content-item[\s\S]*flex-basis:\s*48\.5%;/.test(classWxss)],
  ["V1 profile hides feedback and private scheduling entries", !profileWxml.includes('class="feedback-entry"') && !profileWxml.includes("私教排课与报告") && !profileJs.includes("goFeedback") && !profileJs.includes("goPrivateLessons")],
  ["V1 classes page hides private scheduling", !classesWxml.includes('class="private-schedule-button"') && !classesJs.includes('/pages/private-lessons/index')],
  ["class create surface is stable and cancel is explicit", classesWxml.includes('<view wx:if="{{showCreateForm}}" class="create-form"') && classesWxml.includes("取消添加") && classesWxml.includes('bindtap="submitCreateClass"') && /\.create-form[\s\S]*width:\s*100%;[\s\S]*overflow:\s*hidden;/.test(classesWxss) && /\.form-close[\s\S]*min-height:\s*var\(--orpheus-touch-min\);/.test(classesWxss)],
  ["class record buttons are horizontal and next action right aligned", /\.record-actions[\s\S]*flex-direction:\s*row;/.test(classWxss) && /\.next-review-button[\s\S]*margin:\s*0 0 0 auto;/.test(classWxss)],
  ["new five-dimension scores stay unconfirmed until touched", /physical:\s*""[\s\S]*performance:\s*""/.test(trainingJs) && trainingJs.includes("buildScoreEvidenceForSubmit")],
  ["week calendar shows full weekday labels and non-color state text", homeJs.includes("weekdayShort: weekday") && homeWxml.includes('class="date-state-text"') && /\.week-row \.date-button[\s\S]*border:\s*1rpx solid var\(--orpheus-border\);/.test(homeWxss)],
  ["week calendar uses a non-overflowing seven-column grid", /\.week-row\s*\{[\s\S]*display:\s*grid;[\s\S]*grid-template-columns:\s*repeat\(7, minmax\(0, 1fr\)\);[\s\S]*gap:\s*4rpx;/.test(homeWxss) && /\.week-row \.date-button\s*\{[\s\S]*width:\s*100%;[\s\S]*flex:\s*none;/.test(homeWxss)],
  ["teacher home is constrained to vertical-only scrolling", /\.page-shell\s*\{[\s\S]{0,180}width:\s*100%;[\s\S]{0,120}max-width:\s*100%;[\s\S]{0,120}overflow-x:\s*hidden;/.test(homeWxss) && /\.schedule-card\s*\{[\s\S]{0,180}min-width:\s*0;[\s\S]{0,120}max-width:\s*100%;[\s\S]{0,120}overflow-x:\s*hidden;/.test(homeWxss) && /\.invitation-reference\s*\{[\s\S]{0,180}word-break:\s*break-all;/.test(homeWxss) && /\.invitation-actions\s*\{[\s\S]{0,180}flex-wrap:\s*wrap;/.test(homeWxss)],
  ["week calendar keeps visible borders after today and selected cascade", /\.week-row \.date-button\.today[\s\S]*border-color:\s*var\(--orpheus-brand-primary\);/.test(homeWxss) && /\.week-row \.date-button\.selected[\s\S]*border-color:\s*var\(--orpheus-brand-primary-dark\);/.test(homeWxss)],
  ["four tab items use distinct normal and selected PNG icons", tabbarItems.length === 4 && tabbarItems.every((item) => {
    if (!item.iconPath || !item.selectedIconPath || item.iconPath === item.selectedIconPath) return false;
    return [item.iconPath, item.selectedIconPath].every((iconPath) => {
      const bytes = fs.readFileSync(path.join(root, iconPath));
      return bytes.subarray(0, pngSignature.length).equals(pngSignature);
    });
  })],
  ["previous teaching memory cannot overflow", /grid-template-columns:\s*minmax\(0, 1fr\) minmax\(0, 1fr\)/.test(trainingWxss) && trainingWxss.includes("overflow-wrap: anywhere;") && trainingWxss.includes("overflow: hidden;")],
  ["after-class action buttons share centered geometry", trainingWxss.includes(".continue-review-button") && /\.draft-button,[\s\S]*align-items:\s*center;[\s\S]*justify-content:\s*center;/.test(trainingWxss)],
  ["verified save returns to class workflow", !trainingWxml.includes("查看成长回读") && trainingWxml.includes("继续点评本班学员") && trainingWxml.includes("回到班级") && trainingWxml.includes("重试成长回读") && trainingJs.includes("retryReadBack") && trainingJs.includes("/pages/student-review-list/index?") && trainingJs.includes("/pages/class-detail/index?")]
];

requirements.forEach(([name, passed]) => assert(passed, name));
console.log(`Native R7 repair acceptance guard passed: ${requirements.length}/${requirements.length}.`);
