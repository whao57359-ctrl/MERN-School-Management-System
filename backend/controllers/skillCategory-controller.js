const SkillCategory = require('../models/skillCategorySchema.js');

const skillCategoryCreate = async (req, res) => {
    try {
        const { skillName, description } = req.body;
        const existing = await SkillCategory.findOne({
            skillName: skillName,
            school: req.body.adminID,
        });
        if (existing) {
            res.send({ message: '该技能类别已存在' });
        } else {
            const category = new SkillCategory({
                skillName,
                description,
                school: req.body.adminID,
            });
            const result = await category.save();
            res.send(result);
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const skillCategoryList = async (req, res) => {
    try {
        let categories = await SkillCategory.find({ school: req.params.id });
        if (categories.length > 0) {
            res.send(categories);
        } else {
            res.send({ message: '暂无技能类别' });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getSkillCategoryDetail = async (req, res) => {
    try {
        let category = await SkillCategory.findById(req.params.id);
        if (category) {
            category = await category.populate("teacher", "name");
            res.send(category);
        } else {
            res.send({ message: '未找到该技能类别' });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const deleteSkillCategory = async (req, res) => {
    try {
        const deleted = await SkillCategory.findByIdAndDelete(req.params.id);
        res.send(deleted);
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = {
    skillCategoryCreate,
    skillCategoryList,
    getSkillCategoryDetail,
    deleteSkillCategory,
};
