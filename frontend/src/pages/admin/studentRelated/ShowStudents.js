import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Alert, Box, Button, CircularProgress, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useSelector } from "react-redux";
import styled from "styled-components";

const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';
const STUDENT_PROJECTS = ['拉丁舞', '芭蕾', '街舞', '中国舞', '爵士舞', '其他'];
const GENDER_OPTIONS = ['男', '女'];

const emptyDraft = {
    name: "",
    gender: "",
    age: "",
    grade: "",
    guardianName: "",
    project: "",
    status: "active",
    school: "",
    danceClass: "",
};

const getId = (value) => {
    if (!value) return "";
    if (typeof value === "object") return value._id || value.id || "";
    return value;
};

const getSchoolName = (school) => {
    if (!school) return "暂无校区";
    if (typeof school === "object") return school.schoolName || school.name || "暂无校区";
    return String(school);
};

const getDanceClassName = (danceClass) => {
    if (!danceClass) return "暂无班级";
    if (typeof danceClass === "object") return danceClass.danceClassName || "暂无班级";
    return String(danceClass);
};

const getClassSchoolId = (danceClass) => getId(danceClass?.school);

const ShowStudents = () => {
    const { currentUser } = useSelector((state) => state.user);
    const [students, setStudents] = useState([]);
    const [schools, setSchools] = useState([]);
    const [danceClasses, setDanceClasses] = useState([]);
    const [draft, setDraft] = useState(emptyDraft);
    const [editingId, setEditingId] = useState("");
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [schoolResult, classResult, studentResult] = await Promise.all([
                axios.get(`${API}/AdminList`),
                axios.get(`${API}/DanceClassListAll`),
                axios.get(`${API}/DanceStudents`, { params: { adminID: currentUser?._id } }),
            ]);
            setSchools(Array.isArray(schoolResult.data) ? schoolResult.data : []);
            setDanceClasses(Array.isArray(classResult.data) ? classResult.data : []);
            setStudents(Array.isArray(studentResult.data) ? studentResult.data : []);
        } catch (err) {
            setError(err.response?.data?.message || "学员管理数据加载失败");
            setStudents([]);
        } finally {
            setLoading(false);
        }
    }, [currentUser?._id]);

    useEffect(() => {
        if (currentUser?._id) {
            loadData();
        }
    }, [currentUser?._id, loadData]);

    const availableClasses = useMemo(() => {
        if (!draft.school) return danceClasses;
        return danceClasses.filter((danceClass) => getClassSchoolId(danceClass) === draft.school);
    }, [danceClasses, draft.school]);

    const updateDraft = (field, value) => {
        setDraft((prev) => {
            const next = { ...prev, [field]: value };
            if (field === "school") {
                const selectedClass = danceClasses.find((danceClass) => danceClass._id === prev.danceClass);
                if (selectedClass && getClassSchoolId(selectedClass) !== value) {
                    next.danceClass = "";
                }
            }
            return next;
        });
    };

    const resetForm = () => {
        setDraft(emptyDraft);
        setEditingId("");
    };

    const startEdit = (student) => {
        setMessage("");
        setError("");
        setEditingId(student._id);
        setDraft({
            name: student.name || "",
            gender: student.gender || "",
            age: student.age || "",
            grade: student.grade || "",
            guardianName: student.guardianName || "",
            project: student.project || "",
            status: student.status === "paused" ? "paused" : "active",
            school: getId(student.school),
            danceClass: getId(student.danceClass),
        });
    };

    const submitStudent = async (event) => {
        event.preventDefault();
        setMessage("");
        setError("");

        if (!draft.name.trim()) {
            setError("请填写学员姓名");
            return;
        }
        if (!draft.school) {
            setError("请选择所属学校/校区");
            return;
        }
        if (!draft.danceClass) {
            setError("请选择所属舞蹈班级");
            return;
        }

        setSaving(true);
        try {
            const payload = { ...draft, adminID: currentUser?._id };
            if (editingId) {
                await axios.put(`${API}/DanceStudent/${editingId}`, payload);
                setMessage("学员基础信息已保存");
            } else {
                await axios.post(`${API}/DanceStudent`, payload);
                setMessage("学员已新增");
            }
            resetForm();
            loadData();
        } catch (err) {
            setError(err.response?.data?.message || "学员保存失败");
        } finally {
            setSaving(false);
        }
    };

    const deleteStudent = async (student) => {
        setMessage("");
        setError("");

        const studentName = student?.name || "该学员";
        const confirmed = window.confirm(`确认删除 ${studentName}？删除后老师端将不再看到该学员。`);
        if (!confirmed) return;

        setDeletingId(student._id);
        try {
            await axios.delete(`${API}/DanceStudent/${student._id}`, { params: { adminID: currentUser?._id } });
            setMessage("学员已删除");
            if (editingId === student._id) resetForm();
            loadData();
        } catch (err) {
            setError(err.response?.data?.message || "学员删除失败");
        } finally {
            setDeletingId("");
        }
    };

    return (
        <StyledContainer>
            <Stack spacing={2.5}>
                <Box>
                    <Typography variant="h4">学员管理</Typography>
                    <Typography color="text.secondary">
                        维护舞蹈学员基础信息、所属校区和舞蹈班级绑定。
                    </Typography>
                </Box>

                {message && <Alert severity="success">{message}</Alert>}
                {error && <Alert severity="error">{error}</Alert>}

                <StyledPaper>
                    <Box component="form" onSubmit={submitStudent}>
                        <Stack spacing={1.5}>
                            <Typography variant="h5">{editingId ? "编辑学员" : "新增学员"}</Typography>
                            <TextField
                                label="学员姓名"
                                value={draft.name}
                                onChange={(event) => updateDraft("name", event.target.value)}
                                required
                                fullWidth
                            />
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                <TextField
                                    label="性别"
                                    select
                                    value={draft.gender}
                                    onChange={(event) => updateDraft("gender", event.target.value)}
                                    fullWidth
                                >
                                    <MenuItem value="">未选择</MenuItem>
                                    {GENDER_OPTIONS.map((gender) => (
                                        <MenuItem key={gender} value={gender}>{gender}</MenuItem>
                                    ))}
                                </TextField>
                                <TextField
                                    label="年龄"
                                    value={draft.age}
                                    onChange={(event) => updateDraft("age", event.target.value)}
                                    fullWidth
                                />
                                <TextField
                                    label="年级"
                                    value={draft.grade}
                                    onChange={(event) => updateDraft("grade", event.target.value)}
                                    fullWidth
                                />
                            </Stack>
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                <TextField
                                    label="家长微信名"
                                    value={draft.guardianName}
                                    onChange={(event) => updateDraft("guardianName", event.target.value)}
                                    fullWidth
                                />
                                <TextField
                                    label="项目（可选）"
                                    select
                                    value={draft.project}
                                    onChange={(event) => updateDraft("project", event.target.value)}
                                    fullWidth
                                >
                                    <MenuItem value="">未选择</MenuItem>
                                    {STUDENT_PROJECTS.map((project) => (
                                        <MenuItem key={project} value={project}>{project}</MenuItem>
                                    ))}
                                </TextField>
                            </Stack>
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                <TextField
                                    label="学习状态"
                                    select
                                    value={draft.status}
                                    onChange={(event) => updateDraft("status", event.target.value)}
                                    fullWidth
                                >
                                    <MenuItem value="active">active</MenuItem>
                                    <MenuItem value="paused">paused</MenuItem>
                                </TextField>
                            </Stack>
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                <TextField
                                    label="所属学校/校区"
                                    select
                                    value={draft.school}
                                    onChange={(event) => updateDraft("school", event.target.value)}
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
                                <TextField
                                    label="所属舞蹈班级"
                                    select
                                    value={draft.danceClass}
                                    onChange={(event) => updateDraft("danceClass", event.target.value)}
                                    required
                                    fullWidth
                                    disabled={availableClasses.length === 0}
                                    helperText={draft.school ? "只显示所选校区下的舞蹈班级" : "请先选择校区"}
                                >
                                    {availableClasses.map((danceClass) => (
                                        <MenuItem key={danceClass._id} value={danceClass._id}>
                                            {danceClass.danceClassName || danceClass._id}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Stack>
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                <Button variant="contained" type="submit" disabled={saving || loading}>
                                    {saving ? "保存中..." : editingId ? "保存学员" : "新增学员"}
                                </Button>
                                {editingId && (
                                    <Button variant="outlined" type="button" onClick={resetForm}>
                                        取消编辑
                                    </Button>
                                )}
                            </Stack>
                        </Stack>
                    </Box>
                </StyledPaper>

                <StyledPaper>
                    <Stack spacing={1.5}>
                        <Typography variant="h5">学员列表</Typography>
                        {loading ? (
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                <CircularProgress size={22} />
                                <Typography variant="body2">正在加载学员...</Typography>
                            </Box>
                        ) : students.length > 0 ? (
                            <Stack spacing={1}>
                                {students.map((student) => (
                                    <StudentRow key={student._id}>
                                        <Box>
                                            <Typography variant="subtitle1">{student.name || "未命名学员"}</Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                校区：{getSchoolName(student.school)}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                班级：{getDanceClassName(student.danceClass)}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                {[student.project, student.gender, student.age || student.grade, student.guardianName, student.status === "paused" ? "paused" : "active"].filter(Boolean).join(" · ") || "暂无基础信息"}
                                            </Typography>
                                        </Box>
                                        <Stack direction="row" spacing={1}>
                                            <Button variant="outlined" onClick={() => startEdit(student)}>
                                                编辑
                                            </Button>
                                            <Button
                                                variant="outlined"
                                                color="error"
                                                disabled={deletingId === student._id}
                                                onClick={() => deleteStudent(student)}
                                            >
                                                {deletingId === student._id ? "删除中..." : "删除"}
                                            </Button>
                                        </Stack>
                                    </StudentRow>
                                ))}
                            </Stack>
                        ) : (
                            <Alert severity="info">暂无舞蹈学员，请先新增一个。</Alert>
                        )}
                    </Stack>
                </StyledPaper>
            </Stack>
        </StyledContainer>
    );
};

export default ShowStudents;

const StyledContainer = styled(Box)`padding: 2rem;`;
const StyledPaper = styled(Paper)`padding: 1.5rem; border-radius: 4px;`;
const StudentRow = styled(Box)`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.75rem;
    border: 1px solid #ddd;
    border-radius: 4px;
    background: #fff;
    flex-wrap: wrap;
`;
