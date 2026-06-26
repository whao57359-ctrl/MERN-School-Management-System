const mongoose = require("mongoose");
const bcrypt = require('bcrypt');
const Parent = require('../models/parentSchema.js');
const generateToken = require('../utils/generateToken');

const parentRegister = async (req, res) => {
    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPass = await bcrypt.hash(req.body.password, salt);
        const parent = new Parent({
            name: req.body.name,
            phone: req.body.phone,
            email: req.body.email,
            password: hashedPass,
            // school set below if adminID provided
        });
        const adminID = req.body.adminID;
        if (adminID !== undefined && adminID !== null && adminID !== '') {
            if (typeof adminID !== 'string' || !mongoose.Types.ObjectId.isValid(adminID.trim())) {
                return res.status(400).json({ message: 'Invalid adminID' });
            }
            parent.school = adminID.trim();
        }
        const existing = await Parent.findOne({ phone: req.body.phone });
        if (existing) {
            res.send({ message: '该手机号已注册' });
        } else {
            const result = await parent.save();
            result.password = undefined;
            res.send(result);
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const parentLogIn = async (req, res) => {
    try {
        let parent = await Parent.findOne({ phone: req.body.phone });
        if (parent) {
            const validated = await bcrypt.compare(req.body.password, parent.password);
            if (validated) {
                parent = await parent.populate({
                    path: 'children.student',
                    select: 'name',
                });
                const token = generateToken(parent, "Parent");
                const parentObj = parent.toObject();
                delete parentObj.password;
                res.send({ ...parentObj, token });
            } else {
                res.send({ message: '密码错误' });
            }
        } else {
            res.send({ message: '未找到该手机号' });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getParents = async (req, res) => {
    try {
        let parents = await Parent.find({ school: req.params.id });
        parents = parents.map((p) => ({ ...p._doc, password: undefined }));
        res.send(parents);
    } catch (err) {
        res.status(500).json(err);
    }
};

const bindChild = async (req, res) => {
    try {
        const { studentId, relationship } = req.body;
        const parent = await Parent.findById(req.params.id);
        if (!parent) {
            return res.send({ message: '未找到该家长' });
        }
        const alreadyBound = parent.children.find(
            (c) => c.student.toString() === studentId
        );
        if (alreadyBound) {
            return res.send({ message: '该学员已绑定' });
        }
        parent.children.push({ student: studentId, relationship });
        await parent.save();
        res.send({ message: '绑定成功' });
    } catch (err) {
        res.status(500).json(err);
    }
};

const unbindChild = async (req, res) => {
    try {
        const parent = await Parent.findById(req.params.parentId);
        if (!parent) {
            return res.send({ message: '未找到该家长' });
        }
        parent.children = parent.children.filter(
            (c) => c.student.toString() !== req.params.studentId
        );
        await parent.save();
        res.send({ message: '解绑成功' });
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = {
    parentRegister,
    parentLogIn,
    getParents,
    bindChild,
    unbindChild,
};
