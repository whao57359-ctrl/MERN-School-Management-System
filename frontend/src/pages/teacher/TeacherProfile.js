import { useEffect, useMemo, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Container,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import FeedbackOutlinedIcon from '@mui/icons-material/FeedbackOutlined';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import API from '../../config/api';
import { getTeacherDanceClasses } from '../../redux/danceClassRelated/danceClassHandle';
import {
  getStablePresetColor,
  getTeacherFriendlyError,
  teacherMobileContextCapsuleSx,
  teacherMobileSecondaryButtonSx,
  teacherMobileTokens,
  TeacherStateNotice,
} from './TeacherMobileShell';

const getName = (value, fallback = '') => {
  if (!value) return fallback;
  if (typeof value === 'object') {
    return value.name || value.schoolName || value.sclassName || value.className || value.subName || fallback;
  }
  return String(value);
};

const getId = (value) => {
  if (!value) return '';
  if (typeof value === 'object') return String(value._id || value.id || '');
  return String(value);
};

const getWeeklyCourseCount = (danceClasses) => (
  danceClasses.reduce((total, danceClass) => {
    const slots = Array.isArray(danceClass?.weeklyScheduleSlots)
      ? danceClass.weeklyScheduleSlots.filter((slot) => slot?.dayOfWeek && slot?.startTime && slot?.endTime)
      : [];
    if (slots.length > 0) return total + slots.length;
    const days = Array.isArray(danceClass?.scheduleDays) ? danceClass.scheduleDays.filter(Boolean) : [];
    return total + days.length;
  }, 0)
);

const TeacherProfile = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { currentUser } = useSelector((state) => state.user);
  const { danceClassesList, loading: classesLoading } = useSelector((state) => state.danceClass);
  const [studentCount, setStudentCount] = useState(null);
  const [privateLessonCount, setPrivateLessonCount] = useState(0);
  const [studentCountError, setStudentCountError] = useState('');
  const [studentCountReloadKey, setStudentCountReloadKey] = useState(0);
  const [parentCopyTone, setParentCopyTone] = useState(() => window.localStorage.getItem('teacherParentCopyTone') || currentUser?.parentCopyTone || 'encouraging');
  const [preferenceSaving, setPreferenceSaving] = useState(false);
  const [preferenceNotice, setPreferenceNotice] = useState('');

  const teacherName = currentUser?.name || currentUser?.teacherName || '老师';
  const teacherAccount = currentUser?.email || currentUser?.phone || currentUser?.username || '账号待确认';
  const schoolName = getName(currentUser?.school, '机构待确认');
  const subjectName = getName(currentUser?.teachSubject, '课程待确认');
  const assignedClasses = useMemo(
    () => (Array.isArray(danceClassesList) ? danceClassesList : []),
    [danceClassesList]
  );
  const classesKey = useMemo(
    () => assignedClasses.map((danceClass) => getId(danceClass)).filter(Boolean).sort().join(','),
    [assignedClasses]
  );

  useEffect(() => {
    if (currentUser) dispatch(getTeacherDanceClasses(currentUser));
  }, [dispatch, currentUser]);

  useEffect(() => {
    let active = true;

    const loadStudentCount = async () => {
      if (assignedClasses.length === 0) {
        setStudentCount(0);
      } else {
        setStudentCount(null);
      }

      setStudentCountError('');
      try {
        const headers = currentUser?.token
          ? { Authorization: `Bearer ${currentUser.token}` }
          : {};
        const results = await Promise.all(assignedClasses.map(async (danceClass) => {
          const classId = getId(danceClass);
          const result = await axios.get(`${API}/DanceClass/Students/${classId}`, { headers });
          return Array.isArray(result.data) ? result.data.length : 0;
        }));
        const privateResult = currentUser?.token
          ? await axios.get(`${API}/Teacher/PrivateLessonSchedules/${getId(currentUser)}`, { headers })
          : { data: { data: [] } };
        const now = new Date();
        const monday = new Date(now);
        const weekday = now.getDay() || 7;
        monday.setDate(now.getDate() - weekday + 1);
        monday.setHours(0, 0, 0, 0);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 7);
        const privateCount = (Array.isArray(privateResult.data?.data) ? privateResult.data.data : []).filter((schedule) => {
          const date = new Date(`${schedule.lessonDate}T12:00:00`);
          return !Number.isNaN(date.getTime()) && date >= monday && date < sunday;
        }).length;
        if (active) {
          setStudentCount(results.reduce((total, value) => total + value, 0));
          setPrivateLessonCount(privateCount);
        }
      } catch (error) {
        if (!active) return;
        setStudentCount(null);
        setPrivateLessonCount(0);
        setStudentCountError(getTeacherFriendlyError(error, '学生人数暂时无法同步。'));
      }
    };

    loadStudentCount();
    return () => {
      active = false;
    };
  }, [assignedClasses, classesKey, currentUser, studentCountReloadKey]);

  useEffect(() => {
    let active = true;
    if (!currentUser?.token) return undefined;
    axios.get(`${API}/Teacher/Profile`, { headers: { Authorization: `Bearer ${currentUser.token}` } }).then((result) => {
      if (active && result.data?.parentCopyTone) setParentCopyTone(result.data.parentCopyTone);
    }).catch(() => { /* current session data remains usable */ });
    return () => { active = false; };
  }, [currentUser?.token]);

  const saveParentCopyTone = async (event) => {
    const value = event.target.value;
    setParentCopyTone(value);
    window.localStorage.setItem('teacherParentCopyTone', value);
    setPreferenceSaving(true);
    setPreferenceNotice('');
    try {
      await axios.patch(`${API}/Teacher/Profile/Preferences`, { parentCopyTone: value }, { headers: { Authorization: `Bearer ${currentUser?.token}` } });
      setPreferenceNotice('已保存');
    } catch (error) {
      setPreferenceNotice(getTeacherFriendlyError(error, '保存偏好失败，已保留本机选择。'));
    } finally {
      setPreferenceSaving(false);
    }
  };

  const handleLogout = () => {
    if (window.confirm('确认退出当前老师账号吗？')) {
      navigate('/logout');
    }
  };

  return (
    <Container maxWidth="sm" sx={styles.container}>
      <Stack spacing={2}>
        <Box sx={{ px: 0.5 }}>
          <Box component="span" sx={teacherMobileContextCapsuleSx}>我的</Box>
          <Typography component="h1" sx={{ ...styles.pageTitle, mt: 1.25 }}>老师账号</Typography>
          <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, mt: 0.5 }}>
            查看老师账号与当前负责的课堂数据。
          </Typography>
        </Box>

        <Paper sx={styles.profileCard}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Avatar sx={{ width: 62, height: 62, bgcolor: getStablePresetColor(getId(currentUser) || teacherAccount, 'student'), fontWeight: 900 }}>
              {teacherName.slice(0, 1)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h5" sx={{ fontWeight: 900, color: teacherMobileTokens.colors.ink, wordBreak: 'break-word' }}>
                {teacherName}
              </Typography>
              <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, wordBreak: 'break-word', mt: 0.25 }}>
                {teacherAccount}
              </Typography>
              <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, wordBreak: 'break-word' }}>
                {schoolName}
              </Typography>
            </Box>
          </Stack>
        </Paper>

        <Paper sx={styles.card}>
          <Typography variant="h6" sx={{ fontWeight: 900, mb: 1.5, color: teacherMobileTokens.colors.ink }}>
            数据概览
          </Typography>
          <Box sx={styles.statsGrid}>
            <ProfileStat label="负责班级" value={classesLoading ? '同步中' : String(assignedClasses.length)} />
            <ProfileStat label="班级学生" value={studentCount === null ? '—' : String(studentCount)} />
            <ProfileStat label="本周课程" value={classesLoading || studentCount === null ? '同步中' : String(getWeeklyCourseCount(assignedClasses) + privateLessonCount)} />
          </Box>
          {studentCountError ? (
            <TeacherStateNotice severity="warning" title="学生人数暂时无法同步" actionLabel="重新加载" onAction={() => setStudentCountReloadKey((value) => value + 1)}>
              {studentCountError}
            </TeacherStateNotice>
          ) : null}
        </Paper>

        <Paper sx={{ ...styles.card, p: 0, overflow: 'hidden' }}>
          <Box sx={{ px: 2, pt: 2, pb: 0.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 900, color: teacherMobileTokens.colors.ink }}>
              教学管理
            </Typography>
          </Box>
          <List disablePadding>
            <ListItemButton onClick={() => navigate('/Teacher/classes')} sx={styles.actionRow}>
              <ListItemText primary="管理我的班级" secondary="查看班级、课表和私教排课入口" primaryTypographyProps={{ fontWeight: 800 }} secondaryTypographyProps={{ color: teacherMobileTokens.colors.muted }} />
              <Typography aria-hidden="true" sx={{ color: teacherMobileTokens.colors.subtle, fontSize: 22 }}>›</Typography>
            </ListItemButton>
            <ListItemButton onClick={() => navigate('/Teacher/classes?view=students')} sx={styles.actionRow}>
              <ListItemText primary="管理我的学员" secondary="从负责班级进入学员名单" primaryTypographyProps={{ fontWeight: 800 }} secondaryTypographyProps={{ color: teacherMobileTokens.colors.muted }} />
              <Typography aria-hidden="true" sx={{ color: teacherMobileTokens.colors.subtle, fontSize: 22 }}>›</Typography>
            </ListItemButton>
          </List>
        </Paper>

        <Paper sx={styles.card}>
          <Typography variant="h6" sx={{ fontWeight: 900, mb: 0.5, color: teacherMobileTokens.colors.ink }}>
            账号与偏好
          </Typography>
          <List disablePadding>
            <ProfileInfoRow label="登录账号" value={teacherAccount} />
            <ProfileInfoRow label="授课课程" value={subjectName} />
            <ListItem sx={{ px: 0, py: 1.25, display: 'block' }}>
              <TextField select fullWidth size="small" label="家长文案风格" value={parentCopyTone} onChange={saveParentCopyTone} disabled={preferenceSaving}>
                <MenuItem value="encouraging">温和鼓励</MenuItem>
                <MenuItem value="warm">温暖陪伴</MenuItem>
                <MenuItem value="concise">简洁清晰</MenuItem>
              </TextField>
              {preferenceNotice ? <Typography variant="caption" sx={{ color: preferenceNotice === '已保存' ? teacherMobileTokens.colors.successInk : teacherMobileTokens.colors.errorInk }}>{preferenceNotice}</Typography> : null}
            </ListItem>
            <ProfileInfoRow label="账号与安全" value="如需修改，请联系管理员" />
          </List>
        </Paper>

        <Paper sx={{ ...styles.card, p: 0, overflow: 'hidden' }}>
          <Box sx={{ px: 2, pt: 2, pb: 0.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 900, color: teacherMobileTokens.colors.ink }}>
              帮助
            </Typography>
          </Box>
          <List disablePadding>
            <ListItemButton onClick={() => navigate('/Teacher/complain')} sx={styles.actionRow}>
              <Box sx={styles.actionIcon}><FeedbackOutlinedIcon fontSize="small" /></Box>
              <ListItemText
                primary="问题反馈"
                secondary="记录使用中遇到的问题"
                primaryTypographyProps={{ fontWeight: 800 }}
                secondaryTypographyProps={{ color: teacherMobileTokens.colors.muted }}
              />
              <Typography aria-hidden="true" sx={{ color: teacherMobileTokens.colors.subtle, fontSize: 22 }}>›</Typography>
            </ListItemButton>
          </List>
        </Paper>

        <TeacherStateNotice severity="info" title="数据权限">
          当前账号只会显示已关联给本老师的班级、学生和课后记录。
        </TeacherStateNotice>

        <Button variant="outlined" color="inherit" size="large" onClick={handleLogout} sx={styles.logoutButton}>
          退出登录
        </Button>
      </Stack>
    </Container>
  );
};

