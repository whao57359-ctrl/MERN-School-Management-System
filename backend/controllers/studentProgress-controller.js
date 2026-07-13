const StudentProgress = require('../models/studentProgressSchema.js');
const DanceClass = require('../models/danceClassSchema.js');
const Student = require('../models/studentSchema.js');
const mongoose = require('mongoose');

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');
const SCORE_FIELDS = ['physical', 'flexibility', 'coordination', 'technique', 'performance'];

const normalizeTextList = (value, limit = 20) => (
    Array.isArray(value)
        ? [...new Set(value.map(normalizeText).filter(Boolean))].slice(0, limit)
        : []
);

const normalizeSnapshotActions = (value) => (
    Array.isArray(value)
        ? value.map((action = {}) => ({
            actionId: action.actionId || null,
            name: normalizeText(action.name),
            danceType: normalizeText(action.danceType),
            category: normalizeText(action.category),
        })).filter((action) => action.name).slice(0, 30)
        : []
);

const buildInheritedLessonContent = (classRecord) => ({
    source: 'classLessonRecord',
    classLessonRecordId: classRecord._id,
    lessonDate: normalizeText(classRecord.reportDate),
    danceTypes: normalizeTextList(classRecord.danceTypes),
    actions: normalizeSnapshotActions(classRecord.actions),
    trainingFocus: normalizeText(classRecord.trainingFocus),
    musicSpeed: normalizeText(classRecord.musicSpeed),
    fitnessItems: normalizeTextList(classRecord.fitnessItems),
    classObservationText: normalizeText(classRecord.classObservationText),
});

const normalizeRatingSuggestions = (value = {}) => ({
    ...Object.fromEntries(SCORE_FIELDS.map((field) => {
        const rawScore = value?.[field];
        if (rawScore === null || rawScore === undefined || rawScore === '') return [field, null];
        const score = Number(rawScore);
        return [field, Number.isFinite(score) && score >= 0 && score <= 100 ? Math.round(score) : null];
    })),
    rationale: normalizeText(value?.rationale),
    source: 'rule_based',
});

const buildLegacyInheritedLessonContent = (record) => ({
    source: 'legacy',
    classLessonRecordId: null,
    lessonDate: '',
    danceTypes: [],
    actions: (Array.isArray(record?.actions) ? record.actions : []).map((item) => ({
        actionId: item?.danceAction?._id || item?.danceAction || null,
        name: normalizeText(item?.danceAction?.actionName || item?.note),
        danceType: '',
        category: '',
    })).filter((item) => item.name),
    trainingFocus: normalizeText(record?.growthFeedback?.trainingContent),
    musicSpeed: '',
    fitnessItems: [],
    classObservationText: '',
});

const normalizeInternalAdviceCard = (rawCard = {}, { confirmed = false } = {}) => {
    const status = confirmed ? 'confirmed' : (rawCard.status === 'confirmed' ? 'confirmed' : 'draft');
    return {
        lessonObservation: normalizeText(rawCard.lessonObservation),
        currentBlocker: normalizeText(rawCard.currentBlocker),
        nextLessonFocus: normalizeText(rawCard.nextLessonFocus),
        teachingStrategy: normalizeText(rawCard.teachingStrategy),
        parentSupportSuggestion: normalizeText(rawCard.parentSupportSuggestion),
        teacherNote: normalizeText(rawCard.teacherNote),
        status,
        source: 'rule_based',
        confirmedAt: status === 'confirmed' ? (rawCard.confirmedAt || new Date()) : null,
    };
};

