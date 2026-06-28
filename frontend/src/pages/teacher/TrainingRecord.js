import React, { useEffect, useState } from "react";
import { Box, Button, Chip, CircularProgress, Divider, FormControl, InputLabel, MenuItem, Paper, Select, Slider, Stack, TextField, Typography } from "@mui/material";
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createProgress, getProgressByStudent } from '../../redux/studentProgressRelated/studentProgressHandle';
import { resetState } from '../../redux/studentProgressRelated/studentProgressSlice';
import { getAllDanceActions } from '../../redux/danceActionRelated/danceActionHandle';
import { getAllSkillCategories } from '../../redux/skillCategoryRelated/skillCategoryHandle';
import { getDanceClassStudents } from '../../redux/danceClassRelated/danceClassHandle';
import { BlueButton } from "../../components/buttonStyles";
import Popup from "../../components/Popup";
import styled from "styled-components";

const SKILL_LABELS = { physical: '体能', flexibility: '软开', coordination: '协调', technique: '动作', performance: '表现力' };
const RHYTHM_EXPLANATION = "节奏不是要求孩子数得很专业，而是看孩子能不能跟着音乐或老师的口令，知道什么时候开始、什么时候停、什么时候换动作。";
const BEHAVIOR_RULES = {
    "敢发声": ["开口", "发声", "回答", "主动说", "主动表达", "喊", "说出", "表达"],
    "敢数节奏": ["节奏", "数拍", "跟拍", "拍子", "口令", "开始", "停止", "换动作"],
    "敢跳": ["跳", "跟着", "参与", "不退缩", "敢动", "主动练", "舞动"],
    "敢完整展示": ["完整", "连贯", "一段", "组合", "从头到尾", "完成展示", "展示完整"],
    "敢表演": ["表演", "上前", "站到前面", "面对同学", "面对家长", "被看见", "展示"],
};

const getRecordStudentId = (record) => {
    const student = record?.student;
    if (!student) return "";
    if (typeof student === "object") return String(student._id || "");
    return String(student);
};

const formatRecordDate = (date) => {
    if (!date) return "暂无日期";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return String(date).slice(0, 10);
    return parsed.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" });
};

const buildRecordText = (record) => {
    const feedback = record?.growthFeedback || {};
    return [
        feedback.trainingContent,
        feedback.completion,
        feedback.observedChange,
        feedback.nextGoal,
        feedback.parentSupport,
        feedback.parentMessage,
        record?.teacherComment,
    ].filter(Boolean).join(" ");
};

const buildRecordSummary = (record) => {
    const feedback = record?.growthFeedback || {};
    const parts = [
        feedback.trainingContent ? `练习：${feedback.trainingContent}` : "",
        feedback.completion ? `完成：${feedback.completion}` : "",
        feedback.observedChange ? `变化：${feedback.observedChange}` : "",
        record?.teacherComment ? `评语：${record.teacherComment}` : "",
    ].filter(Boolean);

    return parts.length > 0 ? parts.join("；") : "暂无可用摘要";
};

const detectBehaviorLevel = (records, keywords) => {
    const hitCount = (records || []).reduce((count, record) => {
        const text = buildRecordText(record);
        return count + (keywords.some((keyword) => text.includes(keyword)) ? 1 : 0);
    }, 0);

    if (hitCount >= 3) return "稳定表现";
    if (hitCount === 2) return "明显进步";
    if (hitCount === 1) return "开始出现";
    return "未观察到";
};

const buildBehaviorRows = (records) => Object.entries(BEHAVIOR_RULES).map(([metric, keywords]) => ({
    metric,
    level: detectBehaviorLevel(records, keywords),
}));

const buildParentSummary = (studentName, records, behaviorRows) => {
    const visibleRows = behaviorRows.filter((row) => row.level !== "未观察到");
    const focusMetrics = visibleRows.slice(0, 2).map((row) => row.metric);

    if (records.length === 0) {
        return `${studentName} 目前还没有可复用的历史记录，完成第一次提交后会自动生成最近三次课观察。`;
    }

    if (focusMetrics.length > 0) {
        return `最近三次课里，${studentName}在${focusMetrics.join("、")}上开始有变化。下节课继续重点观察表达和完整展示是否更稳定。`;
    }

    return `最近三次课里，${studentName}还在持续观察中。下节课会继续看发声、节奏和完整展示是否更稳定。`;
};

