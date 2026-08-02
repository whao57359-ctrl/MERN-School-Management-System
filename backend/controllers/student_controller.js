const bcrypt = require('bcrypt');
const generateToken = require('../utils/generateToken');
const Student = require('../models/studentSchema.js');
const Subject = require('../models/subjectSchema.js');
const Admin = require('../models/adminSchema.js');
const DanceClass = require('../models/danceClassSchema.js');

const studentProjects = ['', '拉丁舞', '芭蕾', '街舞', '中国舞', '爵士舞', '其他'];

const getId = (value) => {
    if (!value) return '';
    if (typeof value === 'object') return value._id || value.id || '';
    return value;
};

const getTrustedTeacherWorkspaceContext = (req) => ({
    teacherId: String(getId(req.workspaceContext?.legacy?.teacherId) || '').trim(),
    schoolId: String(getId(req.workspaceContext?.legacy?.schoolId) || '').trim(),
});

const getSafeDanceStudentFields = (body) => ({
    name: typeof body.name === 'string' ? body.name.trim() : '',
    gender: typeof body.gender === 'string' ? body.gender.trim() : '',
    age: typeof body.age === 'string' ? body.age.trim() : '',
    grade: typeof body.grade === 'string' ? body.grade.trim() : '',
    guardianName: typeof body.guardianName === 'string' ? body.guardianName.trim() : '',
    project: studentProjects.includes(body.project) ? body.project : '',
    status: body.status === 'paused' ? 'paused' : 'active',
    school: getId(body.school),
    danceClass: getId(body.danceClass),
});

const populateDanceStudent = (query) => query
    .populate('school', 'schoolName name')
    .populate({
        path: 'danceClass',
        select: 'danceClassName danceStyle level school teacher scheduleDays weeklyScheduleSlots startTime endTime',
        populate: [
            { path: 'school', select: 'schoolName name' },
            { path: 'teacher', select: 'name email school' },
        ],
    });

const validateDanceStudentBindings = async ({ school, danceClass }) => {
    if (!school) {
        return { message: '请选择所属学校/校区' };
    }
    if (!danceClass) {
        return { message: '请选择所属舞蹈班级' };
    }

    const schoolExists = await Admin.findById(school);
    if (!schoolExists) {
        return { message: '所属学校/校区不存在' };
    }

    const classExists = await DanceClass.findById(danceClass);
    if (!classExists) {
        return { message: '所属舞蹈班级不存在' };
    }

    if (classExists.school.toString() !== school.toString()) {
        return { message: '所选班级不属于该学校/校区' };
    }

    return { schoolExists, classExists };
};

