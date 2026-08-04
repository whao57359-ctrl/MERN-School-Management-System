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
const Account = require("./models/accountSchema.js")
const AccountVerification = require("./models/accountVerificationSchema.js")
const Admin = require("./models/adminSchema.js")
const Teacher = require("./models/teacherSchema.js")
const WorkspaceMembership = require("./models/workspaceMembershipSchema.js")
const WorkspaceLegacySchoolMapping = require("./models/workspaceLegacySchoolMappingSchema.js")
const FirstUseInvitation = require("./models/firstUseInvitationSchema.js")
const FirstUseOnboarding = require("./models/firstUseOnboardingSchema.js")
const {
    assertTransitionPolicyCoversRoutes,
} = require("./security/transitionPublicApiPolicy.js")
const {
    createTransitionPublicApiGate,
} = require("./middleware/transitionPublicApiGate.js")
const {
    assertProductionRuntimeEnvironment,
    checkProductionDatabaseHealth,
    initializeProductionDatabaseContracts,
    startProductionServerWithDatabaseContracts,
    waitForServerListening,
} = require("./security/productionRuntimePolicy.js")

const PORT = process.env.PORT || 5001
const HOST = process.env.HOST
const NODE_ENV = process.env.NODE_ENV || "development"
const productionRuntime = assertProductionRuntimeEnvironment(process.env)
const productionDatabaseModels = [
    Account,
    AccountVerification,
    Admin,
    Teacher,
    WorkspaceMembership,
    WorkspaceLegacySchoolMapping,
    FirstUseInvitation,
    FirstUseOnboarding,
]
let productionDatabaseContractsReady = !productionRuntime.active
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
const allowedCorsOrigins = productionRuntime.active
    ? productionRuntime.corsOrigins
    : configuredCorsOrigins.length > 0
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

app.get('/health', async (req, res) => {
    const databaseReady = await checkProductionDatabaseHealth({
        productionActive: productionRuntime.active,
        getReadyState: () => mongoose.connection.readyState,
        contractsReady: productionDatabaseContractsReady,
        ping: (options) => {
            const admin = mongoose.connection.db?.admin?.()
            if (!admin || typeof admin.ping !== 'function') {
                return Promise.reject(new Error('database ping is unavailable'))
            }
            return admin.ping(options)
        },
    })
    const readyStateLabels = ["disconnected", "connected", "connecting", "disconnecting"]
    const databaseState = readyStateLabels[mongoose.connection.readyState] || "unknown"
    res.status(databaseReady ? 200 : 503).json({
        status: databaseReady ? 'ok' : 'unavailable',
        environment: NODE_ENV,
        database: {
            ready: databaseReady,
            state: databaseState,
        },
        releaseCommit: productionRuntime.active
            ? productionRuntime.releaseCommit
            : process.env.RELEASE_COMMIT || "",
    })
})

app.use('/', Routes);

const onListening = () => {
    console.log(`Server started at ${HOST || "default host"}:${PORT}`)
}

const listen = async () => {
    const server = HOST
        ? app.listen(PORT, HOST)
        : app.listen(PORT)
    await waitForServerListening(server)
    onListening()
    return server
}

const connect = () => mongoose.connect(process.env.MONGO_URL, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})

if (productionRuntime.active) {
    startProductionServerWithDatabaseContracts({
        connect,
        initializeContracts: async () => {
            const readiness = await initializeProductionDatabaseContracts({
                runtimeConfig: productionRuntime,
                models: productionDatabaseModels,
            })
            productionDatabaseContractsReady = readiness.ready
        },
        listen,
        close: async () => {
            if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
        },
    }).then(({ ready }) => {
        if (ready) {
            console.log("Production database identity contracts ready")
            return
        }
        productionDatabaseContractsReady = false
        process.exitCode = 1
    })
} else {
    connect()
        .then(() => console.log("Connected to MongoDB"))
        .catch((err) => console.error("MongoDB connection failed", err?.name || "Error"))
    listen()
}
