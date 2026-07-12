const mongoose = require("mongoose");
const PrivateLessonReport = require("../models/privateLessonReportSchema.js");
const Teacher = require("../models/teacherSchema.js");
const PrivateLessonSchedule = require("../models/privateLessonScheduleSchema.js");
const { updatePrivateLessonScheduleStatus } = require("./privateLessonSchedule-controller.js");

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

const normalizeStatus = (value) => (
    ["draft", "ready", "review_pending", "approved"].includes(value)
        ? value
        : "draft"
);

const buildReportPayload = async (body, fallbackTeacherId = "") => {
    const teacherId = normalizeText(body.teacherId || body.teacher || fallbackTeacherId);
    const scheduleId = normalizeText(body.schedule || body.scheduleId);
    const schedule = mongoose.Types.ObjectId.isValid(scheduleId)
        ? await PrivateLessonSchedule.findById(scheduleId)
        : null;
    const teacher = mongoose.Types.ObjectId.isValid(teacherId)
        ? await Teacher.findById(teacherId).select("name school")
        : schedule?.teacher && mongoose.Types.ObjectId.isValid(schedule.teacher)
            ? await Teacher.findById(schedule.teacher).select("name school")
        : null;
    const ratings = body.ratings && typeof body.ratings === "object" ? body.ratings : {};

    return {
        schedule: schedule?._id,
        student: mongoose.Types.ObjectId.isValid(body.student) ? body.student : undefined,
        studentName: normalizeText(body.studentName) || schedule?.studentName || "",
        teacher: teacher?._id,
        teacherName: normalizeText(body.teacherName) || schedule?.teacherName || teacher?.name || "",
        danceClass: mongoose.Types.ObjectId.isValid(body.danceClass || body.classId) ? (body.danceClass || body.classId) : schedule?.danceClass,
        className: normalizeText(body.className) || schedule?.className || "",
        school: mongoose.Types.ObjectId.isValid(body.school || body.adminID) ? (body.school || body.adminID) : (schedule?.school || teacher?.school),
        lessonDate: normalizeDate(body.lessonDate) || schedule?.lessonDate || "",
        lessonTime: normalizeText(body.lessonTime) || (schedule ? `${schedule.startTime}-${schedule.endTime}` : ""),
        focusArea: normalizeText(body.focusArea),
        actionIssue: normalizeText(body.actionIssue),
        technicalDetail: normalizeText(body.technicalDetail),
        professionalObservation: normalizeText(body.professionalObservation),
        nextGoal: normalizeText(body.nextGoal),
        parentSummary: normalizeText(body.parentSummary),
        ratings: {
            bodyControl: normalizeRating(ratings.bodyControl),
            rhythm: normalizeRating(ratings.rhythm),
            detail: normalizeRating(ratings.detail),
        },
        status: normalizeStatus(body.status),
    };
};

