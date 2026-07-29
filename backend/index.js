const express = require("express")
const cors = require("cors")
const mongoose = require("mongoose")
const dotenv = require("dotenv")
const path = require("path")

const dotenvConfigPath = process.env.DOTENV_CONFIG_PATH
dotenv.config(
    dotenvConfigPath
        ? { path: path.resolve(__dirname, dotenvConfigPath) }
        : undefined
);
const { assertAuthzSandboxEnvironment } = require("./scripts/authzSandboxGuard.js")

const authzSandboxRequested = (
    process.env.NODE_ENV === "authz-sandbox"
    || Object.prototype.hasOwnProperty.call(process.env, "AUTHZ_SANDBOX")
)

if (authzSandboxRequested) {
    assertAuthzSandboxEnvironment(process.env)
}
// const bodyParser = require("body-parser")
const app = express()
const Routes = require("./routes/route.js")
const {
    assertTransitionPolicyCoversRoutes,
} = require("./security/transitionPublicApiPolicy.js")
const {
    createTransitionPublicApiGate,
} = require("./middleware/transitionPublicApiGate.js")

const PORT = process.env.PORT || 5001
const HOST = process.env.HOST
const NODE_ENV = process.env.NODE_ENV || "development"
const PRODUCTION_LIKE_ENVS = ["staging", "production"]
const DEFAULT_LOCAL_CORS_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000"
]

const parseCorsOrigins = (value) => (
    typeof value === "string"
        ? value.split(",").map((origin) => origin.trim()).filter(Boolean)
        : []
)

const configuredCorsOrigins = parseCorsOrigins(process.env.CORS_ORIGIN)
const allowedCorsOrigins = configuredCorsOrigins.length > 0
    ? configuredCorsOrigins
    : DEFAULT_LOCAL_CORS_ORIGINS

if (PRODUCTION_LIKE_ENVS.includes(NODE_ENV) && configuredCorsOrigins.length === 0) {
    throw new Error("CORS_ORIGIN is required when NODE_ENV is staging or production")
}

const corsOptions = {
    origin: (origin, callback) => {
        if (!origin || allowedCorsOrigins.includes(origin)) {
            callback(null, true)
            return
        }
        callback(new Error(`CORS origin not allowed: ${origin}`))
    },
    credentials: true
}

// app.use(bodyParser.json({ limit: '10mb', extended: true }))
// app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }))

app.use(express.json({ limit: '10mb' }))
app.use(cors(corsOptions))

const getMountedRouteDefinitions = (router) => router.stack.flatMap((layer) => {
    if (!layer.route) return []
    return Object.keys(layer.route.methods).map((method) => ({
        method: method.toUpperCase(),
        path: layer.route.path,
    }))
})

assertTransitionPolicyCoversRoutes([
    ...getMountedRouteDefinitions(Routes),
    { method: 'GET', path: '/health' },
])
app.use(createTransitionPublicApiGate())

mongoose
    .connect(process.env.MONGO_URL, {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
    .then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.error("MongoDB connection failed", err?.name || "Error"))

app.get('/health', (req, res) => {
    const databaseReady = mongoose.connection.readyState === 1
    const readyStateLabels = ["disconnected", "connected", "connecting", "disconnecting"]
    const databaseState = readyStateLabels[mongoose.connection.readyState] || "unknown"
    res.status(databaseReady ? 200 : 503).json({
        status: databaseReady ? 'ok' : 'unavailable',
        environment: NODE_ENV,
        database: {
            ready: databaseReady,
            state: databaseState,
        },
        releaseCommit: process.env.RELEASE_COMMIT || "",
    })
})

app.use('/', Routes);

const onListening = () => {
    console.log(`Server started at ${HOST || "default host"}:${PORT}`)
}

if (HOST) {
    app.listen(PORT, HOST, onListening)
} else {
    app.listen(PORT, onListening)
}
