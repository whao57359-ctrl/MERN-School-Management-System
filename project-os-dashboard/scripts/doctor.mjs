import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

const cargoPath = `${process.env.HOME}/.cargo/bin`;
const checkEnv = {
  ...process.env,
  PATH: `${cargoPath}:${process.env.PATH || ""}`,
};

function check(command, args = ["--version"]) {
  const result = spawnSync(command, args, { encoding: "utf8", env: checkEnv });
  return {
    command,
    ok: result.status === 0,
    output: (result.stdout || result.stderr || "").trim(),
  };
}

const checks = [
  check("node"),
  check("npm"),
  check("python3", ["--version"]),
  check("git", ["--version"]),
  check("rustc"),
  check("cargo"),
];

for (const item of checks) {
  const status = item.ok ? "OK" : "MISSING";
  console.log(`${status} ${item.command}${item.output ? ` - ${item.output}` : ""}`);
}

console.log(`OK latest.json exists: ${existsSync("/Users/wanghao/Documents/knowledge/10-projects/git-snapshots/latest.json")}`);

const rustReady =
  checks.find(item => item.command === "rustc")?.ok &&
  checks.find(item => item.command === "cargo")?.ok;

if (!rustReady) {
  console.log("");
  console.log("Tauri desktop runtime is not ready because Rust/Cargo is missing.");
  console.log("Manual install path: install Rust with rustup, then run `npm install` and `npm run dev`.");
  process.exitCode = 1;
}
