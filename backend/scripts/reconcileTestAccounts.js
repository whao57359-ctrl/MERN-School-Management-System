// Reconciles local or staging test identities. Defaults to read-only dry-run.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

require('../models/adminSchema');
require('../models/teacherSchema');
require('../models/danceClassSchema');
require('../models/studentSchema');
require('../models/studentProgressSchema');

const Admin = mongoose.model('admin');
const Teacher = mongoose.model('teacher');
const DanceClass = mongoose.model('danceClass');
const Student = mongoose.model('student');
const StudentProgress = mongoose.model('studentProgress');
const {
  CANONICAL_TEST_ACCOUNTS,
  LEGACY_TEST_ACCOUNT_EMAILS,
  getRequiredPasswords,
} = require('./testAccountRegistry');

const APPLY_CONFIRM = 'unify-test-accounts';
const isApply = process.argv.includes('--apply');

const assertSafeTarget = () => {
  const mongoUrl = process.env.MONGO_URL;
  if (!mongoUrl) throw new Error('MONGO_URL is required.');
  const parsed = new URL(mongoUrl);
  const dbName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  const isLocal = ['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname);
  const isStaging = process.env.NODE_ENV === 'staging' || /staging/i.test(dbName);
  if (!isLocal && !isStaging) throw new Error('Refusing a non-local, non-staging database target.');
  if (!dbName || /(^|[-_])(prod|production)([-_]|$)/i.test(dbName)) throw new Error('Refusing a production-like database name.');
  if (isApply && process.env.TEST_ACCOUNT_RECONCILE_CONFIRM !== APPLY_CONFIRM) {
    throw new Error(`Set TEST_ACCOUNT_RECONCILE_CONFIRM=${APPLY_CONFIRM} before --apply.`);
  }
  return mongoUrl;
};

const listCandidates = async () => {
  const [admins, teachers] = await Promise.all([
    Admin.find({ email: { $in: [...CANONICAL_TEST_ACCOUNTS.admins.map((item) => item.email), ...LEGACY_TEST_ACCOUNT_EMAILS.admins] } }).select('email name schoolName').lean(),
    Teacher.find({ email: { $in: [...CANONICAL_TEST_ACCOUNTS.teachers.map((item) => item.email), ...LEGACY_TEST_ACCOUNT_EMAILS.teachers] } }).select('email name school').lean(),
  ]);
  const legacyAdminIds = admins.filter((item) => LEGACY_TEST_ACCOUNT_EMAILS.admins.includes(item.email)).map((item) => item._id);
  const legacyTeacherIds = teachers.filter((item) => LEGACY_TEST_ACCOUNT_EMAILS.teachers.includes(item.email)).map((item) => item._id);
  const [classes, students, progress] = await Promise.all([
    DanceClass.countDocuments({ $or: [{ school: { $in: legacyAdminIds } }, { teacher: { $in: legacyTeacherIds } }] }),
    Student.countDocuments({ school: { $in: legacyAdminIds } }),
    StudentProgress.countDocuments({ $or: [{ school: { $in: legacyAdminIds } }, { teacher: { $in: legacyTeacherIds } }] }),
  ]);
  return {
    canonicalAdminsFound: admins.filter((item) => CANONICAL_TEST_ACCOUNTS.admins.some((account) => account.email === item.email)).map((item) => item.email),
    canonicalTeachersFound: teachers.filter((item) => CANONICAL_TEST_ACCOUNTS.teachers.some((account) => account.email === item.email)).map((item) => item.email),
    legacyAdmins: admins.filter((item) => LEGACY_TEST_ACCOUNT_EMAILS.admins.includes(item.email)).map((item) => item.email),
    legacyTeachers: teachers.filter((item) => LEGACY_TEST_ACCOUNT_EMAILS.teachers.includes(item.email)).map((item) => item.email),
    linkedLegacyTestRecords: { classes, students, progress },
  };
};

const applyCanonicalAccounts = async () => {
  const passwords = getRequiredPasswords();
  const adminsByEmail = new Map();
  for (const account of CANONICAL_TEST_ACCOUNTS.admins) {
    const admin = await Admin.findOneAndUpdate(
      { email: account.email },
      // AdminLogin currently compares its stored value directly; keep this migration
      // compatible until the Admin authentication model is upgraded separately.
      { name: account.name, email: account.email, password: passwords.get(account.email), role: 'Admin', schoolName: account.schoolName },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    adminsByEmail.set(account.email, admin);
  }
  for (const account of CANONICAL_TEST_ACCOUNTS.teachers) {
    const password = await bcrypt.hash(passwords.get(account.email), 10);
    await Teacher.findOneAndUpdate(
      { email: account.email },
      { name: account.name, email: account.email, password, role: 'Teacher', school: adminsByEmail.get(account.schoolAdminEmail)._id },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }
};

const removeLegacyTestData = async () => {
  const [legacyAdmins, legacyTeachers] = await Promise.all([
    Admin.find({ email: { $in: LEGACY_TEST_ACCOUNT_EMAILS.admins } }).select('_id').lean(),
    Teacher.find({ email: { $in: LEGACY_TEST_ACCOUNT_EMAILS.teachers } }).select('_id').lean(),
  ]);
  const adminIds = legacyAdmins.map((item) => item._id);
  const teacherIds = legacyTeachers.map((item) => item._id);
  await StudentProgress.deleteMany({ $or: [{ school: { $in: adminIds } }, { teacher: { $in: teacherIds } }] });
  await Student.deleteMany({ school: { $in: adminIds } });
  await DanceClass.deleteMany({ $or: [{ school: { $in: adminIds } }, { teacher: { $in: teacherIds } }] });
  await Teacher.deleteMany({ _id: { $in: teacherIds } });
  await Admin.deleteMany({ _id: { $in: adminIds } });
};

const main = async () => {
  const mongoUrl = assertSafeTarget();
  await mongoose.connect(mongoUrl);
  const report = await listCandidates();
  console.log(JSON.stringify({ mode: isApply ? 'apply' : 'dry-run', ...report }, null, 2));
  if (isApply) {
    await applyCanonicalAccounts();
    await removeLegacyTestData();
    console.log('Canonical test accounts reconciled; legacy test accounts and linked test data removed.');
  }
  await mongoose.disconnect();
};

main().catch(async (error) => {
  console.error(`reconcileTestAccounts failed: ${error.message}`);
  try { await mongoose.disconnect(); } catch (disconnectError) { /* no-op */ }
  process.exit(1);
});
