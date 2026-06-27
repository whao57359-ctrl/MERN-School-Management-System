const mongoose = require('mongoose');
const DanceClass = require('../models/danceClassSchema.js');
const SkillCategory = require('../models/skillCategorySchema.js');

const getId = (value) => {
    if (!value) return null;
    if (typeof value === 'object' && value._id) return value._id.toString();
    return value.toString();
};

const serializeSchool = (school) => {
    if (!school) return null;
    return {
        id: getId(school),
        name: typeof school === 'object' ? school.schoolName || school.name || '' : '',
    };
};

const serializeDanceClass = (danceClass) => ({
    id: getId(danceClass),
    name: danceClass.danceClassName || '',
    style: danceClass.danceStyle || '',
    level: danceClass.level || '',
    school: serializeSchool(danceClass.school),
    createdAt: danceClass.createdAt || null,
    updatedAt: danceClass.updatedAt || null,
});

const serializeSkillCategory = (category) => ({
    id: getId(category),
    name: category.skillName || '',
    description: category.description || '',
    school: serializeSchool(category.school),
    createdAt: category.createdAt || null,
    updatedAt: category.updatedAt || null,
});

const getMiniappDanceClasses = async (req, res) => {
    try {
        const school = req.school || req.parent.school;
        const schoolId = getId(school);

        if (!schoolId) {
            return res.status(403).send({ message: '缺少学校访问范围' });
        }

        const classes = await DanceClass.find({ school: schoolId })
            .populate('school', 'schoolName name')
            .sort({ createdAt: -1 });

        return res.send({
            success: true,
            data: {
                classes: classes.map(serializeDanceClass),
                scope: {
                    school: serializeSchool(school),
                },
            },
        });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getMiniappDanceClassDetail = async (req, res) => {
    try {
        const { classId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(classId)) {
            return res.status(400).send({ message: '课程标识格式非法' });
        }

        const school = req.school || req.parent.school;
        const schoolId = getId(school);

        if (!schoolId) {
            return res.status(403).send({ message: '缺少学校访问范围' });
        }

        const danceClass = await DanceClass.findOne({ _id: classId, school: schoolId })
            .populate('school', 'schoolName name');

        if (!danceClass) {
            return res.status(404).send({ message: '未找到该课程' });
        }

        return res.send({
            success: true,
            data: {
                class: serializeDanceClass(danceClass),
                scope: {
                    school: serializeSchool(school),
                },
            },
        });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getMiniappSkillCategories = async (req, res) => {
    try {
        const school = req.school || req.parent.school;
        const schoolId = getId(school);

        if (!schoolId) {
            return res.status(403).send({ message: '缺少学校访问范围' });
        }

        const categories = await SkillCategory.find({ school: schoolId })
            .populate('school', 'schoolName name')
            .sort({ createdAt: -1 });

        return res.send({
            success: true,
            data: {
                categories: categories.map(serializeSkillCategory),
                scope: {
                    school: serializeSchool(school),
                },
            },
        });
    } catch (err) {
        return res.status(500).json(err);
    }
};

module.exports = {
    getMiniappDanceClasses,
    getMiniappDanceClassDetail,
    getMiniappSkillCategories,
};
