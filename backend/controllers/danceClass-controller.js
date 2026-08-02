const mongoose = require('mongoose');
const DanceClass = require('../models/danceClassSchema.js');
const Student = require('../models/studentSchema.js');
const StudentProgress = require('../models/studentProgressSchema.js');
const Admin = require('../models/adminSchema.js');
const Teacher = require('../models/teacherSchema.js');

const validScheduleDays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const studentProjects = ['', '拉丁舞', '芭蕾', '街舞', '中国舞', '爵士舞', '其他'];

const normalizeScheduleDays = (days) => {
    if (!Array.isArray(days)) return [];
    return days.filter((day) => validScheduleDays.includes(day));
};

const normalizeWeeklyScheduleSlots = (slots) => {
    if (!Array.isArray(slots)) return [];
    return slots
        .map((slot) => ({
            dayOfWeek: validScheduleDays.includes(slot?.dayOfWeek) ? slot.dayOfWeek : '',
            startTime: typeof slot?.startTime === 'string' ? slot.startTime : '',
            endTime: typeof slot?.endTime === 'string' ? slot.endTime : '',
        }))
        .filter((slot) => slot.dayOfWeek && slot.startTime && slot.endTime);
};

const getId = (value) => {
    if (!value) return '';
    if (typeof value === 'object') return value._id || value.id || '';
    return value;
};

const normalizeIdentityText = (value) => (
    typeof value === 'string' ? value.trim() : ''
);

const getTrustedTeacherWorkspaceContext = (req) => ({
    teacherId: normalizeIdentityText(getId(req.workspaceContext?.legacy?.teacherId)),
    schoolId: normalizeIdentityText(getId(req.workspaceContext?.legacy?.schoolId)),
});

const resolveTeacherIdentityIds = async ({ id, email, name }) => {
    const teacherIds = new Set();
    const rawId = normalizeIdentityText(getId(id));
    const rawEmail = normalizeIdentityText(email).toLowerCase();
    const rawName = normalizeIdentityText(name);

    if (mongoose.Types.ObjectId.isValid(rawId)) {
        teacherIds.add(rawId);
    }

    const teacherQuery = [];
    if (mongoose.Types.ObjectId.isValid(rawId)) {
        teacherQuery.push({ _id: rawId });
    } else if (rawId) {
        teacherQuery.push({ email: rawId.toLowerCase() }, { name: rawId });
    }
    if (rawEmail) teacherQuery.push({ email: rawEmail });
    if (rawName) teacherQuery.push({ name: rawName });

    if (teacherQuery.length > 0) {
        const teachers = await Teacher.find({ $or: teacherQuery }).select('_id');
        teachers.forEach((teacher) => teacherIds.add(teacher._id.toString()));
    }

    return Array.from(teacherIds);
};

