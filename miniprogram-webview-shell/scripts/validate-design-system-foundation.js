const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const {
  TOKEN_OUTPUT_PATH,
  buildExpectedOutput,
  durationFromStrategy,
  readTokenSource
} = require("./generate-design-tokens");

const ROOT = path.resolve(__dirname, "..");
const COMPONENTS = [
  "orpheus-button",
  "orpheus-state",
  "orpheus-page-header",
  "orpheus-action-bar",
  "orpheus-guidance-orb"
];
const GUIDANCE_ORB_PAGES = [
  "webview",
  "classes",
  "growth",
  "profile",
  "class-detail",
  "student-review-list",
  "training-record",
  "private-lessons",
  "feedback"
];
const GUIDANCE_ORB_DYNAMIC_PAGES = new Set([
  "webview",
  "classes",
  "growth",
  "profile",
  "student-review-list",
  "training-record"
]);
const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), "utf8");
const exists = (relativePath) => fs.existsSync(path.join(ROOT, relativePath));
let passed = 0;

const check = (label, test) => {
  test();
  passed += 1;
  console.log(`PASS ${label}`);
};

const containsAll = (source, values) => values.forEach((value) => assert(source.includes(value), `missing ${value}`));

const captureComponent = (relativePath, wxMock = {}) => {
  let definition = null;
  vm.runInNewContext(read(relativePath), {
    Component(value) { definition = value; },
    console,
    exports: {},
    module: { exports: {} },
    wx: wxMock
  }, { filename: relativePath });
  assert(definition, `Component() not called by ${relativePath}`);
  return definition;
};

const { raw: tokenRaw, tokens } = readTokenSource();

check("locked token source", () => {
  assert.strictEqual(tokens.meta.status, "LOCKED");
  assert.strictEqual(tokens.meta.version, "1.0.0");
  assert(!/pending_confirmation/i.test(tokenRaw));
});

check("generated WXSS is exact", () => {
  assert.strictEqual(fs.readFileSync(TOKEN_OUTPUT_PATH, "utf8"), buildExpectedOutput());
});

check("canonical locked values are emitted", () => {
  const generated = fs.readFileSync(TOKEN_OUTPUT_PATH, "utf8");
  containsAll(generated, [
    "--brand: #258DA8",
    "--brand-dark: #1F748B",
    "--font-body: 28rpx",
    "--font-caption: 24rpx",
    "--font-meta: 22rpx",
    "--radius-sm: 14rpx",
    "--radius-md: 22rpx",
    "--radius-lg: 30rpx",
    "--touch-min-height: 88rpx",
    "--motion-fast: 180ms",
    "--motion-normal: 320ms",
    "--motion-reduced: 0ms"
  ]);
  assert.strictEqual(
    durationFromStrategy(tokens.motion["reduce-motion"].strategy),
    "0ms"
  );
});

check("app imports canonical tokens without exposing shared classes globally", () => {
  const appStyles = read("app.wxss");
  containsAll(appStyles, [
    '@import "./styles/design-tokens.wxss";',
    "--orpheus-brand-primary: #258da8;"
  ]);
  assert(!appStyles.includes('design-system.wxss'));
});

check("all component four-file contracts exist", () => {
  COMPONENTS.forEach((name) => {
    ["index.js", "index.json", "index.wxml", "index.wxss"].forEach((file) => {
      assert(exists(`components/${name}/${file}`), `missing ${name}/${file}`);
    });
    const config = JSON.parse(read(`components/${name}/index.json`));
    assert.strictEqual(config.component, true);
    assert.strictEqual(config.styleIsolation, "apply-shared");
  });
});

check("button has exactly seven locked semantic variants", () => {
  const source = read("components/orpheus-button/index.js");
  const styles = read("components/orpheus-button/index.wxss");
  ["primary", "secondary", "danger", "text", "success-state", "failure", "icon"].forEach((variant) => {
    assert(source.includes(`\"${variant}\"`), `button JS missing ${variant}`);
    assert(styles.includes(`btn-${variant}`), `button WXSS missing ${variant}`);
  });
  assert(!source.includes("teacherRequest"));
});

