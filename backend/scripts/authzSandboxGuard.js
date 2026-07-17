const crypto = require("crypto")
const fs = require("fs")
const path = require("path")
const dotenv = require("dotenv")

const BACKEND_ROOT = path.resolve(__dirname, "..")
const ENV_PATH = path.join(BACKEND_ROOT, ".env.authz.local")
const DATABASE_NAME = "dance-school-authz-sandbox"
const BACKEND_HOST = "127.0.0.1"
const BACKEND_PORT = "5102"
const MONGO_HOST = "127.0.0.1"
const MONGO_PORT = "27027"

const fail = (message) => {
    throw new Error(`AUTHZ sandbox refused to start: ${message}`)
}

const parseMongoUrl = (value) => {
    try {
        return new URL(value)
    } catch (_error) {
        fail("MONGO_URL is invalid")
    }
}

const assertAuthzSandboxEnvironment = (env = process.env) => {
    if (env.AUTHZ_SANDBOX !== "true") fail("AUTHZ_SANDBOX must be true")
    if (env.NODE_ENV !== "authz-sandbox") fail("NODE_ENV must be authz-sandbox")
    if (env.HOST !== BACKEND_HOST) fail(`HOST must be ${BACKEND_HOST}`)
    if (String(env.PORT || "") !== BACKEND_PORT) fail(`PORT must be ${BACKEND_PORT}`)
    if (env.PUBLIC_REGISTER_DISABLED !== "true") fail("public registration must be disabled")
    if (env.GUEST_LOGIN_DISABLED !== "true") fail("guest login must be disabled")
    if (env.TRANSITION_PUBLIC_API_GATE !== "true") fail("transition public API gate must be true")

    const jwtSecret = String(env.JWT_SECRET || "")
    if (jwtSecret.length < 32) fail("JWT secret is missing or too short")
    if (/(example|placeholder|change[-_ ]?me|your[-_ ]?secret)/i.test(jwtSecret)) {
        fail("JWT secret is still an example value")
    }

    const mongoUrl = parseMongoUrl(env.MONGO_URL)
    if (mongoUrl.protocol !== "mongodb:") fail("only mongodb:// local URLs are allowed")
    if (mongoUrl.hostname !== MONGO_HOST) fail(`MongoDB host must be ${MONGO_HOST}`)
    if ((mongoUrl.port || "27017") !== MONGO_PORT) fail(`MongoDB port must be ${MONGO_PORT}`)
    if (mongoUrl.username || mongoUrl.password) fail("MongoDB credentials are not allowed in this local sandbox")
    if (mongoUrl.pathname !== `/${DATABASE_NAME}`) fail(`MongoDB database must be ${DATABASE_NAME}`)

    return {
        backendHost: BACKEND_HOST,
        backendPort: Number(BACKEND_PORT),
        databaseName: DATABASE_NAME,
        mongoHost: MONGO_HOST,
        mongoPort: Number(MONGO_PORT),
    }
}

const loadAuthzSandboxEnv = () => {
    if (!fs.existsSync(ENV_PATH)) fail("backend/.env.authz.local does not exist")
    dotenv.config({ path: ENV_PATH })
    return assertAuthzSandboxEnvironment(process.env)
}

const initializeLocalEnv = () => {
    if (fs.existsSync(ENV_PATH)) fail("backend/.env.authz.local already exists; refusing to overwrite it")

    const values = [
        "NODE_ENV=authz-sandbox",
        `HOST=${BACKEND_HOST}`,
        `PORT=${BACKEND_PORT}`,
        `MONGO_URL=mongodb://${MONGO_HOST}:${MONGO_PORT}/${DATABASE_NAME}`,
        `JWT_SECRET=${crypto.randomBytes(48).toString("hex")}`,
        `AUTHZ_SANDBOX_TEST_PASSWORD=${crypto.randomBytes(24).toString("base64url")}`,
        "AUTHZ_SANDBOX=true",
        "PUBLIC_REGISTER_DISABLED=true",
        "GUEST_LOGIN_DISABLED=true",
        "TRANSITION_PUBLIC_API_GATE=true",
        "CORS_ORIGIN=http://127.0.0.1:3102",
        "",
    ]

    fs.writeFileSync(ENV_PATH, values.join("\n"), { encoding: "utf8", mode: 0o600, flag: "wx" })
    console.log("Created gitignored backend/.env.authz.local with local-only random credentials")
}

const main = () => {
    const command = process.argv[2]
    if (command === "--init-env") {
        initializeLocalEnv()
        return
    }

    loadAuthzSandboxEnv()
    if (command === "--check") {
        console.log("AUTHZ sandbox guard: PASS")
        return
    }
    if (command !== "start") fail("expected --init-env, --check, or start")

    process.env.DOTENV_CONFIG_PATH = ".env.authz.local"
    require("../index.js")
}

module.exports = {
    DATABASE_NAME,
    ENV_PATH,
    assertAuthzSandboxEnvironment,
    loadAuthzSandboxEnv,
}

if (require.main === module) {
    try {
        main()
    } catch (error) {
        console.error(error.message)
        process.exit(1)
    }
}
