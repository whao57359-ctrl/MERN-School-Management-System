const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const TOKEN_SOURCE_PATH = path.resolve(__dirname, "../../docs/design-system/TOKENS.json");
const TOKEN_OUTPUT_PATH = path.resolve(__dirname, "../styles/design-tokens.wxss");

const readTokenSource = () => {
  const raw = fs.readFileSync(TOKEN_SOURCE_PATH, "utf8");
  return {
    raw,
    tokens: JSON.parse(raw),
    sourceHash: crypto.createHash("sha256").update(raw).digest("hex")
  };
};

const assertLockedTokens = (tokens) => {
  if (tokens?.meta?.status !== "LOCKED") {
    throw new Error("Design System tokens are not LOCKED.");
  }
  if (tokens?.meta?.version !== "1.0.0") {
    throw new Error(`Unexpected Design System version: ${tokens?.meta?.version || "missing"}`);
  }
};

const durationFromStrategy = (strategy) => {
  const match = String(strategy || "").match(/(?:^|\s)(\d+(?:\.\d+)?m?s)(?:\s|$)/i);
  if (!match) throw new Error("Missing duration in reduce-motion strategy.");
  return match[1];
};

const renderDesignTokens = (tokens, sourceHash) => {
  assertLockedTokens(tokens);
  const variables = [];
  const add = (name, value) => {
    if (value === undefined || value === null || value === "") {
      throw new Error(`Missing token value for --${name}`);
    }
    variables.push(`  --${name}: ${value};`);
  };

  Object.entries(tokens.colors || {}).forEach(([name, value]) => add(name, value));
  Object.entries(tokens.typography?.system || {}).forEach(([name, value]) => add(name, value));
  Object.entries(tokens.typography?.scale || {}).forEach(([name, value]) => {
    add(`font-${name}`, value.size);
    add(`font-weight-${name}`, value.weight);
    add(`line-height-${name}`, value["line-height"]);
  });
  Object.entries(tokens.spacing || {}).forEach(([name, value]) => add(name, value));
  Object.entries(tokens.radius || {})
    .filter(([name]) => !["rules", "history_closed"].includes(name))
    .forEach(([name, value]) => add(`radius-${name}`, value));
  Object.entries(tokens.shadows || {})
    .filter(([name]) => !["rules", "history_closed"].includes(name))
    .forEach(([name, value]) => add(`shadow-${name}`, value));
  add("touch-min-height", tokens.touch?.["min-height"]);
  ["top", "bottom", "left", "right"].forEach((name) => add(`safe-area-${name}`, tokens.safeArea?.[name]));
  add("motion-fast", tokens.motion?.fast);
  add("motion-normal", tokens.motion?.normal);
  add("motion-reduced", durationFromStrategy(tokens.motion?.["reduce-motion"]?.strategy));
  (tokens.icon?.sizes || []).forEach((value) => add(`icon-size-${String(value).replace(/[^0-9]/g, "")}`, value));
  add("icon-stroke", tokens.icon?.stroke);

  return [
    "/**",
    " * AUTO-GENERATED FILE — DO NOT EDIT BY HAND.",
    " * Source: docs/design-system/TOKENS.json",
    ` * Design System: ${tokens.meta.version} / ${tokens.meta.status}`,
    ` * Source SHA-256: ${sourceHash}`,
    " */",
    "page {",
    ...variables,
    "}",
    ""
  ].join("\n");
};

const buildExpectedOutput = () => {
  const { tokens, sourceHash } = readTokenSource();
  return renderDesignTokens(tokens, sourceHash);
};

const runCli = () => {
  const command = process.argv[2];
  const expected = buildExpectedOutput();
  if (command === "--print") {
    process.stdout.write(expected);
    return;
  }
  if (command === "--write") {
    fs.mkdirSync(path.dirname(TOKEN_OUTPUT_PATH), { recursive: true });
    fs.writeFileSync(TOKEN_OUTPUT_PATH, expected, "utf8");
    console.log(`WROTE ${path.relative(process.cwd(), TOKEN_OUTPUT_PATH)}`);
    return;
  }
  if (command === "--check") {
    const actual = fs.readFileSync(TOKEN_OUTPUT_PATH, "utf8");
    if (actual !== expected) {
      throw new Error("Generated WXSS is out of sync with locked TOKENS.json.");
    }
    console.log("PASS design-tokens.wxss matches locked TOKENS.json");
    return;
  }
  throw new Error("Use --check, --print, or --write.");
};

if (require.main === module) {
  try {
    runCli();
  } catch (error) {
    console.error(`FAIL ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = {
  TOKEN_OUTPUT_PATH,
  TOKEN_SOURCE_PATH,
  assertLockedTokens,
  buildExpectedOutput,
  durationFromStrategy,
  readTokenSource,
  renderDesignTokens
};