check("button centralizes native centering and state geometry", () => {
  const wxml = read("components/orpheus-button/index.wxml");
  const styles = read("components/orpheus-button/index.wxss");
  containsAll(wxml, [
    "slot name=\"icon\"",
    "wx:elif=\"{{!iconOnly}}\"",
    "aria-busy=\"{{loading}}\"",
    "orpheus-button__loading-mark",
    "aria-label"
  ]);
  containsAll(styles, [
    "display: flex",
    "align-items: center",
    "justify-content: center",
    "box-sizing: border-box",
    ".orpheus-button-host {\n  display: inline-flex;\n  min-width: 0",
    "min-height: var(--touch-min-height)",
    "button.orpheus-button::after",
    "white-space: normal",
    "word-break: break-word",
    "button.orpheus-button.btn-primary[disabled]",
    "button.orpheus-button.btn-secondary[disabled]",
    "button.orpheus-button.btn-danger[disabled]",
    "button.orpheus-button.btn-text[disabled]",
    "button.orpheus-button.btn-success-state[disabled]",
    "button.orpheus-button.btn-icon[disabled]",
    ".orpheus-button__content.is-hidden-for-loading",
    ".orpheus-button__loading-mark",
    "@media (prefers-reduced-motion: reduce)"
  ]);
  assert(!/line-height:\s*(?:88rpx|var\(--touch-min-height\))/.test(styles));
});

check("button blocks disabled/loading presses and emits enabled presses", () => {
  const definition = captureComponent("components/orpheus-button/index.js");
  const resolved = { data: {}, setData(update) { Object.assign(this.data, update); } };
  definition.observers["variant,label,loadingLabel,disabled,loading,iconOnly,ariaLabel"].call(
    resolved,
    "primary",
    "保存",
    "处理中",
    false,
    true,
    false,
    "保存"
  );
  assert.strictEqual(resolved.data.resolvedLabel, "保存");
  assert.strictEqual(resolved.data.resolvedAriaLabel, "保存，处理中");
  assert.strictEqual(resolved.data.isDisabled, true);
  const events = [];
  const context = {
    data: { isDisabled: true, resolvedVariant: "primary" },
    triggerEvent(name, detail) { events.push({ name, detail }); }
  };
  definition.methods.handlePress.call(context);
  assert.strictEqual(events.length, 0);
  context.data.isDisabled = false;
  definition.methods.handlePress.call(context);
  assert.strictEqual(events[0].name, "press");
  assert.strictEqual(events[0].detail.variant, "primary");
});

check("state component is limited to four formal types", () => {
  const source = read("components/orpheus-state/index.js");
  const wxml = read("components/orpheus-state/index.wxml");
  ["empty", "error", "success", "info"].forEach((type) => assert(source.includes(`\"${type}\"`)));
  containsAll(wxml, ["loading", "actionLabel", "orpheus-button"]);
  assert(!/state-card|save-notice|error-card/.test(source));
});

check("page header is limited to three formal types", () => {
  const source = read("components/orpheus-page-header/index.js");
  const wxml = read("components/orpheus-page-header/index.wxml");
  const styles = read("components/orpheus-page-header/index.wxss");
  ["standard", "brand", "simple"].forEach((type) => assert(source.includes(`\"${type}\"`)));
  containsAll(source, [
    '"type,title,showBack,backLabel"',
    "getMenuButtonBoundingClientRect",
    "getWindowInfo",
    "headerGeometryStyle",
    "measureHeaderSides",
    "boundingClientRect",
    "onWindowResize",
    "offWindowResize"
  ]);
  assert(wxml.includes('style="{{headerGeometryStyle}}"'));
  containsAll(styles, [
    "var(--safe-area-top)",
    "position: absolute",
    "right: calc(var(--inner-gap) + var(--capsule-safe-right",
    "var(--header-center-reserve",
    "min-height: var(--touch-min-height)"
  ]);
});

