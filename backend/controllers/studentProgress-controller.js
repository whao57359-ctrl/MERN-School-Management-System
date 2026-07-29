const StudentProgress = require('../models/studentProgressSchema.js');
const DanceClass = require('../models/danceClassSchema.js');
const Student = require('../models/studentSchema.js');
const ClassSessionReport = require('../models/classSessionReportSchema.js');
const mongoose = require('mongoose');
const {
    assertPersonalFactInput,
    buildPersonalFactContract,
    buildVisibleInheritedLessonContent,
    normalizeStoredClassroomFactContract,
    normalizePersonalFactContract,
    CLASSROOM_FACT_SCOPES,
} = require('../services/classroomFactContractService.js');

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');
const normalizeLimitedText = (value, limit) => normalizeText(value).slice(0, limit);
const getTimestamp = (value) => {
    const timestamp = value instanceof Date ? value.getTime() : Date.parse(value || '');
    return Number.isNaN(timestamp) ? null : timestamp;
};
const SCORE_FIELDS = ['physical', 'flexibility', 'coordination', 'technique', 'performance'];
const ACTION_STATUSES = ['not_started', 'learning', 'achieved'];
const ATTENDANCE_STATUSES = ['present', 'absent', 'leave', 'late'];
const isAbsent = (attendance) => attendance?.status === 'absent';
const isNoRatingAttendance = (attendance) => ['absent', 'leave'].includes(attendance?.status);

const normalizeAttendance = (value = {}) => {
    const status = normalizeText(value?.status);
    return ATTENDANCE_STATUSES.includes(status) ? { status } : null;
};

const normalizeMakeup = (value = {}, attendance = {}) => (
    isAbsent(attendance)
        ? { status: 'pending', completedAt: null, note: normalizeLimitedText(value?.note, 500) }
        : { status: 'none', completedAt: null, note: '' }
);

const buildActionKey = (action = {}) => [
    'snapshot-v1',
    normalizeLimitedText(action.danceType, 80),
    normalizeLimitedText(action.category, 80),
    normalizeLimitedText(action.name, 120),
].map((part) => encodeURIComponent(part)).join('|');

const normalizeTextList = (value, limit = 20) => (
    Array.isArray(value)
        ? [...new Set(value.map(normalizeText).filter(Boolean))].slice(0, limit)
        : []
);

const normalizeSnapshotActions = (value) => (
    Array.isArray(value)
        ? value.map((action = {}) => ({
            actionId: action.actionId || null,
            actionKey: normalizeText(action.actionKey) || buildActionKey(action),
            name: normalizeText(action.name),
            danceType: normalizeText(action.danceType),
            category: normalizeText(action.category),
        })).filter((action) => action.name).slice(0, 30)
        : []
);

const normalizeScoresAndEvidence = (rawScores = {}, rawEvidence = {}, attendanceStatus = '') => {
    const scores = rawScores && typeof rawScores === 'object' ? rawScores : {};
    const evidence = rawEvidence && typeof rawEvidence === 'object' ? rawEvidence : {};
    const explicit = evidence.version === 'v1' && evidence.presence && typeof evidence.presence === 'object';
    const absent = attendanceStatus === 'absent';
    const excused = absent || attendanceStatus === 'leave';
    const normalizedScores = {};
    const presence = {};
    SCORE_FIELDS.forEach((field) => {
        const raw = scores[field];
        const numeric = raw === '' || raw === null || raw === undefined ? null : Number(raw);
        const valid = Number.isFinite(numeric) && numeric >= 0 && numeric <= 100;
        normalizedScores[field] = absent ? null : (valid ? Math.round(numeric) : null);
        presence[field] = !excused && valid && (explicit ? evidence.presence[field] === true : true);
    });
    return {
        scores: normalizedScores,
        scoreEvidence: {
            version: explicit ? 'v1' : '',
            source: explicit ? 'teacher_explicit' : 'legacy_inferred',
            presence,
        },
    };
};

