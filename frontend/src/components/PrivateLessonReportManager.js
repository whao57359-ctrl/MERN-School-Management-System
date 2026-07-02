import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
    Alert,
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

const EMPTY_FORM = {
    studentName: "",
    teacherName: "",
    className: "",
    lessonDate: "",
    lessonTime: "",
    focusArea: "",
    actionIssue: "",
    technicalDetail: "",
    nextGoal: "",
    parentSummary: "",
    status: "draft",
    ratings: {
        bodyControl: 3,
        rhythm: 3,
        detail: 3,
    },
};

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

const buildPreviewText = (form) => [
    `【${form.studentName || "学员"}私教课成长报告】`,
    "",
    `上课时间：${form.lessonDate || "待填写"}${form.lessonTime ? ` ${form.lessonTime}` : ""}`,
    form.className ? `关联班级：${form.className}` : "",
    form.teacherName ? `老师：${form.teacherName}` : "",
    "",
    "1. 本节重点",
    form.focusArea || "围绕本节私教课重点进行针对性练习。",
    "",
    "2. 个体动作问题",
    form.actionIssue || "动作问题待补充。",
    "",
    "3. 技术细节",
    form.technicalDetail || "技术细节待补充。",
    "",
    "4. 下次目标",
    form.nextGoal || "下次目标待补充。",
    "",
    "5. 给家长的话",
    form.parentSummary || "建议家长关注孩子本周练习状态，鼓励稳定复习。",
].filter(Boolean).join("\n");

const ratingItems = [
    { key: "bodyControl", label: "身体控制" },
    { key: "rhythm", label: "节奏稳定" },
    { key: "detail", label: "细节完成" },
];