check("page header derives a real capsule-safe right inset", () => {
  let resizeListener = null;
  let removedResizeListener = null;
  const definition = captureComponent("components/orpheus-page-header/index.js", {
    getMenuButtonBoundingClientRect() { return { left: 303, right: 380 }; },
    getWindowInfo() { return { windowWidth: 390, safeArea: { right: 390 } }; },
    onWindowResize(callback) { resizeListener = callback; },
    offWindowResize(callback) { removedResizeListener = callback; }
  });
  const context = {
    data: {
      safeTop: true,
      capsuleAware: true,
      capsuleSafeRightPx: 0,
      centerReservePx: 0,
      headerGeometryStyle: ""
    },
    setData(update, callback) {
      Object.assign(this.data, update);
      if (callback) callback();
    }
  };
  context.scheduleHeaderMeasure = definition.methods.scheduleHeaderMeasure.bind(context);
  context.updateHeaderGeometryStyle = definition.methods.updateHeaderGeometryStyle.bind(context);
  context.updateCapsuleSafeRight = definition.methods.updateCapsuleSafeRight.bind(context);
  definition.lifetimes.attached.call(context);
  assert.strictEqual(context.data.capsuleSafeRightPx, 87);
  assert.strictEqual(context.data.headerGeometryStyle, "--capsule-safe-right: 87px;");
  assert.strictEqual(typeof resizeListener, "function");
  resizeListener();
  context.data.capsuleAware = false;
  definition.methods.updateCapsuleSafeRight.call(context);
  assert.strictEqual(context.data.capsuleSafeRightPx, 0);
  assert.strictEqual(context.data.headerGeometryStyle, "");
  definition.lifetimes.detached.call(context);
  assert.strictEqual(removedResizeListener, resizeListener);
});

check("page header measures only real side occupancy for centered titles", () => {
  const definition = captureComponent("components/orpheus-page-header/index.js");
  const rects = {
    ".orpheus-page-header__row": { left: 0, right: 390 },
    ".orpheus-page-header__side--left": { left: 8, right: 56 },
    ".orpheus-page-header__side--right": { left: 295, right: 295 }
  };
  const callbacks = [];
  const query = {
    select(selector) {
      this.selector = selector;
      return this;
    },
    boundingClientRect(callback) {
      callbacks.push([this.selector, callback]);
      return this;
    },
    exec(callback) {
      callbacks.forEach(([selector, handler]) => handler(rects[selector]));
      callback();
    }
  };
  const context = {
    _readyForHeaderMeasure: true,
    data: {
      capsuleSafeRightPx: 87,
      centerReservePx: 0,
      headerGeometryStyle: "--capsule-safe-right: 87px;"
    },
    createSelectorQuery() { return query; },
    setData(update, callback) {
      Object.assign(this.data, update);
      if (callback) callback();
    }
  };
  context.updateHeaderGeometryStyle = definition.methods.updateHeaderGeometryStyle.bind(context);
  definition.methods.measureHeaderSides.call(context);
  assert.strictEqual(context.data.centerReservePx, 95);
  assert.strictEqual(
    context.data.headerGeometryStyle,
    "--capsule-safe-right: 87px; --header-center-reserve: 95px;"
  );
  assert(390 - (2 * context.data.centerReservePx) >= 200);
});

