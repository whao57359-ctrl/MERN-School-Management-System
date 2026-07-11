import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
    Box,
    Button,
    Chip,
    Container,
    Grid,
    MenuItem,
    Paper,
    Slider,
    Stack,
    TextField,
    Typography,
} from "@mui/material";
import API from "../config/api";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import {
    teacherMobileContextCapsuleSx,
    teacherMobilePrimaryButtonSx,
    teacherMobileSecondaryButtonSx,
    teacherMobileTokens,
    getTeacherFriendlyError,
    TeacherStateNotice,
} from "../pages/teacher/TeacherMobileShell";

const EMPTY_REPORT_FORM = {
    scheduleId: "",
    studentName: "",
    teacherName: "",
    className: "",
    lessonDate: "",
    lessonTime: "",
    focusArea: "",
    actionIssue: "",
    technicalDetail: "",
    professionalObservation: "",
    nextGoal: "",
    parentSummary: "",
    status: "draft",
    ratings: {
        bodyControl: 3,
        rhythm: 3,
        detail: 3,
    },
};

const EMPTY_SCHEDULE_FORM = {
    student: "",
    studentName: "",
    teacher: "",
    teacherName: "",
    danceClass: "",
    className: "",
    school: "",
    lessonDate: "",
    startTime: "",
    endTime: "",
    status: "scheduled",
    note: "",
};

const SCHEDULE_STATUS = {
    scheduled: { label: "待上课", color: "default" },
    report_pending: { label: "待报告", color: "warning" },
    review_pending: { label: "待验收", color: "primary" },
    approved: { label: "已验收", color: "success" },
};

const REPORT_STATUS = {
    draft: { label: "草稿", color: "default" },
    ready: { label: "待验收", color: "primary" },
    review_pending: { label: "待验收", color: "primary" },
    approved: { label: "已验收", color: "success" },
};

const ratingItems = [
    { key: "bodyControl", label: "身体控制" },
    { key: "rhythm", label: "节奏稳定" },
    { key: "detail", label: "细节完成" },
];

const getId = (value) => {
    if (!value) return "";
    if (typeof value === "object") return value._id || value.id || "";
    return value;
};

const getTodayDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const getTeacherName = (teacher) => teacher?.name || teacher?.teacherName || "";
const getStudentName = (student) => student?.name || "";
const getClassName = (danceClass) => danceClass?.danceClassName || danceClass?.className || danceClass?.name || "";
const getSchoolId = (value) => getId(value?.school || value);

const statusChip = (map, status) => map[status] || map.draft || map.scheduled;

const buildProfessionalObservation = (form) => {
    const body = Number(form.ratings.bodyControl) || 3;
    const rhythm = Number(form.ratings.rhythm) || 3;
    const detail = Number(form.ratings.detail) || 3;
    const bodyText = body >= 4
        ? "身体控制已经能保持较稳定的中轴，接下来可以提高动作转换时的连续性。"
        : "身体控制还需要优先建立中轴稳定，尤其是重心移动时避免上身抢拍或左右晃动。";
    const rhythmText = rhythm >= 4
        ? "节奏稳定性较好，可以继续把音乐重拍和动作发力点对齐。"
        : "节奏处理需要继续拆解，建议先用慢速口令稳定脚下节拍，再逐步回到音乐速度。";
    const detailText = detail >= 4
        ? "动作路径和细节完成度较清楚，可以进一步追求线条质量和收尾质感。"
        : "动作路径仍需细化，重点关注脚法方向、膝踝协同和手位收尾，减少只完成外形的问题。";

    return [
        "从本节私教课观察，孩子的问题不只是动作记忆，而是身体控制、重心转移和节奏触发点之间的配合还需要更精细地建立。",
        bodyText,
        rhythmText,
        detailText,
        form.actionIssue ? `本节暴露的主要动作问题是：${form.actionIssue}` : "",
        form.technicalDetail ? `技术处理上建议继续关注：${form.technicalDetail}` : "",
    ].filter(Boolean).join("\n");
};

