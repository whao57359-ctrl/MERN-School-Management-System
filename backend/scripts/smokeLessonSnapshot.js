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
const {
  generateTodayLessonSnapshots,
  generateWeekLessonSnapshots,
} = require("../services/lessonSnapshotService");

const sanitizeSnapshot = (snapshot) => ({
  lessonDate: snapshot.lessonDate,
  classId: snapshot.classId,
  className: snapshot.className,
  startTime: snapshot.startTime,
  endTime: snapshot.endTime,
  studentIds: snapshot.studentIds,
  studentNames: snapshot.studentNames,
  teacherName: snapshot.teacherName,
  lessonStatus: snapshot.lessonStatus,
  scheduleId: snapshot.scheduleId,
  dayOfWeek: snapshot.dayOfWeek,
  source: snapshot.source,
});

const mergeSkipped = (...summaries) => {
  const merged = {};

  summaries.forEach((summary) => {
    Object.entries(summary.skipped || {}).forEach(([key, value]) => {
      merged[key] = (merged[key] || 0) + value;
    });
  });

  return merged;
};

const printSnapshotSmoke = ({ normalized, todayResult, weekResult }) => {
  console.log("Feishu lesson snapshot smoke");
  console.log("facts:");
  console.log(`  students: ${normalized.students.length}`);
  console.log(`  classes: ${normalized.classes.length}`);
  console.log(`  enrollments: ${normalized.enrollments.length}`);
  console.log(`  classSchedule: ${normalized.classSchedule.length}`);
  console.log("snapshots:");
  console.log(`  today: ${todayResult.snapshots.length}`);
  console.log(`  week: ${weekResult.snapshots.length}`);
  console.log("skipped:");
  Object.entries(mergeSkipped(todayResult.summary, weekResult.summary)).forEach(([key, value]) => {
    console.log(`  ${key}: ${value}`);
  });
  console.log("samples:");
  console.log(JSON.stringify(
    weekResult.snapshots.slice(0, 3).map(sanitizeSnapshot),
    null,
    2
  ));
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
  const todayResult = generateTodayLessonSnapshots(normalized);
  const weekResult = generateWeekLessonSnapshots(normalized);

  printSnapshotSmoke({
    normalized,
    todayResult,
    weekResult,
  });
};

run().catch((error) => {
  console.error("Feishu lesson snapshot smoke failed:");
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
