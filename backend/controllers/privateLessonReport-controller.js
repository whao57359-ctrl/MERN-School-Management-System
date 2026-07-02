const mongoose = require("mongoose");
const PrivateLessonReport = require("../models/privateLessonReportSchema.js");
const Teacher = require("../models/teacherSchema.js");

const normalizeText = (value) => (
    typeof value === "string" ? value.trim() : ""
);

const normalizeDate = (value) => {
    const text = normalizeText(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
};

const normalizeRating = (value) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return 3;
    return Math.min(Math.max(Math.round(number), 1), 5);
};

const buildReportPayload = async (body, fallbackTeacherId = "") => {
    const teacherId = normalizeText(body.teacherId || body.teacher || fallbackTeacherId);
    const teacher = mongoose.Types.ObjectId.isValid(teacherId)
        ? await Teacher.findById(teacherId).select("name school")
        : null;
    const ratings = body.ratings && typeof body.ratings === "object" ? body.ratings : {};

    return {
        student: mongoose.Types.ObjectId.isValid(body.student) ? body.student : undefined,
        studentName: normalizeText(body.studentName),
        teacher: teacher?._id,
        teacherName: normalizeText(body.teacherName) || teacher?.name || "",
        danceClass: mongoose.Types.ObjectId.isValid(body.danceClass || body.classId) ? (body.danceClass || body.classId) : undefined,
        className: normalizeText(body.className),
        school: mongoose.Types.ObjectId.isValid(body.school || body.adminID) ? (body.school || body.adminID) : teacher?.school,
        lessonDate: normalizeDate(body.lessonDate),
        lessonTime: normalizeText(body.lessonTime),
        focusArea: normalizeText(body.focusArea),
        actionIssue: normalizeText(body.actionIssue),
        technicalDetail: normalizeText(body.technicalDetail),
        nextGoal: normalizeText(body.nextGoal),
        parentSummary: normalizeText(body.parentSummary),
        ratings: {
            bodyControl: normalizeRating(ratings.bodyControl),
            rhythm: normalizeRating(ratings.rhythm),
            detail: normalizeRating(ratings.detail),
        },
        status: normalizeText(body.status) === "ready" ? "ready" : "draft",
    };
};

const sendValidationError = (res, payload) => {
    if (!payload.studentName) {
        res.status(400).send({ message: "请填写学生姓名" });
        return true;
    }
    if (!payload.lessonDate) {
        res.status(400).send({ message: "请填写有效上课日期" });
        return true;
    }
    return false;
};

const getTeacherPrivateLessonReports = async (req, res) => {
    try {
        const teacherId = normalizeText(req.params.teacherId || req.query.teacherId);
        if (!mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(400).send({ message: "教师ID格式非法" });
        }

        const reports = await PrivateLessonReport.find({ teacher: teacherId })
            .populate("teacher", "name email")
            .populate("school", "schoolName")
            .sort({ lessonDate: -1, updatedAt: -1 });

        return res.send({ success: true, data: reports });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getAdminPrivateLessonReports = async (req, res) => {
    try {
        const reports = await PrivateLessonReport.find({})
            .populate("teacher", "name email")
            .populate("school", "schoolName")
            .sort({ lessonDate: -1, updatedAt: -1 });

        return res.send({ success: true, data: reports });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const createPrivateLessonReport = async (req, res) => {
    try {
        const payload = await buildReportPayload(req.body, req.params.teacherId);
        if (sendValidationError(res, payload)) return;

        const report = await PrivateLessonReport.create(payload);
        const populated = await PrivateLessonReport.findById(report._id)
            .populate("teacher", "name email")
            .populate("school", "schoolName");

        return res.status(201).send({ success: true, data: populated });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const updatePrivateLessonReport = async (req, res) => {
    try {
        const payload = await buildReportPayload(req.body, req.params.teacherId);
        if (sendValidationError(res, payload)) return;

        const report = await PrivateLessonReport.findByIdAndUpdate(
            req.params.id,
            payload,
            { new: true }
        )
            .populate("teacher", "name email")
            .populate("school", "schoolName");

        if (!report) {
            return res.status(404).send({ message: "未找到私教课成长报告" });
        }

        return res.send({ success: true, data: report });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const deletePrivateLessonReport = async (req, res) => {
    try {
        const report = await PrivateLessonReport.findByIdAndDelete(req.params.id);
        if (!report) {
            return res.status(404).send({ message: "未找到私教课成长报告" });
        }
        return res.send({ success: true, message: "私教课成长报告已删除" });
    } catch (err) {
        return res.status(500).json(err);
    }
};

module.exports = {
    getTeacherPrivateLessonReports,
    getAdminPrivateLessonReports,
    createPrivateLessonReport,
    updatePrivateLessonReport,
    deletePrivateLessonReport,
};