const progressCreate = async (req, res) => {
    try {
        const {
            student,
            danceClass,
            teacher,
            attendance,
            scores,
            actions,
            teacherComment,
            teacherObservationText = "",
            internalAdviceCard,
        } = req.body;
        let trustedTeacher = teacher;
        let trustedSchool = req.body.adminID;
        let trustedClassLessonRecordId = null;
        let inheritedLessonContent = buildLegacyInheritedLessonContent(req.body);

        if (req.user?.role === 'Teacher') {
            const authHeader = req.headers?.authorization || '';
            if (!authHeader.startsWith('Bearer ')) {
                return res.status(401).send({ message: '老师端创建课后记录需要有效身份令牌' });
            }

            const teacherId = String(req.user?.id || req.user?._id || '');
            if (!teacherId) {
                return res.status(401).send({ message: '无法确认老师身份' });
            }
            if (!student || !danceClass) {
                return res.status(400).send({ message: '缺少学生或班级标识' });
            }
            if (!mongoose.Types.ObjectId.isValid(student) || !mongoose.Types.ObjectId.isValid(danceClass)) {
                return res.status(400).send({ message: '学生或班级标识格式非法' });
            }

            const classDoc = await DanceClass.findById(danceClass).select('_id teacher school');
            if (!classDoc) {
                return res.status(404).send({ message: '未找到目标班级' });
            }
            if (!classDoc.teacher || String(classDoc.teacher) !== teacherId) {
                return res.status(403).send({ message: '只能为本人班级创建课后记录' });
            }

            const studentDoc = await Student.findById(student).select('_id danceClass school');
            if (!studentDoc) {
                return res.status(404).send({ message: '未找到目标学生' });
            }
            if (!studentDoc.danceClass || String(studentDoc.danceClass) !== String(classDoc._id)) {
                return res.status(403).send({ message: '该学生不属于目标班级' });
            }

            trustedTeacher = teacherId;
            trustedSchool = classDoc.school;
        }

        const requestedClassLessonRecordId = normalizeText(req.body.classLessonRecordId);
        if (requestedClassLessonRecordId) {
            if (!mongoose.Types.ObjectId.isValid(requestedClassLessonRecordId)) {
                return res.status(400).send({ message: '班级课后记录标识格式非法' });
            }
            const ClassSessionReport = require('../models/classSessionReportSchema.js');
            const classRecord = await ClassSessionReport.findById(requestedClassLessonRecordId)
                .select('_id danceClass teacher school reportDate danceTypes actions trainingFocus musicSpeed fitnessItems classObservationText')
                .lean();
            if (!classRecord) {
                return res.status(404).send({ message: '未找到关联的班级课后记录' });
            }
            if (String(classRecord.danceClass || '') !== String(danceClass || '')) {
                return res.status(403).send({ message: '班级课后记录不属于目标班级' });
            }
            if (req.user?.role === 'Teacher' && String(classRecord.teacher || '') !== String(trustedTeacher || '')) {
                return res.status(403).send({ message: '只能关联本人创建的班级课后记录' });
            }
            if (!trustedSchool || String(classRecord.school || '') !== String(trustedSchool)) {
                return res.status(403).send({ message: '班级课后记录与目标校区不一致' });
            }
            trustedClassLessonRecordId = classRecord._id;
            inheritedLessonContent = buildInheritedLessonContent(classRecord);
        }

        const courseTime = req.body.courseTime || req.body.date || new Date();
        const rawGrowthFeedback = req.body.growthFeedback || {};
        const parentWechatCopy = normalizeText(req.body.parentWechatCopy || rawGrowthFeedback.parentMessage);
        const growthFeedback = {
            trainingContent: rawGrowthFeedback.trainingContent || "",
            completion: rawGrowthFeedback.completion || "",
            observedChange: rawGrowthFeedback.observedChange || "",
            nextGoal: rawGrowthFeedback.nextGoal || "",
            parentSupport: rawGrowthFeedback.parentSupport || "",
            parentMessage: parentWechatCopy,
        };
        const progress = new StudentProgress({
            student,
            danceClass,
            teacher: trustedTeacher,
            date: courseTime,
            studentName: req.body.studentName || "",
            className: req.body.className || "",
            courseTime,
            classLessonRecordId: trustedClassLessonRecordId,
            inheritedLessonContent,
            attendance,
            scores,
            ratingSuggestions: normalizeRatingSuggestions(req.body.ratingSuggestions),
            actions: actions || [],
            teacherComment: teacherComment || '',
            teacherObservationText: String(teacherObservationText || ''),
            internalAdviceCard: normalizeInternalAdviceCard(internalAdviceCard),
            growthFeedback,
            parentWechatCopy,
            saveStatus: ['draft', 'confirmed', 'saved'].includes(req.body.saveStatus) ? req.body.saveStatus : 'saved',
            school: trustedSchool,
        });
        const result = await progress.save();
        res.send(result);
    } catch (err) {
        res.status(500).json(err);
    }
};

