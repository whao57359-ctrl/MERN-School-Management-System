const mongoose = require("mongoose");
const PrivateLessonReport = require("../models/privateLessonReportSchema.js");
const Teacher = require("../models/teacherSchema.js");
const PrivateLessonSchedule = require("../models/privateLessonScheduleSchema.js");
const { updatePrivateLessonScheduleStatus } = require("./privateLessonSchedule-controller.js");

const normalizeText = (value) => (
    typeof value === "string" ? value.trim() : ""
);

const normalizeLimitedText = (value, limit) => normalizeText(value).slice(0, limit);

const normalizeTextList = (value, limit = 20, itemLimit = 80) => [...new Set(
    (Array.isArray(value) ? value : [])
        .map((item) => normalizeLimitedText(item, itemLimit))
        .filter(Boolean)
)].slice(0, limit);

const normalizeLessonActions = (value) => {
    const seen = new Set();
    return (Array.isArray(value) ? value : []).reduce((result, item) => {
        const action = item && typeof item === "object" ? item : { name: item };
        const normalized = {
            actionId: normalizeLimitedText(action.actionId || action.id, 80),
            name: normalizeLimitedText(action.name, 120),
            danceType: normalizeLimitedText(action.danceType, 80),
            category: normalizeLimitedText(action.category, 80),
        };
        if (!normalized.name) return result;
        const key = [normalized.actionId, normalized.name, normalized.danceType, normalized.category].join("|");
        if (seen.has(key) || result.length >= 30) return result;
        seen.add(key);
        result.push(normalized);
        return result;
    }, []);
};

const buildActionKey = (action = {}) => [
    "snapshot-v1",
    normalizeLimitedText(action.danceType, 80),
    normalizeLimitedText(action.category, 80),
    normalizeLimitedText(action.name, 120),
].map((part) => encodeURIComponent(part)).join("|");

const normalizeActionAssessments = (value, allowedActions = []) => {
    const allowedByKey = new Map(allowedActions.map((action) => [buildActionKey(action), action]));
    const seen = new Set();
    return (Array.isArray(value) ? value : []).reduce((result, raw = {}) => {
        const actionKey = normalizeLimitedText(raw.actionKey, 360) || buildActionKey(raw);
        const allowed = allowedByKey.get(actionKey);
        if (!allowed || seen.has(actionKey) || !["not_started", "learning", "achieved"].includes(raw.status)) return result;
        seen.add(actionKey);
        result.push({
            actionKey,
            actionId: allowed.actionId,
            name: allowed.name,
            danceType: allowed.danceType,
            category: allowed.category,
            status: raw.status,
            hasIssue: raw.hasIssue === true,
            needsReview: raw.needsReview === true,
            note: normalizeLimitedText(raw.note, 240),
        });
        return result;
    }, []);
};

const normalizeFiveDimensionScore = (value) => {
    if (value === "" || value === null || value === undefined) return null;
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0 || number > 100) return null;
    return Math.round(number);
};

const SCORE_FIELDS = ["physical", "flexibility", "coordination", "technique", "performance"];

const normalizeScoresAndEvidence = (rawScores, rawEvidence) => {
    const scores = rawScores && typeof rawScores === "object" ? rawScores : {};
    const evidence = rawEvidence && typeof rawEvidence === "object" ? rawEvidence : {};
    const explicit = evidence.version === "v1"
        && evidence.presence
        && typeof evidence.presence === "object";
    const normalizedScores = {};
    const presence = {};

    SCORE_FIELDS.forEach((key) => {
        const score = normalizeFiveDimensionScore(scores[key]);
        const confirmed = explicit && score !== null && evidence.presence[key] === true;
        normalizedScores[key] = explicit && !confirmed ? null : score;
        presence[key] = confirmed;
    });
    const hasConfirmedScore = Object.values(presence).some(Boolean);

    return {
        scores: normalizedScores,
        scoreEvidence: {
            version: explicit ? "v1" : "",
            source: explicit ? (hasConfirmedScore ? "teacher_explicit" : "") : "legacy_unknown",
            presence,
        },
    };
};

