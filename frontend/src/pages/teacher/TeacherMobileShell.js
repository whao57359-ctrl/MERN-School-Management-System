import { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Avatar,
    Box,
    BottomNavigation,
    BottomNavigationAction,
    Button,
    CircularProgress,
    Container,
    Paper,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import AutoGraphOutlinedIcon from '@mui/icons-material/AutoGraphOutlined';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import API from '../../config/api';
import { getTeacherDanceClasses } from '../../redux/danceClassRelated/danceClassHandle';

export const teacherMobileTokens = {
    colors: {
        background: '#f2f3f5',
        surface: '#ffffff',
        surfaceSoft: '#f7f8fa',
        ink: '#252a31',
        muted: '#5f6874',
        subtle: '#7b8490',
        line: '#e3e6ec',
        primary: '#3f8fac',
        primarySoft: '#d7ecf8',
        warningSoft: '#f8f0dc',
        warningInk: '#765018',
        successSoft: '#dcefe6',
        successInk: '#356b50',
        errorSoft: '#f5ded8',
        errorInk: '#963f35',
    },
    radius: {
        card: 26,
        control: 18,
        small: 12,
        pill: 999,
    },
    shadow: '0 10px 28px rgba(45, 52, 64, 0.07)',
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", "Segoe UI", sans-serif',
};

export const teacherMobileContextCapsuleSx = {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: 44,
    px: 2,
    borderRadius: `${teacherMobileTokens.radius.pill}px`,
    bgcolor: 'rgba(255,255,255,0.92)',
    color: teacherMobileTokens.colors.ink,
    boxShadow: '0 6px 18px rgba(45, 52, 64, 0.08)',
    fontWeight: 800,
};

export const teacherMobilePrimaryButtonSx = {
    minHeight: 44,
    borderRadius: `${teacherMobileTokens.radius.pill}px`,
    textTransform: 'none',
    fontWeight: 800,
    boxShadow: 'none',
    bgcolor: teacherMobileTokens.colors.primary,
    '&:hover': { bgcolor: '#347d98', boxShadow: 'none' },
};

export const teacherMobileSecondaryButtonSx = {
    minHeight: 44,
    borderRadius: `${teacherMobileTokens.radius.pill}px`,
    textTransform: 'none',
    fontWeight: 800,
    boxShadow: 'none',
    borderColor: teacherMobileTokens.colors.line,
    color: teacherMobileTokens.colors.primary,
    bgcolor: teacherMobileTokens.colors.surface,
};

export const teacherMobileActionBarSx = {
    position: { xs: 'sticky', sm: 'static' },
    bottom: { xs: 'calc(76px + env(safe-area-inset-bottom))', sm: 'auto' },
    zIndex: 4,
    p: 1,
    borderRadius: `${teacherMobileTokens.radius.card}px`,
    bgcolor: 'rgba(255,255,255,0.94)',
    boxShadow: teacherMobileTokens.shadow,
    backdropFilter: 'blur(12px)',
};

const CLASS_COLORS = ['#9fc9e4', '#f6d9cf', '#cfeadf', '#f7efd9', '#e6deee', '#dceff2'];
const STUDENT_COLORS = ['#7fb7d9', '#e99a87', '#7fc39d', '#dbbb62', '#ad8dca', '#62b5bd'];

export const getStablePresetColor = (value, palette = 'class') => {
    const source = String(value || 'default');
    const sum = source.split('').reduce((total, char) => total + char.charCodeAt(0), 0);
    const colors = palette === 'student' ? STUDENT_COLORS : CLASS_COLORS;
    return colors[sum % colors.length];
};

export const getTeacherMobileNavValue = (pathname = '') => {
    if (pathname.startsWith('/Teacher/growth')) {
        return '/Teacher/growth';
    }
    if (pathname.startsWith('/Teacher/private-lesson-reports')) return '/Teacher/classes';
    if (pathname.startsWith('/Teacher/classes')) return '/Teacher/classes';
    if (pathname.startsWith('/Teacher/class') || pathname.startsWith('/Teacher/training-record')) {
        return '/Teacher/classes';
    }
    if (pathname.startsWith('/Teacher/profile') || pathname.startsWith('/Teacher/complain') || pathname.startsWith('/logout')) {
        return '/Teacher/profile';
    }
    return '/Teacher/dashboard';
};

export const getTeacherFriendlyError = (error, fallback = '暂时无法加载，请稍后重试。') => {
    const status = error?.response?.status;
    if (status === 401) return '登录状态已失效，请重新登录。';
    if (status === 403) return '当前账号无权查看该内容。';
    if (status === 404) return '未找到对应内容，请返回后重试。';
    if (!error?.response && error?.request) return '网络连接失败，请检查网络后重试。';

    const serverMessage = typeof error === 'string'
        ? error.trim()
        : (typeof error?.response?.data?.message === 'string' ? error.response.data.message.trim() : '');
    const looksTechnical = /status code|request failed|network error|axios|cast to|objectid|validationerror|mongoose|mongodb|\b[45]\d\d\b/i.test(serverMessage);
    return serverMessage && !looksTechnical ? serverMessage : fallback;
};

export const useMobileKeyboardOpen = (enabled = true) => {
    const [keyboardOpen, setKeyboardOpen] = useState(false);

    useEffect(() => {
        if (!enabled || typeof window === 'undefined' || !window.visualViewport) {
            setKeyboardOpen(false);
            return undefined;
        }

        const viewport = window.visualViewport;
        const update = () => {
            const lostHeight = window.innerHeight - viewport.height;
            setKeyboardOpen(lostHeight > 140);
        };

        update();
        viewport.addEventListener('resize', update);
        viewport.addEventListener('scroll', update);
        return () => {
            viewport.removeEventListener('resize', update);
            viewport.removeEventListener('scroll', update);
        };
    }, [enabled]);

    return keyboardOpen;
};

export const TeacherMobileBottomNav = ({ pathname, onNavigate, hidden = false }) => {
    if (hidden) return null;

    return (
        <Paper elevation={0} sx={styles.mobileBottomNav}>
            <BottomNavigation
                showLabels
                value={getTeacherMobileNavValue(pathname)}
                onChange={(event, nextValue) => onNavigate(nextValue)}
            >
                <BottomNavigationAction label="课表" value="/Teacher/dashboard" icon={<CalendarMonthOutlinedIcon />} />
                <BottomNavigationAction label="班级" value="/Teacher/classes" icon={<ClassOutlinedIcon />} />
                <BottomNavigationAction label="成长" value="/Teacher/growth" icon={<AutoGraphOutlinedIcon />} />
                <BottomNavigationAction label="我的" value="/Teacher/profile" icon={<AccountCircleOutlinedIcon />} />
            </BottomNavigation>
        </Paper>
    );
};

export const TeacherStateNotice = ({ severity = 'info', title, children, actionLabel, onAction }) => {
    const tone = {
        info: { bg: teacherMobileTokens.colors.primarySoft, border: '#b8d9e8', ink: teacherMobileTokens.colors.primary },
        success: { bg: teacherMobileTokens.colors.successSoft, border: '#b7ddc8', ink: teacherMobileTokens.colors.successInk },
        warning: { bg: teacherMobileTokens.colors.warningSoft, border: '#ead39d', ink: teacherMobileTokens.colors.warningInk },
        error: { bg: teacherMobileTokens.colors.errorSoft, border: '#e9b8ae', ink: teacherMobileTokens.colors.errorInk },
    }[severity] || null;
    return <Alert
        severity={severity}
        icon={false}
        action={actionLabel && onAction ? (
            <Button color="inherit" size="small" onClick={onAction} sx={{ minHeight: 44, fontWeight: 800 }}>
                {actionLabel}
            </Button>
        ) : undefined}
        sx={{
            borderRadius: `${teacherMobileTokens.radius.control}px`,
            bgcolor: tone?.bg,
            color: tone?.ink,
            border: tone ? `1px solid ${tone.border}` : undefined,
            alignItems: 'flex-start',
            '& .MuiAlert-message': { minWidth: 0 },
        }}
    >
        {title ? <Typography sx={{ fontWeight: 800, mb: children ? 0.25 : 0 }}>{title}</Typography> : null}
        {children ? <Typography variant="body2" sx={{ color: 'inherit', lineHeight: 1.6 }}>{children}</Typography> : null}
    </Alert>;
};

const getId = (value) => {
    if (!value) return '';
    if (typeof value === 'object') return String(value._id || value.id || '');
    return String(value);
};

const getLessonContextFromRecord = (record) => {
    const rawCourseTime = record?.courseTime || record?.date;
    const parsed = rawCourseTime ? new Date(rawCourseTime) : null;
    if (!parsed || Number.isNaN(parsed.getTime())) return {};
    return {
        lessonDate: `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`,
        startTime: `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`,
    };
};

const getClassName = (danceClass) => (
    danceClass?.danceClassName || danceClass?.className || danceClass?.name || '舞蹈班级'
);

const getRecordTime = (record) => {
    const raw = record?.date || record?.courseTime || record?.updatedAt || record?.createdAt;
    const parsed = raw ? new Date(raw) : null;
    if (!parsed || Number.isNaN(parsed.getTime())) return '时间待确认';
    return `${parsed.getMonth() + 1}月${parsed.getDate()}日`;
};

const getRecordSummary = (record) => (
    record?.growthFeedback?.observedChange ||
    record?.teacherObservationText ||
    record?.teacherComment ||
    record?.internalAdviceCard?.lessonObservation ||
    '已保存本节课成长记录。'
);

const getRecordHint = (record) => (
    record?.growthFeedback?.nextGoal ||
    record?.internalAdviceCard?.nextLessonFocus ||
    record?.growthFeedback?.trainingContent ||
    ''
);

export const TeacherGrowthPage = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { currentUser } = useSelector((state) => state.user);
    const { danceClassesList } = useSelector((state) => state.danceClass);
    const [records, setRecords] = useState([]);
    const [studentDirectory, setStudentDirectory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const teacherKey = getId(currentUser) || currentUser?.email || currentUser?.name || '';
    const classesKey = useMemo(
        () => (Array.isArray(danceClassesList) ? danceClassesList.map((item) => getId(item)).filter(Boolean).sort().join(',') : ''),
        [danceClassesList]
    );

    useEffect(() => {
        let active = true;

        const load = async () => {
            setLoading(true);
            setError('');
            try {
                const assignedClasses = Array.isArray(danceClassesList) && danceClassesList.length > 0
                    ? danceClassesList
                    : await dispatch(getTeacherDanceClasses(currentUser));

                if (!active) return;
                const classes = Array.isArray(assignedClasses) ? assignedClasses : [];
                if (classes.length === 0) {
                    setRecords([]);
                    return;
                }

                const headers = currentUser?.token
                    ? { Authorization: `Bearer ${currentUser.token}` }
                    : {};
                const progressResult = await axios.get(`${API}/Teacher/StudentProgress`, { headers, params: { page: 1, limit: 200 } });
                const payloadRecords = Array.isArray(progressResult.data?.records) ? progressResult.data.records : [];
                const responses = payloadRecords.map((record) => ({
                    ...record,
                    classId: record.classId || getId(record.danceClass),
                    className: record.className || getClassName(classes.find((danceClass) => getId(danceClass) === getId(record.danceClass))),
                }));
                const studentGroups = await Promise.all(classes.map(async (danceClass) => {
                    const classId = getId(danceClass);
                    const result = await axios.get(`${API}/DanceClass/Students/${classId}`, { headers });
                    return (Array.isArray(result.data) ? result.data : []).map((student) => ({ ...student, classId, className: getClassName(danceClass) }));
                }));

                if (!active) return;
                const sorted = responses.sort((left, right) => {
                    const leftTime = new Date(left.date || left.courseTime || left.updatedAt || left.createdAt || 0).getTime();
                    const rightTime = new Date(right.date || right.courseTime || right.updatedAt || right.createdAt || 0).getTime();
                    return rightTime - leftTime;
                });
                const latestByStudent = [];
                const seen = new Set();
                sorted.forEach((record) => {
                    const studentId = getId(record.student) || record.student?.name || record.id;
                    if (!studentId || seen.has(studentId)) return;
                    seen.add(studentId);
                    latestByStudent.push(record);
                });
                setRecords(latestByStudent);
                setStudentDirectory(studentGroups.flat());
            } catch (loadError) {
                if (!active) return;
                setRecords([]);
                setError(getTeacherFriendlyError(loadError, '成长记录暂时无法同步。'));
            } finally {
                if (active) setLoading(false);
            }
        };

        if (teacherKey) {
            load();
        } else {
            setLoading(false);
            setRecords([]);
            setError('当前老师身份不完整，请重新登录。');
        }

        return () => {
            active = false;
        };
    }, [dispatch, teacherKey, classesKey, reloadKey, currentUser, danceClassesList]);

    const openRecord = (record) => {
        const lessonContext = getLessonContextFromRecord(record);
        const params = new URLSearchParams({
            classId: record.classId || '',
            studentId: getId(record.student),
            reviewRecordId: record.id || '',
            mode: 'view',
        });
        if (record.className) params.set('className', record.className);
        if (lessonContext.lessonDate) params.set('lessonDate', lessonContext.lessonDate);
        if (lessonContext.startTime) params.set('startTime', lessonContext.startTime);
        if (lessonContext.lessonDate) params.set('source', 'growth_record');
        navigate(`/Teacher/training-record?${params.toString()}`);
    };

    const visibleRecords = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        if (!keyword) return records;
        return records.filter((record) => `${record.student?.name || ''} ${record.className || ''}`.toLowerCase().includes(keyword));
    }, [records, search]);
    const visibleStudents = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        if (!keyword) return [];
        return studentDirectory.filter((student) => `${student.name || ''} ${student.className || ''}`.toLowerCase().includes(keyword));
    }, [studentDirectory, search]);

    return (
        <Container maxWidth="sm" sx={styles.pageContainer}>
            <Stack spacing={2}>
                <Box sx={{ px: 0.5 }}>
                    <Box component="span" sx={teacherMobileContextCapsuleSx}>成长</Box>
                    <Typography component="h1" sx={{ ...styles.pageTitle, mt: 1.25 }}>学生成长</Typography>
                    <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, mt: 0.5 }}>
                        查看已保存的学生最新课后记录。
                    </Typography>
                </Box>

                <TextField
                    fullWidth
                    size="small"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="搜索学员或班级"
                    inputProps={{ 'aria-label': '搜索学员或班级' }}
                    sx={{ '& .MuiOutlinedInput-root': { minHeight: 46, borderRadius: `${teacherMobileTokens.radius.pill}px`, bgcolor: teacherMobileTokens.colors.surface } }}
                />

                {loading ? (
                    <Paper sx={styles.stateCard}>
                        <CircularProgress size={28} />
                        <Typography sx={{ color: teacherMobileTokens.colors.muted }}>正在同步成长记录…</Typography>
                    </Paper>
                ) : error ? (
                    <TeacherStateNotice
                        severity="warning"
                        title="成长记录加载失败"
                        actionLabel="重试"
                        onAction={() => setReloadKey((value) => value + 1)}
                    >
                        {error}
                    </TeacherStateNotice>
                ) : records.length === 0 && !search.trim() ? (
                    <Paper sx={styles.emptyCard}>
                        <Avatar sx={{ width: 56, height: 56, bgcolor: teacherMobileTokens.colors.primarySoft, color: teacherMobileTokens.colors.primary }}>
                            <AutoGraphOutlinedIcon />
                        </Avatar>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: teacherMobileTokens.colors.ink }}>
                            还没有成长记录
                        </Typography>
                        <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, textAlign: 'center', lineHeight: 1.7 }}>
                            从班级进入学生反馈并保存后，记录会出现在这里。
                        </Typography>
                        <Button variant="contained" onClick={() => navigate('/Teacher/classes')} sx={styles.primaryButton}>
                            前往班级
                        </Button>
                    </Paper>
                ) : search.trim() && visibleRecords.length === 0 ? (
                    <Paper sx={styles.emptyCard}>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: teacherMobileTokens.colors.ink }}>找到学员，但暂无成长记录</Typography>
                        {visibleStudents.length > 0 ? visibleStudents.map((student) => (
                            <Button key={`${student.classId}-${getId(student)}`} variant="outlined" onClick={() => navigate(`/Teacher/class?classId=${encodeURIComponent(student.classId)}#students`)} sx={{ ...teacherMobileSecondaryButtonSx, width: '100%' }}>
                                {student.name || '未命名学员'} · {student.className}
                            </Button>
                        )) : <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>没有找到匹配的学员或班级。</Typography>}
                    </Paper>
                ) : (
                    <Stack spacing={1.5}>
                        {visibleRecords.map((record) => {
                            const studentName = record.student?.name || '学生';
                            const hint = getRecordHint(record);
                            return (
                                <Paper key={record.id || `${record.classId}-${getId(record.student)}`} sx={styles.recordCard}>
                                    <Stack direction="row" spacing={1.25} alignItems="center">
                                        <Avatar sx={{ bgcolor: getStablePresetColor(getId(record.student) || studentName, 'student'), fontWeight: 800 }}>
                                            {studentName.slice(0, 1)}
                                        </Avatar>
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Typography sx={{ fontWeight: 800, color: teacherMobileTokens.colors.ink }}>{studentName}</Typography>
                                            <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>
                                                {record.className}
                                            </Typography>
                                        </Box>
                                        <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.subtle, flexShrink: 0 }}>
                                            {getRecordTime(record)}
                                        </Typography>
                                    </Stack>
                                    <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, lineHeight: 1.7 }}>
                                        {getRecordSummary(record)}
                                    </Typography>
                                    {hint ? (
                                        <Box sx={styles.recordHint}>
                                            <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.successInk, lineHeight: 1.6 }}>
                                                下节课：{hint}
                                            </Typography>
                                        </Box>
                                    ) : null}
                                    <Button variant="text" onClick={() => openRecord(record)} sx={{ alignSelf: 'flex-start', minHeight: 44, fontWeight: 800 }}>
                                        查看成长记录
                                    </Button>
                                </Paper>
                            );
                        })}
                    </Stack>
                )}
            </Stack>
        </Container>
    );
};