const progressListByStudent = async (req, res) => {
    try {
        let records = await StudentProgress.find({ student: req.params.studentId })
            .populate("teacher", "name")
            .populate("danceClass", "danceClassName danceStyle level")
            .populate("actions.danceAction", "actionName icon skillCategory")
            .sort({ date: -1 });
        res.send(records);
    } catch (err) {
        res.status(500).json(err);
    }
};

const normalizeProgressRecord = (record) => {
    const parentWechatCopy = normalizeText(record?.parentWechatCopy || record?.growthFeedback?.parentMessage);
    const inheritedLessonContent = record?.classLessonRecordId
        ? {
            source: 'classLessonRecord',
            classLessonRecordId: record.classLessonRecordId,
            lessonDate: normalizeText(record?.inheritedLessonContent?.lessonDate),
            danceTypes: normalizeTextList(record?.inheritedLessonContent?.danceTypes),
            actions: normalizeSnapshotActions(record?.inheritedLessonContent?.actions),
            trainingFocus: normalizeText(record?.inheritedLessonContent?.trainingFocus),
            musicSpeed: normalizeText(record?.inheritedLessonContent?.musicSpeed),
            fitnessItems: normalizeTextList(record?.inheritedLessonContent?.fitnessItems),
            classObservationText: normalizeText(record?.inheritedLessonContent?.classObservationText),
        }
        : buildLegacyInheritedLessonContent(record);
    return ({
    id: record?._id ? record._id.toString() : '',
    student: {
        id: record?.student?._id ? record.student._id.toString() : '',
        name: record?.student?.name || record?.studentName || '',
    },
    teacher: {
        id: record?.teacher?._id ? record.teacher._id.toString() : '',
        name: record?.teacher?.name || '',
    },
    date: record?.date || null,
    courseTime: record?.courseTime || null,
    createdAt: record?.createdAt || null,
    updatedAt: record?.updatedAt || null,
    classLessonRecordId: record?.classLessonRecordId || null,
    inheritedLessonContent,
    attendanceStatus: record?.attendance?.status || '',
    teacherComment: record?.teacherComment || '',
    teacherObservationText: normalizeText(record?.teacherObservationText || ''),
    internalAdviceCard: normalizeInternalAdviceCard(record?.internalAdviceCard || {}),
    className: record?.className || '',
    scores: {
        physical: record?.scores?.physical ?? 0,
        flexibility: record?.scores?.flexibility ?? 0,
        coordination: record?.scores?.coordination ?? 0,
        technique: record?.scores?.technique ?? 0,
        performance: record?.scores?.performance ?? 0,
    },
    ratingSuggestions: normalizeRatingSuggestions(record?.ratingSuggestions),
    parentWechatCopy,
    saveStatus: ['draft', 'confirmed', 'saved'].includes(record?.saveStatus) ? record.saveStatus : 'saved',
    growthFeedback: {
        trainingContent: normalizeText(record?.growthFeedback?.trainingContent),
        completion: normalizeText(record?.growthFeedback?.completion),
        observedChange: normalizeText(record?.growthFeedback?.observedChange),
        nextGoal: normalizeText(record?.growthFeedback?.nextGoal),
        parentSupport: normalizeText(record?.growthFeedback?.parentSupport),
        parentMessage: parentWechatCopy,
    },
    });
};

