import React, { useEffect } from "react";
import { Box, Button, Stack, TextField, Typography } from "@mui/material";
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { getAllDanceClasses, deleteDanceClass, updateDanceClassSchedule } from '../../../redux/danceClassRelated/danceClassHandle';
import styled from "styled-components";
import Popup from "../../../components/Popup";
import { useState } from "react";

const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

const formatDanceClassSchedule = (danceClass) => {
    const days = Array.isArray(danceClass?.scheduleDays)
        ? danceClass.scheduleDays.filter(Boolean)
        : [];
    const start = typeof danceClass?.startTime === "string" ? danceClass.startTime.slice(0, 5) : "";
    const end = typeof danceClass?.endTime === "string" ? danceClass.endTime.slice(0, 5) : "";

    if (days.length > 0 && start && end) {
        return `每${days.join('、')} ${start}-${end}`;
    }
    return "固定上课时间待设置";
};

const ShowDanceClasses = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const handledResponseKeyRef = React.useRef("");
    const { currentUser } = useSelector(state => state.user);
    const { danceClassesList, response, error, loading } = useSelector(state => state.danceClass);

    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");
    const [editingClassId, setEditingClassId] = useState("");
    const [scheduleDraft, setScheduleDraft] = useState({
        scheduleDays: [],
        startTime: "",
        endTime: "",
    });

    useEffect(() => {
        dispatch(getAllDanceClasses(currentUser._id));
    }, [dispatch, currentUser._id]);

    useEffect(() => {
        if (response) {
            const responseKey = [
                response._id || "",
                response.message || "",
                response.updatedAt || "",
                response.startTime || "",
                response.endTime || "",
                Array.isArray(response.scheduleDays) ? response.scheduleDays.join(",") : "",
            ].join("|");

            if (handledResponseKeyRef.current === responseKey) {
                return;
            }

            handledResponseKeyRef.current = responseKey;
            setMessage(response.message || '操作完成');
            setShowPopup(true);
            if (response._id && editingClassId) {
                setEditingClassId("");
                dispatch(getAllDanceClasses(currentUser._id));
            }
        }
    }, [response, dispatch, currentUser._id, editingClassId]);

    useEffect(() => {
        if (error) {
            setMessage(error);
            setShowPopup(true);
        }
    }, [error]);

    const handleDelete = (id) => { dispatch(deleteDanceClass(id)); };
    const startEditSchedule = (cls) => {
        setEditingClassId(cls._id);
        setScheduleDraft({
            scheduleDays: Array.isArray(cls.scheduleDays) ? cls.scheduleDays : [],
            startTime: typeof cls.startTime === "string" ? cls.startTime : "",
            endTime: typeof cls.endTime === "string" ? cls.endTime : "",
        });
    };
    const cancelEditSchedule = () => {
        setEditingClassId("");
        setScheduleDraft({ scheduleDays: [], startTime: "", endTime: "" });
    };
    const toggleScheduleDay = (day) => {
        setScheduleDraft((prev) => ({
            ...prev,
            scheduleDays: prev.scheduleDays.includes(day)
                ? prev.scheduleDays.filter((item) => item !== day)
                : [...prev.scheduleDays, day],
        }));
    };
    const saveSchedule = (id) => {
        if (scheduleDraft.scheduleDays.length === 0 || !scheduleDraft.startTime || !scheduleDraft.endTime) {
            setMessage("请填写固定上课星期、开始时间和结束时间");
            setShowPopup(true);
            return;
        }
        dispatch(updateDanceClassSchedule(id, scheduleDraft));
    };

    return (
        <StyledContainer>
            <Typography variant="h4" sx={{ mb: 3 }}>舞蹈班级</Typography>
            <Button variant="contained" onClick={() => navigate("/Admin/adddanceclass")} sx={{ mb: 2 }}>
                添加班级
            </Button>
            {danceClassesList && danceClassesList.length > 0 ? (
                danceClassesList.map((cls) => (
                    <StyledCard key={cls._id}>
                        <Stack spacing={1.5} sx={{ width: '100%' }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                                <Box>
                                    <Typography variant="h6">{cls.danceClassName}</Typography>
                                    <Typography>舞种：{cls.danceStyle} | 级别：{cls.level}</Typography>
                                    <Typography>固定上课时间：{formatDanceClassSchedule(cls)}</Typography>
                                </Box>
                                <Box>
                                    <Button size="small" onClick={() => navigate(`/Admin/danceclasses/class/${cls._id}`)}>详情</Button>
                                    <Button size="small" onClick={() => startEditSchedule(cls)}>设置时间</Button>
                                    <Button size="small" color="error" onClick={() => handleDelete(cls._id)}>删除</Button>
                                </Box>
                            </Box>
                            {editingClassId === cls._id && (
                                <Stack spacing={1.5} sx={{ p: 1.5, border: '1px solid #ddd', borderRadius: 1 }}>
                                    <Typography variant="subtitle2">固定上课时间</Typography>
                                    <Stack direction="row" flexWrap="wrap" gap={1}>
                                        {WEEKDAYS.map((day) => (
                                            <Button
                                                key={day}
                                                type="button"
                                                size="small"
                                                variant={scheduleDraft.scheduleDays.includes(day) ? "contained" : "outlined"}
                                                onClick={() => toggleScheduleDay(day)}
                                            >
                                                {day}
                                            </Button>
                                        ))}
                                    </Stack>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                        <TextField
                                            label="开始时间"
                                            type="time"
                                            value={scheduleDraft.startTime}
                                            onChange={(event) => setScheduleDraft((prev) => ({ ...prev, startTime: event.target.value }))}
                                            InputLabelProps={{ shrink: true }}
                                            inputProps={{ step: 300 }}
                                            fullWidth
                                        />
                                        <TextField
                                            label="结束时间"
                                            type="time"
                                            value={scheduleDraft.endTime}
                                            onChange={(event) => setScheduleDraft((prev) => ({ ...prev, endTime: event.target.value }))}
                                            InputLabelProps={{ shrink: true }}
                                            inputProps={{ step: 300 }}
                                            fullWidth
                                        />
                                    </Stack>
                                    <Stack direction="row" spacing={1}>
                                        <Button variant="contained" size="small" disabled={loading} onClick={() => saveSchedule(cls._id)}>
                                            {loading ? "保存中..." : "保存"}
                                        </Button>
                                        <Button variant="outlined" size="small" onClick={cancelEditSchedule}>
                                            取消
                                        </Button>
                                    </Stack>
                                </Stack>
                            )}
                        </Stack>
                    </StyledCard>
                ))
            ) : (
                <Typography>暂无舞蹈班级，请先创建一个。</Typography>
            )}
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </StyledContainer>
    );
};

export default ShowDanceClasses;

const StyledContainer = styled(Box)`padding: 2rem;`;
const StyledCard = styled(Box)`display: flex; padding: 1rem; margin-bottom: 0.5rem; background: white; border: 1px solid #ddd; border-radius: 4px;`;
