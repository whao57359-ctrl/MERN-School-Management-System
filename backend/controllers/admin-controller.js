const bcrypt = require('bcrypt');
const crypto = require('crypto');
const generateToken = require('../utils/generateToken');
const Admin = require('../models/adminSchema.js');
const Sclass = require('../models/sclassSchema.js');
const Student = require('../models/studentSchema.js');
const Teacher = require('../models/teacherSchema.js');
const DanceClass = require('../models/danceClassSchema.js');
const Subject = require('../models/subjectSchema.js');
const Notice = require('../models/noticeSchema.js');
const Complain = require('../models/complainSchema.js');
const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
const INVALID_ADMIN_CREDENTIALS_MESSAGE = '账号或密码错误';

// const adminRegister = async (req, res) => {
//     try {
//         const salt = await bcrypt.genSalt(10);
//         const hashedPass = await bcrypt.hash(req.body.password, salt);

//         const admin = new Admin({
//             ...req.body,
//             password: hashedPass
//         });

//         const existingAdminByEmail = await Admin.findOne({ email: req.body.email });
//         const existingSchool = await Admin.findOne({ schoolName: req.body.schoolName });

//         if (existingAdminByEmail) {
//             res.send({ message: 'Email already exists' });
//         }
//         else if (existingSchool) {
//             res.send({ message: 'School name already exists' });
//         }
//         else {
//             let result = await admin.save();
//             result.password = undefined;
//             res.send(result);
//         }
//     } catch (err) {
//         res.status(500).json(err);
//     }
// };

// const adminLogIn = async (req, res) => {
//     if (req.body.email && req.body.password) {
//         let admin = await Admin.findOne({ email: req.body.email });
//         if (admin) {
//             const validated = await bcrypt.compare(req.body.password, admin.password);
//             if (validated) {
//                 admin.password = undefined;
//                 res.send(admin);
//             } else {
//                 res.send({ message: "Invalid password" });
//             }
//         } else {
//             res.send({ message: "User not found" });
//         }
//     } else {
//         res.send({ message: "Email and password are required" });
//     }
// };

