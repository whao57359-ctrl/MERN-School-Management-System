const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

const {
  MissingFeishuConfigError,
  getFeishuConfig,
} = require("../config/feishuConfig");
const {
  readFeishuFactSourceRecords,
} = require("../services/feishuBitableService");
const {
  normalizeFeishuFactSource,
} = require("../services/feishuFactSourceMapper");

const pickPreview = (items, fields) => (
  items.slice(0, 2).map((item) => fields.reduce((preview, field) => ({
    ...preview,
    [field]: item[field] || "",
  }), {}))
);

const printSummary = (normalized) => {
  console.log("Feishu fact source smoke");
  console.log(`students: ${normalized.students.length}`);
  console.log(`classes: ${normalized.classes.length}`);
  console.log(`enrollments: ${normalized.enrollments.length}`);
  console.log(`classSchedule: ${normalized.classSchedule.length}`);
  console.log("preview:");
  console.log(JSON.stringify({
    students: pickPreview(normalized.students, ["studentId", "studentName", "status"]),
    classes: pickPreview(normalized.classes, ["classId", "className", "classStatus"]),
    enrollments: pickPreview(normalized.enrollments, ["enrollmentId", "classId", "studentId", "enrollmentStatus"]),
    classSchedule: pickPreview(normalized.classSchedule, ["scheduleId", "classId", "weekday", "startTime", "endTime"]),
  }, null, 2));
};

const run = async () => {
  let config;

  try {
    config = getFeishuConfig();
  } catch (error) {
    if (error instanceof MissingFeishuConfigError) {
      console.log("Missing required Feishu env vars:");
      error.missingVars.forEach((key) => {
        console.log(`- ${key}`);
      });
      return;
    }
    throw error;
  }

  const recordsByTable = await readFeishuFactSourceRecords(config);
  const normalized = normalizeFeishuFactSource(recordsByTable);
  printSummary(normalized);
};

run().catch((error) => {
  console.error("Feishu fact source smoke failed:");
  console.error(JSON.stringify({
    name: error.name,
    code: error.code,
    statusCode: error.statusCode,
    feishuCode: error.feishuCode,
    requestId: error.requestId,
    message: error.message,
  }, null, 2));
  process.exitCode = 1;
});
