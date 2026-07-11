import React, { useEffect, useMemo, useState } from 'react';
import { Box, Button, ButtonBase, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Menu, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import API from '../../config/api';
import { getTeacherDanceClasses } from '../../redux/danceClassRelated/danceClassHandle';
import {
    getStablePresetColor,
    getTeacherFriendlyError,
    teacherMobileContextCapsuleSx,
    teacherMobilePrimaryButtonSx,
    teacherMobileSecondaryButtonSx,
    teacherMobileTokens,
    TeacherStateNotice,
} from './TeacherMobileShell';

const getId = (value) => (typeof value === 'object' ? value?._id || value?.id : value);
const getName = (value) => value?.danceClassName || value?.sclassName || value?.className || value?.name || '未命名班级';
const getSchedule = (value) => {
    const slots = Array.isArray(value?.weeklyScheduleSlots) ? value.weeklyScheduleSlots : [];
    if (slots.length) return slots.map((slot) => `${slot.dayOfWeek || ''} ${String(slot.startTime || '').slice(0, 5)}-${String(slot.endTime || '').slice(0, 5)}`).join('；');
    return '固定课表待设置';
};
const getTodayLabel = () => ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date().getDay()];
const CLASS_FILTERS = [{ key: 'all', label: '全部' }, { key: 'today', label: '今天有课' }, { key: 'recent', label: '最近上课' }];
const getStudentSearchText = (value) => (Array.isArray(value?.students) ? value.students.map((student) => student?.name || '').join(' ') : '');
const getStudentCount = (value) => (Array.isArray(value?.students) ? value.students.length : null);
const EMPTY_SCHEDULE_SLOT = { dayOfWeek: '周六', startTime: '10:00', endTime: '11:00' };