const buildSmallChangeSummary = (studentName, records, behaviorRows) => {
    const visibleRows = behaviorRows.filter((row) => row.level !== "未观察到");
    const focusMetrics = visibleRows.slice(0, 2).map((row) => row.metric);

    if (records.length === 0) {
        return `${studentName}的课堂变化还在继续观察中，本次先以今天的表现为主。`;
    }

    if (focusMetrics.length > 0) {
        return `这几次课能看到${studentName}有一些稳定的小变化，尤其是在${focusMetrics.join("、")}方面，比之前更愿意尝试。这个变化不用写得很重，但对当前阶段是有意义的。`;
    }

    return `这几次课能看到${studentName}还在慢慢适应课堂节奏。先把发声、节奏和完整展示这些小点稳定下来，会更容易建立信心。`;
};

const safeReportText = (value, fallback) => {
    if (typeof value !== "string") return fallback;
    const trimmed = value.trim();
    return trimmed || fallback;
};

const withSentenceEnd = (text) => {
    const value = safeReportText(text, "");
    if (!value) return "";
    return /[。！？!?]$/.test(value) ? value : `${value}。`;
};

const inlineReportText = (value, fallback) => safeReportText(value, fallback).replace(/[。！？!?]+$/, "");

const buildWeChatReportText = ({ studentName, growthFeedback }) => {
    const childName = studentName && studentName !== "该学员" ? studentName : "孩子";
    const training = withSentenceEnd(safeReportText(growthFeedback.trainingContent, "本节课的基础练习内容"));
    const positive = withSentenceEnd(safeReportText(growthFeedback.observedChange || growthFeedback.completion, "课堂上能看到孩子愿意跟着老师尝试，也比一开始更放松了一些"));
    const steadyPoint = withSentenceEnd(safeReportText(growthFeedback.completion, "动作稳定性和节奏熟悉度还可以继续慢慢加强"));
    const nextGoal = inlineReportText(growthFeedback.nextGoal, "今天练过的内容");
    const parentSupport = withSentenceEnd(safeReportText(growthFeedback.parentSupport, "在家可以轻松地和孩子聊一聊今天学了什么，给孩子一点鼓励就很好"));

    return [
        "【课后成长反馈】",
        "",
        `今天这节课，${childName}主要练习了${training}整体看下来，孩子在课堂上是有投入的，尤其是${positive}这一点很值得肯定。`,
        "",
        `接下来还可以继续关注：${steadyPoint}这部分不用着急，我们会在后面的课里继续带着孩子慢慢稳定下来。`,
        "",
        `下次课我们可以先把小目标放在${nextGoal}上，不用一下子追求很多，先把这个点稳定下来，孩子会更有信心。`,
        "",
        `家里这几天可以简单配合一下：${parentSupport}不用练太久，重点是让孩子保持熟悉感和信心。`,
    ].join("\n");
};

const ReportSection = ({ title, children }) => (
    <Box sx={{ p: 1.5, borderLeft: '4px solid #8bb6a3', bgcolor: '#fbfdfb', borderRadius: 1 }}>
        <Typography variant="subtitle2" sx={{ mb: 0.5, color: '#2f5f4d' }}>{title}</Typography>
        <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{children}</Typography>
    </Box>
);

const OutputRow = ({ label, children }) => (
    <Box>
        <Typography variant="caption" sx={{ color: '#6f5b34', fontWeight: 700 }}>
            {label}
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.25, whiteSpace: 'pre-line' }}>
            {children}
        </Typography>
    </Box>
);