const adminRegister = async (req, res) => {
    try {
        const admin = new Admin({
            ...req.body
        });

        const existingAdminByEmail = await Admin.findOne({ email: req.body.email });
        const existingSchool = await Admin.findOne({ schoolName: req.body.schoolName });

        if (existingAdminByEmail) {
            res.send({ message: 'Email already exists' });
        }
        else if (existingSchool) {
            res.send({ message: 'School name already exists' });
        }
        else {
            let result = await admin.save();
            result.password = undefined;
            res.send(result);
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const adminLogIn = async (req, res) => {
    try {
        const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
        const submittedPassword = typeof req.body.password === 'string' ? req.body.password : '';
        if (!email || !submittedPassword) {
            return res.status(401).send({ message: INVALID_ADMIN_CREDENTIALS_MESSAGE });
        }

        const admin = await Admin.findOne({ email });
        if (!admin) {
            return res.status(401).send({ message: INVALID_ADMIN_CREDENTIALS_MESSAGE });
        }

        const storedPassword = String(admin.password || '');
        const usesBcrypt = BCRYPT_HASH_PATTERN.test(storedPassword);
        const passwordMatches = usesBcrypt
            ? await bcrypt.compare(submittedPassword, storedPassword)
            : submittedPassword === storedPassword;

        if (!passwordMatches) {
            return res.status(401).send({ message: INVALID_ADMIN_CREDENTIALS_MESSAGE });
        }

        if (!usesBcrypt) {
            admin.password = await bcrypt.hash(submittedPassword, 10);
            await admin.save();
        }

        const token = generateToken({
            _id: admin._id,
            role: 'Admin',
            school: admin._id,
        }, 'Admin');
        const adminObj = admin.toObject();
        delete adminObj.password;
        return res.send({ ...adminObj, role: 'Admin', token });
    } catch (err) {
        return res.status(500).send({ message: '登录服务暂不可用' });
    }
};

const getAdminDetail = async (req, res) => {
    try {
        const adminId = req.user?.id;
        if (!adminId || String(req.params.id) !== String(adminId)) {
            return res.status(403).send({ message: '无权访问该校区信息' });
        }
        const admin = await Admin.findById(adminId).select('name email role schoolName');
        if (admin) {
            return res.send(admin);
        }
        return res.status(404).send({ message: '未找到该校区信息' });
    } catch (err) {
        return res.status(500).json(err);
    }
}

const adminList = async (req, res) => {
    try {
        const admins = await Admin.find({}, "name email schoolName").sort({ schoolName: 1, name: 1 });
        res.send(admins);
    } catch (err) {
        res.status(500).json(err);
    }
};

const createAdminCampus = async (req, res) => {
    try {
        const schoolName = typeof req.body.schoolName === 'string' ? req.body.schoolName.trim() : '';

        if (!schoolName) {
            return res.status(400).send({ message: '请填写校区名称' });
        }

        const existingSchool = await Admin.findOne({ schoolName });
        if (existingSchool) {
            return res.status(400).send({ message: 'School name already exists' });
        }

        const campus = new Admin({
            name: schoolName,
            schoolName,
            email: `campus-${Date.now()}-${crypto.randomBytes(4).toString('hex')}@local.invalid`,
            password: crypto.randomBytes(18).toString('hex'),
            role: 'Admin',
        });

        const result = await campus.save();
        const safeCampus = result.toObject();
        delete safeCampus.password;
        return res.status(201).send(safeCampus);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const updateAdminCampus = async (req, res) => {
    try {
        const schoolName = typeof req.body.schoolName === 'string' ? req.body.schoolName.trim() : '';

        if (!schoolName) {
            return res.status(400).send({ message: '请填写校区名称' });
        }

        const existingSchool = await Admin.findOne({
            _id: { $ne: req.params.id },
            schoolName,
        });

        if (existingSchool) {
            return res.status(400).send({ message: 'School name already exists' });
        }

        const updated = await Admin.findByIdAndUpdate(
            req.params.id,
            { schoolName, name: schoolName },
            { new: true, runValidators: true, select: 'name email schoolName' }
        );

        if (!updated) {
            return res.status(404).send({ message: 'No admin found' });
        }

        return res.send(updated);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const deleteAdminCampus = async (req, res) => {
    try {
        const campusId = req.params.id;
        const currentAdminId = req.body.currentAdminId || req.query.currentAdminId || req.body.adminID || req.query.adminID;

        if (!campusId) {
            return res.status(400).send({ message: '缺少校区ID' });
        }

        if (currentAdminId && String(currentAdminId) === String(campusId)) {
            return res.status(400).send({ message: '不能删除当前登录校区' });
        }

        const campus = await Admin.findById(campusId);
        if (!campus) {
            return res.status(404).send({ message: 'No admin found' });
        }

        const [danceClassCount, teacherCount, studentCount] = await Promise.all([
            DanceClass.countDocuments({ school: campusId }),
            Teacher.countDocuments({ school: campusId }),
            Student.countDocuments({ school: campusId }),
        ]);

        if (danceClassCount || teacherCount || studentCount) {
            const blockers = [
                danceClassCount ? `${danceClassCount} 个班级` : '',
                teacherCount ? `${teacherCount} 个教师` : '',
                studentCount ? `${studentCount} 个学员` : '',
            ].filter(Boolean).join('、');
            return res.status(400).send({ message: `该校区仍有关联${blockers}，请先迁移或解绑后再删除` });
        }

        await Admin.findByIdAndDelete(campusId);
        return res.send({ message: '校区已删除', deletedCampusId: campusId });
    } catch (err) {
        return res.status(500).json(err);
    }
};

// const deleteAdmin = async (req, res) => {
//     try {
//         const result = await Admin.findByIdAndDelete(req.params.id)

//         await Sclass.deleteMany({ school: req.params.id });
//         await Student.deleteMany({ school: req.params.id });
//         await Teacher.deleteMany({ school: req.params.id });
//         await Subject.deleteMany({ school: req.params.id });
//         await Notice.deleteMany({ school: req.params.id });
//         await Complain.deleteMany({ school: req.params.id });

//         res.send(result)
//     } catch (error) {
//         res.status(500).json(err);
//     }
// }

// const updateAdmin = async (req, res) => {
//     try {
//         if (req.body.password) {
//             const salt = await bcrypt.genSalt(10)
//             res.body.password = await bcrypt.hash(res.body.password, salt)
//         }
//         let result = await Admin.findByIdAndUpdate(req.params.id,
//             { $set: req.body },
//             { new: true })

//         result.password = undefined;
//         res.send(result)
//     } catch (error) {
//         res.status(500).json(err);
//     }
// }

// module.exports = { adminRegister, adminLogIn, getAdminDetail, deleteAdmin, updateAdmin };

module.exports = { adminRegister, adminLogIn, getAdminDetail, adminList, createAdminCampus, updateAdminCampus, deleteAdminCampus };
