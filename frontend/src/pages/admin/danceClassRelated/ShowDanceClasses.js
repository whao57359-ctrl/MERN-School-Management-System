import React, { useEffect } from "react";
import { Box, Button, Typography } from "@mui/material";
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { getAllDanceClasses, deleteDanceClass } from '../../../redux/danceClassRelated/danceClassHandle';
import styled from "styled-components";
import Popup from "../../../components/Popup";
import { useState } from "react";

const formatDanceClassSchedule = (danceClass) => {
    const days = Array.isArray(danceClass?.scheduleDays)
        ? danceClass.scheduleDays.filter(Boolean)
        : [];
    const start = typeof danceClass?.startTime === "string" ? danceClass.startTime.slice(0, 5) : "";
    const end = typeof danceClass?.endTime === "string" ? danceClass.endTime.slice(0, 5) : "";

    if (days.length > 0 && start && end) {
        return `每${days.join('、')} ${start}-${end}`;
    }
    return "上课时间待设置";
};

const ShowDanceClasses = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { currentUser } = useSelector(state => state.user);
    const { danceClassesList, response } = useSelector(state => state.danceClass);

    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        dispatch(getAllDanceClasses(currentUser._id));
    }, [dispatch, currentUser._id]);

    useEffect(() => {
        if (response) { setMessage(response.message || '操作完成'); setShowPopup(true); }
    }, [response]);

    const handleDelete = (id) => { dispatch(deleteDanceClass(id)); };

    return (
        <StyledContainer>
            <Typography variant="h4" sx={{ mb: 3 }}>舞蹈班级</Typography>
            <Button variant="contained" onClick={() => navigate("/Admin/adddanceclass")} sx={{ mb: 2 }}>
                添加班级
            </Button>
            {danceClassesList && danceClassesList.length > 0 ? (
                danceClassesList.map((cls) => (
                    <StyledCard key={cls._id}>
                        <Box>
                            <Typography variant="h6">{cls.danceClassName}</Typography>
                            <Typography>舞种：{cls.danceStyle} | 级别：{cls.level}</Typography>
                            <Typography>固定上课时间：{formatDanceClassSchedule(cls)}</Typography>
                        </Box>
                        <Box>
                            <Button size="small" onClick={() => navigate(`/Admin/danceclass/${cls._id}`)}>详情</Button>
                            <Button size="small" color="error" onClick={() => handleDelete(cls._id)}>删除</Button>
                        </Box>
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
const StyledCard = styled(Box)`display: flex; justify-content: space-between; align-items: center; padding: 1rem; margin-bottom: 0.5rem; background: white; border: 1px solid #ddd; border-radius: 4px;`;
