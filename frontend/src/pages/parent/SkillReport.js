import React, { useEffect } from 'react';
import { Box, CircularProgress, Paper, Typography } from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { getProgressReport } from '../../redux/studentProgressRelated/studentProgressHandle';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import styled from 'styled-components';

const SKILL_LABELS = { physical: '体能', flexibility: '软开', coordination: '协调', technique: '动作', performance: '表现力' };
const SKILL_COLORS = { physical: '#8884d8', flexibility: '#82ca9d', coordination: '#ffc658', technique: '#ff7300', performance: '#00C49F' };

const SkillReport = () => {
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

    const radarData = reportData.radarScores ? Object.entries(reportData.radarScores).map(([k, v]) => ({
        skill: SKILL_LABELS[k],
        score: v,
        fullMark: 100,
    })) : [];

    const lineData = reportData.growthTrend || [];

    return (
        <StyledContainer>
            <Typography variant="h4" sx={{ mb: 3 }}>技能成长报告</Typography>

            <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h6" sx={{ mb: 2 }}>五维技能雷达图</Typography>
                <ResponsiveContainer width="100%" height={400}>
                    <RadarChart data={radarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="skill" />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} />
                        <Radar name="当前水平" dataKey="score" stroke="#8884d8" fill="#8884d8" fillOpacity={0.3} />
                    </RadarChart>
                </ResponsiveContainer>
            </Paper>

            <Paper sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ mb: 2 }}>成长趋势折线图</Typography>
                {lineData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={350}>
                        <LineChart data={lineData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" tick={{ fontSize: 12 }}
                                tickFormatter={(d) => new Date(d).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })} />
                            <YAxis domain={[0, 100]} />
                            <Tooltip labelFormatter={(d) => new Date(d).toLocaleDateString('zh-CN')} />
                            <Legend />
                            {Object.keys(SKILL_COLORS).map(k => (
                                <Line key={k} type="monotone" dataKey={k} stroke={SKILL_COLORS[k]}
                                    name={SKILL_LABELS[k]} strokeWidth={2} dot={{ r: 3 }} />
                            ))}
                        </LineChart>
                    </ResponsiveContainer>
                ) : (
                    <Typography color="text.secondary">暂无足够数据展示趋势（需要至少 2 次训练记录）</Typography>
                )}
            </Paper>
        </StyledContainer>
    );
};

export default SkillReport;
const StyledContainer = styled(Box)`padding: 2rem;`;
