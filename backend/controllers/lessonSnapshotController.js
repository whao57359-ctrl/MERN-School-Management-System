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

const EMPTY_DATA = {
    today: [],
    week: [],
};

const createSummary = ({ todayCount = 0, weekCount = 0, fallback = false } = {}) => ({
    todayCount,
    weekCount,
    source: "feishu_fact_source",
    fallback,
});

const createUnavailableResponse = () => ({
    success: false,
    data: EMPTY_DATA,
    summary: createSummary({ fallback: true }),
    error: {
        code: "LESSON_SNAPSHOT_UNAVAILABLE",
        message: "Lesson snapshot is temporarily unavailable.",
    },
});

const safeLogLessonSnapshotError = (error) => {
    const safeError = {
        name: error.name,
        code: error.code,
        statusCode: error.statusCode,
        feishuCode: error.feishuCode,
        requestId: error.requestId,
        message: error.message,
    };

    if (error instanceof MissingFeishuConfigError) {
        safeError.missingVars = error.missingVars;
    }

    console.error("Teacher lesson snapshot unavailable:", safeError);
};

const getTeacherLessonSnapshots = async (req, res) => {
    try {
        const config = getFeishuConfig();
        const recordsByTable = await readFeishuFactSourceRecords(config);
        const normalized = normalizeFeishuFactSource(recordsByTable);
        const todayResult = generateTodayLessonSnapshots(normalized);
        const weekResult = generateWeekLessonSnapshots(normalized);
        const today = Array.isArray(todayResult.snapshots) ? todayResult.snapshots : [];
        const week = Array.isArray(weekResult.snapshots) ? weekResult.snapshots : [];

        return res.json({
            success: true,
            data: {
                today,
                week,
            },
            summary: createSummary({
                todayCount: today.length,
                weekCount: week.length,
                fallback: false,
            }),
        });
    } catch (error) {
        safeLogLessonSnapshotError(error);
        return res.json(createUnavailableResponse());
    }
};

module.exports = {
    getTeacherLessonSnapshots,
};
