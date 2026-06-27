const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Parent = require('../models/parentSchema.js');
const Student = require('../models/studentSchema.js');

const getBearerToken = (req) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
        return null;
    }
    return authHeader.slice(7);
};

const getTokenParentId = (decoded) => {
    return decoded && (decoded.id || decoded._id || decoded.parentId);
};

const requireParent = async (req, res, next) => {
    try {
        const token = getBearerToken(req);
        if (!token) {
            return res.status(401).send({ message: '未提供身份信息' });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).send({ message: 'JWT secret is not configured' });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (err) {
            return res.status(401).send({ message: '无效的身份令牌' });
        }

        const role = String(decoded.role || '').toLowerCase();
        if (role !== 'parent') {
            return res.status(403).send({ message: '无权访问该资源' });
        }

        const parentId = getTokenParentId(decoded);
        if (!parentId || !mongoose.Types.ObjectId.isValid(parentId)) {
            return res.status(401).send({ message: '身份令牌缺少家长标识' });
        }

        const parent = await Parent.findById(parentId)
            .select('-password')
            .populate('school', 'schoolName name');

        if (!parent) {
            return res.status(404).send({ message: '未找到该家长' });
        }

        req.parent = parent;
        req.parentId = parent._id.toString();
        req.school = parent.school || decoded.school;
        req.user = decoded;

        return next();
    } catch (err) {
        return res.status(500).json(err);
    }
};

const requireParentOwnedStudent = async (req, res, next) => {
    try {
        const studentId = req.params.studentId;
        if (!studentId || !mongoose.Types.ObjectId.isValid(studentId)) {
            return res.status(400).send({ message: '学员标识格式非法' });
        }

        if (!req.parent || !req.parent.children) {
            return res.status(401).send({ message: '未提供家长身份' });
        }

        const boundChild = req.parent.children.find((child) => {
            return child.student && child.student.toString() === studentId;
        });

        if (!boundChild) {
            return res.status(403).send({ message: '无权访问该学员数据' });
        }

        const student = await Student.findById(studentId)
            .select('name rollNum sclassName danceClass school avatar')
            .populate('school', 'schoolName name')
            .populate('sclassName', 'sclassName')
            .populate('danceClass', 'danceClassName danceStyle level');

        if (!student) {
            return res.status(404).send({ message: '未找到该学员' });
        }

        req.student = student;
        req.parentChild = boundChild;

        return next();
    } catch (err) {
        return res.status(500).json(err);
    }
};

module.exports = { requireParent, requireParentOwnedStudent };
