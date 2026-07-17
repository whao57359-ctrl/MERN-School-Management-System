const fs = require("fs")
const net = require("net")
const path = require("path")
const { spawnSync } = require("child_process")
const dotenv = require("dotenv")

const backendRoot = path.resolve(__dirname, "..")
const envPath = path.join(backendRoot, ".env.authz.local")
const guardPath = path.join(__dirname, "authzSandboxGuard.js")
const dataPath = path.join(__dirname, "authzSandboxData.js")
const migrationPath = path.join(__dirname, "migrateClassSessionLessonIdentity.js")
const resetPhrase = "RESET_AUTHZ_SYNTHETIC_SANDBOX"

if (!fs.existsSync(envPath)) throw new Error("backend/.env.authz.local is required")
const baseEnv = {
    ...process.env,
    ...dotenv.parse(fs.readFileSync(envPath)),
    TRANSITION_PUBLIC_API_GATE: "true",
}

const expectRefusal = (name, script, args, overrides = {}, expectedMessage = "") => {
    const result = spawnSync(process.execPath, [script, ...args], {
        env: { ...baseEnv, ...overrides },
        encoding: "utf8",
        timeout: 5000,
    })
    if (result.status === 0) throw new Error(`${name} was not refused`)
    const output = `${result.stdout || ""}\n${result.stderr || ""}`
    if (expectedMessage && !output.includes(expectedMessage)) {
        throw new Error(`${name} did not fail through the expected sandbox guard`)
    }
    console.log(`PASS refusal: ${name}`)
}

const assertPortClosed = () => new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: "127.0.0.1", port: 5102 })
    socket.setTimeout(500)
    socket.once("connect", () => {
        socket.destroy()
        reject(new Error("127.0.0.1:5102 unexpectedly accepted a connection"))
    })
    socket.once("error", () => resolve())
    socket.once("timeout", () => {
        socket.destroy()
        resolve()
    })
})

const main = async () => {
    const guardCases = [
        ["wrong database name", { MONGO_URL: "mongodb://127.0.0.1:27027/not-the-sandbox" }],
        ["HOST 0.0.0.0", { HOST: "0.0.0.0" }],
        ["backend port 5002", { PORT: "5002" }],
        ["remote MongoDB address", { MONGO_URL: "mongodb://remote.example.invalid:27027/dance-school-authz-sandbox" }],
        ["missing JWT secret", { JWT_SECRET: "" }],
        ["example JWT secret", { JWT_SECRET: "example-placeholder-secret-that-must-not-run" }],
        ["AUTHZ_SANDBOX not true", { AUTHZ_SANDBOX: "false" }],
        ["public registration not disabled", { PUBLIC_REGISTER_DISABLED: "false" }],
        ["guest login not disabled", { GUEST_LOGIN_DISABLED: "false" }],
        ["transition public API gate missing", { TRANSITION_PUBLIC_API_GATE: "" }],
        ["transition public API gate not true", { TRANSITION_PUBLIC_API_GATE: "false" }],
    ]
    for (const [name, overrides] of guardCases) {
        expectRefusal(name, guardPath, ["--check"], overrides)
    }
    expectRefusal("reset without confirmation phrase", dataPath, ["reset"])
    expectRefusal(
        "reset against wrong database",
        dataPath,
        ["reset", resetPhrase],
        { MONGO_URL: "mongodb://127.0.0.1:27027/not-the-sandbox" },
    )
    expectRefusal(
        "migration against wrong database",
        migrationPath,
        [],
        { MONGO_URL: "mongodb://127.0.0.1:27027/not-the-sandbox" },
        "MongoDB database must be dance-school-authz-sandbox",
    )
    expectRefusal(
        "migration with unsafe backend host",
        migrationPath,
        [],
        { HOST: "0.0.0.0" },
        "HOST must be 127.0.0.1",
    )
    expectRefusal(
        "migration apply without backup verification",
        migrationPath,
        ["--apply"],
        {},
        "--apply also requires --backup-verified",
    )
    await assertPortClosed()
    console.log("PASS: all refused scenarios left 127.0.0.1:5102 closed")
}

main().catch((error) => {
    console.error(`AUTHZ sandbox smoke failed: ${error.message}`)
    process.exit(1)
})
