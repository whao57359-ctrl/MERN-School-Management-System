import { useEffect, useState } from 'react';
import { Box, Button, Chip, Container, Grid, Paper, Stack, Typography } from '@mui/material';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import SupervisorAccountOutlinedIcon from '@mui/icons-material/SupervisorAccountOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import styled from 'styled-components';
import { adminGet } from '../../config/adminApi';

const adminEntries = [
    {
        title: '校区管理',
        status: '已实现',
        description: '维护班级可选择的学校/校区基础数据。',
        path: '/Admin/campuses',
        icon: <BusinessOutlinedIcon />,
    },
    {
        title: '班级管理',
        status: '已实现',
        description: '管理舞蹈班级、校区归属、固定上课时间和班级学生。',
        path: '/Admin/danceclasses',
        icon: <ClassOutlinedIcon />,
    },
    {
        title: '教师管理',
        status: '已实现',
        description: '维护教师基础信息和所属校区。',
        path: '/Admin/teachers',
        icon: <SupervisorAccountOutlinedIcon />,
    },
    {
        title: '学员管理',
        status: '已实现',
        description: '维护舞蹈学员基础信息、所属校区和舞蹈班级绑定。',
        path: '/Admin/students',
        icon: <PersonOutlineIcon />,
    },
    {
        title: '私教课成长报告',
        status: '已实现',
        description: '管理私教课个体成长报告，突出动作问题、技术细节和下次目标。',
        path: '/Admin/private-lesson-reports',
        icon: <AutoStoriesOutlinedIcon />,
    },
];

const AdminHomePage = () => {
    const navigate = useNavigate();
    const { currentUser } = useSelector((state) => state.user);
    const [adminSummary, setAdminSummary] = useState(currentUser);
    const [summaryError, setSummaryError] = useState('');

    useEffect(() => {
        let active = true;
        adminGet(`/Admin/${encodeURIComponent(currentUser?._id || '')}`, currentUser?.token)
            .then((result) => {
                if (active) setAdminSummary(result.data);
            })
            .catch((error) => {
                if (active && error.response?.status !== 401) {
                    setSummaryError(error.response?.data?.message || '当前校区信息暂时无法读取');
                }
            });
        return () => { active = false; };
    }, [currentUser?._id, currentUser?.token]);

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <Stack spacing={3}>
                <Box>
                    <Typography variant="h4">Admin 校长端工作台</Typography>
                    <Typography color="text.secondary">
                        {summaryError || `当前校区：${adminSummary?.schoolName || '读取中'}；只承载真实舞蹈教务课堂链路。`}
                    </Typography>
                </Box>

                <Grid container spacing={2}>
                    {adminEntries.map((entry) => (
                        <Grid item xs={12} md={6} key={entry.title}>
                            <EntryPaper>
                                <Stack spacing={2} sx={{ height: '100%' }}>
                                    <Stack direction="row" spacing={1.5} alignItems="center">
                                        <IconBox>{entry.icon}</IconBox>
                                        <Box sx={{ flexGrow: 1 }}>
                                            <Typography variant="h6">{entry.title}</Typography>
                                            <Chip
                                                label={entry.status}
                                                size="small"
                                                color={entry.status === '已实现' ? 'success' : 'default'}
                                                variant={entry.status === '已实现' ? 'filled' : 'outlined'}
                                            />
                                        </Box>
                                    </Stack>
                                    <Typography color="text.secondary" sx={{ flexGrow: 1 }}>
                                        {entry.description}
                                    </Typography>
                                    <Button variant={entry.status === '已实现' ? 'contained' : 'outlined'} onClick={() => navigate(entry.path)}>
                                        进入{entry.title}
                                    </Button>
                                </Stack>
                            </EntryPaper>
                        </Grid>
                    ))}
                </Grid>

                <Paper sx={{ p: 2 }}>
                    <Typography variant="h6">下一步待办</Typography>
                    <Typography color="text.secondary">
                        当前仍不实现签到、家长端、收费、课包、考勤或完整多校区权限。
                    </Typography>
                </Paper>
            </Stack>
        </Container>
    );
};

export default AdminHomePage;

const EntryPaper = styled(Paper)`
    padding: 1rem;
    height: 100%;
`;

const IconBox = styled(Box)`
    align-items: center;
    background: #f5f7fb;
    border-radius: 6px;
    display: flex;
    height: 44px;
    justify-content: center;
    width: 44px;
`;
