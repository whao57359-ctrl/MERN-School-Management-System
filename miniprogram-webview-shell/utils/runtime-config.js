const PRODUCTION_API_ORIGIN = "https://api.orpheusclass.cn";
const PRODUCTION_API_HOSTNAME = "api.orpheusclass.cn";
const NATIVE_RUNTIME_PROFILE = "production";
const V1_RUNTIME_POLICY = Object.freeze({
  EXTERNAL_AUTO_SEND: false,
  TEACHER_CONFIRMATION_REQUIRED: true,
  FEATURE_FLAG_DEFAULT: false,
  PROVIDER_FAILURE_FAIL_CLOSED: true,
  PARENT_FEEDBACK_AI_ENABLED: false,
  PRIVATE_LESSONS_ENABLED: false
});

const createOriginError = (reason) => new Error(`Native production API origin invalid: ${reason}`);

const assertProductionApiOrigin = (origin) => {
  if (typeof origin !== "string" || origin.length === 0) {
    throw createOriginError("configuration is required");
  }
  if (origin !== origin.trim()) {
    throw createOriginError("surrounding whitespace is not allowed");
  }
  if (/^http:\/\//i.test(origin)) {
    throw createOriginError("HTTPS is required");
  }
  if (!origin.startsWith("https://")) {
    throw createOriginError("origin must use HTTPS");
  }

  const authority = origin.slice("https://".length);
  if (/localhost|127\.0\.0\.1|0\.0\.0\.0|\[?::1\]?/i.test(authority)) {
    throw createOriginError("loopback hosts are forbidden");
  }
  if (/cpolar/i.test(authority)) {
    throw createOriginError("cpolar hosts are forbidden");
  }
  if (/staging|(?:^|[.-])test(?:[.-]|$)/i.test(authority)) {
    throw createOriginError("staging and test hosts are forbidden");
  }
  if (authority.includes("@")) {
    throw createOriginError("URL credentials are forbidden");
  }
  if (/[/?#]/.test(authority)) {
    throw createOriginError("path, query and hash are forbidden");
  }
  if (authority.includes(":")) {
    throw createOriginError("explicit ports are forbidden");
  }
  if (authority !== PRODUCTION_API_HOSTNAME || origin !== PRODUCTION_API_ORIGIN) {
    throw createOriginError(`expected ${PRODUCTION_API_ORIGIN}`);
  }
  return origin;
};

const getProductionApiOrigin = () => assertProductionApiOrigin(PRODUCTION_API_ORIGIN);
const getNativeApiOrigin = () => {
  if (NATIVE_RUNTIME_PROFILE !== "production") {
    throw new Error("Native runtime profile invalid");
  }
  return getProductionApiOrigin();
};
const getV1RuntimePolicy = () => V1_RUNTIME_POLICY;

module.exports = {
  NATIVE_RUNTIME_PROFILE,
  PRODUCTION_API_ORIGIN,
  V1_RUNTIME_POLICY,
  assertProductionApiOrigin,
  getNativeApiOrigin,
  getProductionApiOrigin,
  getV1RuntimePolicy
};