const normalizeActionAssessments = (value, allowedActions = []) => {
    const allowedByKey = new Map(normalizeSnapshotActions(allowedActions).map((action) => [action.actionKey, action]));
    const seen = new Set();
    return (Array.isArray(value) ? value : []).reduce((result, raw = {}) => {
        const requestedKey = normalizeLimitedText(raw.actionKey, 360) || buildActionKey(raw);
        const allowed = allowedByKey.get(requestedKey);
        if (!allowed || seen.has(requestedKey) || !ACTION_STATUSES.includes(raw.status)) return result;
        seen.add(requestedKey);
        result.push({
            actionKey: requestedKey,
            actionId: allowed.actionId || null,
            name: allowed.name,
            danceType: allowed.danceType,
            category: allowed.category,
            status: raw.status,
            hasIssue: raw.hasIssue === true,
            needsReview: raw.needsReview === true,
            note: normalizeLimitedText(raw.note, 240),
        });
        return result;
    }, []);
};

const normalizeStoredActionAssessments = (value) => (
    (Array.isArray(value) ? value : []).map((item = {}) => ({
        actionKey: normalizeLimitedText(item.actionKey, 360) || buildActionKey(item),
        actionId: item.actionId || null,
        name: normalizeLimitedText(item.name, 120),
        danceType: normalizeLimitedText(item.danceType, 80),
        category: normalizeLimitedText(item.category, 80),
        status: ACTION_STATUSES.includes(item.status) ? item.status : 'learning',
        hasIssue: item.hasIssue === true,
        needsReview: item.needsReview === true,
        note: normalizeLimitedText(item.note, 240),
    })).filter((item) => item.name)
);

const buildTrustedCourseTime = (lessonKey, fallback) => {
    const parts = normalizeText(lessonKey).split('|');
    if (parts[0] === 'native-v1' && parts.length === 5) {
        return `${parts[2]}T${parts[3]}:00+08:00`;
    }
    return fallback;
};

const buildLegacyProgressLessonKey = (danceClass, courseTime) => {
    const parsed = new Date(courseTime);
    if (!danceClass || Number.isNaN(parsed.getTime())) return '';
    return `legacy-progress-v1|${danceClass}|${parsed.toISOString()}`;
};

const buildInheritedLessonContent = (classRecord) => buildVisibleInheritedLessonContent(classRecord);

