const DanceClass = require('../models/danceClassSchema.js');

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

module.exports = {
    getMiniappDanceClasses,
};
