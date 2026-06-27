const mongoose = require('mongoose');
const DanceClass = require('../models/danceClassSchema.js');
const SkillCategory = require('../models/skillCategorySchema.js');
const DanceAction = require('../models/danceActionSchema.js');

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

const serializeDanceAction = (action) => ({
    id: getId(action),
    name: action.actionName || '',
    icon: action.icon || null,
    description: action.description || '',
    skillCategory: action.skillCategory ? {
        id: getId(action.skillCategory),
        name: action.skillCategory.skillName || '',
        description: action.skillCategory.description || '',
    } : null,
    difficulty: action.difficulty || null,
    school: serializeSchool(action.school),
    createdAt: action.createdAt || null,
    updatedAt: action.updatedAt || null,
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

const getMiniappDanceActions = async (req, res) => {
    try {
        const school = req.school || req.parent.school;
        const schoolId = getId(school);
        const { categoryId } = req.query;

        if (!schoolId) {
            return res.status(403).send({ message: '缺少学校访问范围' });
        }

        const query = { school: schoolId };

        if (categoryId) {
            if (!mongoose.Types.ObjectId.isValid(categoryId)) {
                return res.status(400).send({ message: '技能类别标识格式非法' });
            }

            const category = await SkillCategory.findOne({ _id: categoryId, school: schoolId });
            if (!category) {
                return res.status(404).send({ message: '未找到该技能类别' });
            }

            query.skillCategory = categoryId;
        }

        const actions = await DanceAction.find(query)
            .populate('skillCategory', 'skillName description')
            .populate('school', 'schoolName name')
            .sort({ createdAt: -1 });

        return res.send({
            success: true,
            data: {
                actions: actions.map(serializeDanceAction),
                scope: {
                    school: serializeSchool(school),
                },
                filters: {
                    categoryId: categoryId || null,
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
    getMiniappDanceActions,
};
