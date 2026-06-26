import React, { useEffect } from 'react';
import { Box, CircularProgress, Paper, Typography } from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { getProgressReport } from '../../redux/studentProgressRelated/studentProgressHandle';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import styled from 'styled-components';

const COLORS = { present: '#4caf50', absent: '#f44336', leave: '#ff9800', late: '#2196f3' };
const LABELS = { present: '出勤', absent: '缺课', leave: '请假', late: '迟到' };

const AttendanceChart = () => {
    const dispatch = useDispatch();
    const { currentParent, selectedStudentId } = useSelector(s => s.parent);
    const { reportData, loading } = useSelector(s => s.studentProgress);

    useEffect(() => {
        if (currentParent?.children?.[0]) {
            const childId = selectedStudentId || currentParent.children[0]?.student?._id || currentParent.children[0]?.student;
            if (childId) dispatch(getProgressReport(childId, currentParent._id));
        }
    }, [dispatch, currentParent]);

    if (loading) return <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress /></Box>;
    if (!reportData || !reportData.attendanceSummary) return <Typography sx={{ p: 3 }}>暂无出勤数据</Typography>;

    const { present, absent, leave, late, rate } = reportData.attendanceSummary;
    const data = [
        { name: '出勤', value: present, color: COLORS.present },
        { name: '缺课', value: absent, color: COLORS.absent },
        { name: '请假', value: leave, color: COLORS.leave },
        { name: '迟到', value: late, color: COLORS.late },
    ].filter(d => d.value > 0);

    return (
        <StyledContainer>
            <Typography variant="h4" sx={{ mb: 3 }}>出勤率报告</Typography>
            <Paper sx={{ p: 4, mb: 3 }}>
                <Typography variant="h5" align="center" sx={{ mb: 2 }}>
                    出勤率 <span style={{ color: rate >= 80 ? '#4caf50' : rate >= 60 ? '#ff9800' : '#f44336' }}>{rate}%</span>
                </Typography>
                <ResponsiveContainer width="100%" height={350}>
                    <PieChart>
                        <Pie data={data} cx="50%" cy="50%" innerRadius={80} outerRadius={130}
                            dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                            {data.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip formatter={(val) => `${val} 次`} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </Paper>
        </StyledContainer>
    );
};

export default AttendanceChart;
const StyledContainer = styled(Box)`padding: 2rem;`;