check("guidance orb keeps the official asset, touch target, motion and accessibility contract", () => {
  const appConfig = JSON.parse(read("app.json"));
  const source = read("components/orpheus-guidance-orb/index.js");
  const wxml = read("components/orpheus-guidance-orb/index.wxml");
  const styles = read("components/orpheus-guidance-orb/index.wxss");

  assert.strictEqual(
    appConfig.usingComponents?.["orpheus-guidance-orb"],
    "/components/orpheus-guidance-orb/index"
  );
  containsAll(source, [
    "message,fallbackMessage,autoExpand",
    "_didAutoExpand",
    "_manuallyCollapsed",
    "handleLogoTap",
    "handleMessageTap",
    "buildAriaLabel"
  ]);
  containsAll(wxml, [
    "ORPHEUS Class",
    "orpheus-guidance-orb__brand-text",
    "orpheus-guidance-orb__anchor",
    "/assets/orpheus/A2_brand-teal_64.png",
    'aria-label="{{logoAriaLabel}}"',
    'aria-expanded="{{expanded}}"',
    'aria-label="{{messageAriaLabel}}"',
    'bindtap="handleLogoTap"',
    'bindtap="handleMessageTap"'
  ]);
  containsAll(styles, [
    ":host",
    "width: calc(100vw - 208rpx)",
    "width: 100%",
    "max-width: 100%",
    "height: 160rpx",
    "min-height: 160rpx",
    "max-height: 160rpx",
    "border-bottom: 4rpx solid var(--brand)",
    "width: 40rpx",
    "min-height: var(--touch-min-height)",
    "position: absolute",
    "left: calc(var(--touch-min-height) + var(--tight-gap))",
    "right: 0",
    "font-size: var(--font-caption)",
    "text-align: left",
    "transition-duration: var(--motion-normal)",
    "transition-property: opacity, transform",
    "transition-timing-function: ease",
    "@media (prefers-reduced-motion: reduce)",
    "transition-duration: var(--motion-reduced)",
    "var(--surface-tertiary)",
    "var(--text-secondary)",
    "var(--border)",
    "var(--radius-md)",
    "var(--shadow-card)"
  ]);
  assert(
    /:host\s*\{[^}]*height:\s*160rpx;[^}]*min-height:\s*160rpx;[^}]*max-height:\s*160rpx;/s.test(styles),
    "guidance orb host must keep the same flow height in every visual state"
  );
  assert(
    /\.orpheus-guidance-orb__brand\s*\{[^}]*flex:\s*none;[^}]*\}/s.test(styles),
    "guidance orb brand text must keep its rendered width"
  );
  assert(
    /\.orpheus-guidance-orb__anchor\s*\{[^}]*position:\s*relative;[^}]*flex:\s*1;[^}]*min-width:\s*0;[^}]*margin-left:\s*var\(--tight-gap\);[^}]*\}/s.test(styles),
    "guidance orb logo anchor must reserve a gap after the rendered brand text"
  );
  assert(
    !/\.orpheus-guidance-orb__brand\s*\{[^}]*(?:width|min-width):\s*190rpx;/s.test(styles),
    "guidance orb brand text must not use the overlapping fixed slot"
  );
  const transitionProperties = styles.match(/transition-property:\s*([^;]+);/g) || [];
  assert(transitionProperties.length > 0, "guidance orb must declare an explicit transition property");
  transitionProperties.forEach((declaration) => {
    assert(
      !/(?:width|height|margin|padding|border|left|right|top|bottom)/.test(declaration),
      `layout-affecting guidance transition: ${declaration}`
    );
  });
  assert(!/\.orpheus-guidance-orb\.is-expanded\s+\.orpheus-guidance-orb__message\s*\{[^}]*(?:width|height|margin|padding|left|right|top|bottom)\s*:/s.test(styles));
  assert(!/@keyframes|animation\s*:/i.test(styles));
});

check("guidance orb auto-opens once, preserves manual collapse and accepts async copy", () => {
  const definition = captureComponent("components/orpheus-guidance-orb/index.js");
  const observe = definition.observers["message,fallbackMessage,autoExpand"];
  const createContext = () => {
    const context = {
      data: {
        resolvedMessage: "",
        expanded: false,
        hasMessage: false,
        logoAriaLabel: "",
        messageAriaLabel: ""
      },
      setData(update) { Object.assign(this.data, update); }
    };
    definition.lifetimes.created.call(context);
    context.setExpanded = definition.methods.setExpanded.bind(context);
    return context;
  };

  const autoContext = createContext();
  observe.call(autoContext, "", "安全兜底文案", true);
  assert.strictEqual(autoContext.data.expanded, true);
  assert.strictEqual(autoContext.data.resolvedMessage, "安全兜底文案");
  definition.methods.handleMessageTap.call(autoContext);
  assert.strictEqual(autoContext.data.expanded, false);
  assert.strictEqual(autoContext._manuallyCollapsed, true);

  observe.call(autoContext, "真实动态文案", "安全兜底文案", true);
  assert.strictEqual(autoContext.data.resolvedMessage, "真实动态文案");
  assert.strictEqual(autoContext.data.expanded, false);
  definition.methods.handleLogoTap.call(autoContext);
  assert.strictEqual(autoContext.data.expanded, true);
  definition.methods.handleLogoTap.call(autoContext);
  assert.strictEqual(autoContext.data.expanded, false);

  const manualContext = createContext();
  observe.call(manualContext, "固定文案", "", false);
  assert.strictEqual(manualContext.data.expanded, false);
  definition.methods.handleLogoTap.call(manualContext);
  assert.strictEqual(manualContext.data.expanded, true);
});

check("guidance orb is integrated once across all nine authenticated teacher pages", () => {
  GUIDANCE_ORB_PAGES.forEach((page) => {
    const source = read(`pages/${page}/index.wxml`);
    const orbCount = (source.match(/<orpheus-guidance-orb\b/g) || []).length;
    const guidanceTextCount = (source.match(/\{\{guidanceText\}\}/g) || []).length;

    assert.strictEqual(orbCount, 1, `${page} must render exactly one guidance orb`);
    assert(!source.includes("Orpheus·教师端"), `${page} keeps the legacy text marker`);
    assert.strictEqual(
      guidanceTextCount,
      GUIDANCE_ORB_DYNAMIC_PAGES.has(page) ? 1 : 0,
      `${page} has an invalid guidanceText rendering count`
    );
  });

  const source = read("pages/webview/index.wxml");
  const signedInStart = source.indexOf('<view wx:else class="schedule-card">');
  const orbStart = source.indexOf("<orpheus-guidance-orb");
  assert(signedInStart >= 0 && orbStart > signedInStart, "schedule orb must stay inside the signed-in branch");
});

