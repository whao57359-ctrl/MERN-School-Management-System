const mongoose = require("mongoose");
const ClassSessionReport = require("../models/classSessionReportSchema.js");
const DanceClass = require("../models/danceClassSchema.js");

const normalizeText = (value) => (
    typeof value === "string" ? value.trim() : ""
);

const normalizeReportDate = (value) => {
    const text = normalizeText(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
};

const getTeacherClassSessionReports = async (req, res) => {
    try {
        const teacherId = normalizeText(req.params.teacherId || req.query.teacherId);
        const reportDate = normalizeReportDate(req.query.reportDate);

        if (!mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(400).send({ message: "教师ID格式非法" });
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

        return res.send({ success: true, data: reports });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const upsertTeacherClassSessionReport = async (req, res) => {
    try {
        const teacherId = normalizeText(req.body.teacherId || req.body.teacher);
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

        const draft = req.body.draft && typeof req.body.draft === "object" ? req.body.draft : {};
        const update = {
            danceClass: classId,
            teacher: teacherId,
            school: danceClass.school,
            reportDate,
            className: normalizeText(req.body.className) || danceClass.danceClassName,
            scheduleText: normalizeText(req.body.scheduleText),
            draft: {
                trainingContent: normalizeText(draft.trainingContent),
                progressPoint: normalizeText(draft.progressPoint),
                nextFocus: normalizeText(draft.nextFocus),
                teacherNote: normalizeText(draft.teacherNote),
            },
            generatedText: normalizeText(req.body.generatedText),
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

        return res.send({ success: true, data: report });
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
};
