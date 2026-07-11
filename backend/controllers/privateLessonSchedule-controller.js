const mongoose = require("mongoose");
const PrivateLessonSchedule = require("../models/privateLessonScheduleSchema.js");
const Teacher = require("../models/teacherSchema.js");
const Student = require("../models/studentSchema.js");
const DanceClass = require("../models/danceClassSchema.js");

const normalizeText = (value) => (
    typeof value === "string" ? value.trim() : ""
);

const normalizeDate = (value) => {
    const text = normalizeText(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
};

const normalizeTime = (value) => {
    const text = normalizeText(value);
    return /^\d{2}:\d{2}$/.test(text) ? text : "";
};

const normalizeStatus = (value) => (
    ["scheduled", "report_pending", "review_pending", "approved"].includes(value)
        ? value
        : "scheduled"
);

const populateSchedule = (query) => query
    .populate("teacher", "name email school")
    .populate("student", "name")
    .populate("danceClass", "danceClassName school")
    .populate("school", "schoolName name");

const buildSchedulePayload = async (body) => {
    const teacherId = normalizeText(body.teacher || body.teacherId);
    const studentId = normalizeText(body.student || body.studentId);
    const classId = normalizeText(body.danceClass || body.classId);
    const teacher = mongoose.Types.ObjectId.isValid(teacherId)
        ? await Teacher.findById(teacherId).select("name school")
        : null;
    const student = mongoose.Types.ObjectId.isValid(studentId)
        ? await Student.findById(studentId).select("name school danceClass")
        : null;
    const danceClass = mongoose.Types.ObjectId.isValid(classId)
        ? await DanceClass.findById(classId).select("danceClassName school")
        : null;
    const school = normalizeText(body.school || body.adminID) || teacher?.school || student?.school || danceClass?.school;

    return {
        student: student?._id,
        studentName: normalizeText(body.studentName) || student?.name || "",
        teacher: teacher?._id,
        teacherName: normalizeText(body.teacherName) || teacher?.name || "",
        danceClass: danceClass?._id,
        className: danceClass ? danceClass.danceClassName : normalizeText(body.className),
        school,
        lessonDate: normalizeDate(body.lessonDate),
        startTime: normalizeTime(body.startTime),
        endTime: normalizeTime(body.endTime),
        status: normalizeStatus(body.status),
        note: normalizeText(body.note),
    };
};

const validateSchedulePayload = (res, payload) => {
    if (!payload.studentName) {
        res.status(400).send({ message: "请填写学生姓名" });
        return true;
    }
    if (!payload.teacher) {
        res.status(400).send({ message: "请选择私教老师" });
        return true;
    }
    if (!payload.school || !mongoose.Types.ObjectId.isValid(payload.school)) {
        res.status(400).send({ message: "请选择所属校区" });
        return true;
    }
    if (!payload.lessonDate || !payload.startTime || !payload.endTime) {
        res.status(400).send({ message: "请填写有效上课日期和时间" });
        return true;
    }
    if (payload.startTime >= payload.endTime) {
        res.status(400).send({ message: "结束时间必须晚于开始时间" });
        return true;
    }
    return false;
};

const getAdminPrivateLessonSchedules = async (req, res) => {
    try {
        const schedules = await populateSchedule(
            PrivateLessonSchedule.find({}).sort({ lessonDate: 1, startTime: 1, updatedAt: -1 })
        );
        return res.send({ success: true, data: schedules });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getTeacherPrivateLessonSchedules = async (req, res) => {
    try {
        const jwtTeacherId = req.user?.role === "Teacher"
            ? normalizeText(req.user?.id || req.user?._id)
            : "";
        const teacherId = jwtTeacherId || normalizeText(req.params.teacherId || req.query.teacherId);
        if (!mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(400).send({ message: "教师ID格式非法" });
        }

        const schedules = await populateSchedule(
            PrivateLessonSchedule.find({ teacher: teacherId, ...(req.user?.school ? { school: req.user.school } : {}) }).sort({ lessonDate: 1, startTime: 1, updatedAt: -1 })
        );
        return res.send({ success: true, data: schedules });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getTeacherIdentity = (req) => (
    req.user?.role === "Teacher"
        ? normalizeText(req.user?.id || req.user?._id)
        : ""
);

const validateTeacherStudent = async (teacherId, schoolId, studentId) => {
    if (!mongoose.Types.ObjectId.isValid(studentId)) return false;
    const student = await Student.findOne({ _id: studentId, school: schoolId }).select('_id danceClass');
    if (!student?.danceClass) return false;
    const danceClass = await DanceClass.findOne({ _id: student.danceClass, teacher: teacherId, school: schoolId }).select('_id');
    return Boolean(danceClass);
};

const createTeacherPrivateLessonSchedule = async (req, res) => {
    try {
        const teacherId = getTeacherIdentity(req);
        const schoolId = normalizeText(req.user?.school);
        if (!mongoose.Types.ObjectId.isValid(teacherId) || !mongoose.Types.ObjectId.isValid(schoolId)) {
            return res.status(403).send({ message: "老师身份或校区信息不可用" });
        }
        const payload = await buildSchedulePayload({ ...req.body, teacher: teacherId, teacherId, school: schoolId });
        if (validateSchedulePayload(res, payload)) return;
        if (!payload.student || !(await validateTeacherStudent(teacherId, schoolId, payload.student))) {
            return res.status(403).send({ message: "请选择当前老师负责班级中的学员" });
        }
        const schedule = await PrivateLessonSchedule.create(payload);
        const populated = await populateSchedule(PrivateLessonSchedule.findById(schedule._id));
        return res.status(201).send({ success: true, data: populated });
    } catch (err) {
        return res.status(500).json({ message: "私教排课创建失败" });
    }
};

const updateTeacherPrivateLessonSchedule = async (req, res) => {
    try {
        const teacherId = getTeacherIdentity(req);
        const schoolId = normalizeText(req.user?.school);
        const existing = await PrivateLessonSchedule.findOne({ _id: req.params.id, teacher: teacherId, school: schoolId });
        if (!existing) return res.status(404).send({ message: "未找到本人私教排课" });
        const payload = await buildSchedulePayload({ ...req.body, teacher: teacherId, teacherId, school: schoolId });
        if (validateSchedulePayload(res, payload)) return;
        if (!payload.student || !(await validateTeacherStudent(teacherId, schoolId, payload.student))) {
            return res.status(403).send({ message: "请选择当前老师负责班级中的学员" });
        }
        const schedule = await populateSchedule(PrivateLessonSchedule.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true }));
        return res.send({ success: true, data: schedule });
    } catch (err) {
        return res.status(500).json({ message: "私教排课更新失败" });
    }
};

const deleteTeacherPrivateLessonSchedule = async (req, res) => {
    try {
        const teacherId = getTeacherIdentity(req);
        const schoolId = normalizeText(req.user?.school);
        const schedule = await PrivateLessonSchedule.findOneAndDelete({ _id: req.params.id, teacher: teacherId, school: schoolId });
        if (!schedule) return res.status(404).send({ message: "未找到本人私教排课" });
        return res.send({ success: true, message: "私教课排课已删除" });
    } catch (err) {
        return res.status(500).json({ message: "私教排课删除失败" });
    }
};

const createPrivateLessonSchedule = async (req, res) => {
    try {
        const payload = await buildSchedulePayload(req.body);
        if (validateSchedulePayload(res, payload)) return;

        const schedule = await PrivateLessonSchedule.create(payload);
        const populated = await populateSchedule(PrivateLessonSchedule.findById(schedule._id));
        return res.status(201).send({ success: true, data: populated });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const updatePrivateLessonSchedule = async (req, res) => {
    try {
        const payload = await buildSchedulePayload(req.body);
        if (validateSchedulePayload(res, payload)) return;

        const schedule = await populateSchedule(
            PrivateLessonSchedule.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true })
        );
        if (!schedule) {
            return res.status(404).send({ message: "未找到私教课排课" });
        }
        return res.send({ success: true, data: schedule });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const updatePrivateLessonScheduleStatus = async (scheduleId, status) => {
    if (!mongoose.Types.ObjectId.isValid(scheduleId)) return null;
    return PrivateLessonSchedule.findByIdAndUpdate(
        scheduleId,
        { status: normalizeStatus(status) },
        { new: true }
    );
};

const deletePrivateLessonSchedule = async (req, res) => {
    try {
        const schedule = await PrivateLessonSchedule.findByIdAndDelete(req.params.id);
        if (!schedule) {
            return res.status(404).send({ message: "未找到私教课排课" });
        }
        return res.send({ success: true, message: "私教课排课已删除" });
    } catch (err) {
        return res.status(500).json(err);
    }
};

module.exports = {
    getAdminPrivateLessonSchedules,
    getTeacherPrivateLessonSchedules,
    createTeacherPrivateLessonSchedule,
    updateTeacherPrivateLessonSchedule,
    deleteTeacherPrivateLessonSchedule,
    createPrivateLessonSchedule,
    updatePrivateLessonSchedule,
    updatePrivateLessonScheduleStatus,
    deletePrivateLessonSchedule,
};