check("fixed action bar protects content, safe area, TabBar and keyboard", () => {
  const source = read("components/orpheus-action-bar/index.js");
  const wxml = read("components/orpheus-action-bar/index.wxml");
  const styles = read("components/orpheus-action-bar/index.wxss");
  containsAll(source, [
    "onKeyboardHeightChange",
    "offKeyboardHeightChange",
    "tabBarOffset",
    "keyboardHeight",
    "barHeightPx",
    "boundingClientRect",
    "secondaryLoading"
  ]);
  containsAll(wxml, [
    "orpheus-action-bar__spacer",
    "style=\"{{spacerStyle}}\"",
    "bottom: {{bottomOffsetPx}}px",
    "primaryLabel",
    "secondaryLabel",
    "loading=\"{{secondaryLoading}}\""
  ]);
  containsAll(styles, [
    "position: fixed",
    "var(--safe-area-bottom)",
    "var(--action-bar-offset, 0px)",
    "var(--shadow-elevated)"
  ]);
  assert(!styles.includes("position: absolute"));
});

check("form and icon contracts cover locked states", () => {
  const styles = read("styles/design-system.wxss");
  containsAll(styles, [
    ".field-label",
    ".field-input",
    ".field-textarea",
    ".field-select",
    ".field-student-select",
    ".field-choice-single",
    ".field-choice-multi",
    ".slider-container",
    ".helper-default",
    ".helper-error",
    ".field-disabled",
    ".focus-ring",
    ".focus-ring-error",
    ".is-focused",
    ".field-selected",
    ".ds-icon-20",
    ".ds-icon-22",
    ".ds-icon-24",
    ".ds-icon-28",
    ".ds-icon-32",
    ".ds-icon-disabled",
    ".ds-icon-button",
    "min-height: var(--touch-min-height)"
  ]);
});

check("locked migration aliases close former approximate brand colors", () => {
  const aliases = new Map((tokens.migration?.aliases || []).map((item) => [item.from.toUpperCase(), item.to]));
  assert.strictEqual(aliases.get("#237F9E"), "var(--brand)");
  assert.strictEqual(aliases.get("#2992B5"), "var(--brand)");
  assert.strictEqual(aliases.get("#3A8FA8"), "var(--brand)");
  assert.strictEqual(aliases.get("#F48042"), "var(--warning)");
});

check("fixed action bar registers, applies and removes keyboard listener", () => {
  let listener = null;
  let removed = null;
  const wxMock = {
    onKeyboardHeightChange(callback) { listener = callback; },
    offKeyboardHeightChange(callback) { removed = callback; }
  };
  const definition = captureComponent("components/orpheus-action-bar/index.js", wxMock);
  const context = {
    _readyForMeasure: true,
    data: {
      autoKeyboardHeight: 0,
      bottomOffsetPx: 0,
      barHeightPx: 0,
      spacerStyle: "--action-bar-offset: 0px;",
      keyboardAware: true,
      keyboardHeight: 0,
      tabBarOffset: 80
    },
    setData(update, callback) {
      Object.assign(this.data, update);
      if (callback) callback();
    }
  };
  context.updateSpacerStyle = definition.methods.updateSpacerStyle.bind(context);
  context.updateBottomOffset = definition.methods.updateBottomOffset.bind(context);
  definition.lifetimes.attached.call(context);
  assert.strictEqual(typeof listener, "function");
  assert.strictEqual(context.data.bottomOffsetPx, 80);
  assert.strictEqual(context.data.spacerStyle, "--action-bar-offset: 80px;");
  listener({ height: 260 });
  assert.strictEqual(context.data.bottomOffsetPx, 260);
  assert.strictEqual(context.data.spacerStyle, "--action-bar-offset: 260px;");
  definition.lifetimes.detached.call(context);
  assert.strictEqual(removed, listener);
});

