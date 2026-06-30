const REQUIRED_FEISHU_ENV_VARS = [
  "FEISHU_APP_ID",
  "FEISHU_APP_SECRET",
  "FEISHU_BITABLE_APP_TOKEN",
  "FEISHU_STUDENTS_TABLE_ID",
  "FEISHU_CLASSES_TABLE_ID",
  "FEISHU_ENROLLMENTS_TABLE_ID",
  "FEISHU_CLASS_SCHEDULE_TABLE_ID",
];

class MissingFeishuConfigError extends Error {
  constructor(missingVars) {
    super(`Missing required Feishu env vars: ${missingVars.join(", ")}`);
    this.name = "MissingFeishuConfigError";
    this.code = "missing_feishu_config";
    this.missingVars = missingVars;
  }
}

const getEnvValue = (env, key) => {
  const value = env[key];
  return typeof value === "string" ? value.trim() : "";
};

const getMissingFeishuEnvVars = (env = process.env) => (
  REQUIRED_FEISHU_ENV_VARS.filter((key) => !getEnvValue(env, key))
);

const getFeishuConfig = (env = process.env) => {
  const missingVars = getMissingFeishuEnvVars(env);

  if (missingVars.length > 0) {
    throw new MissingFeishuConfigError(missingVars);
  }

  return {
    appId: getEnvValue(env, "FEISHU_APP_ID"),
    appSecret: getEnvValue(env, "FEISHU_APP_SECRET"),
    appToken: getEnvValue(env, "FEISHU_BITABLE_APP_TOKEN"),
    tableIds: {
      students: getEnvValue(env, "FEISHU_STUDENTS_TABLE_ID"),
      classes: getEnvValue(env, "FEISHU_CLASSES_TABLE_ID"),
      enrollments: getEnvValue(env, "FEISHU_ENROLLMENTS_TABLE_ID"),
      classSchedule: getEnvValue(env, "FEISHU_CLASS_SCHEDULE_TABLE_ID"),
    },
  };
};

module.exports = {
  REQUIRED_FEISHU_ENV_VARS,
  MissingFeishuConfigError,
  getMissingFeishuEnvVars,
  getFeishuConfig,
};