const updateLinkedScheduleStatus = async (report) => {
    if (!report?.schedule) return;
    if (report.status === "approved") {
        await updatePrivateLessonScheduleStatus(report.schedule, "approved");
        return;
    }
    if (report.status === "review_pending" || report.status === "ready") {
        await updatePrivateLessonScheduleStatus(report.schedule, "review_pending");
        return;
    }
    await updatePrivateLessonScheduleStatus(report.schedule, "report_pending");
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

const getTeacherIdentity = (req) => (
    req.user?.role === "Teacher"
        ? normalizeText(req.user?.id || req.user?._id)
        : ""
);

const getOwnedTeacherSchedule = async (req, scheduleId) => {
    const teacherId = getTeacherIdentity(req);
    if (!teacherId) return null;
    if (!mongoose.Types.ObjectId.isValid(scheduleId)) return undefined;
    return PrivateLessonSchedule.findOne({
        _id: scheduleId,
        teacher: teacherId,
        ...(req.user?.school ? { school: req.user.school } : {}),
    });
};

const applyTrustedSchedule = (payload, schedule, teacherId) => ({
    ...payload,
    schedule: schedule._id,
    student: schedule.student,
    studentName: schedule.studentName,
    teacher: teacherId,
    teacherName: schedule.teacherName || payload.teacherName,
    danceClass: schedule.danceClass,
    className: schedule.className,
    school: schedule.school,
    lessonDate: schedule.lessonDate,
    lessonTime: `${schedule.startTime}-${schedule.endTime}`,
});

const getTeacherPrivateLessonReports = async (req, res) => {
    try {
        const teacherId = getTeacherIdentity(req) || normalizeText(req.params.teacherId || req.query.teacherId);
        if (!mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(400).send({ message: "教师ID格式非法" });
        }

        const reports = await PrivateLessonReport.find({ teacher: teacherId, ...(req.user?.school ? { school: req.user.school } : {}) })
            .populate("schedule", "lessonDate startTime endTime status")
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
            .populate("schedule", "lessonDate startTime endTime status")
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
        const jwtTeacherId = getTeacherIdentity(req);
        const scheduleId = normalizeText(req.body.schedule || req.body.scheduleId);
        const ownedSchedule = jwtTeacherId ? await getOwnedTeacherSchedule(req, scheduleId) : null;
        if (jwtTeacherId && ownedSchedule === undefined) return res.status(400).send({ message: "请选择有效的本人私教排课" });
        if (jwtTeacherId && !ownedSchedule) return res.status(403).send({ message: "只能为本人私教排课提交成长报告" });
        let payload = await buildReportPayload({ ...req.body, teacherId: jwtTeacherId || req.body.teacherId }, jwtTeacherId || req.params.teacherId);
        if (jwtTeacherId) payload = applyTrustedSchedule(payload, ownedSchedule, jwtTeacherId);
        if (sendValidationError(res, payload)) return;
        if (jwtTeacherId && String(payload.teacher) !== String(jwtTeacherId)) return res.status(403).send({ message: "只能提交自己的私教成长报告" });

        const report = await PrivateLessonReport.create(payload);
        await updateLinkedScheduleStatus(report);
        const populated = await PrivateLessonReport.findById(report._id)
            .populate("schedule", "lessonDate startTime endTime status")
            .populate("teacher", "name email")
            .populate("school", "schoolName");

        return res.status(201).send({ success: true, data: populated });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const updatePrivateLessonReport = async (req, res) => {
    try {
        const jwtTeacherId = getTeacherIdentity(req);
        const existing = jwtTeacherId ? await PrivateLessonReport.findOne({ _id: req.params.id, teacher: jwtTeacherId, ...(req.user?.school ? { school: req.user.school } : {}) }) : null;
        if (jwtTeacherId && !existing) return res.status(404).send({ message: "未找到本人私教成长报告" });
        const scheduleId = normalizeText(req.body.schedule || req.body.scheduleId || existing?.schedule);
        const ownedSchedule = jwtTeacherId ? await getOwnedTeacherSchedule(req, scheduleId) : null;
        if (jwtTeacherId && ownedSchedule === undefined) return res.status(400).send({ message: "请选择有效的本人私教排课" });
        if (jwtTeacherId && !ownedSchedule) return res.status(403).send({ message: "只能为本人私教排课更新成长报告" });
        let payload = await buildReportPayload({ ...req.body, scheduleId, teacherId: jwtTeacherId || req.body.teacherId }, jwtTeacherId || req.params.teacherId);
        if (jwtTeacherId) payload = applyTrustedSchedule(payload, ownedSchedule, jwtTeacherId);
        if (sendValidationError(res, payload)) return;

        const report = await PrivateLessonReport.findByIdAndUpdate(
            req.params.id,
            payload,
            { new: true }
        )
            .populate("schedule", "lessonDate startTime endTime status")
            .populate("teacher", "name email")
            .populate("school", "schoolName");

        if (!report) {
            return res.status(404).send({ message: "未找到私教课成长报告" });
        }

        await updateLinkedScheduleStatus(report);

        return res.send({ success: true, data: report });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const deletePrivateLessonReport = async (req, res) => {
    try {
        const jwtTeacherId = getTeacherIdentity(req);
        const report = jwtTeacherId
            ? await PrivateLessonReport.findOneAndDelete({ _id: req.params.id, teacher: jwtTeacherId, ...(req.user?.school ? { school: req.user.school } : {}) })
            : await PrivateLessonReport.findByIdAndDelete(req.params.id);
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
