import React, { useEffect } from 'react';
import { Box, Chip, CircularProgress, Paper, Typography } from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { getProgressReport } from '../../redux/studentProgressRelated/studentProgressHandle';
import styled from 'styled-components';

const STATUS_MAP = { not_started: { label: '未开始', color: '#e0e0e0' }, learning: { label: '学习中', color: '#ff9800' }, achieved: { label: '已达成', color: '#4caf50' } };

const ActionProgress = () => {
    const dispatch = useDispatch();
    const { currentParent, selectedStudentId } = useSelector(s => s.parent);
    const { reportData, loading } = useSelector(s => s.studentProgress);

    useEffect(() => {
        if (currentParent?.children?.[0]) {
            const childId = selectedStudentId || currentParent.children[0]?.student?._id || currentParent.children[0]?.student;
            if (childId) dispatch(getProgressReport(childId, currentParent._id));
        }
    }, [dispatch, currentParent, selectedStudentId]);

    if (loading) return <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress /></Box>;
    if (!reportData) return <Typography sx={{ p: 3 }}>暂无数据</Typography>;

    const checklist = reportData.actionChecklist || [];
    const achieved = checklist.filter(a => a.status === 'achieved').length;

    return (
        <StyledContainer>
            <Typography variant="h4" sx={{ mb: 3 }}>动作达成清单</Typography>
            <Paper sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ mb: 2 }}>
                    已达成 {achieved} / {checklist.length} 个动作
                </Typography>
                {checklist.length > 0 ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                        {checklist.map((action, i) => {
                            const st = STATUS_MAP[action.status] || STATUS_MAP.not_started;
                            return (
                                <Paper key={i} sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Box>
                                        <Typography variant="subtitle1">
                                            {action.icon || '💃'} {action.actionName}
                                        </Typography>
                                        {action.updatedAt && (
                                            <Typography variant="body2" color="text.secondary">
                                                最近更新：{new Date(action.updatedAt).toLocaleDateString('zh-CN')}
                                            </Typography>
                                        )}
                                    </Box>
                                    <Chip label={st.label} sx={{ bgcolor: st.color, color: action.status === 'not_started' ? '#666' : 'white', fontWeight: 'bold' }} />
                                </Paper>
                            );
                        })}
                    </Box>
                ) : (
                    <Typography color="text.secondary">暂无动作记录</Typography>
                )}
            </Paper>
        </StyledContainer>
    );
};

export default ActionProgress;
const StyledContainer = styled(Box)`padding: 2rem;`;
