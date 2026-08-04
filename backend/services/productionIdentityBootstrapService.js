const bcrypt = require("bcrypt");
const crypto = require("crypto");
const mongoose = require("mongoose");
const Account = require("../models/accountSchema.js");
const AccountVerification = require("../models/accountVerificationSchema.js");
const Admin = require("../models/adminSchema.js");
const Teacher = require("../models/teacherSchema.js");
const FirstUseInvitation = require("../models/firstUseInvitationSchema.js");

const PREAPPROVED_SUBJECTS_ENV = "PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES";
const FIRST_OWNER_SUBJECT_ENV = "PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH";
const SUBJECT_HASH_PATTERN = /^[a-f0-9]{64}$/;
const MAX_PREAPPROVED_SUBJECTS = 64;
const OWNER_SETUP_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_OWNER_SETUP_GENERATIONS = 32;

class ProductionIdentityBootstrapError extends Error {
    constructor(code, message, statusCode = 403) {
        super(message);
        this.name = "ProductionIdentityBootstrapError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

const fail = (code, message, statusCode = 403) => {
    throw new ProductionIdentityBootstrapError(code, message, statusCode);
};

const idOf = (value) => String(value?._id || value?.id || value || "");
const plain = (document) => document?.toObject ? document.toObject() : document;
const normalizeHash = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";

const configurationError = () => fail(
    "PRODUCTION_IDENTITY_BOOTSTRAP_CONFIGURATION_INVALID",
    "正式环境微信预批准配置无效，已安全拒绝登录。",
    503
);

const parsePreapprovedSubjectHashes = (value) => {
    const entries = typeof value === "string"
        ? value.split(",").map(normalizeHash).filter(Boolean)
        : [];
    const unique = new Set(entries);
    if (entries.length === 0
        || entries.length > MAX_PREAPPROVED_SUBJECTS
        || unique.size !== entries.length
        || entries.some((entry) => !SUBJECT_HASH_PATTERN.test(entry))) {
        configurationError();
    }
    return Object.freeze([...entries]);
};

const getProductionIdentityBootstrapConfig = (env = process.env) => {
    if (env.NODE_ENV !== "production") return Object.freeze({ active: false });
    if (env.PRODUCTION_WECHAT_PREAPPROVED_ONLY !== "true"
        || env.PRODUCTION_MONGO_TRANSACTION_CAPABLE !== "true") {
        configurationError();
    }
    const preapprovedSubjectHashes = parsePreapprovedSubjectHashes(env[PREAPPROVED_SUBJECTS_ENV]);
    const firstOwnerSubjectHash = normalizeHash(env[FIRST_OWNER_SUBJECT_ENV]);
    if (!SUBJECT_HASH_PATTERN.test(firstOwnerSubjectHash)
        || !preapprovedSubjectHashes.includes(firstOwnerSubjectHash)) {
        configurationError();
    }
    return Object.freeze({
        active: true,
        firstOwnerSubjectHash,
        preapprovedSubjectHashes,
    });
};

const deriveOpaqueResourceTag = (providerSubjectHash, length = 24) => crypto
    .createHash("sha256")
    .update(`ORPHEUS_PRODUCTION_IDENTITY_RESOURCE_V1\0${providerSubjectHash}`)
    .digest("hex")
    .slice(0, length);

const buildProductionOwnerSetupReference = (providerSubjectHash, generation = 0) => {
    const normalized = normalizeHash(providerSubjectHash);
    if (!SUBJECT_HASH_PATTERN.test(normalized)
        || !Number.isSafeInteger(generation)
        || generation < 0
        || generation >= MAX_OWNER_SETUP_GENERATIONS) {
        configurationError();
    }
    if (generation === 0) {
        return `ONB_IND_${deriveOpaqueResourceTag(normalized, 48).toUpperCase()}`;
    }
    const generationTag = crypto
        .createHash("sha256")
        .update(`ORPHEUS_PRODUCTION_OWNER_SETUP_V1\0${normalized}\0${generation}`)
        .digest("hex")
        .slice(0, 44)
        .toUpperCase();
    return `ONB_IND_${generationTag}_${generation.toString(36).toUpperCase().padStart(2, "0")}`;
};

const buildSchoolIdentity = (ownerSubjectHash) => {
    const tag = deriveOpaqueResourceTag(ownerSubjectHash);
    return Object.freeze({
        email: `production-school-${tag}@orpheus.invalid`,
        name: "ORPHEUS Class Owner",
        schoolName: "ORPHEUS Class",
    });
};

const buildTeacherIdentity = (providerSubjectHash) => {
    const tag = deriveOpaqueResourceTag(providerSubjectHash);
    return Object.freeze({
        email: `production-teacher-${tag}@orpheus.invalid`,
        name: "ORPHEUS Class 老师",
    });
};

const assertIdentityIsPreapproved = (identity, config) => {
    const providerSubjectHash = normalizeHash(identity?.providerSubjectHash);
    if (identity?.identityProvider !== "WECHAT"
        || identity?.synthetic !== false
        || !SUBJECT_HASH_PATTERN.test(providerSubjectHash)) {
        fail(
            "PRODUCTION_IDENTITY_INVALID",
            "正式环境微信身份无效，已安全拒绝登录。",
            403
        );
    }
    if (!config.preapprovedSubjectHashes.includes(providerSubjectHash)) {
        fail(
            "PRODUCTION_IDENTITY_NOT_PREAPPROVED",
            "当前微信身份未获得正式环境邀请或预批准。",
            403
        );
    }
    return Object.freeze({
        kind: providerSubjectHash === config.firstOwnerSubjectHash ? "OWNER" : "TEACHER",
        providerSubjectHash,
    });
};

const assertAccount = (account, identity) => {
    if (!account
        || account.identityProvider !== "WECHAT"
        || normalizeHash(account.providerSubjectHash) !== identity.providerSubjectHash
        || account.status !== "ACTIVE") {
        fail(
            "PRODUCTION_IDENTITY_ACCOUNT_CONFLICT",
            "正式环境微信账号状态冲突，已安全拒绝登录。",
            409
        );
    }
    return account;
};

const ensureAccount = async (repository, identity) => {
    let account = await repository.getAccountByIdentity("WECHAT", identity.providerSubjectHash);
    if (!account) {
        account = await repository.createAccount({
            identityProvider: "WECHAT",
            providerSubjectHash: identity.providerSubjectHash,
            status: "ACTIVE",
        });
    }
    return assertAccount(account, identity);
};

const ensureApprovedVerification = async (repository, account, now) => {
    let verification = await repository.getVerification(idOf(account));
    if (!verification) {
        verification = await repository.createVerification({
            account: account._id || account.id,
            status: "APPROVED",
            verifiedAt: now,
        });
    } else if (verification.status === "PENDING") {
        verification = await repository.approveVerification({
            verificationId: verification._id || verification.id,
            accountId: account._id || account.id,
            verifiedAt: now,
        });
    }
    if (!verification
        || idOf(verification.account) !== idOf(account)
        || verification.status !== "APPROVED") {
        fail(
            "PRODUCTION_IDENTITY_VERIFICATION_CONFLICT",
            "正式环境账号核验状态冲突，已安全拒绝登录。",
            409
        );
    }
    return verification;
};

const ensureSchool = async (repository, ownerSubjectHash, disabledPassword) => {
    const expected = buildSchoolIdentity(ownerSubjectHash);
    let school = await repository.getSchoolByEmail(expected.email);
    if (!school) {
        school = await repository.createSchool({
            name: expected.name,
            email: expected.email,
            password: disabledPassword,
            role: "Admin",
            schoolName: expected.schoolName,
        });
    }
    if (!school || school.email !== expected.email || school.schoolName !== expected.schoolName) {
        fail(
            "PRODUCTION_IDENTITY_SCHOOL_CONFLICT",
            "正式环境校区启动状态冲突，已安全拒绝登录。",
            409
        );
    }
    return school;
};

const ensureTeacher = async (repository, providerSubjectHash, school, disabledPassword) => {
    const expected = buildTeacherIdentity(providerSubjectHash);
    let teacher = await repository.getTeacherByEmail(expected.email);
    if (!teacher) {
        teacher = await repository.createTeacher({
            name: expected.name,
            email: expected.email,
            password: disabledPassword,
            role: "Teacher",
            school: school._id || school.id,
        });
    }
    if (!teacher
        || teacher.email !== expected.email
        || teacher.role !== "Teacher"
        || idOf(teacher.school) !== idOf(school)) {
        fail(
            "PRODUCTION_IDENTITY_TEACHER_CONFLICT",
            "正式环境老师映射状态冲突，已安全拒绝登录。",
            409
        );
    }
    return teacher;
};

const attachTeacher = async (repository, account, teacher) => {
    let current = account;
    if (!idOf(current.legacyTeacher)) {
        current = await repository.attachTeacher({
            accountId: account._id || account.id,
            teacherId: teacher._id || teacher.id,
        });
    }
    if (!current || idOf(current.legacyTeacher) !== idOf(teacher)) {
        fail(
            "PRODUCTION_IDENTITY_TEACHER_CONFLICT",
            "正式环境老师映射状态冲突，已安全拒绝登录。",
            409
        );
    }
    return current;
};

const resolveOwnerSchool = async (repository, config) => {
    const owner = await repository.getAccountByIdentity("WECHAT", config.firstOwnerSubjectHash);
    if (!owner || owner.status !== "ACTIVE" || !idOf(owner.legacyTeacher)) {
        fail(
            "PRODUCTION_IDENTITY_OWNER_NOT_READY",
            "正式环境首个 Owner 尚未完成服务端受控启动。",
            503
        );
    }
    const ownerVerification = await repository.getVerification(idOf(owner));
    const ownerTeacher = await repository.getTeacher(idOf(owner.legacyTeacher));
    const school = ownerTeacher ? await repository.getSchoolById(idOf(ownerTeacher.school)) : null;
    const expectedSchool = buildSchoolIdentity(config.firstOwnerSubjectHash);
    if (!ownerVerification
        || ownerVerification.status !== "APPROVED"
        || !ownerTeacher
        || ownerTeacher.role !== "Teacher"
        || !school
        || school.email !== expectedSchool.email
        || school.schoolName !== expectedSchool.schoolName) {
        fail(
            "PRODUCTION_IDENTITY_OWNER_NOT_READY",
            "正式环境首个 Owner 尚未完成服务端受控启动。",
            503
        );
    }
    return school;
};

const ensureOwnerSetup = async (repository, providerSubjectHash, account, now) => {
    const listSetups = () => repository.listOwnerSetupsForAccount(idOf(account));
    const isStructurallyValid = (setup) => (
        idOf(setup.targetAccount) === idOf(account)
        && /^ONB_IND_[A-Z0-9_-]{16,96}$/.test(setup.inviteReference || "")
        && setup.kind === "INDEPENDENT_TEACHER_OWNER_SETUP"
        && setup.role === "OWNER"
        && setup.issuedBy === "SERVER_CONTROLLED"
        && ["ISSUED", "CONSUMED", "EXPIRED"].includes(setup.status)
        && (setup.status !== "ISSUED"
            || Number.isFinite(new Date(setup.expiresAt).getTime()))
    );
    let existingSetups = await listSetups();
    if (!Array.isArray(existingSetups)
        || existingSetups.length > MAX_OWNER_SETUP_GENERATIONS
        || existingSetups.some((setup) => !isStructurallyValid(setup))) {
        fail(
            "PRODUCTION_OWNER_SETUP_CONFLICT",
            "正式环境 Owner 启动资格冲突、失效或已被替换。",
            409
        );
    }
    const expiredIssued = existingSetups.filter((setup) => (
        setup.status === "ISSUED"
        && new Date(setup.expiresAt).getTime() <= now.getTime()
    ));
    if (expiredIssued.length > 0) {
        const expiredCount = await repository.expireOwnerSetups({
            accountId: account._id || account.id,
            now,
        });
        if (expiredCount !== expiredIssued.length) {
            fail(
                "PRODUCTION_OWNER_SETUP_CONFLICT",
                "正式环境 Owner 启动资格冲突、失效或已被替换。",
                409
            );
        }
        existingSetups = await listSetups();
        if (!Array.isArray(existingSetups)
            || existingSetups.some((setup) => !isStructurallyValid(setup))) {
            fail(
                "PRODUCTION_OWNER_SETUP_CONFLICT",
                "正式环境 Owner 启动资格冲突、失效或已被替换。",
                409
            );
        }
    }
    const consumed = existingSetups.filter((setup) => setup.status === "CONSUMED");
    if (consumed.length > 1
        || (consumed.length === 1
            && existingSetups.some((setup) => setup.status === "ISSUED"))) {
        fail(
            "PRODUCTION_OWNER_SETUP_CONFLICT",
            "正式环境 Owner 启动资格冲突、失效或已被替换。",
            409
        );
    }
    if (consumed.length === 1) return consumed[0];
    const active = existingSetups.filter((setup) => (
        setup.status === "ISSUED"
        && setup.expiresAt
        && new Date(setup.expiresAt).getTime() > now.getTime()
    ));
    if (active.length > 1) {
        fail(
            "PRODUCTION_OWNER_SETUP_CONFLICT",
            "正式环境 Owner 启动资格冲突、失效或已被替换。",
            409
        );
    }
    let setup = active[0] || null;
    if (!setup) {
        if (existingSetups.length >= MAX_OWNER_SETUP_GENERATIONS) {
            fail(
                "PRODUCTION_OWNER_SETUP_CONFLICT",
                "正式环境 Owner 启动资格冲突、失效或已被替换。",
                409
            );
        }
        const inviteReference = buildProductionOwnerSetupReference(
            providerSubjectHash,
            existingSetups.length
        );
        setup = await repository.createOrGetOwnerSetup({
            targetAccount: account._id || account.id,
            inviteReference,
            kind: "INDEPENDENT_TEACHER_OWNER_SETUP",
            role: "OWNER",
            status: "ISSUED",
            issuedBy: "SERVER_CONTROLLED",
            expiresAt: new Date(now.getTime() + OWNER_SETUP_TTL_MS),
        });
    }
    const validStatus = setup?.status === "ISSUED"
        && setup.expiresAt
        && new Date(setup.expiresAt).getTime() > now.getTime();
    if (!setup
        || idOf(setup.targetAccount) !== idOf(account)
        || !/^ONB_IND_[A-Z0-9_-]{16,96}$/.test(setup.inviteReference || "")
        || setup.kind !== "INDEPENDENT_TEACHER_OWNER_SETUP"
        || setup.role !== "OWNER"
        || setup.issuedBy !== "SERVER_CONTROLLED"
        || !validStatus) {
        fail(
            "PRODUCTION_OWNER_SETUP_CONFLICT",
            "正式环境 Owner 启动资格冲突、失效或已被替换。",
            409
        );
    }
    return setup;
};

const ensureProductionIdentityBootstrapWithRepository = async (repository, {
    identity,
    env = process.env,
    now = new Date(),
    createDisabledPassword,
} = {}) => {
    const config = getProductionIdentityBootstrapConfig(env);
    if (!config.active) {
        fail(
            "PRODUCTION_IDENTITY_BOOTSTRAP_REQUIRED",
            "正式环境微信身份启动合同未启用。",
            503
        );
    }
    const eligibility = assertIdentityIsPreapproved(identity, config);
    if (!repository || typeof repository.transaction !== "function") {
        fail(
            "PRODUCTION_IDENTITY_TRANSACTION_REQUIRED",
            "正式环境微信身份启动必须使用数据库事务。",
            503
        );
    }
    const makeDisabledPassword = typeof createDisabledPassword === "function"
        ? createDisabledPassword
        : async () => bcrypt.hash(crypto.randomBytes(48).toString("base64url"), 12);
    let disabledPassword;
    try {
        disabledPassword = await makeDisabledPassword();
    } catch (_error) {
        fail(
            "PRODUCTION_IDENTITY_DISABLED_CREDENTIAL_INVALID",
            "正式环境内部禁用凭据生成失败。",
            503
        );
    }
    if (typeof disabledPassword !== "string" || disabledPassword.length < 20) {
        fail(
            "PRODUCTION_IDENTITY_DISABLED_CREDENTIAL_INVALID",
            "正式环境内部禁用凭据生成失败。",
            503
        );
    }

    try {
        return await repository.transaction(async (transactionRepository) => {
            const transaction = transactionRepository || repository;
            let account = await ensureAccount(transaction, eligibility);
            const verification = await ensureApprovedVerification(transaction, account, now);
            const school = eligibility.kind === "OWNER"
                ? await ensureSchool(transaction, config.firstOwnerSubjectHash, disabledPassword)
                : await resolveOwnerSchool(transaction, config);
            const teacher = await ensureTeacher(
                transaction,
                eligibility.providerSubjectHash,
                school,
                disabledPassword
            );
            account = await attachTeacher(transaction, account, teacher);
            const ownerSetup = eligibility.kind === "OWNER"
                ? await ensureOwnerSetup(transaction, eligibility.providerSubjectHash, account, now)
                : null;
            return Object.freeze({
                account,
                verification,
                eligibility: Object.freeze({ kind: eligibility.kind }),
                ownerSetupReference: ownerSetup?.inviteReference || "",
            });
        });
    } catch (error) {
        if (error instanceof ProductionIdentityBootstrapError) throw error;
        if (error?.code === 11000) {
            fail(
                "PRODUCTION_IDENTITY_BOOTSTRAP_CONFLICT",
                "正式环境微信身份启动发生唯一性冲突，未进行部分写入。",
                409
            );
        }
        fail(
            "PRODUCTION_IDENTITY_BOOTSTRAP_FAILED",
            "正式环境微信身份启动失败，未进行部分写入。",
            503
        );
    }
};

const lean = (query, session) => (session ? query.session(session) : query).lean();
const createDocument = async (Model, document, session) => plain((await Model.create(
    [document],
    session ? { session } : undefined
))[0]);

const createMongooseProductionIdentityBootstrapRepository = (session = null) => ({
    transaction: async (work) => {
        if (session) return work(createMongooseProductionIdentityBootstrapRepository(session));
        const transactionSession = await mongoose.startSession();
        try {
            let result;
            await transactionSession.withTransaction(async () => {
                result = await work(createMongooseProductionIdentityBootstrapRepository(transactionSession));
            });
            return result;
        } finally {
            await transactionSession.endSession();
        }
    },
    getAccountByIdentity: (identityProvider, providerSubjectHash) => lean(Account.findOne({
        identityProvider,
        providerSubjectHash,
    }), session),
    createAccount: (document) => createDocument(Account, document, session),
    getVerification: (accountId) => lean(AccountVerification.findOne({ account: accountId }), session),
    createVerification: (document) => createDocument(AccountVerification, document, session),
    approveVerification: ({ verificationId, accountId, verifiedAt }) => lean(AccountVerification.findOneAndUpdate(
        {
            _id: verificationId,
            account: accountId,
            status: { $in: ["PENDING", "APPROVED"] },
        },
        { $set: { status: "APPROVED", verifiedAt } },
        { new: true, runValidators: true, session }
    ), session),
    getSchoolByEmail: (email) => lean(Admin.findOne({ email }), session),
    getSchoolById: (schoolId) => lean(Admin.findById(schoolId), session),
    createSchool: (document) => createDocument(Admin, document, session),
    getTeacher: (teacherId) => lean(Teacher.findById(teacherId), session),
    getTeacherByEmail: (email) => lean(Teacher.findOne({ email }), session),
    createTeacher: (document) => createDocument(Teacher, document, session),
    attachTeacher: ({ accountId, teacherId }) => lean(Account.findOneAndUpdate(
        {
            _id: accountId,
            status: "ACTIVE",
            $or: [
                { legacyTeacher: null },
                { legacyTeacher: { $exists: false } },
                { legacyTeacher: teacherId },
            ],
        },
        { $set: { legacyTeacher: teacherId } },
        { new: true, runValidators: true, session }
    ), session),
    listOwnerSetupsForAccount: (accountId) => lean(FirstUseInvitation.find({
        targetAccount: accountId,
        kind: "INDEPENDENT_TEACHER_OWNER_SETUP",
    }).sort({ createdAt: 1 }).limit(MAX_OWNER_SETUP_GENERATIONS + 1), session),
    expireOwnerSetups: async ({ accountId, now }) => {
        const result = await FirstUseInvitation.updateMany(
            {
                targetAccount: accountId,
                kind: "INDEPENDENT_TEACHER_OWNER_SETUP",
                role: "OWNER",
                issuedBy: "SERVER_CONTROLLED",
                status: "ISSUED",
                expiresAt: { $lte: now },
            },
            {
                $set: {
                    status: "EXPIRED",
                    consumedAt: now,
                    terminalizedAt: now,
                },
                $inc: { lifecycleVersion: 1 },
            },
            { session, runValidators: true }
        );
        return result.modifiedCount;
    },
    createOrGetOwnerSetup: (document) => lean(FirstUseInvitation.findOneAndUpdate(
        { inviteReference: document.inviteReference },
        { $setOnInsert: document },
        {
            upsert: true,
            new: true,
            runValidators: true,
            setDefaultsOnInsert: true,
            session,
        }
    ), session),
});

const ensureProductionIdentityBootstrap = (input) => ensureProductionIdentityBootstrapWithRepository(
    createMongooseProductionIdentityBootstrapRepository(),
    input
);

module.exports = {
    FIRST_OWNER_SUBJECT_ENV,
    MAX_OWNER_SETUP_GENERATIONS,
    MAX_PREAPPROVED_SUBJECTS,
    OWNER_SETUP_TTL_MS,
    PREAPPROVED_SUBJECTS_ENV,
    ProductionIdentityBootstrapError,
    SUBJECT_HASH_PATTERN,
    assertIdentityIsPreapproved,
    buildProductionOwnerSetupReference,
    createMongooseProductionIdentityBootstrapRepository,
    deriveOpaqueResourceTag,
    ensureProductionIdentityBootstrap,
    ensureProductionIdentityBootstrapWithRepository,
    getProductionIdentityBootstrapConfig,
    parsePreapprovedSubjectHashes,
};
