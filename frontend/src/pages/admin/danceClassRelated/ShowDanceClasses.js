import React, { useEffect } from "react";
import { Box, Button, Stack, Typography } from "@mui/material";
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { getAllDanceClassesAcrossSchools, deleteDanceClass } from '../../../redux/danceClassRelated/danceClassHandle';
import styled from "styled-components";
import Popup from "../../../components/Popup";
import { useState } from "react";
import DanceWeeklyScheduleBoard from "../../../components/DanceWeeklyScheduleBoard";

const getSchoolName = (school) => {
    if (!school) return "暂无";
    if (typeof school === "object") return school.schoolName || school.name || "暂无";
    return String(school);
};

const getTeacherName = (teacher) => {
    if (!teacher) return "授课教师待设置";
    if (typeof teacher === "object") return teacher.name || teacher.email || "授课教师待设置";
    return String(teacher);
};

const formatDanceClassSchedule = (danceClass) => {
    const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
        ? danceClass.weeklyScheduleSlots.filter((slot) => slot?.dayOfWeek && slot?.startTime && slot?.endTime)
        : [];
    if (weeklySlots.length > 0) {
        return weeklySlots
            .map((slot) => `${slot.dayOfWeek} ${slot.startTime.slice(0, 5)}-${slot.endTime.slice(0, 5)}`)
            .join("；");
    }
    const days = Array.isArray(danceClass?.scheduleDays)
        ? danceClass.scheduleDays.filter(Boolean)
        : [];
    const start = typeof danceClass?.startTime === "string" ? danceClass.startTime.slice(0, 5) : "";
    const end = typeof danceClass?.endTime === "string" ? danceClass.endTime.slice(0, 5) : "";
    if (days.length > 0 && start && end) {
        return `每${days.join("、")} ${start}-${end}`;
    }
    return "固定上课时间待设置";
};

const ShowDanceClasses = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const handledResponseKeyRef = React.useRef("");
    const { danceClassesList, response, error } = useSelector(state => state.danceClass);

    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        dispatch(getAllDanceClassesAcrossSchools());
    }, [dispatch]);

    useEffect(() => {
        if (response) {
            const responseKey = [
                response._id || "",
                response.message || "",
                response.updatedAt || "",
                response.startTime || "",
                response.endTime || "",
                Array.isArray(response.scheduleDays) ? response.scheduleDays.join(",") : "",
                Array.isArray(response.weeklyScheduleSlots)
                    ? response.weeklyScheduleSlots.map((slot) => `${slot.dayOfWeek}-${slot.startTime}-${slot.endTime}`).join(",")
                    : "",
            ].join("|");

            if (handledResponseKeyRef.current === responseKey) {
                return;
            }

            handledResponseKeyRef.current = responseKey;
            setMessage(response.message || '操作完成');
            setShowPopup(true);
            if (response._id) dispatch(getAllDanceClassesAcrossSchools());
        }
    }, [response, dispatch]);

    useEffect(() => {
        if (error) {
            setMessage(error);
            setShowPopup(true);
        }
    }, [error]);

    const handleDelete = (danceClass) => {
        const className = danceClass?.danceClassName || "该舞蹈班级";
        if (!window.confirm(`确认删除舞蹈班级“${className}”？删除后会影响老师端班级入口。`)) {
            return;
        }
        dispatch(deleteDanceClass(danceClass._id));
    };

    const danceClasses = Array.isArray(danceClassesList) ? danceClassesList : [];
    const openClassDetail = (danceClass) => {
        if (!danceClass?._id) return;
        navigate(`/Admin/danceclasses/class/${danceClass._id}`);
    };

    return (
        <StyledContainer>
            <Stack spacing={2.5}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
                    <Box>
                        <Typography variant="h4">舞蹈班级</Typography>
                        <Typography color="text.secondary">每周课表、班级详情和固定时间设置</Typography>
                    </Box>
                    <Button variant="contained" onClick={() => navigate("/Admin/adddanceclass")}>
                        添加班级
                    </Button>
                </Box>

                <DanceWeeklyScheduleBoard
                    danceClasses={danceClasses}
                    title="Admin 每周课表"
                    subtitle="按固定上课时间查看全部舞蹈班级，待设置时间的班级会单独列出。"
                    emptyText="暂无舞蹈班级，请先创建一个。"
                    periodLayout
                    onClassClick={openClassDetail}
                    renderActions={(danceClass) => (
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                            <Button size="small" variant="outlined" onClick={() => openClassDetail(danceClass)}>
                                详情
                            </Button>
                            <Button size="small" variant="outlined" onClick={() => openClassDetail(danceClass)}>
                                设置时间
                            </Button>
                        </Stack>
                    )}
                />

                <Box>
                    <Typography variant="h5" sx={{ mb: 1.5 }}>班级列表</Typography>
                    {danceClasses.length > 0 ? (
                        danceClasses.map((cls) => (
                            <StyledCard key={cls._id}>
                                <Stack spacing={1.5} sx={{ width: '100%' }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                                        <Box>
                                            <Typography variant="h6">{cls.danceClassName}</Typography>
                                            <Typography>舞种：{cls.danceStyle} | 级别：{cls.level}</Typography>
                                            <Typography>上课时间：{formatDanceClassSchedule(cls)}</Typography>
                                            <Typography>所属学校/校区：{getSchoolName(cls.school)}</Typography>
                                            <Typography>授课教师：{getTeacherName(cls.teacher)}</Typography>
                                        </Box>
                                        <Box>
                                            <Button size="small" onClick={() => openClassDetail(cls)}>详情</Button>
                                            <Button size="small" onClick={() => openClassDetail(cls)}>设置时间</Button>
                                            <Button size="small" color="error" onClick={() => handleDelete(cls)}>删除</Button>
                                        </Box>
                                    </Box>
                                </Stack>
                            </StyledCard>
                        ))
                    ) : (
                        <Typography>暂无舞蹈班级，请先创建一个。</Typography>
                    )}
                </Box>
            </Stack>
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </StyledContainer>
    );
};

export default ShowDanceClasses;

const StyledContainer = styled(Box)`padding: 2rem;`;
const StyledCard = styled(Box)`display: flex; padding: 1rem; margin-bottom: 0.5rem; background: white; border: 1px solid #ddd; border-radius: 4px;`;
