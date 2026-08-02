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
const classJs = read("pages/class-detail/index.js");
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
const growthWxss = read("pages/growth/index.wxss");
const appConfig = JSON.parse(read("app.json"));
const tabbarItems = appConfig.tabBar?.list || [];
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const finalRuleBody = (source, selector) => {
  const marker = `${selector} {`;
  const start = source.lastIndexOf(marker);
  if (start < 0) return "";
  const end = source.indexOf("}", start + marker.length);
  return end < 0 ? "" : source.slice(start + marker.length, end);
};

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
  ["class menu path and primary labels stay on one line", classWxml.includes('class="content-flow-summary"') && /\.content-path\s*\{[\s\S]{0,180}white-space:\s*nowrap;/.test(classWxss) && /\.content-tab \.content-option-label,[\s\S]{0,220}white-space:\s*nowrap;[\s\S]{0,80}overflow-wrap:\s*normal;/.test(classWxss)],
  ["third-level labels shorten presentation only and never wrap", classWxml.includes("item.name === '完整套路展示' ? '完整套路' : item.name") && classWxml.includes('class="action-source"') && /\.content-action-list \.action-label\s*\{[\s\S]{0,180}white-space:\s*nowrap;[\s\S]{0,80}overflow-wrap:\s*normal;/.test(classWxss) && /\.content-action-list \.action-label\s*\{[\s\S]{0,220}text-overflow:\s*ellipsis;/.test(classWxss)],
  ["custom add and delete controls have distinct final states", classWxml.includes('class="custom-action-button add-custom-button"') && /\.custom-action-toolbar \.add-custom-button\s*\{[\s\S]{0,180}border:\s*2rpx dashed var\(--orpheus-brand-primary\);[\s\S]{0,100}background:\s*var\(--orpheus-brand-primary-soft\);/.test(classWxss) && /\.custom-action-toolbar \.delete-mode-button\s*\{[\s\S]{0,180}border:\s*2rpx solid var\(--orpheus-danger\);/.test(classWxss) && /\.custom-action-toolbar \.delete-mode-button\.active\s*\{[\s\S]{0,180}background:\s*var\(--orpheus-danger\);/.test(classWxss)],
  ["selected training facts use a horizontal two-column grid", classWxml.includes('class="selected-chip-label"') && classWxml.includes('class="selected-chip-remove"') && /\.selected-content-list\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\);/.test(classWxss) && /\.selected-content-list \.selected-chip\s*\{[^}]*width:\s*100%;[^}]*background:\s*var\(--orpheus-brand-primary-soft\);/.test(classWxss)],
  ["V1 profile hides feedback and private scheduling entries", !profileWxml.includes('class="feedback-entry"') && !profileWxml.includes("私教排课与报告") && !profileJs.includes("goFeedback") && !profileJs.includes("goPrivateLessons")],
  ["V1 classes page hides private scheduling", !classesWxml.includes('class="private-schedule-button"') && !classesJs.includes('/pages/private-lessons/index')],
  ["Beta classes expose only create and fixed-schedule self-service", classesWxml.includes('bindtap="openCreateForm"') && classesWxml.includes('catchtap="openScheduleForm"') && classesWxml.includes('url="/pages/profile/index" open-type="switchTab"') && !classesWxml.includes('catchtap="openDeleteConfirm"') && !classesWxml.includes('catchtap="toggleClassColorPicker"') && /\.header-actions \.add-class-button\s*\{[\s\S]*width:\s*100%;[\s\S]*flex:\s*0 0 100%;/.test(classesWxss) && /\.card-actions \.schedule-button\s*\{[\s\S]*width:\s*100%;[\s\S]*flex:\s*0 0 100%;/.test(classesWxss)],
  ["class create surface is stable and cancel is explicit", classesWxml.includes('<view wx:if="{{showCreateForm}}" class="create-form"') && classesWxml.includes("取消添加") && classesWxml.includes('bindtap="submitCreateClass"') && /\.create-form[\s\S]*width:\s*100%;[\s\S]*overflow:\s*hidden;/.test(classesWxss) && /\.form-close[\s\S]*min-height:\s*var\(--orpheus-touch-min\);/.test(classesWxss)],
  ["personal Workspace Owner declaration uses the existing expired lifecycle without a general revoke control", profileJs.includes("confirmMinorDataDeclaration") && profileJs.includes("canConfirmOrHandle") && profileJs.includes("isEffectiveWorkspaceDeclaration") && profileJs.includes("isExpiredWorkspaceDeclaration") && profileJs.includes('data: { action: "REVOKE", declarationId: expiredDeclarationId }') && !profileJs.includes("revokeMinorDataDeclaration") && profileWxml.includes("确认有效未成年人数据授权声明") && profileWxml.includes("不满十四周岁的学员") && profileWxml.includes("普通 WORKSPACE_TEACHER 不能代替本 Workspace 或其他 Workspace 确认")],
  ["student entry is a Workspace-scoped one-time acknowledgement with server revalidation", classJs.includes("async openStudentForm()") && classJs.includes('path: "/Workspace/MinorData/Declaration"') && classJs.includes("getEffectiveWorkspaceDeclaration") && classJs.includes("getDeclarationAcknowledgement") && classJs.includes("clearDeclarationAcknowledgement") && classJs.includes("requiresMinorDataReconfirmation") && classJs.includes("syntheticAcceptance") && classJs.includes('wx.switchTab({ url: "/pages/profile/index" })') && classWxml.includes('studentSaveError && !showStudentForm') && classWxml.includes("服务端静默校验当前 Workspace")],
  ["class record actions keep secondary tools compact and one clear save action", /\.record-actions\s*\{[\s\S]{0,180}grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\);/.test(classWxss) && /\.record-actions \.copy-button,[\s\S]{0,160}width:\s*100%;/.test(classWxss) && /\.record-actions \.save-record-button\s*\{[\s\S]{0,120}grid-column:\s*1 \/ -1;/.test(classWxss) && /\.record-actions \.copy-button\s*\{[\s\S]{0,180}background:\s*var\(--orpheus-surface\);/.test(classWxss)],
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
  ["after-class optional text keeps one observation and one next-step input", trainingWxml.includes('value="{{teacherObservationText}}"') && trainingWxml.includes('data-field="nextLessonFocus"') && !trainingWxml.includes('data-field="visibleChange"') && !trainingWxml.includes('data-field="currentBlocker"') && !trainingWxml.includes("本节课可见变化（选填）") && !trainingWxml.includes("当前卡点（选填）") && trainingJs.includes("lessonObservation: effectiveFacts.visibleChange") && trainingJs.includes("currentBlocker: effectiveFacts.currentBlocker") && trainingJs.includes("nextLessonFocus: effectiveFacts.nextLessonFocus")],
  ["after-class outline controls keep complete native-device borders", finalRuleBody(trainingWxss, ".copy-button").includes("border: 2rpx solid var(--orpheus-brand-primary);") && finalRuleBody(trainingWxss, ".draft-button,\n.secondary-button").includes("border: 2rpx solid var(--orpheus-brand-primary);") && finalRuleBody(trainingWxss, ".section-toggle-button,\n.guided-draft-button").includes("border: 2rpx solid var(--orpheus-brand-primary);") && /\.draft-button::after,\s*\n\.copy-button::after,[\s\S]{0,160}border:\s*0;/.test(trainingWxss)],
  ["guided status choices remain readable and wrap instead of clipping", /\.status-choice\s*\{[\s\S]{0,260}font-size:\s*28rpx;[\s\S]{0,100}white-space:\s*normal;[\s\S]{0,100}overflow-wrap:\s*anywhere;/.test(trainingWxss) && /\.assessment-choice,[\s\S]{0,260}font-size:\s*28rpx;[\s\S]{0,100}white-space:\s*normal;/.test(privateWxss)],
  ["narrow phone rules stack only the controls that need extra width", /@media \(max-width:\s*350px\)[\s\S]*\.record-actions[\s\S]*grid-template-columns:\s*1fr;[\s\S]*\.review-next-card[\s\S]*flex-direction:\s*column;/.test(classWxss) && /@media \(max-width:\s*350px\)[\s\S]*\.post-save-actions/.test(trainingWxss) && /@media \(max-width:\s*350px\)[\s\S]*\.detail-row/.test(growthWxss)],
  ["long growth facts wrap without pushing the page sideways", /\.detail-value\s*\{[\s\S]{0,220}max-width:\s*70%;[\s\S]{0,180}overflow-wrap:\s*anywhere;/.test(growthWxss)],
  ["small controls meet the touch floor and destructive dialog respects the viewport", /\.first-use-refresh\s*\{[\s\S]{0,180}min-height:\s*var\(--orpheus-touch-min\);/.test(homeWxss) && /\.field-control\s*\{[\s\S]{0,160}height:\s*var\(--orpheus-touch-min\);/.test(classesWxss) && /\.delete-dialog\s*\{[\s\S]{0,200}max-height:\s*calc\(100vh/.test(classesWxss) && /\.delete-dialog\s*\{[\s\S]{0,260}overflow-y:\s*auto;/.test(classesWxss)],
  ["processing request cannot be submitted twice while saving", profileWxml.includes('loading="{{processingSaving}}" disabled="{{processingSaving}}" bindtap="submitProcessingRequest"') && /\.compliance-button\[disabled\]/.test(profileWxss)],
  ["verified save returns to class workflow", !trainingWxml.includes("查看成长回读") && trainingWxml.includes("继续点评本班学员") && trainingWxml.includes("回到班级") && trainingWxml.includes("重试成长回读") && trainingJs.includes("retryReadBack") && trainingJs.includes("/pages/student-review-list/index?") && trainingJs.includes("/pages/class-detail/index?")]
];

requirements.forEach(([name, passed]) => assert(passed, name));
console.log(`Native R7 repair acceptance guard passed: ${requirements.length}/${requirements.length}.`);
