const Parent = require('../models/parentSchema.js');
const StudentProgress = require('../models/studentProgressSchema.js');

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

const serializeTeacher = (teacher) => {
    if (!teacher) return null;
    return {
        id: getId(teacher),
        name: teacher.name || '',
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

const serializeProgressAction = (item) => {
    const action = item.danceAction;
    const category = action && action.skillCategory;

    return {
        id: getId(action),
        name: action && action.actionName ? action.actionName : '',
        icon: action && action.icon ? action.icon : null,
        category: category ? {
            id: getId(category),
            name: category.skillName || '',
            description: category.description || '',
        } : null,
        difficulty: action && action.difficulty ? action.difficulty : null,
        status: item.status || 'not_started',
        note: item.note || '',
    };
};

const serializeProgressRecord = (record) => ({
    id: getId(record),
    date: record.date || null,
    attendance: record.attendance ? record.attendance.status : null,
    absence: record.attendance?.status === 'absent'
        ? { isAbsent: true, label: '本节课缺勤，未产生课堂表现评价', makeupStatus: record.makeup?.status || 'pending' }
        : { isAbsent: false, label: '', makeupStatus: 'none' },
    scores: record.attendance?.status === 'absent' ? {} : (record.scores || {}),
    danceClass: serializeDanceClass(record.danceClass),
    teacher: serializeTeacher(record.teacher),
    teacherNote: record.teacherComment || '',
    actions: (record.actions || []).map(serializeProgressAction),
    updatedAt: record.updatedAt || null,
    createdAt: record.createdAt || null,
});

const buildProgressSummary = (records) => {
    const actions = records.flatMap((record) => record.actions || []);

    return {
        totalRecords: records.length,
        latestUpdatedAt: records[0] ? records[0].updatedAt || records[0].date || null : null,
        completedCount: actions.filter((action) => action.status === 'achieved').length,
        inProgressCount: actions.filter((action) => action.status === 'learning').length,
    };
};

const buildLatestFeedback = (records) => {
    const record = records.find((item) => item.attendance?.status !== 'absent' && item.teacherComment);
    if (!record) return null;

    return {
        date: record.date || null,
        teacher: serializeTeacher(record.teacher),
        comment: record.teacherComment,
    };
};

const buildCategoryReport = (records) => {
    const categories = {};

    records.forEach((record) => {
        (record.actions || []).forEach((item) => {
            const action = item.danceAction;
            const category = action && action.skillCategory;
            const key = category ? getId(category) : 'uncategorized';

            if (!categories[key]) {
                categories[key] = {
                    id: category ? getId(category) : null,
                    name: category && category.skillName ? category.skillName : '',
                    description: category && category.description ? category.description : '',
                    totalActions: 0,
                    completedCount: 0,
                    inProgressCount: 0,
                    latestUpdatedAt: null,
                };
            }

            categories[key].totalActions += 1;
            if (item.status === 'achieved') categories[key].completedCount += 1;
            if (item.status === 'learning') categories[key].inProgressCount += 1;
            if (!categories[key].latestUpdatedAt) {
                categories[key].latestUpdatedAt = record.updatedAt || record.date || null;
            }
        });
    });

    return Object.values(categories);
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

const getMiniappParentStudentProgress = async (req, res) => {
    try {
        const records = await StudentProgress.find({ student: req.student._id })
            .populate('teacher', 'name')
            .populate('danceClass', 'danceClassName danceStyle level')
            .populate({
                path: 'actions.danceAction',
                select: 'actionName icon skillCategory difficulty',
                populate: {
                    path: 'skillCategory',
                    select: 'skillName description',
                },
            })
            .sort({ date: -1, updatedAt: -1 });

        return res.send({
            success: true,
            data: {
                student: serializeStudentRecord(
                    req.student,
                    req.parentChild ? req.parentChild.relationship : null
                ),
                summary: buildProgressSummary(records),
                progress: records.map(serializeProgressRecord),
            },
        });
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getMiniappParentStudentReport = async (req, res) => {
    try {
        const records = await StudentProgress.find({ student: req.student._id })
            .populate('teacher', 'name')
            .populate('danceClass', 'danceClassName danceStyle level')
            .populate({
                path: 'actions.danceAction',
                select: 'actionName icon skillCategory difficulty',
                populate: {
                    path: 'skillCategory',
                    select: 'skillName description',
                },
            })
            .sort({ date: -1, updatedAt: -1 });

        return res.send({
            success: true,
            data: {
                parent: {
                    id: getId(req.parent),
                    name: req.parent.name || '',
                },
                student: serializeStudentRecord(
                    req.student,
                    req.parentChild ? req.parentChild.relationship : null
                ),
                report: {
                    summary: buildProgressSummary(records),
                    latestFeedback: buildLatestFeedback(records),
                    categories: buildCategoryReport(records),
                    recentProgress: records.slice(0, 5).map(serializeProgressRecord),
                },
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
    getMiniappParentStudentProgress,
    getMiniappParentStudentReport,
};