const studentRegister = async (req, res) => {
    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPass = await bcrypt.hash(req.body.password, salt);

        const existingStudent = await Student.findOne({
            rollNum: req.body.rollNum,
            school: req.body.adminID,
            sclassName: req.body.sclassName,
        });

        if (existingStudent) {
            res.send({ message: 'Roll Number already exists' });
        }
        else {
            const student = new Student({
                ...req.body,
                school: req.body.adminID,
                password: hashedPass
            });

            let result = await student.save();

            result.password = undefined;
            res.send(result);
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const studentLogIn = async (req, res) => {
    try {
        let student = await Student.findOne({ rollNum: req.body.rollNum, name: req.body.studentName });
        if (student) {
            const validated = await bcrypt.compare(req.body.password, student.password);
            if (validated) {
                student = await student.populate("school", "schoolName")
                student = await student.populate("sclassName", "sclassName")
                student.password = undefined;
                student.examResult = undefined;
                student.attendance = undefined;
                const token = generateToken(student, "Student");
                const studentObj = student.toObject();
                delete studentObj.password;
                res.send({ ...studentObj, token });
            } else {
                res.send({ message: "Invalid password" });
            }
        } else {
            res.send({ message: "Student not found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getStudents = async (req, res) => {
    try {
        let students = await Student.find({ school: req.params.id }).populate("sclassName", "sclassName");
        if (students.length > 0) {
            let modifiedStudents = students.map((student) => {
                return { ...student._doc, password: undefined };
            });
            res.send(modifiedStudents);
        } else {
            res.send({ message: "No students found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getDanceStudents = async (req, res) => {
    try {
        const schoolId = req.user?.school;
        if (!schoolId) return res.status(403).send({ message: '当前管理员缺少校区归属' });
        const students = await populateDanceStudent(
            Student.find({ school: schoolId, danceClass: { $exists: true, $ne: null } })
                .select('name gender age grade guardianName project status role school danceClass')
                .sort({ updatedAt: -1, name: 1 })
        );

        const safeStudents = students.map((student) => {
            const studentObject = student.toObject();
            delete studentObject.password;
            return studentObject;
        });

        return res.send(safeStudents);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const createDanceStudent = async (req, res) => {
    try {
        const fields = getSafeDanceStudentFields(req.body);

        if (!fields.name) {
            return res.status(400).send({ message: '请填写学生姓名' });
        }

        const validation = await validateDanceStudentBindings(fields);
        if (validation.message) {
            return res.status(400).send({ message: validation.message });
        }

        const student = new Student(fields);
        let result = await student.save();
        result = await populateDanceStudent(Student.findById(result._id));

        const safeStudent = result.toObject();
        delete safeStudent.password;
        return res.status(201).send(safeStudent);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const updateDanceStudent = async (req, res) => {
    try {
        const fields = getSafeDanceStudentFields(req.body);

        if (!fields.name) {
            return res.status(400).send({ message: '请填写学生姓名' });
        }

        const validation = await validateDanceStudentBindings(fields);
        if (validation.message) {
            return res.status(400).send({ message: validation.message });
        }

        let result = await Student.findOneAndUpdate(
            { _id: req.params.id, danceClass: { $exists: true, $ne: null } },
            { $set: fields },
            { new: true, runValidators: true }
        );

        if (!result) {
            return res.status(404).send({ message: '未找到该舞蹈学员' });
        }

        result = await populateDanceStudent(Student.findById(result._id));
        const safeStudent = result.toObject();
        delete safeStudent.password;
        return res.send(safeStudent);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const teacherUpdateDanceStudent = async (req, res) => {
    try {
        const { teacherId, schoolId } = getTrustedTeacherWorkspaceContext(req);
        if (!teacherId || !schoolId || !req.params.id) return res.status(401).send({ message: '教师身份或所属校区无效' });
        const student = await Student.findById(req.params.id).select('danceClass');
        if (!student?.danceClass) return res.status(404).send({ message: '未找到该舞蹈学员' });
        const danceClass = await DanceClass.findOne({
            _id: student.danceClass,
            teacher: teacherId,
            school: schoolId,
        });
        if (!danceClass) return res.status(403).send({ message: '当前老师无权修改该学生' });

        const allowed = getSafeDanceStudentFields(req.body);
        const fields = {
            name: allowed.name,
            gender: allowed.gender,
            age: allowed.age,
            grade: allowed.grade,
            guardianName: allowed.guardianName,
            project: allowed.project,
            status: allowed.status,
        };
        if (!fields.name) return res.status(400).send({ message: '请填写学生姓名' });
        const updated = await populateDanceStudent(Student.findOneAndUpdate(
            { _id: req.params.id, danceClass: danceClass._id },
            { $set: fields },
            { new: true, runValidators: true }
        ));
        if (!updated) return res.status(404).send({ message: '未找到该舞蹈学员' });
        const safeStudent = updated.toObject();
        delete safeStudent.password;
        return res.send(safeStudent);
    } catch (err) {
        return res.status(500).json({ message: '更新学生资料失败' });
    }
};

const deleteDanceStudent = async (req, res) => {
    try {
        const query = {
            _id: req.params.id,
            danceClass: { $exists: true, $ne: null },
        };

        const result = await Student.findOneAndDelete(query);
        if (!result) {
            return res.status(404).send({ message: '未找到该舞蹈学员' });
        }

        const safeStudent = result.toObject();
        delete safeStudent.password;
        return res.send(safeStudent);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getStudentDetail = async (req, res) => {
    try {
        let student = await Student.findById(req.params.id)
            .populate("school", "schoolName")
            .populate("sclassName", "sclassName")
            .populate("danceClass", "danceClassName danceStyle level")
            .populate("examResult.subName", "subName")
            .populate("attendance.subName", "subName sessions");
        if (student) {
            student.password = undefined;
            res.send(student);
        }
        else {
            res.send({ message: "No student found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

const deleteStudent = async (req, res) => {
    try {
        const result = await Student.findByIdAndDelete(req.params.id)
        res.send(result)
    } catch (error) {
        res.status(500).json(err);
    }
}

const deleteStudents = async (req, res) => {
    try {
        const result = await Student.deleteMany({ school: req.params.id })
        if (result.deletedCount === 0) {
            res.send({ message: "No students found to delete" })
        } else {
            res.send(result)
        }
    } catch (error) {
        res.status(500).json(err);
    }
}

const deleteStudentsByClass = async (req, res) => {
    try {
        const result = await Student.deleteMany({ sclassName: req.params.id })
        if (result.deletedCount === 0) {
            res.send({ message: "No students found to delete" })
        } else {
            res.send(result)
        }
    } catch (error) {
        res.status(500).json(err);
    }
}

const updateStudent = async (req, res) => {
    try {
        if (req.body.password) {
            const salt = await bcrypt.genSalt(10)
            res.body.password = await bcrypt.hash(res.body.password, salt)
        }
        let result = await Student.findByIdAndUpdate(req.params.id,
            { $set: req.body },
            { new: true })

        result.password = undefined;
        res.send(result)
    } catch (error) {
        res.status(500).json(error);
    }
}

const updateExamResult = async (req, res) => {
    const { subName, marksObtained } = req.body;

    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.send({ message: 'Student not found' });
        }

        const existingResult = student.examResult.find(
            (result) => result.subName.toString() === subName
        );

        if (existingResult) {
            existingResult.marksObtained = marksObtained;
        } else {
            student.examResult.push({ subName, marksObtained });
        }

        const result = await student.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const studentAttendance = async (req, res) => {
    const { subName, status, date } = req.body;

    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.send({ message: 'Student not found' });
        }

        const subject = await Subject.findById(subName);

        const existingAttendance = student.attendance.find(
            (a) =>
                a.date.toDateString() === new Date(date).toDateString() &&
                a.subName.toString() === subName
        );

        if (existingAttendance) {
            existingAttendance.status = status;
        } else {
            // Check if the student has already attended the maximum number of sessions
            const attendedSessions = student.attendance.filter(
                (a) => a.subName.toString() === subName
            ).length;

            if (attendedSessions >= subject.sessions) {
                return res.send({ message: 'Maximum attendance limit reached' });
            }

            student.attendance.push({ date, status, subName });
        }

        const result = await student.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const clearAllStudentsAttendanceBySubject = async (req, res) => {
    const subName = req.params.id;

    try {
        const result = await Student.updateMany(
            { 'attendance.subName': subName },
            { $pull: { attendance: { subName } } }
        );
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const clearAllStudentsAttendance = async (req, res) => {
    const schoolId = req.params.id

    try {
        const result = await Student.updateMany(
            { school: schoolId },
            { $set: { attendance: [] } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const removeStudentAttendanceBySubject = async (req, res) => {
    const studentId = req.params.id;
    const subName = req.body.subId

    try {
        const result = await Student.updateOne(
            { _id: studentId },
            { $pull: { attendance: { subName: subName } } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};


const removeStudentAttendance = async (req, res) => {
    const studentId = req.params.id;

    try {
        const result = await Student.updateOne(
            { _id: studentId },
            { $set: { attendance: [] } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};


module.exports = {
    studentRegister,
    studentLogIn,
    getStudents,
    getDanceStudents,
    createDanceStudent,
    updateDanceStudent,
    teacherUpdateDanceStudent,
    deleteDanceStudent,
    getStudentDetail,
    deleteStudents,
    deleteStudent,
    updateStudent,
    studentAttendance,
    deleteStudentsByClass,
    updateExamResult,

    clearAllStudentsAttendanceBySubject,
    clearAllStudentsAttendance,
    removeStudentAttendanceBySubject,
    removeStudentAttendance,
};