const updateInternalAdviceCard = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({ message: '无效的记录ID' });
        }

        const record = await StudentProgress.findById(id);
        if (!record) {
            return res.status(404).send({ message: '未找到该记录' });
        }

        const userRole = req.user?.role || req.user?.Role;
        const userId = req.user?._id ? req.user._id.toString() : (req.user?.id ? req.user.id.toString() : '');
        if (!userId || !userRole) {
            return res.status(401).send({ message: '未提供用户身份' });
        }

        if (userRole === 'Teacher') {
            const recordTeacherId = String(record.teacher?._id || record.teacher || '');
            let canUpdateTeacherAdvice = recordTeacherId === String(userId);

            if (!canUpdateTeacherAdvice) {
                const classDoc = await DanceClass.findById(record.danceClass).select('teacher').lean();
                canUpdateTeacherAdvice = Boolean(classDoc?.teacher && String(classDoc.teacher) === String(userId));
            }

            if (!canUpdateTeacherAdvice) {
                return res.status(403).send({ message: '只能保存本人班级的教师建议卡' });
            }
        }

        if (userRole === 'Admin') {
            const recordSchoolId = String(record.school?._id || record.school || '');
            if (!recordSchoolId || recordSchoolId !== String(userId)) {
                return res.status(403).send({ message: '只能保存本校课后评价记录' });
            }
        }

        record.internalAdviceCard = normalizeInternalAdviceCard(req.body.internalAdviceCard || {}, { confirmed: true });
        const result = await record.save();
        res.send(result);
    } catch (err) {
        res.status(500).json(err);
    }
};

const progressListByClass = async (req, res) => {
    try {
        const { classId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(classId)) {
            return res.status(400).send({ message: '无效的班级ID' });
        }

        const userRole = req.user?.role || req.user?.Role;
        if (userRole === 'Teacher') {
            const teacherId = req.user?._id || req.user?.id;
            if (!teacherId) {
                return res.status(401).send({ message: '未提供用户身份' });
            }

            const classDoc = await DanceClass.findById(classId).select('teacher').lean();
            if (!classDoc) {
                return res.status(404).send({ message: '未找到班级' });
            }

            if (!classDoc.teacher || String(classDoc.teacher) !== String(teacherId)) {
                return res.status(403).send({ message: '只能查看本班课后反馈' });
            }
        }

        const records = await StudentProgress.find({ danceClass: classId })
            .populate('student', 'name')
            .populate('teacher', 'name')
            .sort({ date: -1, updatedAt: -1, createdAt: -1 });

        res.send({
            classId,
            total: records.length,
            records: records.map(normalizeProgressRecord),
        });
    } catch (err) {
        res.status(500).json(err);
    }
};

const progressListByTeacher = async (req, res) => {
    try {
        const teacherId = req.user?._id || req.user?.id;
        if (!teacherId) return res.status(401).send({ message: '未提供用户身份' });
        const page = Math.max(Number.parseInt(req.query.page || '1', 10) || 1, 1);
        const limit = Math.min(Math.max(Number.parseInt(req.query.limit || '100', 10) || 100, 1), 200);
        const classes = await DanceClass.find({ teacher: teacherId }).select('_id danceClassName').lean();
        const classIds = classes.map((item) => item._id);
        const classNames = new Map(classes.map((item) => [String(item._id), item.danceClassName]));
        const query = { danceClass: { $in: classIds } };
        const requestedStudentId = normalizeText(req.query.studentId);
        if (requestedStudentId) {
            if (!mongoose.Types.ObjectId.isValid(requestedStudentId)) {
                return res.status(400).send({ message: '学员标识格式非法' });
            }
            const ownedStudent = await Student.findOne({
                _id: requestedStudentId,
                danceClass: { $in: classIds },
            }).select('_id').lean();
            if (!ownedStudent) {
                return res.status(403).send({ message: '只能查看本人班级学员的成长记录' });
            }
            query.student = ownedStudent._id;
        }
        const [records, total] = await Promise.all([
            StudentProgress.find(query).populate('student', 'name').populate('danceClass', 'danceClassName').sort({ date: -1, updatedAt: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
            StudentProgress.countDocuments(query),
        ]);
        return res.send({ page, limit, total, records: records.map((record) => ({ ...normalizeProgressRecord(record), classId: String(record.danceClass?._id || record.danceClass || ''), className: record.danceClass?.danceClassName || classNames.get(String(record.danceClass)) || '' })) });
    } catch (err) {
        return res.status(500).json({ message: '成长记录暂时无法同步' });
    }
};

const deleteStudentProgress = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({ message: '无效的记录ID' });
        }

        const record = await StudentProgress.findById(id);
        if (!record) {
            return res.status(404).send({ message: '未找到该记录' });
        }

        const userRole = req.user?.role || req.user?.Role;
        const userId = req.user?._id ? req.user._id.toString() : (req.user?.id ? req.user.id.toString() : '');
        if (!userId || !userRole) {
            return res.status(401).send({ message: '未提供用户身份' });
        }

        if (userRole === 'Teacher' && String(record.teacher) !== String(userId)) {
            return res.status(403).send({ message: '只能删除本人提交的记录' });
        }

        if (userRole === 'Admin') {
            const recordClassId = String(record.danceClass?._id || record.danceClass || '');
            const recordSchoolId = String(record.school?._id || record.school || '');

            if (!recordClassId && !recordSchoolId) {
                return res.status(400).send({ message: '该记录缺少班级和校区归属，无法校验删除权限' });
            }

            if (recordSchoolId) {
                if (recordSchoolId !== String(userId)) {
                    return res.status(403).send({ message: '只能删除本校课后评价记录' });
                }
            } else {
                const classDoc = await DanceClass.findById(recordClassId).select('school').lean();
                if (!classDoc) {
                    return res.status(404).send({ message: '未找到该记录对应班级' });
                }
                if (!classDoc.school || String(classDoc.school) !== String(userId)) {
                    return res.status(403).send({ message: '只能删除本校课后评价记录' });
                }
            }
        }

        await StudentProgress.findByIdAndDelete(id);
        res.send({ message: '训练记录已删除', deletedId: id });
    } catch (err) {
        res.status(500).json(err);
    }
};