const GrowthReportPreview = ({
    studentName,
    selectedStudent,
    growthFeedback,
    recentRecords,
    behaviorRows,
    onCopyReport,
}) => {
    const reportDate = new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" });
    const reportTitle = selectedStudent ? `${studentName}同学本节课成长报告` : "请选择学员后生成成长报告";
    const weChatReportText = buildWeChatReportText({ studentName, growthFeedback });
    const smallChangeSummary = buildSmallChangeSummary(studentName, recentRecords, behaviorRows);

    return (
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, mt: 1, bgcolor: '#fffdf8', borderColor: '#d8bf8a' }}>
            <Stack spacing={2.25}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    <Box>
                        <Typography variant="overline" sx={{ color: '#8a6b35', letterSpacing: 0 }}>
                            课后成长报告已生成
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 700 }}>
                            家长可读版报告
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            {selectedStudent ? `${reportTitle} · ${reportDate}` : '选择学生后会自动带入姓名和最近成长记录'}
                        </Typography>
                    </Box>
                    <Stack direction="row" gap={1} flexWrap="wrap">
                        <Chip label="内部测试 V1.0-B" size="small" sx={{ bgcolor: '#edf7f1', color: '#2f5f4d' }} />
                        <Button variant="outlined" size="small" onClick={onCopyReport} disabled={!selectedStudent}>
                            复制微信文字
                        </Button>
                    </Stack>
                </Box>

                <Divider />

                <Box sx={{ p: 2, bgcolor: 'white', border: '1px solid #eadbbd', borderRadius: 1 }}>
                    <Stack spacing={1.5}>
                        <OutputRow label="学生">
                            {selectedStudent ? studentName : "请选择学员"}
                        </OutputRow>
                        <OutputRow label="本节课练习内容">
                            {safeReportText(growthFeedback.trainingContent, "老师填写后，这里会展示本节课练习内容。")}
                        </OutputRow>
                        <OutputRow label="今天表现好的地方">
                            {safeReportText(growthFeedback.observedChange || growthFeedback.completion, "老师填写后，这里会展示孩子今天值得肯定的表现。")}
                        </OutputRow>
                        <OutputRow label="还需要加强的地方">
                            {safeReportText(growthFeedback.completion, "接下来继续把今天练习的内容做得更稳定。")}
                        </OutputRow>
                        <OutputRow label="下周小目标">
                            {safeReportText(growthFeedback.nextGoal, "老师填写后，这里会展示下一节课目标。")}
                        </OutputRow>
                        <OutputRow label="家长配合建议">
                            {safeReportText(growthFeedback.parentSupport, "老师填写后，这里会展示家长在家可以怎样配合。")}
                        </OutputRow>
                    </Stack>
                </Box>

                <ReportSection title="微信直发文案预览">
                    {weChatReportText}
                </ReportSection>

                <Box sx={{ p: 1.5, bgcolor: '#f7fbff', border: '1px solid #dce9f7', borderRadius: 1 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>这段时间的小变化</Typography>
                    {selectedStudent ? (
                        recentRecords.length > 0 ? (
                            <Stack spacing={1}>
                                <Typography variant="body2">
                                    {smallChangeSummary}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    详细记录仍以上方“最近三次课成长趋势卡片”为准。
                                </Typography>
                            </Stack>
                        ) : (
                            <Typography variant="body2" color="text.secondary">
                                暂无足够历史记录，本次报告先展示当前课堂反馈。
                            </Typography>
                        )
                    ) : (
                        <Typography variant="body2" color="text.secondary">
                            请选择学生后查看最近成长趋势。
                        </Typography>
                    )}
                </Box>

                <Box sx={{ p: 1.5, bgcolor: '#fcfbff', border: '1px solid #e7e0f2', borderRadius: 1 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>表达行为观察</Typography>
                    <Stack direction="row" flexWrap="wrap" gap={1}>
                        {behaviorRows.map((row) => (
                            <Chip key={row.metric} label={`${row.metric} · ${row.level}`} size="small" variant="outlined" />
                        ))}
                    </Stack>
                </Box>

                <ReportSection title="节奏说明（老师需要时可截图保留）">
                    {RHYTHM_EXPLANATION}
                </ReportSection>
            </Stack>
        </Paper>
    );
};

const TrainingRecord = () => {
    const dispatch = useDispatch(); const navigate = useNavigate();
    const { currentUser } = useSelector(s => s.user);
    const { danceClassStudents } = useSelector(s => s.danceClass);
    const { actionsList } = useSelector(s => s.danceAction);
    const { skillCategoriesList } = useSelector(s => s.skillCategory);
    const { progressList, response, error, loading } = useSelector(s => s.studentProgress);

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
    const selectedStudent = (danceClassStudents || []).find((student) => String(student._id) === String(studentId));
    const recentRecords = (progressList || [])
        .filter((record) => String(getRecordStudentId(record)) === String(studentId))
        .slice(0, 3);
    const behaviorRows = buildBehaviorRows(recentRecords);
    const studentName = selectedStudent?.name || "该学员";
    const parentFriendlySummary = buildParentSummary(studentName, recentRecords, behaviorRows);

    useEffect(() => {
        if (classID) {
            dispatch(getDanceClassStudents(classID));
        }
        if (schoolId) {
            dispatch(getAllDanceActions(schoolId));
            dispatch(getAllSkillCategories(schoolId));
        }
    }, [dispatch, classID, schoolId]);

    useEffect(() => {
        if (studentId) {
            dispatch(getProgressByStudent(studentId));
        }
    }, [dispatch, studentId]);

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
            `今天【${studentName}】主要练习了：${growthFeedback.trainingContent || "可补充本节课练习内容"}`,
            `完成情况：${growthFeedback.completion || "可补充孩子的完成情况"}`,
            `老师观察到的变化：${growthFeedback.observedChange || "可补充孩子今天的变化"}`,
            `最近三次课变化：${parentFriendlySummary}`,
            `节奏说明：${RHYTHM_EXPLANATION}`,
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

    const copyGrowthReport = async () => {
        if (!selectedStudent) {
            setMessage("请先选择学员");
            setShowPopup(true);
            return;
        }
        const text = buildWeChatReportText({
            studentName,
            growthFeedback,
        });
        try {
            await navigator.clipboard.writeText(text);
            setMessage("微信文字已复制");
            setShowPopup(true);
        } catch (err) {
            setMessage("复制失败，请手动复制微信文字");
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
        if (response && response._id) {
            setMessage('录入成功，可继续复制文案');
            setShowPopup(true);
            dispatch(resetState());
            if (studentId) {
                dispatch(getProgressByStudent(studentId));
            }
        }
        else if (response && response.message) { setMessage(response.message); setShowPopup(true); dispatch(resetState()); }
        else if (error && error !== '暂无训练记录') { setMessage("网络错误"); setShowPopup(true); }
    }, [response, error, dispatch, navigate, studentId]);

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
                        <Typography variant="caption" color="text.secondary">
                            动作内容填写辅助示例：伦巴基本步、恰恰时间步、原地律动、方形步、手位配合、音乐启动停止
                        </Typography>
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
                        <Paper variant="outlined" sx={{ p: 2, bgcolor: '#f8fbff', borderColor: '#d9e4f2' }}>
                            <Stack spacing={1.5}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                    <Box>
                                        <Typography variant="h6">最近三次课成长趋势卡片</Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {selectedStudent ? `${selectedStudent.name} · 辅助观察` : '请选择学生后查看最近三次课趋势'}
                                        </Typography>
                                    </Box>
                                    <Chip label="辅助观察" size="small" variant="outlined" />
                                </Box>
                                <Divider />
                                {selectedStudent ? (
                                    recentRecords.length > 0 ? (
                                        recentRecords.map((record, index) => (
                                            <Box key={record._id || `${record.date}-${index}`} sx={{ p: 1.5, borderRadius: 1, bgcolor: 'white', border: '1px solid #e6eef7' }}>
                                                <Typography variant="subtitle2">
                                                    第 {index + 1} 次 · {formatRecordDate(record.date)}
                                                </Typography>
                                                <Typography variant="body2" sx={{ mt: 0.5 }}>
                                                    关键摘要：{buildRecordSummary(record)}
                                                </Typography>
                                            </Box>
                                        ))
                                    ) : (
                                        <Typography variant="body2" color="text.secondary">
                                            该学生暂无最近三次课记录，完成第一次提交后会自动生成趋势卡片。
                                        </Typography>
                                    )
                                ) : (
                                    <Typography variant="body2" color="text.secondary">
                                        请选择学生后查看最近三次课成长趋势。
                                    </Typography>
                                )}
                                <Divider />
                                <Box>
                                    <Typography variant="subtitle2" sx={{ mb: 1 }}>表达行为等级（辅助观察）</Typography>
                                    <Stack direction="row" flexWrap="wrap" gap={1}>
                                        {behaviorRows.map((row) => (
                                            <Chip key={row.metric} label={`${row.metric} · ${row.level}`} variant="outlined" size="small" />
                                        ))}
                                    </Stack>
                                </Box>
                                <Box>
                                    <Typography variant="subtitle2">节奏说明</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        {RHYTHM_EXPLANATION}
                                    </Typography>
                                </Box>
                                <Box>
                                    <Typography variant="subtitle2">家长友好总结文案</Typography>
                                    <Typography variant="body2">
                                        {parentFriendlySummary}
                                    </Typography>
                                </Box>
                            </Stack>
                        </Paper>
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
                        <GrowthReportPreview
                            studentName={studentName}
                            selectedStudent={selectedStudent}
                            growthFeedback={growthFeedback}
                            recentRecords={recentRecords}
                            behaviorRows={behaviorRows}
                            onCopyReport={copyGrowthReport}
                        />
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