const PrivateLessonReportManager = ({ mode = "teacher" }) => {
    const isAdmin = mode === "admin";
    const { currentUser } = useSelector((state) => state.user);
    const userId = getId(currentUser);
    const defaultTeacherName = currentUser?.name || currentUser?.teacherName || "";
    const [form, setForm] = useState({
        ...EMPTY_FORM,
        lessonDate: getTodayDateString(),
        teacherName: defaultTeacherName,
    });
    const [reports, setReports] = useState([]);
    const [editingId, setEditingId] = useState("");
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const previewText = useMemo(() => buildPreviewText(form), [form]);

    const loadReports = async () => {
        if (!userId) return;
        setLoading(true);
        setError("");
        try {
            const result = isAdmin
                ? await axios.get(`${API}/Admin/PrivateLessonReports`, { params: { adminID: userId } })
                : await axios.get(`${API}/Teacher/PrivateLessonReports/${userId}`, { params: { teacherId: userId } });
            const payload = result.data || {};
            setReports(Array.isArray(payload.data) ? payload.data : []);
        } catch (err) {
            setReports([]);
            setError("私教课成长报告暂时加载失败，请检查网络后重试。");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setForm((current) => ({
            ...current,
            teacherName: current.teacherName || defaultTeacherName,
        }));
    }, [defaultTeacherName]);

    useEffect(() => {
        loadReports();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAdmin, userId]);

    const updateField = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setNotice("");
        setError("");
    };

    const updateRating = (key, value) => {
        setForm((current) => ({
            ...current,
            ratings: {
                ...current.ratings,
                [key]: value,
            },
        }));
    };

    const resetForm = () => {
        setEditingId("");
        setForm({
            ...EMPTY_FORM,
            lessonDate: getTodayDateString(),
            teacherName: defaultTeacherName,
        });
        setNotice("");
        setError("");
    };

    const buildPayload = () => ({
        ...form,
        teacherId: isAdmin ? undefined : userId,
        adminID: isAdmin ? userId : undefined,
        teacherName: form.teacherName || defaultTeacherName,
    });

    const saveReport = async (event) => {
        event.preventDefault();
        if (!userId) {
            setError("当前账号信息缺失，请重新登录。");
            return;
        }
        if (!form.studentName.trim() || !form.lessonDate) {
            setError("请填写学生姓名和上课日期。");
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");
        try {
            if (editingId) {
                if (isAdmin) {
                    await axios.put(`${API}/Admin/PrivateLessonReport/${editingId}`, buildPayload());
                } else {
                    await axios.put(`${API}/Teacher/PrivateLessonReport/${editingId}`, buildPayload());
                }
            } else if (isAdmin) {
                await axios.post(`${API}/Admin/PrivateLessonReport`, buildPayload());
            } else {
                await axios.post(`${API}/Teacher/PrivateLessonReport`, buildPayload());
            }
            const successNotice = editingId ? "私教课成长报告已更新。" : "私教课成长报告已保存。";
            resetForm();
            setNotice(successNotice);
            await loadReports();
        } catch (err) {
            setError(err?.response?.data?.message || "保存失败，请检查填写内容或网络。");
        } finally {
            setSaving(false);
        }
    };

    const editReport = (report) => {
        setEditingId(report._id);
        setForm({
            ...EMPTY_FORM,
            studentName: report.studentName || "",
            teacherName: report.teacherName || report.teacher?.name || defaultTeacherName,
            className: report.className || "",
            lessonDate: report.lessonDate || getTodayDateString(),
            lessonTime: report.lessonTime || "",
            focusArea: report.focusArea || "",
            actionIssue: report.actionIssue || "",
            technicalDetail: report.technicalDetail || "",
            nextGoal: report.nextGoal || "",
            parentSummary: report.parentSummary || "",
            status: report.status || "draft",
            ratings: {
                bodyControl: report.ratings?.bodyControl || 3,
                rhythm: report.ratings?.rhythm || 3,
                detail: report.ratings?.detail || 3,
            },
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const deleteReport = async (reportId) => {
        if (!reportId) return;
        setError("");
        setNotice("");
        try {
            if (isAdmin) {
                await axios.delete(`${API}/Admin/PrivateLessonReport/${reportId}`, { params: { adminID: userId } });
            } else {
                await axios.delete(`${API}/Teacher/PrivateLessonReport/${reportId}`, { params: { teacherId: userId } });
            }
            setNotice("私教课成长报告已删除。");
            await loadReports();
        } catch (err) {
            setError("删除失败，请检查网络后重试。");
        }
    };

    return (
        <Container maxWidth="lg" sx={{ mt: { xs: 2, sm: 4 }, mb: 4, px: { xs: 1, sm: 3 } }}>
            <Stack spacing={2}>
                <Box>
                    <Typography variant="h4" sx={{ fontSize: { xs: "1.55rem", sm: "2.125rem" }, fontWeight: 800 }}>
                        私教课成长报告
                    </Typography>
                    <Typography color="text.secondary">
                        记录个体动作问题、技术细节和下一次目标，区别于大课班级群文案。
                    </Typography>
                </Box>

                {notice ? <Alert severity="success">{notice}</Alert> : null}
                {error ? <Alert severity="warning">{error}</Alert> : null}

                <Grid container spacing={2}>
                    <Grid item xs={12} md={7}>
                        <Paper component="form" onSubmit={saveReport} sx={{ p: { xs: 1.5, sm: 2 }, borderLeft: "4px solid #7b4f9d" }}>
                            <Stack spacing={1.5}>
                                <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                                        {editingId ? "编辑报告" : "新增报告"}
                                    </Typography>
                                    <Chip size="small" label={form.status === "ready" ? "可发家长" : "草稿"} color={form.status === "ready" ? "success" : "default"} />
                                </Stack>
                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                    <TextField name="studentName" label="学生姓名" value={form.studentName} onChange={updateField} required fullWidth size="small" />
                                    <TextField name="teacherName" label="老师" value={form.teacherName} onChange={updateField} fullWidth size="small" disabled={!isAdmin} />
                                </Stack>
                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                    <TextField name="lessonDate" label="上课日期" type="date" value={form.lessonDate} onChange={updateField} required fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                    <TextField name="lessonTime" label="上课时间" value={form.lessonTime} onChange={updateField} fullWidth size="small" placeholder="例如 19:00-20:00" />
                                </Stack>
                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                    <TextField name="className" label="关联班级（可选）" value={form.className} onChange={updateField} fullWidth size="small" />
                                    <TextField name="status" label="状态" select value={form.status} onChange={updateField} fullWidth size="small">
                                        <MenuItem value="draft">草稿</MenuItem>
                                        <MenuItem value="ready">可发家长</MenuItem>
                                    </TextField>
                                </Stack>
                                <TextField name="focusArea" label="本节重点" value={form.focusArea} onChange={updateField} fullWidth multiline minRows={2} size="small" />
                                <TextField name="actionIssue" label="个体动作问题" value={form.actionIssue} onChange={updateField} fullWidth multiline minRows={2} size="small" />
                                <TextField name="technicalDetail" label="技术细节" value={form.technicalDetail} onChange={updateField} fullWidth multiline minRows={2} size="small" />
                                <TextField name="nextGoal" label="下一次目标" value={form.nextGoal} onChange={updateField} fullWidth multiline minRows={2} size="small" />
                                <TextField name="parentSummary" label="给家长的话" value={form.parentSummary} onChange={updateField} fullWidth multiline minRows={2} size="small" />

                                <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "#fbfbfd" }}>
                                    <Stack spacing={1.5}>
                                        {ratingItems.map((item) => (
                                            <Box key={item.key}>
                                                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                                    {item.label}：{form.ratings[item.key]} / 5
                                                </Typography>
                                                <Slider
                                                    value={form.ratings[item.key]}
                                                    min={1}
                                                    max={5}
                                                    step={1}
                                                    marks
                                                    onChange={(event, value) => updateRating(item.key, value)}
                                                />
                                            </Box>
                                        ))}
                                    </Stack>
                                </Paper>

                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                    <Button type="submit" variant="contained" disabled={saving} sx={{ minHeight: 44 }}>
                                        {saving ? "保存中..." : (editingId ? "更新报告" : "保存报告")}
                                    </Button>
                                    <Button type="button" variant="outlined" onClick={resetForm} sx={{ minHeight: 44 }}>
                                        清空
                                    </Button>
                                </Stack>
                            </Stack>
                        </Paper>
                    </Grid>

                    <Grid item xs={12} md={5}>
                        <Paper sx={{ p: { xs: 1.5, sm: 2 }, height: "100%", borderLeft: "4px solid #455a64" }}>
                            <Stack spacing={1.5}>
                                <Typography variant="h6" sx={{ fontWeight: 800 }}>报告预览</Typography>
                                <Box sx={{ p: 1.5, bgcolor: "#fff", border: "1px solid #dde3ea", borderRadius: 1, whiteSpace: "pre-wrap" }}>
                                    <Typography variant="body2" sx={{ lineHeight: 1.8 }}>{previewText}</Typography>
                                </Box>
                            </Stack>
                        </Paper>
                    </Grid>
                </Grid>

                <Paper sx={{ p: { xs: 1.5, sm: 2 } }}>
                    <Stack spacing={1.5}>
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>
                            已保存报告
                        </Typography>
                        {loading ? (
                            <Typography color="text.secondary">正在加载...</Typography>
                        ) : reports.length === 0 ? (
                            <Typography color="text.secondary">暂无私教课成长报告。</Typography>
                        ) : (
                            <Stack spacing={1}>
                                {reports.map((report) => (
                                    <Paper key={report._id} variant="outlined" sx={{ p: 1.5 }}>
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
                                                <Chip size="small" label={report.status === "ready" ? "可发家长" : "草稿"} color={report.status === "ready" ? "success" : "default"} />
                                            </Stack>
                                            <Typography variant="body2" color="text.secondary">
                                                下次目标：{report.nextGoal || "待补充"}
                                            </Typography>
                                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                                <Button type="button" variant="outlined" size="small" onClick={() => editReport(report)}>编辑</Button>
                                                <Button type="button" variant="text" color="error" size="small" onClick={() => deleteReport(report._id)}>删除</Button>
                                            </Stack>
                                        </Stack>
                                    </Paper>
                                ))}
                            </Stack>
                        )}
                    </Stack>
                </Paper>
            </Stack>
        </Container>
    );
};

export default PrivateLessonReportManager;