const normalizeRatingSuggestions = (value = {}, attendance = {}) => ({
    ...Object.fromEntries(SCORE_FIELDS.map((field) => {
        if (isNoRatingAttendance(attendance)) return [field, null];
        const rawScore = value?.[field];
        if (rawScore === null || rawScore === undefined || rawScore === '') return [field, null];
        const score = Number(rawScore);
        return [field, Number.isFinite(score) && score >= 0 && score <= 100 ? Math.round(score) : null];
    })),
    rationale: isNoRatingAttendance(attendance) ? '' : normalizeText(value?.rationale),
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
        const attendanceValue = normalizeAttendance(attendance);
        if (!attendanceValue) return res.status(400).send({ message: '出勤状态无效' });
        assertPersonalFactInput(req.body);
        let trustedTeacher = teacher;
        let trustedSchool = req.body.adminID;
        let trustedClassLessonRecordId = null;
        let trustedLessonKey = '';
        let inheritedLessonContent = buildLegacyInheritedLessonContent(req.body);
        let trustedClassActions = [];
        let classroomFactContract = normalizeStoredClassroomFactContract({}, {
            scope: CLASSROOM_FACT_SCOPES.PERSONAL,
        });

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
            if (!studentDoc.school || String(studentDoc.school) !== String(classDoc.school)) {
                return res.status(403).send({ message: '该学生与目标班级校区不一致' });
            }

            trustedTeacher = teacherId;
            trustedSchool = classDoc.school;
        }

        const requestedClassLessonRecordId = normalizeText(req.body.classLessonRecordId);
        if (req.user?.role === 'Teacher' && !requestedClassLessonRecordId) {
            return res.status(400).send({ message: '个人评价必须关联已确认的班级课堂事实' });
        }
        if (requestedClassLessonRecordId) {
            if (!mongoose.Types.ObjectId.isValid(requestedClassLessonRecordId)) {
                return res.status(400).send({ message: '班级课后记录标识格式非法' });
            }
            const classRecord = await ClassSessionReport.findById(requestedClassLessonRecordId)
                .select('_id danceClass teacher school reportDate lessonKey danceTypes actions trainingFocus musicSpeed fitnessItems classObservationText classroomFactContract')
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
            trustedLessonKey = normalizeText(classRecord.lessonKey) || `legacy-v1|${danceClass}|${classRecord.reportDate}`;
            const requestedLessonKey = normalizeText(req.body.lessonKey);
            if (requestedLessonKey && requestedLessonKey !== trustedLessonKey) {
                return res.status(409).send({ message: '学生评价课次身份与班级记录不一致' });
            }
            trustedClassActions = classRecord.actions || [];
            inheritedLessonContent = buildInheritedLessonContent(classRecord);
            classroomFactContract = buildPersonalFactContract({
                classLessonRecordId: classRecord._id,
                classroomFactContract: classRecord.classroomFactContract,
                confirmedAt: new Date(),
            });
        }

        const requestedCourseTime = req.body.courseTime || req.body.date || new Date();
        const courseTime = buildTrustedCourseTime(trustedLessonKey, requestedCourseTime);
        if (req.user?.role === 'Teacher' && !trustedLessonKey) {
            trustedLessonKey = buildLegacyProgressLessonKey(danceClass, courseTime);
        }
        if (req.user?.role === 'Teacher' && !trustedLessonKey) {
            return res.status(400).send({ message: '无法生成稳定课次身份' });
        }
        const normalizedScoreData = normalizeScoresAndEvidence(scores, req.body.scoreEvidence, attendanceValue.status);
        const actionAssessments = isAbsent(attendanceValue)
            ? []
            : normalizeActionAssessments(req.body.actionAssessments, trustedClassActions);
        const existingQuery = trustedLessonKey
            ? { student, teacher: trustedTeacher, lessonKey: trustedLessonKey }
            : {
                student,
                danceClass,
                teacher: trustedTeacher,
                ...(trustedClassLessonRecordId
                    ? { classLessonRecordId: trustedClassLessonRecordId }
                    : { courseTime: new Date(courseTime) }),
            };
        if (typeof StudentProgress.findOne === 'function') {
            const existing = await StudentProgress.findOne(existingQuery);
            if (existing) {
                if (existing?.attendance?.status === attendanceValue.status) {
                    return res.send(normalizeProgressRecord(existing));
                }
                return res.status(409).send({ message: '该学生本节课已有记录；请使用明确的状态转换，不能重复创建或覆盖。' });
            }
        }
        const rawGrowthFeedback = req.body.growthFeedback || {};
        const parentWechatCopy = isAbsent(attendanceValue) ? '' : normalizeText(req.body.parentWechatCopy || rawGrowthFeedback.parentMessage);
        const growthFeedback = {
            trainingContent: isAbsent(attendanceValue) ? '' : (rawGrowthFeedback.trainingContent || ""),
            completion: isAbsent(attendanceValue) ? '' : (rawGrowthFeedback.completion || ""),
            observedChange: isAbsent(attendanceValue) ? '' : (rawGrowthFeedback.observedChange || ""),
            nextGoal: isAbsent(attendanceValue) ? '' : (rawGrowthFeedback.nextGoal || ""),
            parentSupport: isAbsent(attendanceValue) ? '' : (rawGrowthFeedback.parentSupport || ""),
            parentMessage: parentWechatCopy,
        };
        const progressPayload = {
            student,
            danceClass,
            teacher: trustedTeacher,
            date: courseTime,
            studentName: req.body.studentName || "",
            className: req.body.className || "",
            courseTime,
            classLessonRecordId: trustedClassLessonRecordId,
            lessonKey: trustedLessonKey,
            inheritedLessonContent,
            classroomFactContract,
            attendance: attendanceValue,
            scores: normalizedScoreData.scores,
            scoreEvidence: normalizedScoreData.scoreEvidence,
            makeup: normalizeMakeup(req.body.makeup, attendanceValue),
            ratingSuggestions: normalizeRatingSuggestions(req.body.ratingSuggestions, attendanceValue),
            actions: isAbsent(attendanceValue) ? [] : (actions || []),
            actionAssessments,
            teacherComment: isAbsent(attendanceValue) ? '' : (teacherComment || ''),
            teacherObservationText: isAbsent(attendanceValue) ? '' : String(teacherObservationText || ''),
            internalAdviceCard: isAbsent(attendanceValue)
                ? normalizeInternalAdviceCard({})
                : normalizeInternalAdviceCard(internalAdviceCard),
            growthFeedback,
            parentWechatCopy,
            saveStatus: ['draft', 'confirmed', 'saved'].includes(req.body.saveStatus) ? req.body.saveStatus : 'saved',
            school: trustedSchool,
        };
        let result;
        try {
            result = await new StudentProgress(progressPayload).save();
        } catch (error) {
            if (error?.code !== 11000 || !trustedLessonKey || typeof StudentProgress.findOne !== 'function') throw error;
            result = await StudentProgress.findOne({ student, teacher: trustedTeacher, lessonKey: trustedLessonKey });
            if (!result) throw error;
        }
        res.send(result);
    } catch (err) {
        if (err?.statusCode) return res.status(err.statusCode).send({ message: err.message, code: err.code });
        res.status(500).json(err);
    }
};