check("fixed action bar measures wrapped content into its spacer", () => {
  const definition = captureComponent("components/orpheus-action-bar/index.js");
  const query = {
    select(selector) {
      assert.strictEqual(selector, ".orpheus-action-bar");
      return this;
    },
    boundingClientRect(callback) {
      this.callback = callback;
      return this;
    },
    exec() {
      this.callback({ height: 132.2 });
    }
  };
  const context = {
    _readyForMeasure: true,
    data: {
      bottomOffsetPx: 80,
      barHeightPx: 0,
      spacerStyle: "--action-bar-offset: 80px;"
    },
    createSelectorQuery() { return query; },
    setData(update, callback) {
      Object.assign(this.data, update);
      if (callback) callback();
    }
  };
  context.updateSpacerStyle = definition.methods.updateSpacerStyle.bind(context);
  definition.methods.measureActionBar.call(context);
  assert.strictEqual(context.data.barHeightPx, 133);
  assert.strictEqual(context.data.spacerStyle, "height: calc(133px + 80px);");
});

check("foundation styles contain no independently editable colors", () => {
  const styleFiles = [
    "styles/design-system.wxss",
    ...COMPONENTS.map((name) => `components/${name}/index.wxss`)
  ];
  styleFiles.forEach((file) => {
    const source = read(file);
    assert(!/#(?:[0-9a-f]{3}|[0-9a-f]{6})\b/i.test(source), `raw color in ${file}`);
    assert(!/rgba?\(/i.test(source), `raw rgb color in ${file}`);
  });
});

check("foundation typography, radii and shadows stay inside locked contracts", () => {
  assert.strictEqual(tokens.typography.scale.body.size, "28rpx");
  assert.strictEqual(tokens.typography.scale.caption.size, "24rpx");
  const buttonStyles = read("components/orpheus-button/index.wxss");
  const stateStyles = read("components/orpheus-state/index.wxss");
  const sharedStyles = read("styles/design-system.wxss");
  assert(buttonStyles.includes("font-size: var(--font-body)"));
  assert(stateStyles.includes(".state-error .orpheus-state__icon"));
  assert(stateStyles.includes("font-size: var(--font-caption)"));
  assert(/\.field-label\s*\{[^}]*font-size:\s*var\(--font-body\)/s.test(sharedStyles));
  assert(/\.helper-default,\s*\.helper-error,\s*\.helper-success,\s*\.helper-count\s*\{[^}]*font-size:\s*var\(--font-caption\)/s.test(sharedStyles));
  assert(!/\.helper-error[^}]*font-size:\s*var\(--font-meta\)/s.test(sharedStyles));
  assert(!/font-size:\s*(?:\d+(?:\.\d+)?rpx|var\(--font-meta\))/.test(buttonStyles));

  const styleFiles = [
    "styles/design-system.wxss",
    ...COMPONENTS.map((name) => `components/${name}/index.wxss`)
  ];
  const allowedRadius = /^(?:0|var\(--radius-(?:sm|md|lg|pill)\))(?:\s+(?:0|var\(--radius-(?:sm|md|lg|pill)\))){0,3}$/;
  const allowedShadow = /^(?:none|var\(--shadow-(?:card|elevated)\))$/;
  styleFiles.forEach((file) => {
    const source = read(file);
    for (const match of source.matchAll(/border-radius:\s*([^;]+);/g)) {
      assert(allowedRadius.test(match[1].trim()), `unlocked radius in ${file}: ${match[1]}`);
    }
    for (const match of source.matchAll(/box-shadow:\s*([^;]+);/g)) {
      assert(allowedShadow.test(match[1].trim()), `unlocked shadow in ${file}: ${match[1]}`);
    }
  });
});

check("foundation component JS is business agnostic", () => {
  const forbidden = /teacher-request|teacherRequest|wx\.request|wx\.navigateTo|wx\.redirectTo|wx\.switchTab|storage|classId|studentId|lessonKey/i;
  COMPONENTS.forEach((name) => {
    assert(!forbidden.test(read(`components/${name}/index.js`)), `business coupling in ${name}`);
  });
});

check("foundation defines reduced-motion downgrade without keyframes", () => {
  const combined = [
    read("styles/design-system.wxss"),
    ...COMPONENTS.map((name) => read(`components/${name}/index.wxss`))
  ].join("\n");
  assert(combined.includes("prefers-reduced-motion: reduce"));
  assert(!/@keyframes|animation\s*:/.test(combined));
});

console.log(`PASS Design System foundation ${passed}/${passed}`);
