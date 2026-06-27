const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const Parent = require('../models/parentSchema.js');

const verifyJwtFromRequest = (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
        return null;
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).send({ message: 'JWT secret is not configured' });
    }

    try {
        return jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        return res.status(401).send({ message: '无效的身份令牌' });
    }
};

// 家长权限硬隔离：验证当前 parent 是否绑定了目标 student
const parentAuth = async (req, res, next) => {
    try {
        const parentId = req.params.parentId || req.body.parentId;
        const studentId = req.params.studentId || req.params.id;

        if (!parentId || !studentId) {
            return res.status(400).send({ message: '缺少家长或学员标识' });
        }

        const parent = await Parent.findById(parentId);
        if (!parent) {
            return res.status(404).send({ message: '未找到该家长' });
        }

        const isChild = parent.children.some(
            (c) => c.student.toString() === studentId
        );
        if (!isChild) {
            return res.status(403).send({ message: '无权访问该学员数据' });
        }

        next();
    } catch (err) {
        res.status(500).json(err);
    }
};

// 新增舞蹈业务接口最小角色校验
// 优先使用 JWT token（Authorization: Bearer），无 token 时回退参数级鉴权
const requireRole = (...roles) => {
    return async (req, res, next) => {
        try {
            // Try JWT first
            const decoded = verifyJwtFromRequest(req, res);
            if (decoded === false) return; // token invalid, already responded
            if (decoded) {
                req.user = decoded;
                if (roles.includes(decoded.role)) {
                    return next();
                }
                // Token present but wrong role — no fallback to params
                return res.status(403).send({ message: '无权访问该资源' });
            }

            // No token — fall back to old param-based auth
            const userId = req.body.adminID
                || req.body.teacherId || req.body.teacher
                || req.body.parentId
                || req.body.userId
                || req.query.adminID
                || req.query.teacherId
                || req.query.parentId
                || req.query.userId
                || req.params.parentId
                || req.params.id;

            if (!userId) {
                return res.status(401).send({ message: '未提供用户身份' });
            }
            if (!mongoose.Types.ObjectId.isValid(userId)) {
                return res.status(400).send({ message: '用户标识格式非法' });
            }

            for (const role of roles) {
                let user = null;
                if (role === 'Admin') {
                    user = await mongoose.model('admin').findById(userId);
                } else if (role === 'Teacher') {
                    user = await mongoose.model('teacher').findById(userId);
                } else if (role === 'Parent') {
                    user = await mongoose.model('parent').findById(userId);
                }
                if (user && user.role === role) {
                    req.user = user;
                    return next();
                }
            }
            return res.status(403).send({ message: '无权访问该资源' });
        } catch (err) {
            res.status(500).json(err);
        }
    };
};

const authenticateToken = (req, res, next) => {
    const decoded = verifyJwtFromRequest(req, res);
    if (decoded === false) return;
    if (!decoded) return res.status(401).send({ message: '未提供身份信息' });
    req.user = decoded;
    next();
};

module.exports = { parentAuth, requireRole, authenticateToken };