const updateTeacherStudentProgress = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).send({ message: '无效的记录ID' });
        assertPersonalFactInput(req.body);

        const teacherId = String(req.user?._id || req.user?.id || '');
        if (!teacherId) return res.status(401).send({ message: '无法确认老师身份' });

        const record = await StudentProgress.findById(id);
        if (!record) return res.status(404).send({ message: '未找到该学生评价记录' });
        if (String(record.teacher?._id || record.teacher || '') !== teacherId) {
            return res.status(403).send({ message: '只能修改本人提交的学生评价' });
        }
        normalizeProgressRecord(record);

        const recordStudentId = String(record.student?._id || record.student || '');
        const recordClassId = String(record.danceClass?._id || record.danceClass || '');
        if (String(req.body.student || '') !== recordStudentId || String(req.body.danceClass || '') !== recordClassId) {
            return res.status(409).send({ message: '学生或班级上下文已变化，不能修改为另一条评价' });
        }

        const expectedUpdatedAt = normalizeText(req.body.expectedUpdatedAt);
        const expectedUpdatedAtTimestamp = getTimestamp(expectedUpdatedAt);
        if (!expectedUpdatedAt || expectedUpdatedAtTimestamp === null) {
            return res.status(400).send({ message: '缺少可核对的评价版本时间' });
        }
        const recordUpdatedAtTimestamp = getTimestamp(record.updatedAt);
        if (recordUpdatedAtTimestamp !== null && recordUpdatedAtTimestamp !== expectedUpdatedAtTimestamp) {
            return res.status(409).send({ message: '该评价已被更新，请重新进入页面后再修改' });
        }

        const requestedCourseTime = new Date(req.body.courseTime || '');
        const recordCourseTimeTimestamp = getTimestamp(record.courseTime || record.date);
        if (Number.isNaN(requestedCourseTime.getTime())
            || recordCourseTimeTimestamp !== requestedCourseTime.getTime()) {
            return res.status(409).send({ message: '课程时间与原评价不一致，不能改变评价所属课次' });
        }

        const classDoc = await DanceClass.findById(recordClassId).select('_id teacher school');
        if (!classDoc) return res.status(404).send({ message: '未找到目标班级' });
        if (!classDoc.teacher || String(classDoc.teacher) !== teacherId) {
            return res.status(403).send({ message: '只能修改本人班级的学生评价' });
        }

        const studentDoc = await Student.findById(recordStudentId).select('_id danceClass school');
        if (!studentDoc) return res.status(404).send({ message: '未找到目标学生' });
        if (!studentDoc.danceClass || String(studentDoc.danceClass) !== recordClassId) {
            return res.status(403).send({ message: '该学生不属于目标班级' });
        }
        if (!studentDoc.school || !classDoc.school || String(studentDoc.school) !== String(classDoc.school)) {
            return res.status(403).send({ message: '该学生与目标班级校区不一致' });
        }

        const requestedClassLessonRecordId = normalizeText(req.body.classLessonRecordId);
        if (!requestedClassLessonRecordId || !mongoose.Types.ObjectId.isValid(requestedClassLessonRecordId)) {
            return res.status(400).send({ message: '班级课后记录标识格式非法' });
        }
        const originalClassLessonRecordId = String(
            record.classLessonRecordId
            || record.inheritedLessonContent?.classLessonRecordId
            || ''
        );
        const originalLessonKey = normalizeText(record.lessonKey);
        if (!mongoose.Types.ObjectId.isValid(originalClassLessonRecordId) || !originalLessonKey) {
            return res.status(409).send({ message: '原学生评价缺少可核对的课次身份，已拒绝更新' });
        }
        if (requestedClassLessonRecordId !== originalClassLessonRecordId) {
            return res.status(409).send({ message: '学生评价不能重绑到另一节班级课后记录' });
        }
        const classRecord = await ClassSessionReport.findById(requestedClassLessonRecordId)
            .select('_id danceClass teacher school reportDate lessonKey danceTypes actions trainingFocus musicSpeed fitnessItems classObservationText classroomFactContract')
            .lean();
        if (!classRecord) return res.status(404).send({ message: '未找到关联的班级课后记录' });
        if (String(classRecord.danceClass || '') !== recordClassId
            || String(classRecord.teacher || '') !== teacherId
            || !classDoc.school
            || String(classRecord.school || '') !== String(classDoc.school)
            || (record.school && String(record.school?._id || record.school) !== String(classDoc.school))) {
            return res.status(403).send({ message: '班级课后记录与评价归属不一致' });
        }
        const recordClassLessonRecordId = String(record.classLessonRecordId?._id || record.classLessonRecordId || '');
        const recordLessonKey = normalizeText(record.lessonKey);
        const trustedLessonKey = normalizeText(classRecord.lessonKey) || `legacy-v1|${recordClassId}|${classRecord.reportDate}`;
        const requestedLessonKey = normalizeText(req.body.lessonKey);
        const trustedCourseTimeTimestamp = getTimestamp(buildTrustedCourseTime(
            trustedLessonKey,
            record.courseTime || record.date
        ));
        if ((recordClassLessonRecordId && recordClassLessonRecordId !== requestedClassLessonRecordId)
            || (recordLessonKey && trustedLessonKey && recordLessonKey !== trustedLessonKey)) {
            return res.status(409).send({ message: '评价所属课次与班级记录不一致，不能改写为其他课次' });
        }
        if (requestedLessonKey && requestedLessonKey !== originalLessonKey) {
            return res.status(409).send({ message: '学生评价课次身份与班级记录不一致' });
        }
        if (trustedLessonKey !== originalLessonKey
            || trustedCourseTimeTimestamp === null
            || trustedCourseTimeTimestamp !== recordCourseTimeTimestamp) {
            return res.status(409).send({ message: '班级课后记录与原评价课次身份或时间不一致' });
        }

        const attendanceValue = normalizeAttendance(req.body.attendance);
        if (!attendanceValue) return res.status(400).send({ message: '出勤状态无效' });
        const normalizedScoreData = normalizeScoresAndEvidence(
            req.body.scores,
            req.body.scoreEvidence,
            attendanceValue.status,
        );
        const rawGrowthFeedback = req.body.growthFeedback || {};
        const parentWechatCopy = isAbsent(attendanceValue)
            ? ''
            : normalizeText(req.body.parentWechatCopy || rawGrowthFeedback.parentMessage);
        const wasAbsent = isAbsent(record.attendance);

        const updatePayload = {
            classLessonRecordId: classRecord._id,
            lessonKey: recordLessonKey || trustedLessonKey,
            inheritedLessonContent: buildInheritedLessonContent(classRecord),
            classroomFactContract: buildPersonalFactContract({
                classLessonRecordId: classRecord._id,
                classroomFactContract: classRecord.classroomFactContract,
                confirmedAt: new Date(),
            }),
            attendance: attendanceValue,
            scores: normalizedScoreData.scores,
            scoreEvidence: normalizedScoreData.scoreEvidence,
            actionAssessments: isAbsent(attendanceValue)
                ? []
                : normalizeActionAssessments(req.body.actionAssessments, classRecord.actions || []),
            makeup: isAbsent(attendanceValue)
                ? (wasAbsent && record.makeup?.status === 'completed'
                    ? { status: 'completed', completedAt: record.makeup.completedAt, note: normalizeText(record.makeup.note).slice(0, 500) }
                    : { status: 'pending', completedAt: null, note: normalizeText(req.body.makeup?.note).slice(0, 500) })
                : { status: 'none', completedAt: null, note: '' },
            ratingSuggestions: normalizeRatingSuggestions(req.body.ratingSuggestions, attendanceValue),
            actions: isAbsent(attendanceValue) ? [] : (Array.isArray(req.body.actions) ? req.body.actions : []),
            teacherComment: isAbsent(attendanceValue) ? '' : normalizeText(req.body.teacherComment),
            teacherObservationText: isAbsent(attendanceValue) ? '' : String(req.body.teacherObservationText || ''),
            internalAdviceCard: isAbsent(attendanceValue)
                ? normalizeInternalAdviceCard({})
                : normalizeInternalAdviceCard(req.body.internalAdviceCard, { confirmed: true }),
            growthFeedback: {
                trainingContent: isAbsent(attendanceValue) ? '' : normalizeText(rawGrowthFeedback.trainingContent),
                completion: isAbsent(attendanceValue) ? '' : normalizeText(rawGrowthFeedback.completion),
                observedChange: isAbsent(attendanceValue) ? '' : normalizeText(rawGrowthFeedback.observedChange),
                nextGoal: isAbsent(attendanceValue) ? '' : normalizeText(rawGrowthFeedback.nextGoal),
                parentSupport: isAbsent(attendanceValue) ? '' : normalizeText(rawGrowthFeedback.parentSupport),
                parentMessage: parentWechatCopy,
            },
            parentWechatCopy,
            saveStatus: 'saved',
            school: classDoc.school,
        };
        const result = await StudentProgress.findOneAndUpdate(
            {
                _id: id,
                teacher: teacherId,
                student: recordStudentId,
                danceClass: recordClassId,
                school: classDoc.school,
                updatedAt: new Date(expectedUpdatedAt),
            },
            { $set: updatePayload },
            { new: true, runValidators: true },
        );
        if (!result) {
            return res.status(409).send({ message: '该评价已被更新或归属已变化，请重新进入页面后再修改' });
        }
        return res.send(normalizeProgressRecord(result));
    } catch (err) {
        if (err?.statusCode) return res.status(err.statusCode).send({ message: err.message, code: err.code });
        return res.status(500).json(err);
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
            classLessonRecordId: record?.inheritedLessonContent?.classLessonRecordId || null,
            lessonDate: normalizeText(record?.inheritedLessonContent?.lessonDate),
            danceTypes: normalizeTextList(record?.inheritedLessonContent?.danceTypes),
            actions: normalizeSnapshotActions(record?.inheritedLessonContent?.actions),
            trainingFocus: normalizeText(record?.inheritedLessonContent?.trainingFocus),
            musicSpeed: normalizeText(record?.inheritedLessonContent?.musicSpeed),
            fitnessItems: normalizeTextList(record?.inheritedLessonContent?.fitnessItems),
            classObservationText: normalizeText(record?.inheritedLessonContent?.classObservationText),
            sourceClassroomFactContract: normalizeStoredClassroomFactContract(
                record?.inheritedLessonContent?.sourceClassroomFactContract,
                { scope: CLASSROOM_FACT_SCOPES.CLASS }
            ),
        }
        : buildLegacyInheritedLessonContent(record);
    const normalizedScoreData = normalizeScoresAndEvidence(
        record?.scores || {},
        record?.scoreEvidence?.version === 'v1' ? record.scoreEvidence : {},
        record?.attendance?.status,
    );
    const classroomFactContract = normalizePersonalFactContract({
        classroomFactContract: record?.classroomFactContract,
        classLessonRecordId: record?.classLessonRecordId,
        inheritedLessonContent: record?.inheritedLessonContent,
    });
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
    lessonKey: normalizeText(record?.lessonKey),
    inheritedLessonContent,
    classroomFactContract,
    attendanceStatus: record?.attendance?.status || '',
    makeup: {
        status: isAbsent(record?.attendance) ? (['pending', 'completed'].includes(record?.makeup?.status) ? record.makeup.status : 'pending') : 'none',
        completedAt: record?.makeup?.completedAt || null,
        note: normalizeText(record?.makeup?.note),
    },
    teacherComment: record?.teacherComment || '',
    teacherObservationText: normalizeText(record?.teacherObservationText || ''),
    internalAdviceCard: normalizeInternalAdviceCard(record?.internalAdviceCard || {}),
    className: record?.className || '',
    scores: normalizedScoreData.scores,
    scoreEvidence: normalizedScoreData.scoreEvidence,
    actionAssessments: normalizeStoredActionAssessments(record?.actionAssessments),
    ratingSuggestions: normalizeRatingSuggestions(record?.ratingSuggestions, record?.attendance || {}),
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