const buildPreviewText = (form) => {
    const professionalObservation = form.professionalObservation || buildProfessionalObservation(form);

    return [
        `【${form.studentName || "学员"}私教课成长报告】`,
        "",
        `上课时间：${form.lessonDate || "待填写"}${form.lessonTime ? ` ${form.lessonTime}` : ""}`,
        form.className ? `关联班级：${form.className}` : "",
        form.teacherName ? `老师：${form.teacherName}` : "",
        "",
        "1. 本节训练重点",
        form.focusArea || "本节课围绕个体动作质量进行针对性训练。",
        "",
        "2. 专业观察",
        professionalObservation,
        "",
        "3. 个体动作问题",
        form.actionIssue || "动作问题待补充。",
        "",
        "4. 技术细节",
        form.technicalDetail || "技术细节待补充。",
        "",
        "5. 下一次目标",
        form.nextGoal || "下次课继续把动作路径、重心转换和节奏稳定性落到可重复完成。",
        "",
        "6. 给家长的话",
        form.parentSummary || "私教课的重点不是追求更多动作，而是把孩子当前最关键的技术问题拆开练清楚，让后续大课吸收更快。",
    ].filter(Boolean).join("\n");
};

const copyTextToClipboard = async (text) => {
    if (navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (err) {
            // Mobile HTTP fallback below.
        }
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-1000px";
    textarea.style.left = "-1000px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    try {
        return document.execCommand("copy");
    } finally {
        document.body.removeChild(textarea);
    }
};