const progressReport = async (req, res) => {
    try {
        const { studentId } = req.params;
        const records = await StudentProgress.find({ student: studentId })
            .populate("actions.danceAction", "actionName icon skillCategory")
            .populate("teacher", "name")
            .sort({ date: 1 });

        if (records.length === 0) {
            return res.send({ message: '暂无训练记录' });
        }

        const total = records.length;
        const presentCount = records.filter((r) => r.attendance.status === 'present').length;
        const absentCount = records.filter((r) => r.attendance.status === 'absent').length;
        const leaveCount = records.filter((r) => r.attendance.status === 'leave').length;
        const lateCount = records.filter((r) => r.attendance.status === 'late').length;

        const attendanceSummary = {
            present: presentCount,
            absent: absentCount,
            leave: leaveCount,
            late: lateCount,
            rate: total > 0 ? Math.round((presentCount / total) * 100) : 0,
        };

        const latest = records[records.length - 1];
        const radarScores = {
            physical: latest.scores.physical,
            flexibility: latest.scores.flexibility,
            coordination: latest.scores.coordination,
            technique: latest.scores.technique,
            performance: latest.scores.performance,
        };

        const growthTrend = records.map((r) => ({
            date: r.date,
            physical: r.scores.physical,
            flexibility: r.scores.flexibility,
            coordination: r.scores.coordination,
            technique: r.scores.technique,
            performance: r.scores.performance,
        }));

        const actionMap = {};
        records.forEach((r) => {
            r.actions.forEach((a) => {
                if (a.danceAction && a.danceAction._id) {
                    const key = a.danceAction._id.toString();
                    if (!actionMap[key] || actionMap[key].status !== 'achieved') {
                        actionMap[key] = {
                            actionName: a.danceAction.actionName,
                            icon: a.danceAction.icon,
                            status: a.status,
                            updatedAt: r.date,
                        };
                    }
                }
            });
        });

        const teacherComments = records
            .filter((r) => r.teacherComment)
            .map((r) => ({
                date: r.date,
                teacher: r.teacher ? r.teacher.name : '',
                comment: r.teacherComment,
            }))
            .slice(-10);

        res.send({
            attendanceSummary,
            radarScores,
            growthTrend,
            actionChecklist: Object.values(actionMap),
            teacherComments,
        });
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = {
    progressCreate,
    progressListByStudent,
    progressReport,
    progressListByClass,
    progressListByTeacher,
    deleteStudentProgress,
    updateInternalAdviceCard,
    normalizeProgressRecord,
};