const styles = {
    mobileBottomNav: {
        display: { xs: 'block', sm: 'none' },
        position: 'fixed',
        left: 12,
        right: 12,
        bottom: 'calc(8px + env(safe-area-inset-bottom))',
        zIndex: (theme) => theme.zIndex.drawer + 1,
        bgcolor: teacherMobileTokens.colors.surface,
        border: `1px solid ${teacherMobileTokens.colors.line}`,
        borderRadius: `${teacherMobileTokens.radius.pill}px`,
        boxShadow: teacherMobileTokens.shadow,
        p: 0.5,
        '& .MuiBottomNavigation-root': {
            height: 56,
            bgcolor: teacherMobileTokens.colors.surface,
            borderRadius: `${teacherMobileTokens.radius.pill}px`,
        },
        '& .MuiBottomNavigationAction-root': {
            minWidth: 0,
            minHeight: 48,
            borderRadius: `${teacherMobileTokens.radius.pill}px`,
            color: teacherMobileTokens.colors.muted,
            bgcolor: 'transparent',
            fontWeight: 700,
        },
        '& .MuiBottomNavigationAction-label': {
            fontSize: 12,
            mt: 0.25,
        },
        '& .MuiBottomNavigationAction-root.Mui-selected': {
            color: teacherMobileTokens.colors.primary,
            bgcolor: teacherMobileTokens.colors.primarySoft,
        },
    },
    pageContainer: {
        mt: { xs: 1, sm: 4 },
        mb: 4,
        px: { xs: 1, sm: 3 },
        pb: { xs: 11, sm: 0 },
    },
    pageTitle: {
        fontSize: { xs: 30, sm: 34 },
        fontWeight: 800,
        lineHeight: 1.2,
        color: teacherMobileTokens.colors.ink,
    },
    stateCard: {
        minHeight: 180,
        borderRadius: `${teacherMobileTokens.radius.card}px`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.5,
        boxShadow: teacherMobileTokens.shadow,
    },
    emptyCard: {
        minHeight: 300,
        p: 3,
        borderRadius: `${teacherMobileTokens.radius.card}px`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.5,
        boxShadow: teacherMobileTokens.shadow,
    },
    primaryButton: {
        minHeight: 48,
        px: 3,
        borderRadius: `${teacherMobileTokens.radius.control}px`,
        bgcolor: teacherMobileTokens.colors.primary,
        fontWeight: 800,
    },
    recordCard: {
        p: 2,
        borderRadius: `${teacherMobileTokens.radius.card}px`,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25,
        boxShadow: teacherMobileTokens.shadow,
    },
    recordHint: {
        p: 1.25,
        borderRadius: `${teacherMobileTokens.radius.small}px`,
        bgcolor: teacherMobileTokens.colors.successSoft,
    },
};