const PrivateLessonReportManager = ({ mode = "teacher" }) => {
    const isAdmin = mode === "admin";
    const location = useLocation();
    const { currentUser } = useSelector((state) => state.user);
    const userId = getId(currentUser);
    const authConfig = useMemo(
        () => (currentUser?.token ? { headers: { Authorization: `Bearer ${currentUser.token}` } } : {}),
        [currentUser?.token]
    );
    const defaultTeacherName = currentUser?.name || currentUser?.teacherName || "";
    const [activePanel, setActivePanel] = useState(isAdmin ? "schedule" : "teacher");
    const [scheduleForm, setScheduleForm] = useState({ ...EMPTY_SCHEDULE_FORM, lessonDate: getTodayDateString() });
    const [reportForm, setReportForm] = useState({
        ...EMPTY_REPORT_FORM,
        lessonDate: getTodayDateString(),
        teacherName: defaultTeacherName,
    });
    const [editingScheduleId, setEditingScheduleId] = useState("");
    const [editingReportId, setEditingReportId] = useState("");
    const [schedules, setSchedules] = useState([]);
    const [reports, setReports] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [students, setStudents] = useState([]);
    const [danceClasses, setDanceClasses] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const previewText = useMemo(() => buildPreviewText(reportForm), [reportForm]);
    const professionalObservation = useMemo(() => buildProfessionalObservation(reportForm), [reportForm]);
    const reviewReports = reports.filter((report) => ["review_pending", "ready", "approved"].includes(report.status));

    const loadSchedules = async () => {
        if (!userId) return;
        const result = isAdmin
            ? await axios.get(`${API}/Admin/PrivateLessonSchedules`, { params: { adminID: userId } })
            : await axios.get(`${API}/Teacher/PrivateLessonSchedules/${userId}`, { ...authConfig, params: { teacherId: userId } });
        const payload = result.data || {};
        setSchedules(Array.isArray(payload.data) ? payload.data : []);
    };

    const loadReports = async () => {
        if (!userId) return;
        const result = isAdmin
            ? await axios.get(`${API}/Admin/PrivateLessonReports`, { params: { adminID: userId } })
            : await axios.get(`${API}/Teacher/PrivateLessonReports/${userId}`, { ...authConfig, params: { teacherId: userId } });
        const payload = result.data || {};
        setReports(Array.isArray(payload.data) ? payload.data : []);
    };

    const loadOptions = async () => {
        if (!userId) return;
        if (!isAdmin) {
            const classResult = await axios.get(`${API}/Teacher/DanceClasses/${userId}`, authConfig);
            const teacherClasses = Array.isArray(classResult.data) ? classResult.data : [];
            const classStudents = await Promise.all(teacherClasses.map(async (danceClass) => {
                const classId = getId(danceClass);
                const result = await axios.get(`${API}/DanceClass/Students/${classId}`, authConfig);
                return (Array.isArray(result.data) ? result.data : []).map((student) => ({ ...student, danceClass }));
            }));
            setDanceClasses(teacherClasses);
            setStudents(classStudents.flat());
            return;
        }
        const [teacherResult, studentResult, classResult] = await Promise.all([
            axios.get(`${API}/TeacherList`),
            axios.get(`${API}/DanceStudents`, { params: { adminID: userId } }),
            axios.get(`${API}/DanceClassListAll`),
        ]);
        setTeachers(Array.isArray(teacherResult.data) ? teacherResult.data : []);
        setStudents(Array.isArray(studentResult.data) ? studentResult.data : []);
        setDanceClasses(Array.isArray(classResult.data) ? classResult.data : []);
    };

    const loadAll = async () => {
        setLoading(true);
        setError("");
        try {
            await Promise.all([loadSchedules(), loadReports(), loadOptions()]);
        } catch (err) {
            setError("私教课排课或报告暂时加载失败，请检查网络后重试。");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setReportForm((current) => ({
            ...current,
            teacherName: current.teacherName || defaultTeacherName,
        }));
    }, [defaultTeacherName]);

    useEffect(() => {
        loadAll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAdmin, userId]);

    useEffect(() => {
        const scheduleId = new URLSearchParams(location.search).get("scheduleId");
        if (!scheduleId || !schedules.length) return;
        const schedule = schedules.find((item) => getId(item) === scheduleId);
        if (schedule) scheduleToReportForm(schedule);
        // Deep-link from the teacher home should open the matching private lesson report.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.search, schedules]);

    const updateScheduleField = (event) => {
        const { name, value } = event.target;
        setScheduleForm((current) => ({ ...current, [name]: value }));
        setNotice("");
        setError("");
    };

    const chooseScheduleStudent = (event) => {
        const studentId = event.target.value;
        const student = students.find((item) => getId(item) === studentId);
        const studentClassId = getId(student?.danceClass);
        const studentClass = danceClasses.find((item) => getId(item) === studentClassId);
        setScheduleForm((current) => ({
            ...current,
            student: studentId,
            studentName: getStudentName(student) || current.studentName,
            danceClass: studentClassId || current.danceClass,
            className: getClassName(studentClass) || getClassName(student?.danceClass) || current.className,
            school: getSchoolId(student) || current.school,
        }));
    };

    const chooseScheduleTeacher = (event) => {
        const teacherId = event.target.value;
        const teacher = teachers.find((item) => getId(item) === teacherId);
        setScheduleForm((current) => ({
            ...current,
            teacher: teacherId,
            teacherName: getTeacherName(teacher),
            school: getSchoolId(teacher) || current.school,
        }));
    };

    const chooseScheduleClass = (event) => {
        const classId = event.target.value;
        const danceClass = danceClasses.find((item) => getId(item) === classId);
        setScheduleForm((current) => ({
            ...current,
            danceClass: classId,
            className: classId ? getClassName(danceClass) : "",
            school: classId ? (getSchoolId(danceClass) || current.school) : current.school,
        }));
    };

    const updateReportField = (event) => {
        const { name, value } = event.target;
        setReportForm((current) => ({ ...current, [name]: value }));
        setNotice("");
        setError("");
    };

    const updateRating = (key, value) => {
        setReportForm((current) => ({
            ...current,
            ratings: {
                ...current.ratings,
                [key]: value,
            },
        }));
    };

    const resetScheduleForm = () => {
        setEditingScheduleId("");
        setScheduleForm({ ...EMPTY_SCHEDULE_FORM, lessonDate: getTodayDateString() });
    };

    const resetReportForm = () => {
        setEditingReportId("");
        setReportForm({
            ...EMPTY_REPORT_FORM,
            lessonDate: getTodayDateString(),
            teacherName: defaultTeacherName,
        });
    };

    const scheduleToReportForm = (schedule) => {
        setEditingReportId("");
        setReportForm({
            ...EMPTY_REPORT_FORM,
            scheduleId: getId(schedule),
            studentName: schedule.studentName || schedule.student?.name || "",
            teacherName: schedule.teacherName || schedule.teacher?.name || defaultTeacherName,
            className: schedule.className || schedule.danceClass?.danceClassName || "",
            lessonDate: schedule.lessonDate || getTodayDateString(),
            lessonTime: [schedule.startTime, schedule.endTime].filter(Boolean).join("-"),
            status: "draft",
            ratings: { bodyControl: 3, rhythm: 3, detail: 3 },
        });
        setActivePanel(isAdmin ? "review" : "teacher");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const editSchedule = (schedule) => {
        setEditingScheduleId(getId(schedule));
        setScheduleForm({
            ...EMPTY_SCHEDULE_FORM,
            student: getId(schedule.student),
            studentName: schedule.studentName || schedule.student?.name || "",
            teacher: getId(schedule.teacher),
            teacherName: schedule.teacherName || schedule.teacher?.name || "",
            danceClass: getId(schedule.danceClass),
            className: schedule.className || schedule.danceClass?.danceClassName || "",
            school: getSchoolId(schedule.school),
            lessonDate: schedule.lessonDate || getTodayDateString(),
            startTime: schedule.startTime || "",
            endTime: schedule.endTime || "",
            status: schedule.status || "scheduled",
            note: schedule.note || "",
        });
        setActivePanel("schedule");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const editReport = (report) => {
        setEditingReportId(getId(report));
        setReportForm({
            ...EMPTY_REPORT_FORM,
            scheduleId: getId(report.schedule),
            studentName: report.studentName || "",
            teacherName: report.teacherName || report.teacher?.name || defaultTeacherName,
            className: report.className || "",
            lessonDate: report.lessonDate || getTodayDateString(),
            lessonTime: report.lessonTime || "",
            focusArea: report.focusArea || "",
            actionIssue: report.actionIssue || "",
            technicalDetail: report.technicalDetail || "",
            professionalObservation: report.professionalObservation || "",
            nextGoal: report.nextGoal || "",
            parentSummary: report.parentSummary || "",
            status: report.status || "draft",
            ratings: {
                bodyControl: report.ratings?.bodyControl || 3,
                rhythm: report.ratings?.rhythm || 3,
                detail: report.ratings?.detail || 3,
            },
        });
        setActivePanel(isAdmin ? "review" : "teacher");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const saveSchedule = async (event) => {
        event.preventDefault();
        if (!userId) {
            setError("当前账号信息缺失，请重新登录。");
            return;
        }
        if (!scheduleForm.studentName.trim() || !scheduleForm.teacher || !scheduleForm.lessonDate || !scheduleForm.startTime || !scheduleForm.endTime) {
            setError("请填写学生、老师、日期和时间。");
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");
        try {
            const payload = { ...scheduleForm, teacherId: isAdmin ? scheduleForm.teacher : userId };
            const scheduleBase = isAdmin ? `${API}/Admin/PrivateLessonSchedule` : `${API}/Teacher/PrivateLessonSchedule`;
            if (editingScheduleId) {
                await axios.put(`${scheduleBase}/${editingScheduleId}`, payload, isAdmin ? undefined : authConfig);
            } else {
                await axios.post(scheduleBase, payload, isAdmin ? undefined : authConfig);
            }
            setNotice(editingScheduleId ? "私教课排课已更新。" : "私教课排课已创建。");
            resetScheduleForm();
            await loadAll();
        } catch (err) {
            setError(getTeacherFriendlyError(err, "排课保存失败，请检查填写内容。"));
        } finally {
            setSaving(false);
        }
    };

    const saveReport = async (event) => {
        event.preventDefault();
        if (!userId) {
            setError("当前账号信息缺失，请重新登录。");
            return;
        }
        if (!reportForm.studentName.trim() || !reportForm.lessonDate) {
            setError("请先从排课进入报告，或填写学生姓名和上课日期。");
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");
        try {
            const payload = {
                ...reportForm,
                teacherId: isAdmin ? undefined : userId,
                adminID: isAdmin ? userId : undefined,
                professionalObservation,
                generatedText: previewText,
                status: isAdmin ? reportForm.status : "review_pending",
            };
            if (editingReportId) {
                if (isAdmin) {
                    await axios.put(`${API}/Admin/PrivateLessonReport/${editingReportId}`, payload);
                } else {
                    await axios.put(`${API}/Teacher/PrivateLessonReport/${editingReportId}`, payload, authConfig);
                }
            } else if (isAdmin) {
                await axios.post(`${API}/Admin/PrivateLessonReport`, payload);
            } else {
                await axios.post(`${API}/Teacher/PrivateLessonReport`, payload, authConfig);
            }
            setNotice(isAdmin ? "私教课成长报告已保存。" : "私教课成长报告已提交验收。");
            resetReportForm();
            await loadAll();
        } catch (err) {
            setError(getTeacherFriendlyError(err, "报告保存失败，请检查填写内容或网络。"));
        } finally {
            setSaving(false);
        }
    };

    const updateReportStatus = async (report, status) => {
        setSaving(true);
        setError("");
        setNotice("");
        try {
            await axios.put(`${API}/Admin/PrivateLessonReport/${getId(report)}`, {
                ...report,
                scheduleId: getId(report.schedule),
                adminID: userId,
                status,
            });
            setNotice(status === "approved" ? "报告已通过验收。" : "报告已退回草稿。");
            await loadAll();
        } catch (err) {
            setError("验收状态更新失败，请稍后重试。");
        } finally {
            setSaving(false);
        }
    };

    const deleteSchedule = async (scheduleId) => {
        if (!scheduleId) return;
        if (!window.confirm("确定删除这条私教排课吗？")) return;
        setSaving(true);
        setError("");
        setNotice("");
        try {
            const scheduleBase = isAdmin ? `${API}/Admin/PrivateLessonSchedule` : `${API}/Teacher/PrivateLessonSchedule`;
            await axios.delete(`${scheduleBase}/${scheduleId}`, isAdmin ? { params: { adminID: userId } } : authConfig);
            setNotice("私教课排课已删除。");
            await loadAll();
        } catch (err) {
            setError("删除排课失败，请检查网络后重试。");
        } finally {
            setSaving(false);
        }
    };

    const deleteReport = async (reportId) => {
        if (!reportId) return;
        if (!window.confirm("确定删除这份成长报告吗？")) return;
        setSaving(true);
        setError("");
        setNotice("");
        try {
            if (isAdmin) {
                await axios.delete(`${API}/Admin/PrivateLessonReport/${reportId}`, { params: { adminID: userId } });
            } else {
                await axios.delete(`${API}/Teacher/PrivateLessonReport/${reportId}`, { ...authConfig, params: { teacherId: userId } });
            }
            setNotice("私教课成长报告已删除。");
            await loadAll();
        } catch (err) {
            setError("删除报告失败，请检查网络后重试。");
        } finally {
            setSaving(false);
        }
    };

    const copyPreview = async () => {
        const copied = await copyTextToClipboard(previewText);
        setNotice(copied ? "专业报告已复制。" : "复制失败，请长按预览内容手动复制。");
    };

    const renderScheduleCard = (schedule) => {
        const status = statusChip(SCHEDULE_STATUS, schedule.status);
        return (
            <Paper key={getId(schedule)} sx={{ p: 1.5, bgcolor: '#fff7ed', borderRadius: `${teacherMobileTokens.radius.card}px`, boxShadow: 'none', border: '1px solid #f1d7b7' }}>
                <Stack spacing={1}>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} justifyContent="space-between">
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                                {schedule.lessonDate} {schedule.startTime}-{schedule.endTime} · {schedule.studentName}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                {schedule.teacherName || schedule.teacher?.name || "老师待确认"}{schedule.className ? ` · ${schedule.className}` : " · 未关联班级"}
                            </Typography>
                        </Box>
                        <Chip size="small" label={status.label} color={status.color} />
                    </Stack>
                    {schedule.note ? <Typography variant="body2" color="text.secondary">{schedule.note}</Typography> : null}
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                        <Button type="button" variant="contained" size="small" onClick={() => scheduleToReportForm(schedule)}>
                            填写报告
                        </Button>
                        <Button type="button" variant="outlined" size="small" onClick={() => editSchedule(schedule)}>编辑排课</Button>
                        <Button type="button" variant="text" color="error" size="small" onClick={() => deleteSchedule(getId(schedule))}>删除排课</Button>
                    </Stack>
                </Stack>
            </Paper>
        );
    };

    const renderReportCard = (report) => {
        const status = statusChip(REPORT_STATUS, report.status);
        return (
            <Paper key={getId(report)} sx={{ p: 1.5, bgcolor: '#f8f1ff', borderRadius: `${teacherMobileTokens.radius.card}px`, boxShadow: 'none', border: '1px solid #dcc8ef' }}>
                <Stack spacing={1}>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} justifyContent="space-between">
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                                {report.studentName} · {report.lessonDate}{report.lessonTime ? ` ${report.lessonTime}` : ""}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                {report.teacherName || report.teacher?.name || "老师待填写"}{report.className ? ` · ${report.className}` : ""}
                            </Typography>
                        </Box>
                        <Chip size="small" label={status.label} color={status.color} />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                        专业观察：{report.professionalObservation || report.technicalDetail || "待补充"}
                    </Typography>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                        <Button type="button" variant="outlined" size="small" onClick={() => editReport(report)}>查看/编辑</Button>
                        {isAdmin ? (
                            <>
                                <Button type="button" variant="contained" size="small" disabled={saving || report.status === "approved"} onClick={() => updateReportStatus(report, "approved")}>通过验收</Button>
                                <Button type="button" variant="outlined" size="small" disabled={saving} onClick={() => updateReportStatus(report, "draft")}>退回草稿</Button>
                            </>
                        ) : null}
                        <Button type="button" variant="text" color="error" size="small" onClick={() => deleteReport(getId(report))}>删除</Button>
                    </Stack>
                </Stack>
            </Paper>
        );
    };

    return (
        <Container maxWidth="lg" sx={{ mt: { xs: 1.5, sm: 4 }, mb: 4, px: { xs: 1.5, sm: 3 }, pb: { xs: 9, sm: 2 } }}>
            <Stack spacing={{ xs: 1.5, sm: 2 }}>
                <Box>
                    <Box component="span" sx={teacherMobileContextCapsuleSx}>{isAdmin ? "私教报告验收" : "私教反馈"}</Box>
                    <Typography variant="h4" sx={{ mt: 1.25, fontSize: { xs: "1.45rem", sm: "2.125rem" }, lineHeight: 1.2, fontWeight: 900 }}>
                        私教课排课与成长报告
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 0.75, color: teacherMobileTokens.colors.muted, lineHeight: 1.6 }}>
                        私教课先排课，再由老师提交专业成长报告，最后由管理员验收。
                    </Typography>
                </Box>

                {notice ? <TeacherStateNotice severity="success" title="操作已完成">{notice}</TeacherStateNotice> : null}
                {error ? <TeacherStateNotice severity="warning" title="私教课数据暂时不可用">{error}</TeacherStateNotice> : null}
                {loading ? <TeacherStateNotice severity="info" title="正在加载私教课数据">请稍候，正在同步排课和成长报告。</TeacherStateNotice> : null}

                {isAdmin ? (
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                        <Button variant={activePanel === "schedule" ? "contained" : "outlined"} sx={activePanel === "schedule" ? teacherMobilePrimaryButtonSx : teacherMobileSecondaryButtonSx} onClick={() => setActivePanel("schedule")}>
                            排课
                        </Button>
                        <Button variant={activePanel === "review" ? "contained" : "outlined"} sx={activePanel === "review" ? teacherMobilePrimaryButtonSx : teacherMobileSecondaryButtonSx} onClick={() => setActivePanel("review")}>
                            验收
                        </Button>
                    </Stack>
                ) : null}

                {isAdmin && activePanel === "schedule" ? (
                    <Grid container spacing={2} sx={{ width: '100%', m: 0, '& > .MuiGrid-item': { px: 0 } }}>
                        <Grid item xs={12} md={5}>
                            <Paper component="form" onSubmit={saveSchedule} sx={{ p: { xs: 1.5, sm: 2 }, borderLeft: `4px solid ${teacherMobileTokens.colors.primary}` }}>
                                <Stack spacing={1.5}>
                                    <Typography variant="h6" sx={{ fontWeight: 800 }}>{editingScheduleId ? "编辑私教排课" : "新增私教排课"}</Typography>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                        <TextField name="student" label="选择学生" select value={scheduleForm.student} onChange={chooseScheduleStudent} fullWidth size="small">
                                            <MenuItem value="">手动填写</MenuItem>
                                            {students.map((student) => <MenuItem key={getId(student)} value={getId(student)}>{getStudentName(student)}</MenuItem>)}
                                        </TextField>
                                        <TextField name="studentName" label="学生姓名" value={scheduleForm.studentName} onChange={updateScheduleField} required fullWidth size="small" />
                                    </Stack>
                                    <TextField name="teacher" label="私教老师" select value={scheduleForm.teacher} onChange={chooseScheduleTeacher} required fullWidth size="small">
                                        <MenuItem value="">请选择</MenuItem>
                                        {teachers.map((teacher) => <MenuItem key={getId(teacher)} value={getId(teacher)}>{getTeacherName(teacher)}</MenuItem>)}
                                    </TextField>
                                    <TextField name="danceClass" label="关联班级（可清空）" select value={scheduleForm.danceClass} onChange={chooseScheduleClass} fullWidth size="small">
                                        <MenuItem value="">不关联班级</MenuItem>
                                        {danceClasses.map((danceClass) => <MenuItem key={getId(danceClass)} value={getId(danceClass)}>{getClassName(danceClass)}</MenuItem>)}
                                    </TextField>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                        <TextField name="lessonDate" label="上课日期" type="date" value={scheduleForm.lessonDate} onChange={updateScheduleField} required fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                        <TextField name="status" label="排课状态" select value={scheduleForm.status} onChange={updateScheduleField} fullWidth size="small">
                                            {Object.entries(SCHEDULE_STATUS).map(([key, item]) => <MenuItem key={key} value={key}>{item.label}</MenuItem>)}
                                        </TextField>
                                    </Stack>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                        <TextField name="startTime" label="开始时间" type="time" value={scheduleForm.startTime} onChange={updateScheduleField} required fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                        <TextField name="endTime" label="结束时间" type="time" value={scheduleForm.endTime} onChange={updateScheduleField} required fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                    </Stack>
                                    <TextField name="note" label="排课备注" value={scheduleForm.note} onChange={updateScheduleField} fullWidth multiline minRows={2} size="small" />
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                        <Button type="submit" variant="contained" disabled={saving} sx={{ minHeight: 44 }}>{editingScheduleId ? "更新排课" : "保存排课"}</Button>
                                        <Button type="button" variant="outlined" onClick={resetScheduleForm} sx={{ minHeight: 44 }}>清空</Button>
                                    </Stack>
                                </Stack>
                            </Paper>
                        </Grid>
                        <Grid item xs={12} md={7}>
                            <Paper sx={{ p: { xs: 1.5, sm: 2 } }}>
                                <Stack spacing={1.25}>
                                    <Typography variant="h6" sx={{ fontWeight: 800 }}>私教排课日历</Typography>
                                    {schedules.length === 0 ? <Typography color="text.secondary">暂无私教排课。</Typography> : schedules.map(renderScheduleCard)}
                                </Stack>
                            </Paper>
                        </Grid>
                    </Grid>
                ) : null}

                {!isAdmin ? (
                    <Paper component="form" onSubmit={saveSchedule} sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: '#fffaf2', borderRadius: `${teacherMobileTokens.radius.card}px`, boxShadow: 'none', border: '1px solid #efd1a5' }}>
                        <Stack spacing={1.25}>
                            <Typography variant="h6" sx={{ fontWeight: 800 }}>新增私教排课</Typography>
                            <TextField name="student" label="选择学员" select value={scheduleForm.student} onChange={chooseScheduleStudent} required fullWidth size="small">
                                <MenuItem value="">请选择负责班级中的学员</MenuItem>
                                {students.map((student) => <MenuItem key={getId(student)} value={getId(student)}>{getStudentName(student)}{getClassName(student.danceClass) ? ` · ${getClassName(student.danceClass)}` : ''}</MenuItem>)}
                            </TextField>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                                <TextField name="lessonDate" label="上课日期" type="date" value={scheduleForm.lessonDate} onChange={updateScheduleField} required fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                <TextField name="startTime" label="开始时间" type="time" value={scheduleForm.startTime} onChange={updateScheduleField} required fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                <TextField name="endTime" label="结束时间" type="time" value={scheduleForm.endTime} onChange={updateScheduleField} required fullWidth size="small" InputLabelProps={{ shrink: true }} />
                            </Stack>
                            <TextField name="note" label="排课备注" value={scheduleForm.note} onChange={updateScheduleField} fullWidth size="small" />
                            <Stack direction="row" spacing={1}>
                                <Button type="submit" variant="contained" disabled={saving} sx={teacherMobilePrimaryButtonSx}>{editingScheduleId ? '更新排课' : '保存排课'}</Button>
                                <Button type="button" variant="outlined" onClick={resetScheduleForm} sx={teacherMobileSecondaryButtonSx}>清空</Button>
                            </Stack>
                        </Stack>
                    </Paper>
                ) : null}

                {(!isAdmin || activePanel === "review") ? (
                    <Grid container spacing={2} sx={{ width: '100%', m: 0, '& > .MuiGrid-item': { px: 0 } }}>
                        {!isAdmin ? (
                            <Grid item xs={12}>
                                <Paper sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: '#fff7ed', borderRadius: `${teacherMobileTokens.radius.card}px`, boxShadow: 'none', border: '1px solid #f1d7b7' }}>
                                    <Stack spacing={1.25}>
                                        <Typography variant="h6" sx={{ fontWeight: 900 }}>已排私教课</Typography>
                                        {schedules.length === 0 ? <Typography color="text.secondary">还没有私教排课。</Typography> : schedules.map(renderScheduleCard)}
                                    </Stack>
                                </Paper>
                            </Grid>
                        ) : null}

                        <Grid item xs={12} md={isAdmin ? 6 : 7}>
                            <Paper component="form" onSubmit={saveReport} sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: '#f8f1ff', borderRadius: `${teacherMobileTokens.radius.card}px`, boxShadow: 'none', border: '1px solid #dcc8ef' }}>
                                <Stack spacing={1.5}>
                                    <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                                        <Typography variant="h6" sx={{ fontWeight: 800 }}>{editingReportId ? "编辑报告" : "成长报告"}</Typography>
                                        <Chip size="small" label={statusChip(REPORT_STATUS, reportForm.status).label} color={statusChip(REPORT_STATUS, reportForm.status).color} />
                                    </Stack>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                        <TextField name="studentName" label="学生姓名" value={reportForm.studentName} onChange={updateReportField} required fullWidth size="small" />
                                        <TextField name="teacherName" label="老师" value={reportForm.teacherName} onChange={updateReportField} fullWidth size="small" disabled={!isAdmin} />
                                    </Stack>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                        <TextField name="lessonDate" label="上课日期" type="date" value={reportForm.lessonDate} onChange={updateReportField} required fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                        <TextField name="lessonTime" label="上课时间" value={reportForm.lessonTime} onChange={updateReportField} fullWidth size="small" placeholder="例如 19:00-20:00" />
                                    </Stack>
                                    <TextField name="className" label="关联班级（可清空）" value={reportForm.className} onChange={updateReportField} fullWidth size="small" />
                                    {isAdmin ? (
                                        <TextField name="status" label="验收状态" select value={reportForm.status} onChange={updateReportField} fullWidth size="small">
                                            <MenuItem value="draft">草稿</MenuItem>
                                            <MenuItem value="review_pending">待验收</MenuItem>
                                            <MenuItem value="approved">已验收</MenuItem>
                                        </TextField>
                                    ) : null}
                                    <TextField name="focusArea" label="本节训练重点" value={reportForm.focusArea} onChange={updateReportField} fullWidth multiline minRows={2} size="small" />
                                    <TextField name="actionIssue" label="个体动作问题" value={reportForm.actionIssue} onChange={updateReportField} fullWidth multiline minRows={2} size="small" />
                                    <TextField name="technicalDetail" label="技术细节" value={reportForm.technicalDetail} onChange={updateReportField} fullWidth multiline minRows={2} size="small" />
                                    <TextField name="nextGoal" label="下一次目标" value={reportForm.nextGoal} onChange={updateReportField} fullWidth multiline minRows={2} size="small" />
                                    <TextField name="parentSummary" label="给家长的话" value={reportForm.parentSummary} onChange={updateReportField} fullWidth multiline minRows={2} size="small" />
                                    <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "#fbfbfd" }}>
                                        <Stack spacing={1.5}>
                                            {ratingItems.map((item) => (
                                                <Box key={item.key}>
                                                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{item.label}：{reportForm.ratings[item.key]} / 5</Typography>
                                                    <Slider value={reportForm.ratings[item.key]} min={1} max={5} step={1} marks onChange={(event, value) => updateRating(item.key, value)} />
                                                </Box>
                                            ))}
                                        </Stack>
                                    </Paper>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                        <Button type="submit" variant="contained" disabled={saving} sx={teacherMobilePrimaryButtonSx}>{saving ? "保存中..." : (isAdmin ? "保存报告" : "提交验收")}</Button>
                                        <Button type="button" variant="outlined" onClick={resetReportForm} sx={teacherMobileSecondaryButtonSx}>清空</Button>
                                    </Stack>
                                </Stack>
                            </Paper>
                        </Grid>

                        <Grid item xs={12} md={isAdmin ? 6 : 5}>
                            <Paper sx={{ p: { xs: 1.5, sm: 2 }, height: "100%", bgcolor: '#f4f7ff', borderRadius: `${teacherMobileTokens.radius.card}px`, boxShadow: 'none', border: '1px solid #c8d9f2' }}>
                                <Stack spacing={1.5}>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }}>
                                        <Typography variant="h6" sx={{ fontWeight: 900 }}>专业报告预览</Typography>
                                        <Button type="button" variant="outlined" onClick={copyPreview} sx={teacherMobileSecondaryButtonSx}>复制专业报告</Button>
                                    </Stack>
                                    <Box sx={{ p: 1.5, bgcolor: teacherMobileTokens.colors.surface, border: 'none', borderRadius: `${teacherMobileTokens.radius.control}px`, whiteSpace: "pre-wrap" }}>
                                        <Typography variant="body2" sx={{ lineHeight: 1.8 }}>{previewText}</Typography>
                                    </Box>
                                </Stack>
                            </Paper>
                        </Grid>

                        {isAdmin ? <Grid item xs={12}>
                            <Paper sx={{ p: { xs: 1.5, sm: 2 } }}>
                                <Stack spacing={1.25}>
                                    <Typography variant="h6" sx={{ fontWeight: 800 }}>{isAdmin ? "验收列表" : "已提交报告"}</Typography>
                                    {(isAdmin ? reviewReports : reports).length === 0
                                        ? <Typography color="text.secondary">暂无私教课成长报告。</Typography>
                                        : (isAdmin ? reviewReports : reports).map(renderReportCard)}
                                </Stack>
                            </Paper>
                        </Grid> : null}
                    </Grid>
                ) : null}
            </Stack>
        </Container>
    );
};

export default PrivateLessonReportManager;
