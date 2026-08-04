const bcrypt = require('bcrypt');
const generateToken = require('../utils/generateToken');
const Account = require('../models/accountSchema.js');
const Teacher = require('../models/teacherSchema.js');
const Subject = require('../models/subjectSchema.js');
const DanceClass = require('../models/danceClassSchema.js');
const {
    WorkspaceContextError,
    assertNoTrustedContextFields,
    ensureWechatAccount,
    resolveWorkspaceContext,
} = require('../services/workspaceContextService.js');
const {
    WechatIdentityError,
    exchangeWechatCode,
} = require('../services/wechatIdentityService.js');
const {
    ProductionIdentityBootstrapError,
    ensureProductionIdentityBootstrap,
} = require('../services/productionIdentityBootstrapService.js');
const { ensureStagingAcceptanceIdentity } = require('../services/stagingAcceptanceProvisioningService.js');
const {
    FirstUseOnboardingError,
    acceptFirstUseInvitation,
    bootstrapFirstUseWorkspace,
    getAvailableOwnerSetup,
    hasPendingFirstUseInvitation,
} = require('../services/firstUseOnboardingService.js');

const TEACHER_LOGIN_UNAVAILABLE_CODE = 'TEACHER_LOGIN_UNAVAILABLE';
const TEACHER_LOGIN_UNAVAILABLE_MESSAGE = '老师登录服务暂不可用，请稍后重试。';

const sendTeacherLoginError = (res, error) => {
    if (error instanceof WechatIdentityError
        || error instanceof ProductionIdentityBootstrapError
        || error instanceof WorkspaceContextError
        || error instanceof FirstUseOnboardingError) {
        return res.status(error.statusCode || 403).send({
            code: error.code,
            message: error.message,
        });
    }
    return res.status(500).send({
        code: TEACHER_LOGIN_UNAVAILABLE_CODE,
        message: TEACHER_LOGIN_UNAVAILABLE_MESSAGE,
    });
};

const sanitizeTeacher = (teacher) => {
    const teacherObj = teacher.toObject ? teacher.toObject() : { ...teacher };
    delete teacherObj.password;
    return teacherObj;
};

const normalizeTeacherColor = (value) => {
    if (typeof value !== 'string') return '';
    const color = value.trim();
    return /^#[0-9a-fA-F]{6}$/.test(color) ? color : '';
};

const getLegacyTeacherLoginEnabled = (env = process.env) => (
    env.NODE_ENV === 'authz-sandbox' && env.AUTHZ_SANDBOX === 'true'
);

const resolveAuthzSandboxWorkspaceContext = async (teacher) => {
    if (!getLegacyTeacherLoginEnabled()) return null;
    const account = await Account.findOne({
        legacyTeacher: teacher?._id,
        status: 'ACTIVE',
    }).select('_id').lean();
    if (!account) {
        throw new WorkspaceContextError(
            'AUTHZ_SANDBOX_ACCOUNT_MAPPING_MISSING',
            '合成测试老师未映射到工作空间账号。',
            500
        );
    }
    return resolveWorkspaceContext({ accountId: account._id });
};

