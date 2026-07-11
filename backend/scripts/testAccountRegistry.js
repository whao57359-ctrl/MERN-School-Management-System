const CANONICAL_TEST_ACCOUNTS = {
  admins: [
    {
      email: 'admin@dance.com',
      name: '音之舞管理员',
      schoolName: '音之舞',
      passwordEnv: 'TEST_ACCOUNT_ADMIN_AUDIO_PASSWORD',
    },
    {
      email: 'campus-1782898329515-bc7c1d59@local.invalid',
      name: '念舞校区管理员',
      schoolName: '念舞校区',
      passwordEnv: 'TEST_ACCOUNT_ADMIN_NIAN_PASSWORD',
    },
  ],
  teachers: [
    {
      email: 'wanghao',
      name: '汪浩老师',
      schoolAdminEmail: 'admin@dance.com',
      passwordEnv: 'TEST_ACCOUNT_TEACHER_WANGHAO_PASSWORD',
    },
    {
      email: 'li ming gui',
      name: '李老师',
      schoolAdminEmail: 'campus-1782898329515-bc7c1d59@local.invalid',
      passwordEnv: 'TEST_ACCOUNT_TEACHER_LIMINGGUI_PASSWORD',
    },
  ],
};

const LEGACY_TEST_ACCOUNT_EMAILS = {
  admins: [
    'staging-admin@example.invalid',
    'admin@dance.test',
    'staging-admin@example.invalid',
  ],
  teachers: [
    'teacher@dance.com',
    'teacher01',
    'teacher02',
    'staging-teacher@example.invalid',
    'staging-teacher01@example.invalid',
    'staging-teacher02@example.invalid',
    'teacher@dance.test',
  ],
};

const getRequiredPasswords = () => {
  const required = [...CANONICAL_TEST_ACCOUNTS.admins, ...CANONICAL_TEST_ACCOUNTS.teachers];
  const missing = required.filter((account) => !process.env[account.passwordEnv]);
  if (missing.length > 0) {
    throw new Error(`Missing local password variables: ${missing.map((account) => account.passwordEnv).join(', ')}`);
  }
  return new Map(required.map((account) => [account.email, process.env[account.passwordEnv]]));
};

module.exports = {
  CANONICAL_TEST_ACCOUNTS,
  LEGACY_TEST_ACCOUNT_EMAILS,
  getRequiredPasswords,
};
