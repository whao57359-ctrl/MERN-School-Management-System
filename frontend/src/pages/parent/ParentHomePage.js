import React, { useEffect } from 'react';
import { Box, CircularProgress, Paper, Typography } from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { getProgressReport } from '../../redux/studentProgressRelated/studentProgressHandle';
import { setSelectedStudentId } from '../../redux/parentRelated/parentSlice';
import styled from 'styled-components';

const ParentHomePage = () => {
    const dispatch = useDispatch();
    const { currentParent, selectedStudentId } = useSelector(s => s.parent);
    const { reportData, loading } = useSelector(s => s.studentProgress);


    useEffect(() => {
        if (currentParent && currentParent.children && currentParent.children.length > 0) {
            const firstId = currentParent.children[0].student?._id || currentParent.children[0].student;
            const childId = selectedStudentId || firstId;
            if (!selectedStudentId) dispatch(setSelectedStudentId(firstId));
            dispatch(getProgressReport(childId, currentParent._id));
        }
    }, [dispatch, currentParent, selectedStudentId]);

    const selectChild = (childId) => {
        dispatch(setSelectedStudentId(childId));
        if (currentParent) dispatch(getProgressReport(childId, currentParent._id));
    };

    if (loading) return <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress /></Box>;

    return (
        <StyledContainer>
            <Typography variant="h4" sx={{ mb: 3 }}>家长仪表盘</Typography>
            {currentParent && currentParent.children && currentParent.children.length > 0 ? (
                <>
                    <Box sx={{ display: 'flex', gap: 1, mb: 3, flexWrap: 'wrap' }}>
                        {currentParent.children.map((c, i) => {
                            const sid = c.student?._id || c.student;
                            const sname = c.student?.name || `学员${i + 1}`;
                            return (
                                <Paper key={sid} onClick={() => selectChild(sid)} sx={{
                                    p: 2, cursor: 'pointer',
                                    bgcolor: selectedStudentId === sid ? '#e3f2fd' : 'white',
                                    border: selectedStudentId === sid ? '2px solid #1976d2' : '1px solid #ddd'
                                }}>
                                    <Typography variant="subtitle1">{sname}</Typography>
                                    <Typography variant="body2" color="text.secondary">{c.relationship === 'father' ? '爸爸' : c.relationship === 'mother' ? '妈妈' : '监护人'}</Typography>
                                </Paper>
                            );
                        })}
                    </Box>
                    {reportData ? (
                        <>
                            <Paper sx={{ p: 3, mb: 2 }}>
                                <Typography variant="h6" sx={{ mb: 1 }}>出勤概况</Typography>
                                <Typography>出勤率：<strong>{reportData.attendanceSummary?.rate}%</strong></Typography>
                                <Typography>出勤 {reportData.attendanceSummary?.present} 次 | 迟到 {reportData.attendanceSummary?.late} 次 | 请假 {reportData.attendanceSummary?.leave} 次 | 缺课 {reportData.attendanceSummary?.absent} 次</Typography>
                            </Paper>
                            <Paper sx={{ p: 3, mb: 2 }}>
                                <Typography variant="h6" sx={{ mb: 1 }}>最新评分</Typography>
                                {reportData.radarScores && (
                                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                                        {Object.entries(reportData.radarScores).map(([k, v]) => (
                                            <Box key={k} sx={{ textAlign: 'center' }}>
                                                <Typography variant="h5" color="primary">{v}</Typography>
                                                <Typography variant="body2">{({physical:'体能',flexibility:'软开',coordination:'协调',technique:'动作',performance:'表现力'})[k]}</Typography>
                                            </Box>
                                        ))}
                                    </Box>
                                )}
                            </Paper>
                            {reportData.teacherComments && reportData.teacherComments.length > 0 && (
                                <Paper sx={{ p: 3 }}>
                                    <Typography variant="h6" sx={{ mb: 1 }}>教师评语</Typography>
                                    {reportData.teacherComments.slice(-3).map((c, i) => (
                                        <Box key={i} sx={{ mb: 1, pl: 2, borderLeft: '3px solid #ccc' }}>
                                            <Typography variant="body2" color="text.secondary">{c.date?.slice(0, 10)} · {c.teacher}</Typography>
                                            <Typography>{c.comment}</Typography>
                                        </Box>
                                    ))}
                                </Paper>
                            )}
                        </>
                    ) : (
                        <Typography color="text.secondary">暂无训练记录，请等待教师录入。</Typography>
                    )}
                </>
            ) : (
                <Typography>您尚未绑定学员，请联系管理员。</Typography>
            )}
        </StyledContainer>
    );
};

export default ParentHomePage;

const StyledContainer = styled(Box)`padding: 2rem;`;