const teacherRegister = async (req, res) => {
    const { name, email, password, role, school, teachSubject, teachSclass } = req.body;
    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPass = await bcrypt.hash(password, salt);

        const teacher = new Teacher({ name, email, password: hashedPass, role, school, teachSubject, teachSclass });

        const existingTeacherByEmail = await Teacher.findOne({ email });

        if (existingTeacherByEmail) {
            res.send({ message: 'Email already exists' });
        }
        else {
            let result = await teacher.save();
            await Subject.findByIdAndUpdate(teachSubject, { teacher: teacher._id });
            result.password = undefined;
            res.send(result);
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const teacherLogIn = async (req, res) => {
    try {
        if (Object.prototype.hasOwnProperty.call(req.body || {}, 'wxCode')) {
            assertNoTrustedContextFields(req.body);
            const identity = await exchangeWechatCode(req.body.wxCode);
            let account;
            let verification;
            let productionEligibility = null;
            if (process.env.NODE_ENV === 'production') {
                const productionBootstrap = await ensureProductionIdentityBootstrap({ identity });
                ({ account, verification } = productionBootstrap);
                productionEligibility = productionBootstrap.eligibility;
            } else {
                ({ account, verification } = await ensureWechatAccount(identity));
                ({ account, verification } = await ensureStagingAcceptanceIdentity({ account, verification }));
            }
            const safeStatus = {
                account: { id: String(account._id), status: account.status },
                verification: {
                    id: String(verification._id),
                    status: verification.status,
                },
            };
            if (account.status !== 'ACTIVE' || verification.status !== 'APPROVED') {
                return res.send({
                    authorized: false,
                    code: account.status !== 'ACTIVE'
                        ? 'ACCOUNT_NOT_ACTIVE'
                        : 'VERIFICATION_NOT_APPROVED',
                    ...safeStatus,
                });
            }

            let workspaceContext;
            if (req.body.bootstrap && req.body.firstUseInvitationReference) {
                throw new FirstUseOnboardingError(
                    'FIRST_USE_LOGIN_ACTION_CONFLICT',
                    '一次登录只能创建首个工作空间或接受一次邀请。',
                    400
                );
            }
            if (req.body.bootstrap) {
                workspaceContext = await bootstrapFirstUseWorkspace({
                    accountId: account._id,
                    payload: req.body.bootstrap,
                });
            } else {
                if (req.body.firstUseInvitationReference) {
                    await acceptFirstUseInvitation({
                        accountId: account._id,
                        payload: { inviteReference: req.body.firstUseInvitationReference },
                    });
                }
                try {
                    workspaceContext = await resolveWorkspaceContext({
                        accountId: account._id,
                    });
                } catch (error) {
                    if (error instanceof WorkspaceContextError
                        && error.code === 'ACTIVE_MEMBERSHIP_NOT_FOUND') {
                        const hasInvitation = await hasPendingFirstUseInvitation({ accountId: account._id });
                        const ownerSetup = hasInvitation ? null : await getAvailableOwnerSetup({ accountId: account._id });
                        const stagingJoinRequired = process.env.NODE_ENV === 'staging'
                            && process.env.STAGING_REAL_DEVICE_ACCEPTANCE === 'true'
                            && !ownerSetup;
                        const productionJoinRequired = process.env.NODE_ENV === 'production'
                            && productionEligibility?.kind !== 'OWNER'
                            && !ownerSetup;
                        return res.send({
                            authorized: false,
                            code: hasInvitation || stagingJoinRequired || productionJoinRequired
                                ? 'WORKSPACE_INVITATION_REQUIRED'
                                : 'WORKSPACE_BOOTSTRAP_REQUIRED',
                            ownerSetup,
                            ...safeStatus,
                        });
                    }
                    throw error;
                }
            }

            const teacher = await Teacher.findOne({
                _id: workspaceContext.legacy.teacherId,
                role: 'Teacher',
            }).populate("school", "schoolName");
            if (!teacher) {
                throw new WorkspaceContextError(
                    'LEGACY_TEACHER_MAPPING_CONFLICT',
                    '工作空间未映射到可用老师身份。'
                );
            }
            const token = generateToken(teacher, 'Teacher', workspaceContext);
            return res.send({
                ...sanitizeTeacher(teacher),
                token,
                authorized: true,
                sessionKind: 'WORKSPACE_TEACHER',
                account: workspaceContext.account,
                verification: workspaceContext.verification,
                workspace: workspaceContext.workspace,
                membership: workspaceContext.membership,
            });
        }

        if (!getLegacyTeacherLoginEnabled()) {
            return res.status(410).send({
                code: 'LEGACY_TEACHER_LOGIN_DISABLED',
                message: '老师端已切换为微信身份登录。',
            });
        }

        let teacher = await Teacher.findOne({ email: req.body.email });
        if (teacher) {
            const validated = await bcrypt.compare(req.body.password, teacher.password);
            if (validated) {
                teacher = await teacher.populate("teachSubject", "subName sessions")
                teacher = await teacher.populate("school", "schoolName")
                const workspaceContext = await resolveAuthzSandboxWorkspaceContext(teacher);
                const token = generateToken(teacher, "Teacher", workspaceContext);
                const teacherObj = teacher.toObject();
                delete teacherObj.password;
                res.send({ ...teacherObj, token });
            } else {
                res.send({ message: "Invalid password" });
            }
        } else {
            res.send({ message: "Teacher not found" });
        }
    } catch (err) {
        return sendTeacherLoginError(res, err);
    }
};

const getTeachers = async (req, res) => {
    try {
        let teachers = await Teacher.find({ school: req.params.id })
            .populate("teachSubject", "subName")
            .populate("teachSclass", "sclassName");
        if (teachers.length > 0) {
            let modifiedTeachers = teachers.map((teacher) => {
                return { ...teacher._doc, password: undefined };
            });
            res.send(modifiedTeachers);
        } else {
            res.send({ message: "No teachers found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const teacherList = async (req, res) => {
    try {
        const schoolId = req.user?.school;
        if (!schoolId) return res.status(403).send({ message: '当前管理员缺少校区归属' });
        const teachers = await Teacher.find({ school: schoolId })
            .select('name email role displayColor school teachSubject teachSclass')
            .populate('school', 'schoolName name')
            .sort({ updatedAt: -1 });
        return res.send(teachers);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const createTeacher = async (req, res) => {
    try {
        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        const displayColor = normalizeTeacherColor(req.body.displayColor);
        const school = req.body.school;

        if (!name || !email || !password || !school) {
            return res.status(400).send({ message: '请填写教师姓名、登录邮箱、初始密码和所属校区' });
        }

        const existingTeacherByEmail = await Teacher.findOne({ email });
        if (existingTeacherByEmail) {
            return res.status(400).send({ message: 'Email already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPass = await bcrypt.hash(password, salt);
        const teacher = new Teacher({
            name,
            email,
            password: hashedPass,
            role: 'Teacher',
            displayColor,
            school,
        });

        const result = await teacher.save();
        const populated = await result.populate('school', 'schoolName name');
        return res.status(201).send(sanitizeTeacher(populated));
    } catch (err) {
        return res.status(500).json(err);
    }
};

const updateTeacherBasicInfo = async (req, res) => {
    try {
        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        const displayColor = normalizeTeacherColor(req.body.displayColor);
        const school = req.body.school;

        if (!name || !email || !school) {
            return res.status(400).send({ message: '请填写教师姓名、登录邮箱和所属校区' });
        }

        const existingTeacherByEmail = await Teacher.findOne({
            _id: { $ne: req.params.id },
            email,
        });
        if (existingTeacherByEmail) {
            return res.status(400).send({ message: 'Email already exists' });
        }

        const updateFields = { name, email, school, role: 'Teacher', displayColor };
        if (password) {
            const salt = await bcrypt.genSalt(10);
            updateFields.password = await bcrypt.hash(password, salt);
        }

        const updated = await Teacher.findByIdAndUpdate(
            req.params.id,
            updateFields,
            { new: true, runValidators: true }
        )
            .select('-password')
            .populate('school', 'schoolName name');

        if (!updated) {
            return res.status(404).send({ message: 'No teacher found' });
        }

        return res.send(updated);
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getTeacherDetail = async (req, res) => {
    try {
        const role = req.user?.role;
        const tokenSchool = req.user?.school;
        if (!tokenSchool || !['Admin', 'Teacher'].includes(role)) {
            return res.status(403).send({ message: '无权访问该教师信息' });
        }
        if (role === 'Teacher' && String(req.params.id) !== String(req.user.id)) {
            return res.status(403).send({ message: '无权访问该教师信息' });
        }
        const teacher = await Teacher.findOne({ _id: req.params.id, school: tokenSchool })
            .select('name email role displayColor school teachSubject teachSclass')
            .populate("teachSubject", "subName sessions")
            .populate("school", "schoolName")
            .populate("teachSclass", "sclassName")
        if (teacher) {
            return res.send(sanitizeTeacher(teacher));
        }
        return res.status(403).send({ message: '无权访问该教师信息' });
    } catch (err) {
        return res.status(500).json(err);
    }
}

const updateTeacherSubject = async (req, res) => {
    const { teacherId, teachSubject } = req.body;
    try {
        const updatedTeacher = await Teacher.findByIdAndUpdate(
            teacherId,
            { teachSubject },
            { new: true }
        );

        await Subject.findByIdAndUpdate(teachSubject, { teacher: updatedTeacher._id });

        res.send(updatedTeacher);
    } catch (error) {
        res.status(500).json(error);
    }
};

const deleteTeacher = async (req, res) => {
    try {
        const boundClass = await DanceClass.findOne({ teacher: req.params.id }).select('danceClassName');
        if (boundClass) {
            return res.status(400).send({ message: '该教师仍有关联班级，请先更换/解绑授课教师' });
        }

        const deletedTeacher = await Teacher.findByIdAndDelete(req.params.id);
        if (!deletedTeacher) {
            return res.status(404).send({ message: 'No teacher found' });
        }

        await Subject.updateOne(
            { teacher: deletedTeacher._id, teacher: { $exists: true } },
            { $unset: { teacher: 1 } }
        );

        res.send(deletedTeacher);
    } catch (error) {
        res.status(500).json(error);
    }
};

const deleteTeachers = async (req, res) => {
    try {
        const deletionResult = await Teacher.deleteMany({ school: req.params.id });

        const deletedCount = deletionResult.deletedCount || 0;

        if (deletedCount === 0) {
            res.send({ message: "No teachers found to delete" });
            return;
        }

        const deletedTeachers = await Teacher.find({ school: req.params.id });

        await Subject.updateMany(
            { teacher: { $in: deletedTeachers.map(teacher => teacher._id) }, teacher: { $exists: true } },
            { $unset: { teacher: "" }, $unset: { teacher: null } }
        );

        res.send(deletionResult);
    } catch (error) {
        res.status(500).json(error);
    }
};

const deleteTeachersByClass = async (req, res) => {
    try {
        const deletionResult = await Teacher.deleteMany({ sclassName: req.params.id });

        const deletedCount = deletionResult.deletedCount || 0;

        if (deletedCount === 0) {
            res.send({ message: "No teachers found to delete" });
            return;
        }

        const deletedTeachers = await Teacher.find({ sclassName: req.params.id });

        await Subject.updateMany(
            { teacher: { $in: deletedTeachers.map(teacher => teacher._id) }, teacher: { $exists: true } },
            { $unset: { teacher: "" }, $unset: { teacher: null } }
        );

        res.send(deletionResult);
    } catch (error) {
        res.status(500).json(error);
    }
};

const teacherAttendance = async (req, res) => {
    const { status, date } = req.body;

    try {
        const teacher = await Teacher.findById(req.params.id);

        if (!teacher) {
            return res.send({ message: 'Teacher not found' });
        }

        const existingAttendance = teacher.attendance.find(
            (a) =>
                a.date.toDateString() === new Date(date).toDateString()
        );

        if (existingAttendance) {
            existingAttendance.status = status;
        } else {
            teacher.attendance.push({ date, status });
        }

        const result = await teacher.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error)
    }
};

const getTeacherProfile = async (req, res) => {
    const teacherId = req.user?._id || req.user?.id;
    const teacher = await Teacher.findOne({ _id: teacherId, role: 'Teacher' }).populate('school', 'schoolName');
    if (!teacher) return res.status(404).send({ message: '未找到老师资料' });
    const safe = teacher.toObject();
    delete safe.password;
    return res.send(safe);
};

const updateTeacherPreferences = async (req, res) => {
    const teacherId = req.user?._id || req.user?.id;
    const allowed = ['warm', 'concise', 'encouraging'];
    if (!allowed.includes(req.body.parentCopyTone)) return res.status(400).send({ message: '文案风格选项无效' });
    const teacher = await Teacher.findOneAndUpdate(
        { _id: teacherId, role: 'Teacher' },
        { $set: { parentCopyTone: req.body.parentCopyTone } },
        { new: true, runValidators: true }
    ).populate('school', 'schoolName');
    if (!teacher) return res.status(404).send({ message: '未找到老师资料' });
    const safe = teacher.toObject();
    delete safe.password;
    return res.send(safe);
};

module.exports = {
    TEACHER_LOGIN_UNAVAILABLE_CODE,
    TEACHER_LOGIN_UNAVAILABLE_MESSAGE,
    teacherRegister,
    teacherLogIn,
    getTeachers,
    teacherList,
    createTeacher,
    getTeacherDetail,
    updateTeacherBasicInfo,
    updateTeacherSubject,
    deleteTeacher,
    deleteTeachers,
    deleteTeachersByClass,
    teacherAttendance,
    getTeacherProfile,
    updateTeacherPreferences,
    getLegacyTeacherLoginEnabled,
    sendTeacherLoginError,
};