const danceClassCreate = async (req, res) => {
    try {
        const danceClassName = typeof req.body.danceClassName === 'string' ? req.body.danceClassName.trim() : '';
        const danceStyle = typeof req.body.danceStyle === 'string' ? req.body.danceStyle.trim() : '';
        const level = typeof req.body.level === 'string' ? req.body.level.trim() : '';
        const school = req.body.school || req.body.adminID;
        const teacher = req.body.teacher || '';
        const hasWeeklyScheduleSlots = Array.isArray(req.body.weeklyScheduleSlots);
        const weeklyScheduleSlots = normalizeWeeklyScheduleSlots(req.body.weeklyScheduleSlots);
        const scheduleDays = normalizeScheduleDays(req.body.scheduleDays);
        const startTime = typeof req.body.startTime === 'string' ? req.body.startTime : '';
        const endTime = typeof req.body.endTime === 'string' ? req.body.endTime : '';

        if (!danceClassName || !danceStyle || !level || !school) {
            return res.status(400).send({ message: '请填写班级名称、舞种、级别和所属学校/校区' });
        }

        const schoolExists = await Admin.findById(school);
        if (!schoolExists) {
            return res.status(400).send({ message: '所属学校/校区不存在' });
        }

        let teacherExists = null;
        if (teacher) {
            teacherExists = await Teacher.findById(teacher);
            if (!teacherExists) {
                return res.status(400).send({ message: '授课教师不存在' });
            }
            if (teacherExists.school?.toString() !== school.toString()) {
                return res.status(400).send({ message: '授课教师不属于所选学校/校区' });
            }
        }

        const danceClass = new DanceClass({
            danceClassName,
            danceStyle,
            level,
            scheduleDays,
            weeklyScheduleSlots: hasWeeklyScheduleSlots ? weeklyScheduleSlots : [],
            startTime,
            endTime,
            school,
            ...(teacher ? { teacher } : {}),
        });
        const existingClass = await DanceClass.findOne({
            danceClassName,
            school,
        });
        if (existingClass) {
            return res.status(400).send({ message: '该班级名已存在' });
        }
        const result = await danceClass.save();
        const populated = await DanceClass.findById(result._id)
            .populate("school", "schoolName")
            .populate("teacher", "name email school displayColor");
        return res.status(201).send(populated);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const teacherDanceClassCreate = async (req, res) => {
    try {
        const { teacherId, schoolId } = getTrustedTeacherWorkspaceContext(req);
        const danceClassName = normalizeIdentityText(req.body.danceClassName);
        const danceStyle = normalizeIdentityText(req.body.danceStyle);
        const level = normalizeIdentityText(req.body.level);
        const hasWeeklyScheduleSlots = Array.isArray(req.body.weeklyScheduleSlots);
        const weeklyScheduleSlots = normalizeWeeklyScheduleSlots(req.body.weeklyScheduleSlots);
        const scheduleDays = normalizeScheduleDays(req.body.scheduleDays);
        const startTime = typeof req.body.startTime === 'string' ? req.body.startTime : '';
        const endTime = typeof req.body.endTime === 'string' ? req.body.endTime : '';

        if (!mongoose.Types.ObjectId.isValid(teacherId) || !mongoose.Types.ObjectId.isValid(schoolId)) {
            return res.status(401).send({ message: '教师身份或所属校区无效' });
        }
        if (!danceClassName || !danceStyle || !level) {
            return res.status(400).send({ message: '请填写班级名称、舞种和级别' });
        }
        if (hasWeeklyScheduleSlots && weeklyScheduleSlots.length === 0) {
            return res.status(400).send({ message: '固定课表不能为空' });
        }
        if (!hasWeeklyScheduleSlots && ((scheduleDays.length > 0) !== Boolean(startTime && endTime))) {
            return res.status(400).send({ message: '请同时填写固定上课星期、开始时间和结束时间' });
        }

        const teacher = await Teacher.findOne({ _id: teacherId, school: schoolId, role: 'Teacher' }).select('_id school');
        if (!teacher) return res.status(403).send({ message: '当前老师不属于该校区' });
        const existingClass = await DanceClass.findOne({ danceClassName, school: schoolId });
        if (existingClass) return res.status(400).send({ message: '该班级名已存在' });

        const result = await DanceClass.create({
            danceClassName,
            danceStyle,
            level,
            scheduleDays,
            weeklyScheduleSlots: hasWeeklyScheduleSlots ? weeklyScheduleSlots : [],
            startTime,
            endTime,
            school: schoolId,
            teacher: teacherId,
        });
        const populated = await DanceClass.findById(result._id)
            .populate('school', 'schoolName')
            .populate('teacher', 'name email school displayColor');
        return res.status(201).send(populated);
    } catch (err) {
        return res.status(500).json({ message: '创建班级失败' });
    }
};

const danceClassList = async (req, res) => {
    try {
        let classes = await DanceClass.find({ school: req.params.id })
            .populate("school", "schoolName")
            .populate("teacher", "name email school displayColor");
        if (classes.length > 0) {
            res.send(classes);
        } else {
            res.send({ message: '暂无舞蹈班级' });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const danceClassListAll = async (req, res) => {
    try {
        const schoolId = req.user?.school;
        if (!schoolId) return res.status(403).send({ message: '当前管理员缺少校区归属' });
        const classes = await DanceClass.find({ school: schoolId })
            .select('danceClassName danceStyle level scheduleDays weeklyScheduleSlots startTime endTime school teacher')
            .populate("school", "schoolName")
            .populate("teacher", "name email school displayColor")
            .sort({ updatedAt: -1 });
        if (classes.length > 0) {
            res.send(classes);
        } else {
            res.send({ message: '暂无舞蹈班级' });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getDanceClassDetail = async (req, res) => {
    try {
        const role = req.user?.role;
        const tokenSchool = req.user?.school;
        if (!tokenSchool || !['Admin', 'Teacher'].includes(role)) {
            return res.status(403).send({ message: '无权访问该舞蹈班级' });
        }
        const query = { _id: req.params.id, school: tokenSchool };
        if (role === 'Teacher') query.teacher = req.user.id;
        let danceClass = await DanceClass.findOne(query)
            .select('danceClassName danceStyle level scheduleDays weeklyScheduleSlots startTime endTime school teacher');
        if (danceClass) {
            danceClass = await danceClass.populate("school", "schoolName");
            danceClass = await danceClass.populate("teacher", "name email school displayColor");
            return res.send(danceClass);
        }
        return res.status(403).send({ message: '无权访问该舞蹈班级' });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getDanceClassStudents = async (req, res) => {
    try {
        if (req.user?.role === 'Teacher') {
            const ownedClass = await DanceClass.findOne({ _id: req.params.id, teacher: getId(req.user) }).select('_id');
            if (!ownedClass) return res.status(403).send({ message: '当前老师无权查看该班级学员' });
        }
        let students = await Student.find({ danceClass: req.params.id })
            .populate({
                path: "danceClass",
                select: "danceClassName danceStyle level scheduleDays weeklyScheduleSlots startTime endTime school teacher",
                populate: [
                    { path: "school", select: "schoolName" },
                    { path: "teacher", select: "name email school displayColor" },
                ],
            });
        if (students.length > 0) {
            const modified = students.map((s) => ({ ...s._doc, password: undefined }));
            res.send(modified);
        } else {
            res.send({ message: '该班级暂无学员' });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const updateDanceClassBasicInfo = async (req, res) => {
    try {
        if (!req.params.id) {
            return res.status(400).send({ message: '缺少班级ID' });
        }

        const danceClassName = typeof req.body.danceClassName === 'string' ? req.body.danceClassName.trim() : '';
        const danceStyle = typeof req.body.danceStyle === 'string' ? req.body.danceStyle.trim() : '';
        const level = typeof req.body.level === 'string' ? req.body.level.trim() : '';
        const school = typeof req.body.school === 'string' && req.body.school.trim()
            ? req.body.school.trim()
            : (typeof req.body.school === 'object' && req.body.school?._id ? req.body.school._id : '');
        const teacher = typeof req.body.teacher === 'string' && req.body.teacher.trim()
            ? req.body.teacher.trim()
            : (typeof req.body.teacher === 'object' && req.body.teacher?._id ? req.body.teacher._id : '');

        if (!danceClassName || !danceStyle || !level) {
            return res.status(400).send({ message: '请填写班级名称、舞种和级别' });
        }

        let update = { danceClassName, danceStyle, level };

        if (school) {
            const schoolExists = await Admin.findById(school);
            if (!schoolExists) {
                return res.status(400).send({ message: '所属学校不存在' });
            }
            update.school = school;
        }

        if (teacher) {
            const teacherExists = await Teacher.findById(teacher);
            if (!teacherExists) {
                return res.status(400).send({ message: '授课教师不存在' });
            }
            update.teacher = teacher;
        } else if (Object.prototype.hasOwnProperty.call(req.body, 'teacher')) {
            update.$unset = { teacher: '' };
        }

        const duplicateQuery = {
            _id: { $ne: req.params.id },
            danceClassName,
        };
        if (school) duplicateQuery.school = school;

        const existingClass = await DanceClass.findOne(duplicateQuery);

        if (existingClass) {
            return res.status(400).send({ message: '该班级名已存在' });
        }

        const updated = await DanceClass.findOneAndUpdate(
            { _id: req.params.id },
            update,
            { new: true, runValidators: true }
        )
            .populate("school", "schoolName")
            .populate("teacher", "name email school displayColor");

        if (!updated) {
            return res.status(404).send({ message: '未找到该班级' });
        }

        return res.send(updated);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const createDanceClassStudent = async (req, res) => {
    try {
        if (!req.params.id) {
            return res.status(400).send({ message: '缺少班级ID' });
        }

        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        if (!name) {
            return res.status(400).send({ message: '请填写学生姓名' });
        }

        const adminId = req.user?._id || req.user?.id || req.body.adminID;
        const query = adminId
            ? { _id: req.params.id, school: adminId }
            : { _id: req.params.id };

        const danceClass = await DanceClass.findOne(query);
        if (!danceClass) {
            return res.status(404).send({ message: '未找到该班级' });
        }

        const student = new Student({
            name,
            danceClass: danceClass._id,
            school: danceClass.school,
            gender: typeof req.body.gender === 'string' ? req.body.gender.trim() : '',
            age: typeof req.body.age === 'string' ? req.body.age.trim() : '',
            grade: typeof req.body.grade === 'string' ? req.body.grade.trim() : '',
            guardianName: typeof req.body.guardianName === 'string' ? req.body.guardianName.trim() : '',
            project: studentProjects.includes(req.body.project) ? req.body.project : '',
            status: req.body.status === 'paused' ? 'paused' : 'active',
        });

        let result = await student.save();
        result = await result.populate({
            path: "danceClass",
            select: "danceClassName danceStyle level scheduleDays weeklyScheduleSlots startTime endTime school teacher",
            populate: [
                { path: "school", select: "schoolName" },
                { path: "teacher", select: "name email school displayColor" },
            ],
        });
        const safeStudent = result.toObject();
        delete safeStudent.password;

        return res.status(201).send(safeStudent);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const createTeacherDanceClassStudent = async (req, res) => {
    try {
        if (!req.params.id) {
            return res.status(400).send({ message: '缺少班级ID' });
        }

        const { teacherId, schoolId } = getTrustedTeacherWorkspaceContext(req);
        if (!mongoose.Types.ObjectId.isValid(teacherId) || !mongoose.Types.ObjectId.isValid(schoolId)) {
            return res.status(401).send({ message: '教师身份或所属校区无效' });
        }

        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        if (!name) {
            return res.status(400).send({ message: '请填写学生姓名' });
        }

        const danceClass = await DanceClass.findOne({
            _id: req.params.id,
            teacher: teacherId,
            school: schoolId,
        });
        if (!danceClass) {
            return res.status(403).send({ message: '当前老师无权给该班级添加学生' });
        }

        const student = new Student({
            name,
            danceClass: danceClass._id,
            school: danceClass.school,
            gender: typeof req.body.gender === 'string' ? req.body.gender.trim() : '',
            age: typeof req.body.age === 'string' ? req.body.age.trim() : '',
            grade: typeof req.body.grade === 'string' ? req.body.grade.trim() : '',
            guardianName: typeof req.body.guardianName === 'string' ? req.body.guardianName.trim() : '',
            project: studentProjects.includes(req.body.project) ? req.body.project : '',
            status: req.body.status === 'paused' ? 'paused' : 'active',
        });

        let result = await student.save();
        result = await result.populate({
            path: "danceClass",
            select: "danceClassName danceStyle level scheduleDays weeklyScheduleSlots startTime endTime school teacher",
            populate: [
                { path: "school", select: "schoolName" },
                { path: "teacher", select: "name email school displayColor" },
            ],
        });
        const safeStudent = result.toObject();
        delete safeStudent.password;

        return res.status(201).send(safeStudent);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const updateDanceClassSchedule = async (req, res) => {
    try {
        if (!req.params.id) {
            return res.status(400).send({ message: '缺少班级ID' });
        }

        const hasWeeklyScheduleSlots = Array.isArray(req.body.weeklyScheduleSlots);
        const weeklyScheduleSlots = normalizeWeeklyScheduleSlots(req.body.weeklyScheduleSlots);
        const scheduleDays = normalizeScheduleDays(req.body.scheduleDays);
        const startTime = typeof req.body.startTime === 'string' ? req.body.startTime : '';
        const endTime = typeof req.body.endTime === 'string' ? req.body.endTime : '';

        if (hasWeeklyScheduleSlots) {
            if (weeklyScheduleSlots.length === 0) {
                return res.status(400).send({ message: '请填写固定上课星期、开始时间和结束时间' });
            }
        } else if (scheduleDays.length === 0 || !startTime || !endTime) {
            return res.status(400).send({ message: '请填写固定上课星期、开始时间和结束时间' });
        }

        const adminId = req.user?._id || req.user?.id;
        const query = adminId
            ? { _id: req.params.id, school: adminId }
            : { _id: req.params.id };

        const updated = await DanceClass.findOneAndUpdate(
            query,
            hasWeeklyScheduleSlots
                ? { weeklyScheduleSlots }
                : { scheduleDays, startTime, endTime },
            { new: true, runValidators: true }
        );

        if (!updated) {
            return res.status(404).send({ message: '未找到该班级' });
        }

        return res.send(updated);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const teacherUpdateDanceClassSchedule = async (req, res) => {
    try {
        const { teacherId, schoolId } = getTrustedTeacherWorkspaceContext(req);
        if (!mongoose.Types.ObjectId.isValid(teacherId) || !mongoose.Types.ObjectId.isValid(schoolId)) {
            return res.status(401).send({ message: '教师身份或所属校区无效' });
        }
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send({ message: '班级标识格式非法' });
        }
        const danceClass = await DanceClass.findOne({ _id: req.params.id, teacher: teacherId, school: schoolId });
        if (!danceClass) return res.status(403).send({ message: '当前老师无权修改该班级课表' });

        const hasWeeklyScheduleSlots = Array.isArray(req.body.weeklyScheduleSlots);
        const weeklyScheduleSlots = normalizeWeeklyScheduleSlots(req.body.weeklyScheduleSlots);
        const scheduleDays = normalizeScheduleDays(req.body.scheduleDays);
        const startTime = typeof req.body.startTime === 'string' ? req.body.startTime : '';
        const endTime = typeof req.body.endTime === 'string' ? req.body.endTime : '';
        if (hasWeeklyScheduleSlots && weeklyScheduleSlots.length === 0) {
            return res.status(400).send({ message: '请填写至少一条固定课表' });
        }
        if (!hasWeeklyScheduleSlots && (scheduleDays.length === 0 || !startTime || !endTime)) {
            return res.status(400).send({ message: '请填写固定上课星期、开始时间和结束时间' });
        }

        const update = hasWeeklyScheduleSlots
            ? { weeklyScheduleSlots, scheduleDays: weeklyScheduleSlots.map((slot) => slot.dayOfWeek), startTime: weeklyScheduleSlots[0].startTime, endTime: weeklyScheduleSlots[0].endTime }
            : { scheduleDays, startTime, endTime };
        const updated = await DanceClass.findOneAndUpdate(
            { _id: req.params.id, teacher: teacherId, school: schoolId },
            update,
            { new: true, runValidators: true }
        )
            .populate('school', 'schoolName')
            .populate('teacher', 'name email school displayColor');
        if (!updated) return res.status(403).send({ message: '当前老师无权修改该班级课表' });
        return res.send(updated);
    } catch (err) {
        return res.status(500).json({ message: '更新课表失败' });
    }
};

const teacherDanceClassList = async (req, res) => {
    try {
        const authenticatedTeacherId = String(req.user?.id || req.user?._id || '');
        if (!authenticatedTeacherId) {
            return res.status(401).send({ message: '身份信息无效或已过期' });
        }
        if (String(req.params.teacherId || '') !== authenticatedTeacherId) {
            return res.status(403).send({ message: '只能查看本人课程' });
        }
        const teacherIds = await resolveTeacherIdentityIds({
            id: authenticatedTeacherId,
        });
        if (teacherIds.length === 0) {
            return res.status(400).send({ message: '缺少教师ID' });
        }

        const classes = await DanceClass.find({ teacher: { $in: teacherIds } })
            .populate("school", "schoolName")
            .populate("teacher", "name email school displayColor")
            .sort({ updatedAt: -1 });

        if (classes.length > 0) {
            return res.send(classes);
        }

        return res.send({ message: '暂无分配班级' });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const teacherDeleteDanceClass = async (req, res) => {
    try {
        const teacherId = getId(req.user);
        if (!mongoose.Types.ObjectId.isValid(teacherId) || !mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send({ message: '班级或教师标识格式非法' });
        }

        const danceClass = await DanceClass.findOne({ _id: req.params.id, teacher: teacherId });
        if (!danceClass) return res.status(403).send({ message: '当前老师无权删除该班级' });

        const [studentCount, progressCount] = await Promise.all([
            Student.countDocuments({ danceClass: danceClass._id }),
            StudentProgress.countDocuments({ danceClass: danceClass._id }),
        ]);
        if (studentCount > 0 || progressCount > 0) {
            return res.status(409).send({
                message: `该班级仍有关联数据（${studentCount} 名学生、${progressCount} 条成长记录），请先完成学生和成长记录处理后再删除。`,
            });
        }

        await DanceClass.deleteOne({ _id: danceClass._id });
        return res.send({ message: '班级已删除', id: danceClass._id });
    } catch (err) {
        return res.status(500).json({ message: '删除班级失败' });
    }
};

const deleteDanceClass = async (req, res) => {
    try {
        const deleted = await DanceClass.findByIdAndDelete(req.params.id);
        res.send(deleted);
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = {
    danceClassCreate,
    teacherDanceClassCreate,
    danceClassList,
    danceClassListAll,
    getDanceClassDetail,
    getDanceClassStudents,
    updateDanceClassBasicInfo,
    createDanceClassStudent,
    createTeacherDanceClassStudent,
    updateDanceClassSchedule,
    teacherUpdateDanceClassSchedule,
    teacherDanceClassList,
    teacherDeleteDanceClass,
    deleteDanceClass,
};
