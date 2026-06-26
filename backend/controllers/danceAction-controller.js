const DanceAction = require('../models/danceActionSchema.js');

const danceActionCreate = async (req, res) => {
    try {
        const { actionName, icon, description, skillCategory, difficulty } = req.body;
        const action = new DanceAction({
            actionName,
            icon: icon || '💃',
            description,
            skillCategory,
            difficulty,
            school: req.body.adminID,
        });
        const result = await action.save();
        res.send(result);
    } catch (err) {
        res.status(500).json(err);
    }
};

const danceActionList = async (req, res) => {
    try {
        let actions = await DanceAction.find({ school: req.params.id })
            .populate("skillCategory", "skillName");
        if (actions.length > 0) {
            res.send(actions);
        } else {
            res.send({ message: '暂无动作' });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const danceActionsByCategory = async (req, res) => {
    try {
        let actions = await DanceAction.find({
            school: req.params.schoolId,
            skillCategory: req.params.categoryId,
        });
        if (actions.length > 0) {
            res.send(actions);
        } else {
            res.send({ message: '该类别下暂无动作' });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const deleteDanceAction = async (req, res) => {
    try {
        const deleted = await DanceAction.findByIdAndDelete(req.params.id);
        res.send(deleted);
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = {
    danceActionCreate,
    danceActionList,
    danceActionsByCategory,
    deleteDanceAction,
};
