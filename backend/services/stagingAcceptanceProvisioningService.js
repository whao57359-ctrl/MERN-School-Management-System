const crypto = require("crypto");
const bcrypt = require("bcrypt");

const STAGING_ACCEPTANCE_SCHOOL_EMAIL = "staging-acceptance-admin@orpheus.invalid";
const STAGING_ACCEPTANCE_SCHOOL_NAME = "ORPHEUS Class Staging 验收空间";
const STAGING_ACCEPTANCE_OWNER_SETUP_REFERENCE = "ONB_IND_STGACC_SINGLE_OWNER_SETUP";
const OWNER_SETUP_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const enabled = (env = process.env) => (
    env.NODE_ENV === "staging"
    && env.STAGING_REAL_DEVICE_ACCEPTANCE === "true"
);

const ensureStagingAcceptanceIdentity = async ({ account, verification }, env = process.env) => {
    if (!enabled(env)) return { account, verification };

    const Admin = require("../models/adminSchema.js");
    const Teacher = require("../models/teacherSchema.js");
    const Account = require("../models/accountSchema.js");
    const AccountVerification = require("../models/accountVerificationSchema.js");
    const FirstUseInvitation = require("../models/firstUseInvitationSchema.js");

    const disabledPassword = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
    const school = await Admin.findOneAndUpdate(
        { email: STAGING_ACCEPTANCE_SCHOOL_EMAIL },
        {
            $setOnInsert: {
                name: "Staging Acceptance Admin",
                email: STAGING_ACCEPTANCE_SCHOOL_EMAIL,
                password: disabledPassword,
                role: "Admin",
                schoolName: STAGING_ACCEPTANCE_SCHOOL_NAME,
            },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    const suffix = String(account.providerSubjectHash || account._id).slice(0, 20);
    const teacherEmail = `staging-wechat-${suffix}@orpheus.invalid`;
    const teacher = await Teacher.findOneAndUpdate(
        { email: teacherEmail },
        {
            $setOnInsert: {
                name: `Staging 验收老师 ${suffix.slice(0, 6)}`,
                email: teacherEmail,
                password: disabledPassword,
                role: "Teacher",
                school: school._id,
            },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    const currentAccount = await Account.findOneAndUpdate(
        { _id: account._id, status: "ACTIVE" },
        { $set: { legacyTeacher: teacher._id } },
        { new: true, runValidators: true }
    );
    const currentVerification = await AccountVerification.findOneAndUpdate(
        { account: account._id },
        { $set: { status: "APPROVED", verifiedAt: new Date() } },
        { new: true, runValidators: true }
    );
    if (!currentAccount || !currentVerification) {
        throw new Error("STAGING_ACCEPTANCE_IDENTITY_PROVISION_FAILED");
    }

    await FirstUseInvitation.findOneAndUpdate(
        { inviteReference: STAGING_ACCEPTANCE_OWNER_SETUP_REFERENCE },
        {
            $setOnInsert: {
                targetAccount: currentAccount._id,
                inviteReference: STAGING_ACCEPTANCE_OWNER_SETUP_REFERENCE,
                kind: "INDEPENDENT_TEACHER_OWNER_SETUP",
                role: "OWNER",
                status: "ISSUED",
                issuedBy: "SERVER_CONTROLLED",
                expiresAt: new Date(Date.now() + OWNER_SETUP_TTL_MS),
            },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    return { account: currentAccount, verification: currentVerification };
};

module.exports = {
    STAGING_ACCEPTANCE_SCHOOL_EMAIL,
    STAGING_ACCEPTANCE_SCHOOL_NAME,
    STAGING_ACCEPTANCE_OWNER_SETUP_REFERENCE,
    enabled,
    ensureStagingAcceptanceIdentity,
};
