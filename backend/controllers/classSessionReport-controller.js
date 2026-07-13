const mongoose = require("mongoose");
const ClassSessionReport = require("../models/classSessionReportSchema.js");
const DanceClass = require("../models/danceClassSchema.js");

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
    return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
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
        return res.status(500).json(err);
    }
};

const upsertTeacherClassSessionReport = async (req, res) => {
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

        const danceClass = await DanceClass.findById(classId);
        if (!danceClass) {
            return res.status(404).send({ message: "未找到该班级" });
        }
        if (!danceClass.teacher || danceClass.teacher.toString() !== teacherId) {
            return res.status(403).send({ message: "当前老师无权处理该班级文案" });
        }

        const classGroupCopy = normalizeLimitedText(req.body.classGroupCopy || req.body.generatedText, 2000);
        const update = {
            danceClass: classId,
            teacher: teacherId,
            school: danceClass.school,
            reportDate,
            lessonKey: normalizeLimitedText(req.body.lessonKey, 120),
            className: normalizeText(req.body.className) || danceClass.danceClassName,
            scheduleText: normalizeText(req.body.scheduleText),
            danceTypes: normalizeTextList(req.body.danceTypes, 20, 80),
            actions: normalizeActions(req.body.actions),
            trainingFocus: normalizeLimitedText(req.body.trainingFocus, 500),
            musicSpeed: normalizeLimitedText(req.body.musicSpeed, 120),
            fitnessItems: normalizeTextList(req.body.fitnessItems, 20, 120),
            classObservationText: normalizeLimitedText(req.body.classObservationText, 1000),
            classGroupCopy,
            generatedText: classGroupCopy,
            status: "completed",
            completedAt: new Date(),
        };

        const report = await ClassSessionReport.findOneAndUpdate(
            { danceClass: classId, teacher: teacherId, reportDate },
            update,
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )
            .populate("danceClass", "danceClassName danceStyle level school teacher")
            .populate("school", "schoolName");

        return res.send({ success: true, data: normalizeClassLessonRecord(report) });
    } catch (err) {
        if (err?.code === 11000) {
            return res.status(409).send({ message: "该课程文案已被保存，请刷新后重试" });
        }
        return res.status(500).json(err);
    }
};

module.exports = {
    getTeacherClassSessionReports,
    upsertTeacherClassSessionReport,
    normalizeClassLessonRecord,
};
