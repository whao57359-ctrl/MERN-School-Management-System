import { useEffect, useState } from 'react';
import axios from 'axios';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    MenuItem,
    Paper,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import styled from 'styled-components';

const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';

const emptyTeacherDraft = {
    name: '',
    email: '',
    password: '',
    school: '',
};

const getSchoolName = (school) => {
    if (!school) return '';
    if (typeof school === 'object') return school.schoolName || school.name || '';
    return '';
};

const ShowTeachers = () => {
    const [teachers, setTeachers] = useState([]);
    const [schools, setSchools] = useState([]);
    const [teacherDraft, setTeacherDraft] = useState(emptyTeacherDraft);
    const [editingTeacherId, setEditingTeacherId] = useState('');
    const [editingDraft, setEditingDraft] = useState(emptyTeacherDraft);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const loadTeachers = async () => {
        setLoading(true);
        setError('');
        try {
            const result = await axios.get(`${API}/TeacherList`);
            setTeachers(Array.isArray(result.data) ? result.data : []);
        } catch (err) {
            setTeachers([]);
            setError('教师列表加载失败');
        } finally {
            setLoading(false);
        }
    };

    const loadSchools = async () => {
        try {
            const result = await axios.get(`${API}/AdminList`);
            const schoolList = Array.isArray(result.data) ? result.data : [];
            setSchools(schoolList);
            if (schoolList.length > 0) {
                setTeacherDraft((prev) => ({ ...prev, school: prev.school || schoolList[0]._id }));
            }
        } catch (err) {
            setSchools([]);
            setError('校区列表加载失败，暂时不能维护教师所属校区');
        }
    };

    useEffect(() => {
        loadTeachers();
        loadSchools();
    }, []);

    const updateTeacherDraft = (field, value) => {
        setTeacherDraft((prev) => ({ ...prev, [field]: value }));
    };

    const updateEditingDraft = (field, value) => {
        setEditingDraft((prev) => ({ ...prev, [field]: value }));
    };

    const createTeacher = async (event) => {
        event.preventDefault();
        setMessage('');
        setError('');

        if (!teacherDraft.name.trim() || !teacherDraft.email.trim() || !teacherDraft.password || !teacherDraft.school) {
            setError('请填写教师姓名、登录邮箱、初始密码和所属校区');
            return;
        }

        try {
            await axios.post(`${API}/Teacher`, {
                name: teacherDraft.name.trim(),
                email: teacherDraft.email.trim(),
                password: teacherDraft.password,
                school: teacherDraft.school,
            });
            setTeacherDraft({ ...emptyTeacherDraft, school: teacherDraft.school });
            setMessage('教师已新增');
            loadTeachers();
        } catch (err) {
            setError(err.response?.data?.message || '教师新增失败');
        }
    };

    const startEditTeacher = (teacher) => {
        setEditingTeacherId(teacher._id);
        setEditingDraft({
            name: teacher.name || '',
            email: teacher.email || '',
            password: '',
            school: typeof teacher.school === 'object' ? teacher.school._id : teacher.school || '',
        });
        setMessage('');
        setError('');
    };

    const cancelEditTeacher = () => {
        setEditingTeacherId('');
        setEditingDraft(emptyTeacherDraft);
    };

    const saveTeacher = async (teacherId) => {
        setMessage('');
        setError('');

        if (!editingDraft.name.trim() || !editingDraft.email.trim() || !editingDraft.school) {
            setError('请填写教师姓名、登录邮箱和所属校区');
            return;
        }

        try {
            await axios.put(`${API}/Teacher/${teacherId}`, {
                name: editingDraft.name.trim(),
                email: editingDraft.email.trim(),
                password: editingDraft.password,
                school: editingDraft.school,
            });
            setEditingTeacherId('');
            setEditingDraft(emptyTeacherDraft);
            setMessage('教师基础信息已保存');
            loadTeachers();
        } catch (err) {
            setError(err.response?.data?.message || '教师基础信息保存失败');
        }
    };

    const deleteTeacher = async (teacher) => {
        setMessage('');
        setError('');

        const teacherName = teacher.name || teacher.email || '该教师';
        if (!window.confirm(`确认删除教师“${teacherName}”？已绑定班级的教师不能删除。`)) {
            return;
        }

        try {
            await axios.delete(`${API}/Teacher/${teacher._id}`);
            setMessage('教师已删除');
            loadTeachers();
        } catch (err) {
            setError(err.response?.data?.message || '教师删除失败');
        }
    };

    return (
        <StyledContainer>
            <Stack spacing={2.5}>
                <Box>
                    <Typography variant="h4">教师管理</Typography>
                    <Typography color="text.secondary">
                        维护教师基础信息和所属校区；班级绑定教师留到下一轮。
                    </Typography>
                </Box>

                {message && <Alert severity="success">{message}</Alert>}
                {error && <Alert severity="error">{error}</Alert>}

                <StyledPaper>
                    <Box component="form" onSubmit={createTeacher}>
                        <Stack spacing={1.5}>
                            <Typography variant="h5">新增教师</Typography>
                            <TextField
                                label="教师姓名"
                                value={teacherDraft.name}
                                onChange={(event) => updateTeacherDraft('name', event.target.value)}
                                required
                                fullWidth
                            />
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                                <TextField
                                    label="登录邮箱 / 用户名"
                                    value={teacherDraft.email}
                                    onChange={(event) => updateTeacherDraft('email', event.target.value)}
                                    required
                                    fullWidth
                                />
                                <TextField
                                    label="初始密码"
                                    type="password"
                                    value={teacherDraft.password}
                                    onChange={(event) => updateTeacherDraft('password', event.target.value)}
                                    required
                                    fullWidth
                                />
                            </Stack>
                            <TextField
                                label="所属校区"
                                select
                                value={teacherDraft.school}
                                onChange={(event) => updateTeacherDraft('school', event.target.value)}
                                required
                                fullWidth
                                disabled={schools.length === 0}
                            >
                                {schools.map((school) => (
                                    <MenuItem key={school._id} value={school._id}>
                                        {school.schoolName || school.name || school.email || school._id}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <Button variant="contained" type="submit" disabled={loading || schools.length === 0}>
                                新增教师
                            </Button>
                        </Stack>
                    </Box>
                </StyledPaper>

                <StyledPaper>
                    <Stack spacing={1.5}>
                        <Typography variant="h5">教师列表</Typography>
                        {loading ? (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <CircularProgress size={22} />
                                <Typography variant="body2">正在加载教师...</Typography>
                            </Box>
                        ) : teachers.length > 0 ? (
                            <Stack spacing={1}>
                                {teachers.map((teacher) => (
                                    <TeacherRow key={teacher._id}>
                                        {editingTeacherId === teacher._id ? (
                                            <Stack spacing={1.5} sx={{ width: '100%' }}>
                                                <TextField
                                                    label="教师姓名"
                                                    value={editingDraft.name}
                                                    onChange={(event) => updateEditingDraft('name', event.target.value)}
                                                    required
                                                    fullWidth
                                                />
                                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                                                    <TextField
                                                        label="登录邮箱 / 用户名"
                                                        value={editingDraft.email}
                                                        onChange={(event) => updateEditingDraft('email', event.target.value)}
                                                        required
                                                        fullWidth
                                                    />
                                                    <TextField
                                                        label="新密码（可不填）"
                                                        type="password"
                                                        value={editingDraft.password}
                                                        onChange={(event) => updateEditingDraft('password', event.target.value)}
                                                        fullWidth
                                                    />
                                                </Stack>
                                                <TextField
                                                    label="所属校区"
                                                    select
                                                    value={editingDraft.school}
                                                    onChange={(event) => updateEditingDraft('school', event.target.value)}
                                                    required
                                                    fullWidth
                                                    disabled={schools.length === 0}
                                                >
                                                    {schools.map((school) => (
                                                        <MenuItem key={school._id} value={school._id}>
                                                            {school.schoolName || school.name || school.email || school._id}
                                                        </MenuItem>
                                                    ))}
                                                </TextField>
                                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                                                    <Button variant="contained" onClick={() => saveTeacher(teacher._id)}>
                                                        保存
                                                    </Button>
                                                    <Button variant="outlined" onClick={cancelEditTeacher}>
                                                        取消
                                                    </Button>
                                                </Stack>
                                            </Stack>
                                        ) : (
                                            <>
                                                <Box>
                                                    <Typography variant="subtitle1">{teacher.name || '未命名教师'}</Typography>
                                                    <Typography variant="body2" color="text.secondary">
                                                        {teacher.email || '无登录邮箱'}
                                                    </Typography>
                                                    <Typography variant="body2" color="text.secondary">
                                                        所属校区：{getSchoolName(teacher.school) || '未设置'}
                                                    </Typography>
                                                </Box>
                                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                                                    <Button variant="outlined" onClick={() => startEditTeacher(teacher)}>
                                                        编辑基础信息
                                                    </Button>
                                                    <Button variant="outlined" color="error" onClick={() => deleteTeacher(teacher)}>
                                                        删除
                                                    </Button>
                                                </Stack>
                                            </>
                                        )}
                                    </TeacherRow>
                                ))}
                            </Stack>
                        ) : (
                            <Alert severity="info">暂无教师，请先新增一个。</Alert>
                        )}
                    </Stack>
                </StyledPaper>
            </Stack>
        </StyledContainer>
    );
};

export default ShowTeachers;

const StyledContainer = styled(Box)`padding: 2rem;`;
const StyledPaper = styled(Paper)`padding: 1rem;`;
const TeacherRow = styled(Box)`
    align-items: center;
    background: #fff;
    border: 1px solid #ddd;
    border-radius: 4px;
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    justify-content: space-between;
    padding: 0.75rem;
`;