const ProfileStat = ({ label, value }) => (
  <Box sx={styles.statCard}>
    <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, mb: 0.75 }}>
      {label}
    </Typography>
    <Typography sx={{ fontSize: 20, fontWeight: 900, color: teacherMobileTokens.colors.ink, wordBreak: 'break-word' }}>
      {value}
    </Typography>
  </Box>
);

const ProfileInfoRow = ({ label, value }) => (
  <>
    <Divider component="li" />
    <ListItem sx={{ px: 0, py: 1.25, alignItems: 'flex-start' }}>
      <ListItemText
        primary={label}
        secondary={value}
        primaryTypographyProps={{ fontWeight: 800, color: teacherMobileTokens.colors.ink }}
        secondaryTypographyProps={{ color: teacherMobileTokens.colors.muted, sx: { mt: 0.25, lineHeight: 1.5 } }}
      />
    </ListItem>
  </>
);

const styles = {
  container: {
    mt: { xs: 1, sm: 4 },
    mb: 4,
    px: { xs: 1, sm: 3 },
    pb: { xs: 11, sm: 2 },
  },
  pageTitle: {
    fontSize: { xs: 30, sm: 34 },
    fontWeight: 800,
    lineHeight: 1.2,
    color: teacherMobileTokens.colors.ink,
  },
  profileCard: {
    p: 2,
    borderRadius: `${teacherMobileTokens.radius.card}px`,
    bgcolor: teacherMobileTokens.colors.surface,
    boxShadow: teacherMobileTokens.shadow,
  },
  card: {
    p: 2,
    borderRadius: `${teacherMobileTokens.radius.card}px`,
    bgcolor: teacherMobileTokens.colors.surface,
    boxShadow: teacherMobileTokens.shadow,
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 1,
  },
  statCard: {
    p: 1.25,
    borderRadius: `${teacherMobileTokens.radius.control}px`,
    bgcolor: teacherMobileTokens.colors.surfaceSoft,
    minHeight: 88,
  },
  actionRow: {
    minHeight: 64,
    px: 2,
    gap: 1.25,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: `${teacherMobileTokens.radius.small}px`,
    bgcolor: teacherMobileTokens.colors.primarySoft,
    color: teacherMobileTokens.colors.primary,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  logoutButton: {
    ...teacherMobileSecondaryButtonSx,
    minHeight: 48,
    width: '100%',
    color: teacherMobileTokens.colors.errorInk,
    borderColor: '#e9b8ae',
  },
};

export default TeacherProfile;
