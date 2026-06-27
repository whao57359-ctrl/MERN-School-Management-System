import React, { useEffect, useState } from "react";
import { Box, Button, CircularProgress, FormControl, InputLabel, MenuItem, Select, Slider, Stack, TextField, Typography } from "@mui/material";
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createProgress } from '../../redux/studentProgressRelated/studentProgressHandle';
import { resetState } from '../../redux/studentProgressRelated/studentProgressSlice';
import { getAllDanceActions } from '../../redux/danceActionRelated/danceActionHandle';
import { getAllSkillCategories } from '../../redux/skillCategoryRelated/skillCategoryHandle';
import { getDanceClassStudents } from '../../redux/danceClassRelated/danceClassHandle';
import { BlueButton } from "../../components/buttonStyles";
import Popup from "../../components/Popup";
import styled from "styled-components";

const SKILL_LABELS = { physical: '体能', flexibility: '软开', coordination: '协调', technique: '动作', performance: '表现力' };

const TrainingRecord = () => {
    const dispatch = useDispatch(); const navigate = useNavigate();
    const { currentUser } = useSelector(s => s.user);
    const { danceClassStudents } = useSelector(s => s.danceClass);
    const { actionsList } = useSelector(s => s.danceAction);
    const { skillCategoriesList } = useSelector(s => s.skillCategory);
    const { response, error, loading } = useSelector(s => s.studentProgress);

    const [studentId, setStudentId] = useState("");
    const [attendance, setAttendance] = useState("present");
    const [scores, setScores] = useState({ physical: 0, flexibility: 0, coordination: 0, technique: 0, performance: 0 });
    const [checkedActions, setCheckedActions] = useState({});
    const [teacherComment, setTeacherComment] = useState("");
    const [growthFeedback, setGrowthFeedback] = useState({
        trainingContent: "",
        completion: "",
        observedChange: "",
        nextGoal: "",
        parentSupport: "",
        parentMessage: "",
    });
    const [filterCategory, setFilterCategory] = useState("");
    const [showPopup, setShowPopup] = useState(false); const [message, setMessage] = useState("");

    const classID = typeof currentUser?.teachSclass === "object" ? currentUser.teachSclass?._id : currentUser?.teachSclass;
    const schoolId = typeof currentUser?.school === "object" ? currentUser.school?._id : currentUser?.school;

    useEffect(() => {
        if (classID) {
            dispatch(getDanceClassStudents(classID));
        }
        if (schoolId) {
            dispatch(getAllDanceActions(schoolId));
            dispatch(getAllSkillCategories(schoolId));
        }
    }, [dispatch, classID, schoolId]);

    const handleScoreChange = (key, val) => setScores(prev => ({ ...prev, [key]: val }));

    const handleGrowthFeedbackChange = (key, value) => {
        setGrowthFeedback(prev => {
            const next = { ...prev, [key]: value };
            return next;
        });
    };

    const generateParentMessage = () => {
        const nextMessage = [
            "【本节课反馈】",
            `今天主要练习：${growthFeedback.trainingContent || "可补充本节课练习内容"}`,
            `完成情况：${growthFeedback.completion || "可补充孩子的完成情况"}`,
            `老师观察到的变化：${growthFeedback.observedChange || "可补充孩子今天的变化"}`,
            `下一步目标：${growthFeedback.nextGoal || "可补充下一节课目标"}`,
            `家长在家可以这样配合：${growthFeedback.parentSupport || "可补充家庭配合建议"}`,
        ].join("\n\n");
        setGrowthFeedback(prev => ({ ...prev, parentMessage: nextMessage }));
    };

    const copyParentMessage = async () => {
        const text = growthFeedback.parentMessage || "";
        if (!text) {
            setMessage("请先生成或填写反馈文案");
            setShowPopup(true);
            return;
        }
        try {
            await navigator.clipboard.writeText(text);
            setMessage("反馈文案已复制");
            setShowPopup(true);
        } catch (err) {
            setMessage("复制失败，请手动复制");
            setShowPopup(true);
        }
    };

    const handleActionToggle = (actionId) => {
        setCheckedActions(prev => {
            const current = prev[actionId] || 'not_started';
            const next = current === 'not_started' ? 'learning' : current === 'learning' ? 'achieved' : 'not_started';
            return { ...prev, [actionId]: next };
        });
    };

    const submitHandler = (e) => {
        e.preventDefault();
        if (!studentId) { setMessage('请选择学员'); setShowPopup(true); return; }
        if (!classID) { setMessage('无法确定舞蹈班级'); setShowPopup(true); return; }
        if (!currentUser?._id) { setMessage('教师身份异常'); setShowPopup(true); return; }
        if (Object.values(scores).every((score) => Number(score) === 0)) {
            setMessage('请至少调整一项评分');
            setShowPopup(true);
            return;
        }
        const actions = Object.entries(checkedActions).map(([id, status]) => ({ danceAction: id, status }));
        dispatch(createProgress({
            student: studentId, danceClass: classID, teacher: currentUser._id,
            attendance: { status: attendance }, scores, actions, teacherComment,
            growthFeedback,
            adminID: schoolId || currentUser._id
        }));
    };

    useEffect(() => {
        if (response && response._id) { setMessage('录入成功，可继续复制文案'); setShowPopup(true); dispatch(resetState()); }
        else if (response && response.message) { setMessage(response.message); setShowPopup(true); dispatch(resetState()); }
        else if (error) { setMessage("网络错误"); setShowPopup(true); }
    }, [response, error, dispatch, navigate]);

    const filteredActions = filterCategory
        ? (actionsList || []).filter((action) => {
            const catId = typeof action.skillCategory === 'object'
                ? action.skillCategory?._id
                : action.skillCategory;
            return catId === filterCategory;
        })
        : actionsList;

    return (
        <StyledContainer>
            <StyledBox>
                <Typography variant="h5" sx={{ mb: 3 }}>录入训练记录</Typography>
                <form onSubmit={submitHandler}>
                    <Stack spacing={3}>
                        <TextField label="选择学员" select value={studentId}
                            onChange={(e) => setStudentId(e.target.value)} required>
                            {danceClassStudents && danceClassStudents.map(s => (
                                <MenuItem key={s._id} value={s._id}>{s.name}</MenuItem>
                            ))}
                        </TextField>
                        <TextField label="出勤" select value={attendance}
                            onChange={(e) => setAttendance(e.target.value)} required>
                            {[{ k: 'present', v: '出勤' }, { k: 'absent', v: '缺课' },
                              { k: 'leave', v: '请假' }, { k: 'late', v: '迟到' }]
                              .map(o => <MenuItem key={o.k} value={o.k}>{o.v}</MenuItem>)}
                        </TextField>
                        <Typography variant="subtitle1">五维评分 (0-100)</Typography>
                        {Object.entries(SKILL_LABELS).map(([key, label]) => (
                            <Box key={key}>
                                <Typography variant="body2">{label}: {scores[key]}</Typography>
                                <Slider value={scores[key]} onChange={(_, v) => handleScoreChange(key, v)} min={0} max={100} step={5} />
                            </Box>
                        ))}
                        <FormControl fullWidth margin="normal" size="small">
                            <InputLabel>动作分类</InputLabel>
                            <Select value={filterCategory} label="动作分类"
                                onChange={(e) => setFilterCategory(e.target.value)}>
                                <MenuItem value="">全部动作</MenuItem>
                                {skillCategoriesList?.map((cat) => (
                                    <MenuItem key={cat._id} value={cat._id}>{cat.skillName}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        <Typography variant="subtitle1">动作达成 (点击切换状态)</Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {filteredActions && filteredActions.length > 0
                            ? filteredActions.map(action => {
                                const actionStatus = checkedActions[action._id] || 'not_started';
                                const color = actionStatus === 'achieved' ? '#4caf50' : actionStatus === 'learning' ? '#ff9800' : '#e0e0e0';
                                return (
                                    <Button key={action._id} variant="outlined" size="small"
                                        sx={{ borderColor: color, color: color }}
                                        onClick={() => handleActionToggle(action._id)}>
                                        {action.icon} {action.actionName} [{actionStatus === 'not_started' ? '未开始' : actionStatus === 'learning' ? '学习' : '达成'}]
                                    </Button>
                                );
                            })
                            : <Typography variant="body2" color="text.secondary">当前分类下暂无动作</Typography>
                        }
                        </Box>
                        <TextField label="教师评语" value={teacherComment}
                            onChange={(e) => setTeacherComment(e.target.value)} multiline rows={3} />
                        <Typography variant="h6" sx={{ mt: 1 }}>课后成长反馈</Typography>
                        <TextField label="本节课练了什么" value={growthFeedback.trainingContent}
                            onChange={(e) => handleGrowthFeedbackChange('trainingContent', e.target.value)} multiline minRows={2} />
                        <TextField label="孩子完成情况" value={growthFeedback.completion}
                            onChange={(e) => handleGrowthFeedbackChange('completion', e.target.value)} multiline minRows={2} />
                        <TextField label="老师观察到的一个变化" value={growthFeedback.observedChange}
                            onChange={(e) => handleGrowthFeedbackChange('observedChange', e.target.value)} multiline minRows={2} />
                        <TextField label="下一步目标" value={growthFeedback.nextGoal}
                            onChange={(e) => handleGrowthFeedbackChange('nextGoal', e.target.value)} multiline minRows={2} />
                        <TextField label="家长在家如何配合" value={growthFeedback.parentSupport}
                            onChange={(e) => handleGrowthFeedbackChange('parentSupport', e.target.value)} multiline minRows={2} />
                        <TextField label="可复制给家长的成长反馈文案" value={growthFeedback.parentMessage}
                            onChange={(e) => handleGrowthFeedbackChange('parentMessage', e.target.value)} multiline minRows={8} />
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            <Button variant="outlined" onClick={generateParentMessage}>生成反馈文案</Button>
                            <Button variant="outlined" onClick={copyParentMessage}>复制文案</Button>
                        </Box>
                        <BlueButton fullWidth size="large" variant="contained" type="submit" disabled={loading}>
                            {loading ? <CircularProgress size={24} color="inherit" /> : "提交记录"}
                        </BlueButton>
                        <Button variant="outlined" onClick={() => navigate(-1)}>返回</Button>
                    </Stack>
                </form>
            </StyledBox>
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </StyledContainer>
    );
};
export default TrainingRecord;
const StyledContainer = styled(Box)`padding: 2rem; display: flex; justify-content: center;`;
const StyledBox = styled(Box)`max-width: 700px; width: 100%; padding: 30px 2rem; background: white; box-shadow: 0 0 10px rgba(0,0,0,0.2); border: 1px solid #ccc; border-radius: 4px;`;
