const assert = require("assert");
const {
    OWNER_SETUP_TTL_MS,
    ProductionIdentityBootstrapError,
    buildProductionOwnerSetupReference,
    ensureProductionIdentityBootstrapWithRepository,
    getProductionIdentityBootstrapConfig,
    parsePreapprovedSubjectHashes,
} = require("../services/productionIdentityBootstrapService.js");

const OWNER_HASH = "a".repeat(64);
const TEACHER_HASH = "b".repeat(64);
const UNAPPROVED_HASH = "c".repeat(64);
const DISABLED_PASSWORD = "contract-disabled-password-hash";
const START = new Date("2026-08-04T00:00:00.000Z");

const productionEnv = (overrides = {}) => ({
    NODE_ENV: "production",
    PRODUCTION_WECHAT_PREAPPROVED_ONLY: "true",
    PRODUCTION_MONGO_TRANSACTION_CAPABLE: "true",
    PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES: `${OWNER_HASH},${TEACHER_HASH}`,
    PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH: OWNER_HASH,
    ...overrides,
});

const identity = (providerSubjectHash, synthetic = false) => ({
    identityProvider: "WECHAT",
    providerSubjectHash,
    synthetic,
});

const emptyState = () => ({
    sequence: 0,
    accounts: [],
    verifications: [],
    schools: [],
    teachers: [],
    ownerSetups: [],
});

const idOf = (value) => String(value?._id || value?.id || value || "");
const nextId = (state, prefix) => `${prefix}-${++state.sequence}`;
const snapshotCounts = (state) => ({
    accounts: state.accounts.length,
    verifications: state.verifications.length,
    schools: state.schools.length,
    teachers: state.teachers.length,
    ownerSetups: state.ownerSetups.length,
});

const createRepository = (box, inTransaction = false) => {
    const data = () => box.state;
    const maybeFail = (method) => {
        if (box.failMethod === method) throw new Error(`injected ${method} failure`);
    };
    const repository = {
        async transaction(work) {
            box.transactionCalls += 1;
            if (inTransaction) return work(repository);
            const transactionBox = {
                state: structuredClone(box.state),
                transactionCalls: box.transactionCalls,
                failMethod: box.failMethod,
            };
            const result = await work(createRepository(transactionBox, true));
            box.state = transactionBox.state;
            return result;
        },
        async getAccountByIdentity(provider, subjectHash) {
            return data().accounts.find((item) => (
                item.identityProvider === provider && item.providerSubjectHash === subjectHash
            )) || null;
        },
        async createAccount(document) {
            maybeFail("createAccount");
            if (data().accounts.some((item) => (
                item.identityProvider === document.identityProvider
                && item.providerSubjectHash === document.providerSubjectHash
            ))) {
                const error = new Error("duplicate account");
                error.code = 11000;
                throw error;
            }
            const created = { _id: nextId(data(), "account"), legacyTeacher: null, ...structuredClone(document) };
            data().accounts.push(created);
            return created;
        },
        async getVerification(accountId) {
            return data().verifications.find((item) => idOf(item.account) === idOf(accountId)) || null;
        },
        async createVerification(document) {
            maybeFail("createVerification");
            const created = { _id: nextId(data(), "verification"), ...structuredClone(document) };
            data().verifications.push(created);
            return created;
        },
        async approveVerification({ verificationId, accountId, verifiedAt }) {
            maybeFail("approveVerification");
            const verification = data().verifications.find((item) => (
                idOf(item) === idOf(verificationId)
                && idOf(item.account) === idOf(accountId)
                && ["PENDING", "APPROVED"].includes(item.status)
            ));
            if (!verification) return null;
            verification.status = "APPROVED";
            verification.verifiedAt = verifiedAt;
            return verification;
        },
        async getSchoolByEmail(email) {
            return data().schools.find((item) => item.email === email) || null;
        },
        async getSchoolById(schoolId) {
            return data().schools.find((item) => idOf(item) === idOf(schoolId)) || null;
        },
        async createSchool(document) {
            maybeFail("createSchool");
            const created = { _id: nextId(data(), "school"), ...structuredClone(document) };
            data().schools.push(created);
            return created;
        },
        async getTeacher(teacherId) {
            return data().teachers.find((item) => idOf(item) === idOf(teacherId)) || null;
        },
        async getTeacherByEmail(email) {
            return data().teachers.find((item) => item.email === email) || null;
        },
        async createTeacher(document) {
            maybeFail("createTeacher");
            const created = { _id: nextId(data(), "teacher"), ...structuredClone(document) };
            data().teachers.push(created);
            return created;
        },
        async attachTeacher({ accountId, teacherId }) {
            maybeFail("attachTeacher");
            const account = data().accounts.find((item) => (
                idOf(item) === idOf(accountId)
                && item.status === "ACTIVE"
                && (!idOf(item.legacyTeacher) || idOf(item.legacyTeacher) === idOf(teacherId))
            ));
            if (!account) return null;
            account.legacyTeacher = teacherId;
            return account;
        },
        async listOwnerSetupsForAccount(accountId) {
            return data().ownerSetups
                .filter((item) => idOf(item.targetAccount) === idOf(accountId))
                .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        },
        async expireOwnerSetups({ accountId, now }) {
            maybeFail("expireOwnerSetups");
            const expiring = data().ownerSetups.filter((item) => (
                idOf(item.targetAccount) === idOf(accountId)
                && item.kind === "INDEPENDENT_TEACHER_OWNER_SETUP"
                && item.role === "OWNER"
                && item.issuedBy === "SERVER_CONTROLLED"
                && item.status === "ISSUED"
                && new Date(item.expiresAt).getTime() <= new Date(now).getTime()
            ));
            expiring.forEach((item) => {
                item.status = "EXPIRED";
                item.consumedAt = now;
                item.terminalizedAt = now;
                item.lifecycleVersion += 1;
            });
            return expiring.length;
        },
        async createOrGetOwnerSetup(document) {
            maybeFail("createOrGetOwnerSetup");
            const existing = data().ownerSetups.find(
                (item) => item.inviteReference === document.inviteReference
            );
            if (existing) return existing;
            const created = {
                _id: nextId(data(), "owner-setup"),
                lifecycleVersion: 0,
                createdAt: new Date(),
                ...structuredClone(document),
            };
            data().ownerSetups.push(created);
            return created;
        },
    };
    return repository;
};

