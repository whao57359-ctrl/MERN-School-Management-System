import { useEffect, useState } from "react";
import axios from "axios";
import { Alert, Box, Button, CircularProgress, Paper, Stack, TextField, Typography } from "@mui/material";
import { useSelector } from "react-redux";
import styled from "styled-components";

const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';

const ShowCampuses = () => {
    const { currentUser } = useSelector((state) => state.user);
    const [campuses, setCampuses] = useState([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [newCampusName, setNewCampusName] = useState("");
    const [editingCampusId, setEditingCampusId] = useState("");
    const [editingCampusName, setEditingCampusName] = useState("");

    const loadCampuses = async () => {
        setLoading(true);
        setError("");
        try {
            const result = await axios.get(`${API}/AdminList`);
            setCampuses(Array.isArray(result.data) ? result.data : []);
        } catch (err) {
            setError("校区列表加载失败");
            setCampuses([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCampuses();
    }, []);

    const createCampus = async (event) => {
        event.preventDefault();
        setMessage("");
        setError("");

        if (!newCampusName.trim()) {
            setError("请填写校区名称");
            return;
        }

        try {
            await axios.post(`${API}/AdminCampus`, { schoolName: newCampusName.trim() });
            setNewCampusName("");
            setMessage("校区已新增");
            loadCampuses();
        } catch (err) {
            setError(err.response?.data?.message || "校区新增失败");
        }
    };

    const startEditCampus = (campus) => {
        setEditingCampusId(campus._id);
        setEditingCampusName(campus.schoolName || campus.name || "");
        setMessage("");
        setError("");
    };

    const cancelEditCampus = () => {
        setEditingCampusId("");
        setEditingCampusName("");
    };

    const saveCampus = async (campusId) => {
        setMessage("");
        setError("");

        if (!editingCampusName.trim()) {
            setError("请填写校区名称");
            return;
        }

        try {
            await axios.put(`${API}/AdminCampus/${campusId}`, { schoolName: editingCampusName.trim() });
            setEditingCampusId("");
            setEditingCampusName("");
            setMessage("校区名称已保存");
            loadCampuses();
        } catch (err) {
            setError(err.response?.data?.message || "校区名称保存失败");
        }
    };

    const deleteCampus = async (campus) => {
        setMessage("");
        setError("");

        const campusName = campus.schoolName || campus.name || "该校区";
        if (!window.confirm(`确认删除校区“${campusName}”？有关联班级、教师或学员的校区不能删除。`)) {
            return;
        }

        try {
            await axios.delete(`${API}/AdminCampus/${campus._id}`, {
                data: { currentAdminId: currentUser?._id },
            });
            setMessage("校区已删除");
            loadCampuses();
        } catch (err) {
            setError(err.response?.data?.message || "校区删除失败");
        }
    };

    return (
        <StyledContainer>
            <Stack spacing={2.5}>
                <Box>
                    <Typography variant="h4">校区管理</Typography>
                    <Typography color="text.secondary">维护班级可选择的学校/校区基础数据。</Typography>
                </Box>

                {message && <Alert severity="success">{message}</Alert>}
                {error && <Alert severity="error">{error}</Alert>}

                <StyledPaper>
                    <Box component="form" onSubmit={createCampus}>
                        <Stack spacing={1.5}>
                            <Typography variant="h5">新增校区</Typography>
                            <TextField
                                label="校区名称"
                                value={newCampusName}
                                onChange={(event) => setNewCampusName(event.target.value)}
                                required
                                fullWidth
                            />
                            <Button variant="contained" type="submit" disabled={loading}>
                                新增校区
                            </Button>
                        </Stack>
                    </Box>
                </StyledPaper>

                <StyledPaper>
                    <Stack spacing={1.5}>
                        <Typography variant="h5">校区列表</Typography>
                        {loading ? (
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                <CircularProgress size={22} />
                                <Typography variant="body2">正在加载校区...</Typography>
                            </Box>
                        ) : campuses.length > 0 ? (
                            <Stack spacing={1}>
                                {campuses.map((campus) => (
                                    <CampusRow key={campus._id}>
                                        {editingCampusId === campus._id ? (
                                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ width: "100%" }}>
                                                <TextField
                                                    label="校区名称"
                                                    value={editingCampusName}
                                                    onChange={(event) => setEditingCampusName(event.target.value)}
                                                    required
                                                    fullWidth
                                                />
                                                <Button variant="contained" onClick={() => saveCampus(campus._id)}>
                                                    保存
                                                </Button>
                                                <Button variant="outlined" onClick={cancelEditCampus}>
                                                    取消
                                                </Button>
                                            </Stack>
                                        ) : (
                                            <>
                                                <Box>
                                                    <Typography variant="subtitle1">
                                                        {campus.schoolName || campus.name || "未命名校区"}
                                                    </Typography>
                                                    <Typography variant="body2" color="text.secondary">
                                                        {campus.email || "无邮箱"}
                                                    </Typography>
                                                </Box>
                                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                                    <Button variant="outlined" onClick={() => startEditCampus(campus)}>
                                                        编辑名称
                                                    </Button>
                                                    <Button variant="outlined" color="error" onClick={() => deleteCampus(campus)}>
                                                        删除
                                                    </Button>
                                                </Stack>
                                            </>
                                        )}
                                    </CampusRow>
                                ))}
                            </Stack>
                        ) : (
                            <Alert severity="info">暂无校区，请先新增一个。</Alert>
                        )}
                    </Stack>
                </StyledPaper>
            </Stack>
        </StyledContainer>
    );
};

export default ShowCampuses;

const StyledContainer = styled(Box)`padding: 2rem;`;
const StyledPaper = styled(Paper)`padding: 1rem;`;
const CampusRow = styled(Box)`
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