const TeacherClassesPage = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { currentUser } = useSelector((state) => state.user);
    const { danceClassesList, loading, error } = useSelector((state) => state.danceClass);
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const [createOpen, setCreateOpen] = useState(false);
    const [createForm, setCreateForm] = useState({ danceClassName: '', danceStyle: '拉丁舞', level: '初级' });
    const [createError, setCreateError] = useState('');
    const [createSaving, setCreateSaving] = useState(false);
    const [scheduleClass, setScheduleClass] = useState(null);
    const [scheduleSlots, setScheduleSlots] = useState([EMPTY_SCHEDULE_SLOT]);
    const [scheduleError, setScheduleError] = useState('');
    const [scheduleSaving, setScheduleSaving] = useState(false);
    const [deleteClass, setDeleteClass] = useState(null);
    const [deleteError, setDeleteError] = useState('');
    const [deleteSaving, setDeleteSaving] = useState(false);
    const [classMenuAnchor, setClassMenuAnchor] = useState(null);
    const [classMenuClass, setClassMenuClass] = useState(null);
    const [studentDirectory, setStudentDirectory] = useState([]);
    const studentsView = new URLSearchParams(window.location.search).get('view') === 'students';

    useEffect(() => {
        if (currentUser) dispatch(getTeacherDanceClasses(currentUser));
    }, [currentUser, dispatch]);

    useEffect(() => {
        if (!studentsView || !currentUser?.token || !Array.isArray(danceClassesList)) return undefined;
        let active = true;
        Promise.all(danceClassesList.map(async (danceClass) => {
            const classId = getId(danceClass);
            const result = await axios.get(`${API}/DanceClass/Students/${classId}`, { headers: { Authorization: `Bearer ${currentUser.token}` } });
            return (Array.isArray(result.data) ? result.data : []).map((student) => ({ ...student, className: getName(danceClass), classId }));
        })).then((groups) => {
            if (active) setStudentDirectory(groups.flat());
        }).catch(() => {
            if (active) setStudentDirectory([]);
        });
        return () => { active = false; };
    }, [studentsView, currentUser?.token, danceClassesList]);

    const classes = useMemo(() => {
        const normalized = Array.isArray(danceClassesList) ? danceClassesList : [];
        const keyword = query.trim().toLowerCase();
        return normalized.filter((item) => {
            const matchesQuery = !keyword || `${getName(item)} ${getSchedule(item)} ${getStudentSearchText(item)}`.toLowerCase().includes(keyword);
            const slots = Array.isArray(item?.weeklyScheduleSlots) ? item.weeklyScheduleSlots : [];
            const matchesFilter = filter === 'all'
                || (filter === 'today' && slots.some((slot) => slot?.dayOfWeek === getTodayLabel()))
                || (filter === 'recent' && Boolean(item?.lastLessonDate || item?.lastClassSessionAt));
            return matchesQuery && matchesFilter;
        });
    }, [danceClassesList, query, filter]);

    const createClass = async (event) => {
        event.preventDefault();
        if (!createForm.danceClassName.trim()) { setCreateError('请填写班级名称'); return; }
        setCreateSaving(true);
        setCreateError('');
        try {
            await axios.post(`${API}/Teacher/DanceClasses`, createForm, currentUser?.token ? { headers: { Authorization: `Bearer ${currentUser.token}` } } : {});
            setCreateOpen(false);
            setCreateForm({ danceClassName: '', danceStyle: '拉丁舞', level: '初级' });
            if (currentUser) dispatch(getTeacherDanceClasses(currentUser));
        } catch (error) {
            setCreateError(getTeacherFriendlyError(error, '创建班级失败，请检查填写内容后重试。'));
        } finally {
            setCreateSaving(false);
        }
    };

    const openSchedule = (item) => {
        const savedSlots = Array.isArray(item?.weeklyScheduleSlots) && item.weeklyScheduleSlots.length
            ? item.weeklyScheduleSlots
            : (Array.isArray(item?.scheduleDays) && item.scheduleDays.length
                ? item.scheduleDays.map((dayOfWeek) => ({ dayOfWeek, startTime: item?.startTime || '10:00', endTime: item?.endTime || '11:00' }))
                : [EMPTY_SCHEDULE_SLOT]);
        setScheduleClass(item);
        setScheduleError('');
        setScheduleSlots(savedSlots.map((slot) => ({
            dayOfWeek: slot?.dayOfWeek || '周六',
            startTime: String(slot?.startTime || '10:00').slice(0, 5),
            endTime: String(slot?.endTime || '11:00').slice(0, 5),
        })));
    };

    const updateScheduleSlot = (index, field, nextValue) => {
        setScheduleSlots((slots) => slots.map((slot, slotIndex) => (
            slotIndex === index ? { ...slot, [field]: nextValue } : slot
        )));
    };

    const duplicateScheduleSlot = (index) => {
        setScheduleSlots((slots) => {
            const source = slots[index] || slots[slots.length - 1] || EMPTY_SCHEDULE_SLOT;
            return [...slots.slice(0, index + 1), { ...source }, ...slots.slice(index + 1)];
        });
    };

    const removeScheduleSlot = (index) => {
        if (scheduleSlots.length === 1) {
            setScheduleError('至少保留一条固定课表；如需取消全部固定课表，请先联系管理员确认课程安排。');
            return;
        }
        setScheduleError('');
        setScheduleSlots((slots) => slots.filter((_, slotIndex) => slotIndex !== index));
    };

    const saveSchedule = async (event) => {
        event.preventDefault();
        if (!scheduleClass) return;
        const hasIncompleteSlot = scheduleSlots.some((slot) => !slot.dayOfWeek || !slot.startTime || !slot.endTime);
        if (hasIncompleteSlot) {
            setScheduleError('请完整填写每条固定课表的星期和时间。');
            return;
        }
        if (scheduleSlots.some((slot) => slot.endTime <= slot.startTime)) {
            setScheduleError('结束时间需要晚于开始时间。');
            return;
        }
        const slotKeys = scheduleSlots.map((slot) => `${slot.dayOfWeek}-${slot.startTime}-${slot.endTime}`);
        if (new Set(slotKeys).size !== slotKeys.length) {
            setScheduleError('请删除重复的固定课表时段。');
            return;
        }
        setScheduleSaving(true);
        setScheduleError('');
        try {
            await axios.put(`${API}/Teacher/DanceClasses/${encodeURIComponent(getId(scheduleClass))}/schedule`, { weeklyScheduleSlots: scheduleSlots }, currentUser?.token ? { headers: { Authorization: `Bearer ${currentUser.token}` } } : {});
            setScheduleClass(null);
            if (currentUser) dispatch(getTeacherDanceClasses(currentUser));
        } catch (error) {
            setScheduleError(getTeacherFriendlyError(error, '课表保存失败，请检查时间后重试。'));
        } finally {
            setScheduleSaving(false);
        }
    };

    const confirmDeleteClass = async () => {
        if (!deleteClass) return;
        setDeleteSaving(true);
        setDeleteError('');
        try {
            await axios.delete(`${API}/Teacher/DanceClasses/${encodeURIComponent(getId(deleteClass))}`, currentUser?.token ? { headers: { Authorization: `Bearer ${currentUser.token}` } } : {});
            setDeleteClass(null);
            if (currentUser) dispatch(getTeacherDanceClasses(currentUser));
        } catch (error) {
            setDeleteError(getTeacherFriendlyError(error, '班级删除失败，请稍后重试。'));
        } finally {
            setDeleteSaving(false);
        }
    };

    return (
        <Box sx={{ width: '100%', maxWidth: 820, mx: 'auto', p: { xs: 1.5, sm: 3 }, pb: 10 }}>
            <Box sx={{ mb: 1.5 }}><Box component="span" sx={teacherMobileContextCapsuleSx}>班级</Box></Box>
            <Stack spacing={1.5}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                <Box>
                    <Typography variant="h5" sx={{ fontWeight: 800 }}>我的班级</Typography>
                    <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>只展示当前老师负责的班级。</Typography>
                </Box>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={0.75} alignItems="flex-end">
                    <Button variant="outlined" onClick={() => navigate('/Teacher/private-lesson-reports')} sx={teacherMobileSecondaryButtonSx}>私教排课</Button>
                    <Button variant="contained" onClick={() => { setCreateError(''); setCreateOpen(true); }} sx={teacherMobilePrimaryButtonSx}>添加班级</Button>
                </Stack>
                </Stack>
                <TextField fullWidth size="small" placeholder="搜索班级或学生" value={query} onChange={(event) => setQuery(event.target.value)} inputProps={{ 'aria-label': '搜索班级或学生', style: { minHeight: 24 } }} sx={{ '& .MuiOutlinedInput-root': { minHeight: 44 } }} />
                <Stack direction="row" spacing={0.75} sx={{ overflowX: 'auto', pb: 0.25 }}>
                    {CLASS_FILTERS.map((item) => <ButtonBase key={item.key} onClick={() => setFilter(item.key)} sx={{ flex: '0 0 auto', minHeight: 40, px: 1.5, borderRadius: `${teacherMobileTokens.radius.pill}px`, bgcolor: filter === item.key ? teacherMobileTokens.colors.primary : teacherMobileTokens.colors.surface, color: filter === item.key ? '#fff' : teacherMobileTokens.colors.muted, border: `1px solid ${filter === item.key ? teacherMobileTokens.colors.primary : teacherMobileTokens.colors.line}`, fontWeight: 800 }}>{item.label}</ButtonBase>)}
                </Stack>
                {studentsView ? (
                    <Paper sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: `${teacherMobileTokens.radius.card}px`, bgcolor: teacherMobileTokens.colors.surface, boxShadow: teacherMobileTokens.shadow }}>
                        <Stack spacing={1.25}>
                            <Box>
                                <Typography variant="h6" sx={{ fontWeight: 900 }}>我的学员</Typography>
                                <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>只展示当前老师负责班级中的学员。</Typography>
                            </Box>
                            {studentDirectory.filter((student) => !query.trim() || `${student.name || ''} ${student.className || ''}`.toLowerCase().includes(query.trim().toLowerCase())).length === 0 ? (
                                <Typography color="text.secondary">暂无匹配学员。</Typography>
                            ) : studentDirectory.filter((student) => !query.trim() || `${student.name || ''} ${student.className || ''}`.toLowerCase().includes(query.trim().toLowerCase())).map((student) => (
                                <ButtonBase key={`${student.classId}-${getId(student)}`} onClick={() => navigate(`/Teacher/class?classId=${encodeURIComponent(student.classId)}#students`)} sx={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', p: 1.25, borderRadius: `${teacherMobileTokens.radius.control}px`, bgcolor: teacherMobileTokens.colors.surfaceSoft }}>
                                    <Box><Typography sx={{ fontWeight: 800 }}>{student.name || '未命名学员'}</Typography><Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>{student.className}</Typography></Box>
                                </ButtonBase>
                            ))}
                        </Stack>
                    </Paper>
                ) : null}
                {error ? <TeacherStateNotice severity="warning" title="班级暂时无法加载" actionLabel="重新加载" onAction={() => currentUser && dispatch(getTeacherDanceClasses(currentUser))}>请稍后重试，或返回课表继续工作。</TeacherStateNotice> : null}
                {loading ? <TeacherStateNotice severity="info" title="正在加载班级">请稍候，正在同步当前老师负责的班级。</TeacherStateNotice> : null}
                {!loading && classes.length === 0 ? (
                    <Paper sx={{ p: 3, borderRadius: `${teacherMobileTokens.radius.card}px`, bgcolor: teacherMobileTokens.colors.warningSoft }}>
                        <Typography sx={{ fontWeight: 800 }}>{query.trim() ? "没有找到匹配班级" : "暂时没有负责的班级"}</Typography>
                        <Typography variant="body2" sx={{ mt: 0.5, color: teacherMobileTokens.colors.muted }}>{query.trim() ? "可以换个关键词，或清空搜索后再试。" : "请联系管理员确认当前账号的班级分配。"}</Typography>
                    </Paper>
                ) : null}
                {classes.map((item) => {
                    const classId = getId(item);
                    const classColor = getStablePresetColor(classId);
                    return (
                        <Paper key={classId} sx={{ p: 2, borderRadius: `${teacherMobileTokens.radius.card}px`, bgcolor: `${classColor}22`, border: 'none', boxShadow: teacherMobileTokens.shadow }}>
                            <Stack spacing={1.25}>
                                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                                    <Box><Typography variant="h6" sx={{ fontWeight: 800 }}>{getName(item)}</Typography><Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>{getSchedule(item)}</Typography>{getStudentCount(item) !== null ? <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, mt: 0.25 }}>{getStudentCount(item)} 名学生</Typography> : null}</Box>
                                    <Stack direction="row" spacing={0.25} alignItems="center">
                                        <Chip size="small" label="已负责" sx={{ bgcolor: teacherMobileTokens.colors.successSoft, color: teacherMobileTokens.colors.successInk, fontWeight: 800 }} />
                                        <IconButton size="small" aria-label={`${getName(item)} 更多操作`} onClick={(event) => { setClassMenuAnchor(event.currentTarget); setClassMenuClass(item); }}>
                                            <MoreVertIcon fontSize="small" />
                                        </IconButton>
                                    </Stack>
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                                    <Button fullWidth variant="contained" sx={teacherMobilePrimaryButtonSx} onClick={() => navigate(`/Teacher/class?classId=${encodeURIComponent(classId)}`)}>进入班级</Button>
                                    <Button fullWidth variant="outlined" sx={teacherMobileSecondaryButtonSx} onClick={() => navigate(`/Teacher/class?classId=${encodeURIComponent(classId)}#students`)}>查看学生</Button>
                                    <Button fullWidth variant="outlined" sx={teacherMobileSecondaryButtonSx} onClick={() => openSchedule(item)}>编辑课表</Button>
                                </Stack>
                            </Stack>
                        </Paper>
                    );
                })}
            </Stack>
            <Dialog open={createOpen} onClose={() => !createSaving && setCreateOpen(false)} fullWidth maxWidth="xs">
                <Box component="form" onSubmit={createClass}>
                    <DialogTitle>添加班级</DialogTitle>
                    <DialogContent>
                        <Stack spacing={1.5} sx={{ pt: 1 }}>
                            <TextField autoFocus required fullWidth label="班级名称" value={createForm.danceClassName} onChange={(event) => setCreateForm((value) => ({ ...value, danceClassName: event.target.value }))} />
                            <TextField select fullWidth label="舞种" value={createForm.danceStyle} onChange={(event) => setCreateForm((value) => ({ ...value, danceStyle: event.target.value }))}>{['拉丁舞', '芭蕾', '街舞', '中国舞', '爵士舞', '其他'].map((value) => <MenuItem key={value} value={value}>{value}</MenuItem>)}</TextField>
                            <TextField select fullWidth label="级别" value={createForm.level} onChange={(event) => setCreateForm((value) => ({ ...value, level: event.target.value }))}>{['初级', '中级', '高级'].map((value) => <MenuItem key={value} value={value}>{value}</MenuItem>)}</TextField>
                            {createError ? <TeacherStateNotice severity="warning" title="班级暂未创建">{createError}</TeacherStateNotice> : null}
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2, gap: 1 }}><Button type="button" onClick={() => setCreateOpen(false)} disabled={createSaving} sx={teacherMobileSecondaryButtonSx}>取消</Button><Button type="submit" variant="contained" disabled={createSaving} sx={teacherMobilePrimaryButtonSx}>{createSaving ? '创建中…' : '创建班级'}</Button></DialogActions>
                </Box>
            </Dialog>
            <Dialog open={Boolean(scheduleClass)} onClose={() => !scheduleSaving && setScheduleClass(null)} fullWidth maxWidth="xs">
                <Box component="form" onSubmit={saveSchedule}>
                    <DialogTitle>编辑课表</DialogTitle>
                    <DialogContent>
                        <Stack spacing={1.5} sx={{ pt: 1 }}>
                            <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>{scheduleClass ? getName(scheduleClass) : ''}</Typography>
                            <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>填写一条后可用“＋”复制日期和时间，再分别调整；删除后点击保存才会生效。</Typography>
                            {scheduleSlots.map((slot, index) => (
                                <Box key={index} sx={{ p: 1.25, borderRadius: `${teacherMobileTokens.radius.control}px`, bgcolor: teacherMobileTokens.colors.surfaceSoft }}>
                                    <Stack spacing={1}>
                                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                                            <Typography variant="subtitle2">固定时段 {index + 1}</Typography>
                                            <Stack direction="row" spacing={0.5}>
                                                <Button type="button" size="small" onClick={() => duplicateScheduleSlot(index)} sx={teacherMobileSecondaryButtonSx}>＋ 复制</Button>
                                                <Button type="button" size="small" onClick={() => removeScheduleSlot(index)} disabled={scheduleSlots.length === 1} sx={teacherMobileSecondaryButtonSx}>－ 删除</Button>
                                            </Stack>
                                        </Stack>
                                        <TextField select fullWidth label="上课星期" value={slot.dayOfWeek} onChange={(event) => updateScheduleSlot(index, 'dayOfWeek', event.target.value)}>{['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map((value) => <MenuItem key={value} value={value}>{value}</MenuItem>)}</TextField>
                                        <Stack direction="row" spacing={1}><TextField fullWidth type="time" label="开始" value={slot.startTime} onChange={(event) => updateScheduleSlot(index, 'startTime', event.target.value)} InputLabelProps={{ shrink: true }} /><TextField fullWidth type="time" label="结束" value={slot.endTime} onChange={(event) => updateScheduleSlot(index, 'endTime', event.target.value)} InputLabelProps={{ shrink: true }} /></Stack>
                                    </Stack>
                                </Box>
                            ))}
                            {scheduleError ? <TeacherStateNotice severity="warning" title="课表暂未保存">{scheduleError}</TeacherStateNotice> : null}
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2, gap: 1 }}><Button type="button" onClick={() => setScheduleClass(null)} disabled={scheduleSaving} sx={teacherMobileSecondaryButtonSx}>取消</Button><Button type="submit" variant="contained" disabled={scheduleSaving} sx={teacherMobilePrimaryButtonSx}>{scheduleSaving ? '保存中…' : '保存课表'}</Button></DialogActions>
                </Box>
            </Dialog>
            <Dialog open={Boolean(deleteClass)} onClose={() => !deleteSaving && setDeleteClass(null)} fullWidth maxWidth="xs">
                <DialogTitle>删除班级</DialogTitle>
                <DialogContent>
                    <Stack spacing={1.25} sx={{ pt: 1 }}>
                        <Typography>确定删除“{deleteClass ? getName(deleteClass) : ''}”吗？此操作不可撤销。</Typography>
                        <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>为保护课堂数据，只有没有学生和成长记录的班级可以删除。</Typography>
                        {deleteError ? <TeacherStateNotice severity="warning" title="班级未删除">{deleteError}</TeacherStateNotice> : null}
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ p: 2, gap: 1 }}><Button type="button" onClick={() => setDeleteClass(null)} disabled={deleteSaving} sx={teacherMobileSecondaryButtonSx}>取消</Button><Button type="button" variant="contained" color="error" onClick={confirmDeleteClass} disabled={deleteSaving}>{deleteSaving ? '删除中…' : '确认删除'}</Button></DialogActions>
            </Dialog>
            <Menu anchorEl={classMenuAnchor} open={Boolean(classMenuAnchor)} onClose={() => { setClassMenuAnchor(null); setClassMenuClass(null); }}>
                <MenuItem onClick={() => { setDeleteError(''); setDeleteClass(classMenuClass); setClassMenuAnchor(null); setClassMenuClass(null); }} sx={{ color: teacherMobileTokens.colors.errorInk }}>删除班级</MenuItem>
            </Menu>
        </Box>
    );
};

export default TeacherClassesPage;
