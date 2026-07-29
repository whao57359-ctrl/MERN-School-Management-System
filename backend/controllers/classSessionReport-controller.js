const mongoose = require("mongoose");
const ClassSessionReport = require("../models/classSessionReportSchema.js");
const DanceClass = require("../models/danceClassSchema.js");
const {
    buildClassFactInput,
    normalizeStoredClassroomFactContract,
    CLASSROOM_FACT_SCOPES,
} = require("../services/classroomFactContractService.js");

const normalizeText = (value) => (
    typeof value === "string" ? value.trim() : ""
);

const normalizeLimitedText = (value, maxLength) => normalizeText(value).slice(0, maxLength);

const normalizeTextList = (value, limit = 20, itemMaxLength = 120) => {
    if (!Array.isArray(value)) return [];
    return [...new Set(value.map((item) => normalizeLimitedText(item, itemMaxLength)).filter(Boolean))].slice(0, limit);
};

const normalizeActions = (value) => {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    return value.reduce((items, rawAction) => {
        if (!rawAction || typeof rawAction !== "object") return items;
        const name = normalizeLimitedText(rawAction.name, 120);
        if (!name) return items;
        const rawActionId = normalizeText(rawAction.actionId || rawAction.id);
        const actionId = mongoose.Types.ObjectId.isValid(rawActionId) ? rawActionId : null;
        const identity = actionId || name.toLowerCase();
        if (seen.has(identity) || items.length >= 30) return items;
        seen.add(identity);
        items.push({
            actionId,
            name,
            danceType: normalizeLimitedText(rawAction.danceType, 80),
            category: normalizeLimitedText(rawAction.category, 80),
        });
        return items;
    }, []);
};

