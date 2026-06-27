const Parent = require('../models/parentSchema.js');

const getId = (value) => {
    if (!value) return null;
    if (typeof value === 'object' && value._id) return value._id.toString();
    return value.toString();
};

const getName = (value, fields) => {
    if (!value || typeof value !== 'object') return null;
    for (const field of fields) {
        if (value[field]) return value[field];
    }
    return null;
};

const serializeSchool = (school) => {
    if (!school) return null;
    return {
        id: getId(school),
        name: getName(school, ['schoolName', 'name']),
    };
};

const serializeClass = (sclass) => {
    if (!sclass) return null;
    return {
        id: getId(sclass),
        name: getName(sclass, ['sclassName', 'name']),
    };
};

const serializeDanceClass = (danceClass) => {
    if (!danceClass) return null;
    return {
        id: getId(danceClass),
        name: getName(danceClass, ['danceClassName', 'name']),
        style: danceClass.danceStyle || null,
        level: danceClass.level || null,
    };
};

const serializeParent = (parent) => ({
    id: getId(parent),
    name: parent.name || '',
    email: parent.email || '',
    phone: parent.phone || '',
    school: serializeSchool(parent.school),
});

const serializeStudent = (child) => {
    const student = child.student;
    if (!student) return null;

    return serializeStudentRecord(student, child.relationship || null);
};

const serializeStudentRecord = (student, relationship) => {
    return {
        id: getId(student),
        name: student.name || '',
        rollNum: student.rollNum,
        class: serializeClass(student.sclassName),
        section: null,
        danceClass: serializeDanceClass(student.danceClass),
        school: serializeSchool(student.school),
        avatar: student.avatar || null,
        relationship,
    };
};

const getMiniappParentMe = async (req, res) => {
    try {
        return res.send({
            success: true,
            data: {
                parent: serializeParent(req.parent),
            },
        });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getMiniappParentStudents = async (req, res) => {
    try {
        const parent = await Parent.findById(req.parentId)
            .select('children')
            .populate({
                path: 'children.student',
                select: 'name rollNum sclassName danceClass school avatar',
                populate: [
                    { path: 'sclassName', select: 'sclassName' },
                    { path: 'danceClass', select: 'danceClassName danceStyle level' },
                    { path: 'school', select: 'schoolName name' },
                ],
            });

        const students = (parent && parent.children ? parent.children : [])
            .map(serializeStudent)
            .filter(Boolean);

        return res.send({
            success: true,
            data: { students },
        });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getMiniappParentStudentDetail = async (req, res) => {
    try {
        return res.send({
            success: true,
            data: {
                student: serializeStudentRecord(
                    req.student,
                    req.parentChild ? req.parentChild.relationship : null
                ),
            },
        });
    } catch (err) {
        return res.status(500).json(err);
    }
};

module.exports = {
    getMiniappParentMe,
    getMiniappParentStudents,
    getMiniappParentStudentDetail,
};