const normalizePrivateLessonReportForResponse = (report) => {
    if (!report) return report;
    const value = typeof report.toObject === "function" ? report.toObject() : { ...report };
    const normalized = normalizeScoresAndEvidence(value.scores, value.scoreEvidence);
    return { ...value, ...normalized };
};

const normalizeLessonContent = (value) => {
    const content = value && typeof value === "object" ? value : {};
    return {
        danceTypes: normalizeTextList(content.danceTypes),
        actions: normalizeLessonActions(content.actions),
        trainingFocus: normalizeLimitedText(content.trainingFocus, 500),
        fitnessItems: normalizeTextList(content.fitnessItems, 20, 120),
    };
};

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
    const lessonContent = normalizeLessonContent(body.lessonContent);
    const normalizedScoreData = normalizeScoresAndEvidence(body.scores, body.scoreEvidence);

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
        lessonContent,
        actionAssessments: normalizeActionAssessments(body.actionAssessments, lessonContent.actions),
        scores: normalizedScoreData.scores,
        scoreEvidence: normalizedScoreData.scoreEvidence,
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

        return res.send({ success: true, data: reports.map(normalizePrivateLessonReportForResponse) });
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

        return res.send({ success: true, data: reports.map(normalizePrivateLessonReportForResponse) });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const createPrivateLessonReport = async (req, res) => {
    let idempotencyFilter = null;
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

        idempotencyFilter = jwtTeacherId
            ? { schedule: ownedSchedule._id, teacher: jwtTeacherId, school: ownedSchedule.school }
            : null;
        const report = jwtTeacherId
            ? await PrivateLessonReport.findOneAndUpdate(
                idempotencyFilter,
                payload,
                { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
            )
            : await PrivateLessonReport.create(payload);
        await updateLinkedScheduleStatus(report);
        const populated = await PrivateLessonReport.findById(report._id)
            .populate("schedule", "lessonDate startTime endTime status")
            .populate("teacher", "name email")
            .populate("school", "schoolName");

        return res.status(201).send({ success: true, data: normalizePrivateLessonReportForResponse(populated) });
    } catch (err) {
        if (err?.code === 11000 && idempotencyFilter) {
            try {
                const existing = await PrivateLessonReport.findOne(idempotencyFilter)
                    .populate("schedule", "lessonDate startTime endTime status")
                    .populate("teacher", "name email")
                    .populate("school", "schoolName");
                if (existing) {
                    await updateLinkedScheduleStatus(existing);
                    return res.status(201).send({ success: true, data: normalizePrivateLessonReportForResponse(existing), idempotentReplay: true });
                }
            } catch (readError) {
                return res.status(500).json(readError);
            }
        }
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
        if (!Object.prototype.hasOwnProperty.call(req.body, "scores") && existing) {
            payload.scores = existing.scores;
            payload.scoreEvidence = existing.scoreEvidence;
        }
        if (!Object.prototype.hasOwnProperty.call(req.body, "ratings") && existing) {
            payload.ratings = existing.ratings;
        }
        if (sendValidationError(res, payload)) return;

        const report = await PrivateLessonReport.findByIdAndUpdate(
            req.params.id,
            payload,
            { new: true, runValidators: true }
        )
            .populate("schedule", "lessonDate startTime endTime status")
            .populate("teacher", "name email")
            .populate("school", "schoolName");

        if (!report) {
            return res.status(404).send({ message: "未找到私教课成长报告" });
        }

        await updateLinkedScheduleStatus(report);

        return res.send({ success: true, data: normalizePrivateLessonReportForResponse(report) });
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
    buildActionKey,
    getTeacherPrivateLessonReports,
    getAdminPrivateLessonReports,
    createPrivateLessonReport,
    updatePrivateLessonReport,
    deletePrivateLessonReport,
    normalizeActionAssessments,
    normalizePrivateLessonReportForResponse,
    normalizeScoresAndEvidence,
};