const normalizeReportDate = (value) => {
    const text = normalizeText(value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return "";
    const [year, month, day] = text.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
        ? text
        : "";
};

const normalizeLessonTime = (value) => {
    const text = normalizeText(value);
    return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(text) ? text : "";
};

const buildLegacyLessonKey = (classId, reportDate) => (
    `legacy-v1|${classId}|${reportDate}`
);

const resolveLessonKey = ({ value, classId, reportDate }) => {
    const text = normalizeLimitedText(value, 120);
    if (!text) return buildLegacyLessonKey(classId, reportDate);
    const parts = text.split("|");
    if (parts[0] === "legacy-v1"
        && parts.length === 3
        && parts[1] === classId
        && parts[2] === reportDate) return text;
    if (parts[0] !== "native-v1"
        || parts.length !== 5
        || parts[1] !== classId
        || parts[2] !== reportDate
        || !normalizeLessonTime(parts[3])
        || !normalizeLessonTime(parts[4])
        || parts[3] >= parts[4]) return "";
    return text;
};

const parseNativeLessonKey = (lessonKey) => {
    const parts = normalizeText(lessonKey).split("|");
    if (parts[0] !== "native-v1" || parts.length !== 5) return null;
    return { classId: parts[1], reportDate: parts[2], startTime: parts[3], endTime: parts[4] };
};

const getWeekdayLabel = (reportDate) => {
    const normalized = normalizeReportDate(reportDate);
    if (!normalized) return "";
    const [year, month, day] = normalized.split("-").map(Number);
    return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
};

const matchesFixedClassSchedule = (danceClass, lessonKey) => {
    const lesson = parseNativeLessonKey(lessonKey);
    if (!lesson) return true;
    const weekday = getWeekdayLabel(lesson.reportDate);
    const slots = Array.isArray(danceClass?.weeklyScheduleSlots)
        ? danceClass.weeklyScheduleSlots.filter((slot) => slot?.dayOfWeek && slot?.startTime && slot?.endTime)
        : [];
    if (slots.length) {
        return slots.some((slot) => (
            normalizeText(slot.dayOfWeek) === weekday
            && normalizeLessonTime(slot.startTime) === lesson.startTime
            && normalizeLessonTime(slot.endTime) === lesson.endTime
        ));
    }
    const scheduleDays = Array.isArray(danceClass?.scheduleDays) ? danceClass.scheduleDays.map(normalizeText) : [];
    return scheduleDays.includes(weekday)
        && normalizeLessonTime(danceClass?.startTime) === lesson.startTime
        && normalizeLessonTime(danceClass?.endTime) === lesson.endTime;
};

const normalizeClassLessonRecord = (report) => {
    const source = typeof report?.toObject === "function" ? report.toObject() : (report || {});
    const draft = source.draft || {};
    const classGroupCopy = normalizeText(source.classGroupCopy) || normalizeText(source.generatedText);
    return {
        ...source,
        lessonKey: normalizeText(source.lessonKey),
        danceTypes: normalizeTextList(source.danceTypes),
        actions: normalizeActions(source.actions),
        trainingFocus: normalizeText(source.trainingFocus)
            || normalizeText(draft.nextFocus)
            || normalizeText(draft.trainingContent),
        musicSpeed: normalizeText(source.musicSpeed),
        fitnessItems: normalizeTextList(source.fitnessItems),
        classObservationText: normalizeText(source.classObservationText)
            || normalizeText(draft.progressPoint)
            || normalizeText(draft.teacherNote),
        classroomFactContract: normalizeStoredClassroomFactContract(source.classroomFactContract, {
            scope: CLASSROOM_FACT_SCOPES.CLASS,
        }),
        classGroupCopy,
        generatedText: normalizeText(source.generatedText) || classGroupCopy,
    };
};

const getTeacherClassSessionReports = async (req, res) => {
    try {
        const teacherId = normalizeText(req.user?.id || req.user?._id);
        const reportDate = normalizeReportDate(req.query.reportDate);

        if (!mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(400).send({ message: "教师ID格式非法" });
        }
        if (normalizeText(req.params.teacherId) !== teacherId) {
            return res.status(403).send({ message: "只能查看本人班级课后记录" });
        }
        if (!reportDate) {
            return res.status(400).send({ message: "请提供有效日期" });
        }

        const reports = await ClassSessionReport.find({
            teacher: teacherId,
            reportDate,
        })
            .populate("danceClass", "danceClassName danceStyle level school teacher")
            .populate("school", "schoolName")
            .sort({ updatedAt: -1 });

        return res.send({ success: true, data: reports.map(normalizeClassLessonRecord) });
    } catch (err) {
        if (err?.statusCode) {
            return res.status(err.statusCode).send({ message: err.message, code: err.code });
        }
        return res.status(500).json(err);
    }
};

const upsertTeacherClassSessionReport = async (req, res) => {
    let idempotencyFilter = null;
    try {
        const teacherId = normalizeText(req.user?.id || req.user?._id);
        const classId = normalizeText(req.body.classId || req.body.danceClass);
        const reportDate = normalizeReportDate(req.body.reportDate);

        if (!mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(400).send({ message: "教师ID格式非法" });
        }
        if (!mongoose.Types.ObjectId.isValid(classId)) {
            return res.status(400).send({ message: "班级ID格式非法" });
        }
        if (!reportDate) {
            return res.status(400).send({ message: "请提供有效日期" });
        }

        const lessonKey = resolveLessonKey({ value: req.body.lessonKey, classId, reportDate });
        if (!lessonKey) {
            return res.status(400).send({ message: "课次身份与班级、日期或时间不一致" });
        }

        const danceClass = await DanceClass.findById(classId);
        if (!danceClass) {
            return res.status(404).send({ message: "未找到该班级" });
        }
        if (!danceClass.teacher || danceClass.teacher.toString() !== teacherId) {
            return res.status(403).send({ message: "当前老师无权处理该班级文案" });
        }
        if (!matchesFixedClassSchedule(danceClass, lessonKey)) {
            return res.status(400).send({ message: "该日期和时间不是此班级固定课表中的课次" });
        }

        const classFactInput = buildClassFactInput(req.body, {
            isObjectIdValid: mongoose.Types.ObjectId.isValid,
            confirmedAt: new Date(),
        });
        const classGroupCopy = normalizeLimitedText(req.body.classGroupCopy || req.body.generatedText, 2000);
        const update = {
            danceClass: classId,
            teacher: teacherId,
            school: danceClass.school,
            reportDate,
            lessonKey,
            className: normalizeText(req.body.className) || danceClass.danceClassName,
            scheduleText: normalizeText(req.body.scheduleText),
            ...classFactInput.facts,
            classroomFactContract: classFactInput.classroomFactContract,
            classGroupCopy,
            generatedText: classGroupCopy,
            status: "completed",
            completedAt: new Date(),
        };

        idempotencyFilter = { danceClass: classId, teacher: teacherId, lessonKey };
        const report = await ClassSessionReport.findOneAndUpdate(
            idempotencyFilter,
            update,
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )
            .populate("danceClass", "danceClassName danceStyle level school teacher")
            .populate("school", "schoolName");

        return res.send({ success: true, data: normalizeClassLessonRecord(report) });
    } catch (err) {
        if (err?.statusCode) {
            return res.status(err.statusCode).send({ message: err.message, code: err.code });
        }
        if (err?.code === 11000 && idempotencyFilter) {
            const existing = await ClassSessionReport.findOne(idempotencyFilter)
                .populate("danceClass", "danceClassName danceStyle level school teacher")
                .populate("school", "schoolName");
            if (existing) return res.send({ success: true, data: normalizeClassLessonRecord(existing), idempotentReplay: true });
        }
        return res.status(500).json(err);
    }
};

module.exports = {
    buildLegacyLessonKey,
    getTeacherClassSessionReports,
    normalizeClassLessonRecord,
    matchesFixedClassSchedule,
    resolveLessonKey,
    upsertTeacherClassSessionReport,
};
