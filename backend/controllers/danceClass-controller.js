const DanceClass = require('../models/danceClassSchema.js');
const Student = require('../models/studentSchema.js');

const validScheduleDays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

const normalizeScheduleDays = (days) => {
    if (!Array.isArray(days)) return [];
    return days.filter((day) => validScheduleDays.includes(day));
};

const danceClassCreate = async (req, res) => {
    try {
        const danceClass = new DanceClass({
            danceClassName: req.body.danceClassName,
            danceStyle: req.body.danceStyle,
            level: req.body.level,
            scheduleDays: normalizeScheduleDays(req.body.scheduleDays),
            startTime: req.body.startTime || '',
            endTime: req.body.endTime || '',
            school: req.body.adminID,
        });
        const existingClass = await DanceClass.findOne({
            danceClassName: req.body.danceClassName,
            school: req.body.adminID,
        });
        if (existingClass) {
            res.send({ message: '该班级名已存在' });
        } else {
            const result = await danceClass.save();
            res.send(result);
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const danceClassList = async (req, res) => {
    try {
        let classes = await DanceClass.find({ school: req.params.id });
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
        let danceClass = await DanceClass.findById(req.params.id);
        if (danceClass) {
            danceClass = await danceClass.populate("school", "schoolName");
            res.send(danceClass);
        } else {
            res.send({ message: '未找到该班级' });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getDanceClassStudents = async (req, res) => {
    try {
        let students = await Student.find({ danceClass: req.params.id })
            .populate("danceClass", "danceClassName danceStyle level scheduleDays startTime endTime");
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
    danceClassList,
    getDanceClassDetail,
    getDanceClassStudents,
    deleteDanceClass,
};
