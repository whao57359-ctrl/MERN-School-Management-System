#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const projectRoot = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const appJsonPath = path.join(projectRoot, "app.json");
const supportedBindings = ["bindtap", "catchtap", "bindsubmit", "bindinput", "bindchange"];

const failures = [];

const fail = (message) => failures.push(message);

const readText = (filePath) => {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch (error) {
    fail(`${path.relative(projectRoot, filePath)}: 无法读取 (${error.code || error.message})`);
    return "";
  }
};

const readAppConfig = () => {
  const source = readText(appJsonPath);
  if (!source) return null;
  try {
    return JSON.parse(source);
  } catch (error) {
    fail(`app.json: JSON 无效 (${error.message})`);
    return null;
  }
};

const collectHandlers = (wxml) => {
  const handlers = new Set();
  const attributes = supportedBindings.join("|");
  const pattern = new RegExp(`(?:${attributes})\\s*=\\s*["']([A-Za-z_$][\\w$]*)["']`, "g");
  let match = pattern.exec(wxml);
  while (match) {
    handlers.add(match[1]);
    match = pattern.exec(wxml);
  }
  return [...handlers].sort();
};

const hasPageMethod = (source, handler) => {
  const escaped = handler.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[,\\s])${escaped}\\s*(?:\\(|:)`, "m").test(source);
};

const validatePage = (pagePath) => {
  const jsPath = path.join(projectRoot, `${pagePath}.js`);
  const wxmlPath = path.join(projectRoot, `${pagePath}.wxml`);
  const relativeJs = path.relative(projectRoot, jsPath);
  const source = readText(jsPath);
  const wxml = readText(wxmlPath);

  if (!source.trim()) {
    fail(`${relativeJs}: 页面逻辑为空`);
    return;
  }
  if (source.trim().length < 20) {
    fail(`${relativeJs}: 页面逻辑异常短 (${source.trim().length} 字符)`);
  }
  if (!/\bPage\s*\(\s*\{/.test(source)) {
    fail(`${relativeJs}: 缺少 Page({...}) 注册`);
  }
  try {
    new vm.Script(source, { filename: relativeJs });
  } catch (error) {
    fail(`${relativeJs}: JavaScript 语法无效 (${error.message})`);
  }

  collectHandlers(wxml).forEach((handler) => {
    if (!hasPageMethod(source, handler)) {
      fail(`${relativeJs}: WXML 事件处理器 ${handler} 未在页面逻辑中定义`);
    }
  });
};

const appConfig = readAppConfig();
if (appConfig) {
  if (!Array.isArray(appConfig.pages) || appConfig.pages.length === 0) {
    fail("app.json: pages 必须是非空数组");
  } else {
    appConfig.pages.forEach(validatePage);
  }
}

if (failures.length > 0) {
  console.error("原生页面完整性检查失败：");
  failures.forEach((message) => console.error(`- ${message}`));
  process.exitCode = 1;
} else {
  console.log(`原生页面完整性检查通过：${appConfig.pages.length} 个页面。`);
}