const makeBox = () => ({
    state: emptyState(),
    transactionCalls: 0,
    failMethod: "",
});

const bootstrap = (box, providerIdentity, options = {}) => (
    ensureProductionIdentityBootstrapWithRepository(createRepository(box), {
        identity: providerIdentity,
        env: productionEnv(),
        now: START,
        createDisabledPassword: async () => DISABLED_PASSWORD,
        ...options,
    })
);

const expectCode = async (code, work, forbidden = [OWNER_HASH, TEACHER_HASH, UNAPPROVED_HASH]) => {
    const error = await Promise.resolve().then(work).catch((value) => value);
    assert(error instanceof ProductionIdentityBootstrapError, `expected bootstrap error ${code}`);
    assert.equal(error.code, code);
    const safeFailure = JSON.stringify({ code: error.code, message: error.message });
    forbidden.forEach((value) => assert.equal(
        safeFailure.includes(value),
        false,
        "bootstrap errors must not disclose configured subject hashes"
    ));
    return error;
};

const run = async () => {
    assert.deepEqual(getProductionIdentityBootstrapConfig({ NODE_ENV: "test" }), { active: false });
    assert.deepEqual(parsePreapprovedSubjectHashes(`${OWNER_HASH},${TEACHER_HASH}`), [
        OWNER_HASH,
        TEACHER_HASH,
    ]);
    assert.throws(
        () => parsePreapprovedSubjectHashes(`${OWNER_HASH},${OWNER_HASH}`),
        (error) => error.code === "PRODUCTION_IDENTITY_BOOTSTRAP_CONFIGURATION_INVALID"
    );

    for (const env of [
        productionEnv({ PRODUCTION_WECHAT_PREAPPROVED_ONLY: "false" }),
        productionEnv({ PRODUCTION_MONGO_TRANSACTION_CAPABLE: "false" }),
        productionEnv({ PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES: "invalid" }),
        productionEnv({ PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH: UNAPPROVED_HASH }),
    ]) {
        const box = makeBox();
        await expectCode(
            "PRODUCTION_IDENTITY_BOOTSTRAP_CONFIGURATION_INVALID",
            () => ensureProductionIdentityBootstrapWithRepository(createRepository(box), {
                identity: identity(OWNER_HASH),
                env,
                createDisabledPassword: async () => DISABLED_PASSWORD,
            })
        );
        assert.deepEqual(snapshotCounts(box.state), snapshotCounts(emptyState()));
        assert.equal(box.transactionCalls, 0);
    }

    const unapproved = makeBox();
    await expectCode(
        "PRODUCTION_IDENTITY_NOT_PREAPPROVED",
        () => bootstrap(unapproved, identity(UNAPPROVED_HASH))
    );
    assert.deepEqual(snapshotCounts(unapproved.state), snapshotCounts(emptyState()));
    assert.equal(unapproved.transactionCalls, 0);

    const synthetic = makeBox();
    await expectCode(
        "PRODUCTION_IDENTITY_INVALID",
        () => bootstrap(synthetic, identity(OWNER_HASH, true))
    );
    assert.deepEqual(snapshotCounts(synthetic.state), snapshotCounts(emptyState()));
    assert.equal(synthetic.transactionCalls, 0);

    const teacherBeforeOwner = makeBox();
    await expectCode(
        "PRODUCTION_IDENTITY_OWNER_NOT_READY",
        () => bootstrap(teacherBeforeOwner, identity(TEACHER_HASH))
    );
    assert.deepEqual(snapshotCounts(teacherBeforeOwner.state), snapshotCounts(emptyState()));
    assert.equal(teacherBeforeOwner.transactionCalls, 1);

    const ownerBox = makeBox();
    const owner = await bootstrap(ownerBox, identity(OWNER_HASH));
    assert.deepEqual(Object.keys(owner).sort(), [
        "account",
        "eligibility",
        "ownerSetupReference",
        "verification",
    ]);
    assert.equal(owner.eligibility.kind, "OWNER");
    assert.equal(owner.account.status, "ACTIVE");
    assert.equal(owner.verification.status, "APPROVED");
    assert.equal(owner.ownerSetupReference, buildProductionOwnerSetupReference(OWNER_HASH));
    assert.deepEqual(snapshotCounts(ownerBox.state), {
        accounts: 1,
        verifications: 1,
        schools: 1,
        teachers: 1,
        ownerSetups: 1,
    });
    assert.equal(ownerBox.state.schools[0].schoolName, "ORPHEUS Class");
    assert.equal(ownerBox.state.schools[0].email.endsWith("@orpheus.invalid"), true);
    assert.equal(ownerBox.state.schools[0].schoolName.includes(OWNER_HASH.slice(0, 8)), false);
    assert.equal(ownerBox.state.accounts[0].legacyTeacher, ownerBox.state.teachers[0]._id);
    assert.equal(ownerBox.state.teachers[0].school, ownerBox.state.schools[0]._id);
    assert.equal(ownerBox.state.ownerSetups[0].issuedBy, "SERVER_CONTROLLED");
    assert.equal(ownerBox.state.ownerSetups[0].status, "ISSUED");
    assert.equal(
        new Date(ownerBox.state.ownerSetups[0].expiresAt).getTime(),
        START.getTime() + OWNER_SETUP_TTL_MS
    );

    const ownerReplay = await bootstrap(ownerBox, identity(OWNER_HASH), {
        now: new Date(START.getTime() + 60_000),
    });
    assert.equal(ownerReplay.ownerSetupReference, owner.ownerSetupReference);
    assert.deepEqual(snapshotCounts(ownerBox.state), {
        accounts: 1,
        verifications: 1,
        schools: 1,
        teachers: 1,
        ownerSetups: 1,
    });

    ownerBox.state.ownerSetups[0].expiresAt = new Date(START.getTime() - 1);
    const reissued = await bootstrap(ownerBox, identity(OWNER_HASH), {
        now: new Date(START.getTime() + OWNER_SETUP_TTL_MS + 1),
    });
    assert.equal(reissued.ownerSetupReference, buildProductionOwnerSetupReference(OWNER_HASH, 1));
    assert.equal(ownerBox.state.ownerSetups.length, 2);
    assert.equal(ownerBox.state.ownerSetups[0].status, "EXPIRED");
    const reissuedReplay = await bootstrap(ownerBox, identity(OWNER_HASH), {
        now: new Date(START.getTime() + OWNER_SETUP_TTL_MS + 2),
    });
    assert.equal(reissuedReplay.ownerSetupReference, reissued.ownerSetupReference);
    assert.equal(ownerBox.state.ownerSetups.length, 2);
    ownerBox.state.ownerSetups[1].status = "CONSUMED";
    const consumedReplay = await bootstrap(ownerBox, identity(OWNER_HASH), {
        now: new Date(START.getTime() + OWNER_SETUP_TTL_MS + 3),
    });
    assert.equal(consumedReplay.ownerSetupReference, reissued.ownerSetupReference);
    assert.equal(ownerBox.state.ownerSetups.length, 2);

    const duplicateEntitlement = makeBox();
    await bootstrap(duplicateEntitlement, identity(OWNER_HASH));
    duplicateEntitlement.state.ownerSetups[0].status = "CONSUMED";
    duplicateEntitlement.state.ownerSetups.push({
        ...structuredClone(duplicateEntitlement.state.ownerSetups[0]),
        _id: "owner-setup-duplicate-issued",
        inviteReference: buildProductionOwnerSetupReference(OWNER_HASH, 1),
        status: "ISSUED",
        expiresAt: new Date(START.getTime() + OWNER_SETUP_TTL_MS),
    });
    const beforeDuplicateEntitlement = structuredClone(duplicateEntitlement.state);
    await expectCode(
        "PRODUCTION_OWNER_SETUP_CONFLICT",
        () => bootstrap(duplicateEntitlement, identity(OWNER_HASH))
    );
    assert.deepEqual(duplicateEntitlement.state, beforeDuplicateEntitlement);

    const teacher = await bootstrap(ownerBox, identity(TEACHER_HASH), {
        now: new Date(START.getTime() + OWNER_SETUP_TTL_MS + 4),
    });
    assert.equal(teacher.eligibility.kind, "TEACHER");
    assert.equal(teacher.ownerSetupReference, "");
    assert.equal(teacher.account.status, "ACTIVE");
    assert.equal(teacher.verification.status, "APPROVED");
    assert.equal(ownerBox.state.accounts.length, 2);
    assert.equal(ownerBox.state.verifications.length, 2);
    assert.equal(ownerBox.state.teachers.length, 2);
    assert.equal(ownerBox.state.schools.length, 1);
    assert.equal(ownerBox.state.ownerSetups.length, 2);
    assert.equal(
        ownerBox.state.teachers.find((item) => idOf(item) === idOf(teacher.account.legacyTeacher)).school,
        ownerBox.state.schools[0]._id
    );

    const conflictBox = structuredClone(ownerBox);
    conflictBox.transactionCalls = 0;
    conflictBox.failMethod = "";
    const teacherAccount = conflictBox.state.accounts.find(
        (item) => item.providerSubjectHash === TEACHER_HASH
    );
    teacherAccount.legacyTeacher = "teacher-foreign";
    conflictBox.state.teachers.push({
        _id: "teacher-foreign",
        email: "foreign@orpheus.invalid",
        role: "Teacher",
        school: "school-foreign",
    });
    const beforeConflict = structuredClone(conflictBox.state);
    await expectCode(
        "PRODUCTION_IDENTITY_TEACHER_CONFLICT",
        () => bootstrap(conflictBox, identity(TEACHER_HASH))
    );
    assert.deepEqual(conflictBox.state, beforeConflict);

    const injectedFailure = makeBox();
    injectedFailure.failMethod = "createTeacher";
    await expectCode(
        "PRODUCTION_IDENTITY_BOOTSTRAP_FAILED",
        () => bootstrap(injectedFailure, identity(OWNER_HASH))
    );
    assert.deepEqual(snapshotCounts(injectedFailure.state), snapshotCounts(emptyState()));

    const credentialFailure = makeBox();
    await expectCode(
        "PRODUCTION_IDENTITY_DISABLED_CREDENTIAL_INVALID",
        () => bootstrap(credentialFailure, identity(OWNER_HASH), {
            createDisabledPassword: async () => {
                throw new Error("credential generator unavailable");
            },
        })
    );
    assert.deepEqual(snapshotCounts(credentialFailure.state), snapshotCounts(emptyState()));
    assert.equal(credentialFailure.transactionCalls, 0);

    await expectCode(
        "PRODUCTION_IDENTITY_TRANSACTION_REQUIRED",
        () => ensureProductionIdentityBootstrapWithRepository({}, {
            identity: identity(OWNER_HASH),
            env: productionEnv(),
            createDisabledPassword: async () => DISABLED_PASSWORD,
        })
    );

    console.log("Production account bootstrap contract checks passed.");
};

run().catch((error) => {
    console.error(error?.code || error?.name || "contract failure");
    process.exitCode = 1;
});