const updateMakeupStatus = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).send({ message: '无效的记录ID' });
        const record = await StudentProgress.findById(id);
        if (!record) return res.status(404).send({ message: '未找到该记录' });
        const userId = String(req.user?._id || req.user?.id || '');
        if (!userId) return res.status(401).send({ message: '未提供用户身份' });
        const userRole = req.user?.role || req.user?.Role;
        if (!['Teacher', 'Admin'].includes(userRole)) {
            return res.status(403).send({ message: '无权更新补课状态' });
        }
        if (userRole === 'Teacher' && String(record.teacher?._id || record.teacher || '') !== userId) {
            return res.status(403).send({ message: '只能更新本人提交的缺勤记录' });
        }
        if (userRole === 'Admin' && String(record.school?._id || record.school || '') !== userId) {
            return res.status(403).send({ message: '只能更新本校缺勤记录' });
        }
        const recordClassId = String(record.danceClass?._id || record.danceClass || '');
        if (!recordClassId || !mongoose.Types.ObjectId.isValid(recordClassId)) {
            return res.status(409).send({ message: '缺勤记录缺少可核对的班级归属' });
        }
        const classDoc = await DanceClass.findById(recordClassId).select('_id teacher school');
        if (!classDoc) return res.status(404).send({ message: '未找到目标班级' });
        if (!classDoc.school || String(classDoc.school) !== String(record.school?._id || record.school || '')) {
            return res.status(403).send({ message: '缺勤记录与当前班级校区不一致' });
        }
        if (userRole === 'Teacher' && (!classDoc.teacher || String(classDoc.teacher) !== userId)) {
            return res.status(403).send({ message: '只能更新当前由本人负责班级的缺勤记录' });
        }
        if (!isAbsent(record.attendance)) return res.status(409).send({ message: '只有明确缺勤记录可以更新补课状态' });
        const status = normalizeText(req.body?.status);
        if (!['pending', 'completed'].includes(status)) return res.status(400).send({ message: '补课状态无效' });
        record.makeup = {
            status,
            completedAt: status === 'completed' ? (record.makeup?.completedAt || new Date()) : null,
            note: normalizeText(req.body?.note).slice(0, 500),
        };
        const result = await record.save();
        return res.send(normalizeProgressRecord(result));
    } catch (err) {
        return res.status(500).json(err);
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
        if (err?.statusCode) {
            return res.status(err.statusCode).send({ message: err.message, code: err.code });
        }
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

        const scoredRecords = records.filter((record) => !isAbsent(record.attendance));
        const latest = scoredRecords[scoredRecords.length - 1] || null;
        const radarScores = {
            physical: latest?.scores?.physical ?? null,
            flexibility: latest?.scores?.flexibility ?? null,
            coordination: latest?.scores?.coordination ?? null,
            technique: latest?.scores?.technique ?? null,
            performance: latest?.scores?.performance ?? null,
        };

        const growthTrend = records.map((r) => ({
            date: r.date,
            attendanceStatus: r.attendance?.status || '',
            physical: isAbsent(r.attendance) ? null : r.scores?.physical ?? null,
            flexibility: isAbsent(r.attendance) ? null : r.scores?.flexibility ?? null,
            coordination: isAbsent(r.attendance) ? null : r.scores?.coordination ?? null,
            technique: isAbsent(r.attendance) ? null : r.scores?.technique ?? null,
            performance: isAbsent(r.attendance) ? null : r.scores?.performance ?? null,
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
    buildActionKey,
    buildLegacyProgressLessonKey,
    normalizeActionAssessments,
    normalizeScoresAndEvidence,
    progressCreate,
    updateTeacherStudentProgress,
    progressListByStudent,
    progressReport,
    progressListByClass,
    progressListByTeacher,
    deleteStudentProgress,
    updateInternalAdviceCard,
    updateMakeupStatus,
    normalizeProgressRecord,
};
