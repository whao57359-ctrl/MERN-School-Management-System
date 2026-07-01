import { useEffect } from "react";
import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from "@mui/material";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import styled from "styled-components";
import { getDanceClassDetails } from "../../../redux/danceClassRelated/danceClassHandle";

const formatDanceClassSchedule = (danceClass) => {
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

const formatDateTime = (value) => {
    if (!value) return "暂无";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "暂无";
    return date.toLocaleString("zh-CN", { hour12: false });
};

const DetailRow = ({ label, value }) => (
    <Box>
        <Typography variant="caption" color="text.secondary">
            {label}
        </Typography>
        <Typography variant="body1">
            {value || "暂无"}
        </Typography>
    </Box>
);

const DanceClassDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { danceClassDetails, loading, error } = useSelector((state) => state.danceClass);

    useEffect(() => {
        if (id) {
            dispatch(getDanceClassDetails(id));
        }
    }, [dispatch, id]);

    const details = Array.isArray(danceClassDetails) ? null : danceClassDetails;
    const notFoundMessage = details?.message;
    const schoolName = typeof details?.school === "object" ? details.school.schoolName : "";

    return (
        <StyledContainer>
            <Stack spacing={2.5}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
                    <Box>
                        <Typography variant="h4">舞蹈班级详情</Typography>
                        <Typography color="text.secondary">只读基础信息</Typography>
                    </Box>
                    <Button variant="outlined" onClick={() => navigate("/Admin/danceclasses")}>
                        返回舞蹈班级
                    </Button>
                </Box>

                {loading ? (
                    <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
                        <CircularProgress />
                    </Box>
                ) : error ? (
                    <Alert severity="error">班级详情加载失败：{String(error)}</Alert>
                ) : notFoundMessage ? (
                    <Alert severity="warning">{notFoundMessage}</Alert>
                ) : details ? (
                    <StyledPaper>
                        <Stack spacing={2}>
                            <Typography variant="h5">{details.danceClassName || "舞蹈班级"}</Typography>
                            <DetailGrid>
                                <DetailRow label="班级名" value={details.danceClassName} />
                                <DetailRow label="舞种" value={details.danceStyle} />
                                <DetailRow label="级别" value={details.level} />
                                <DetailRow label="固定上课时间" value={formatDanceClassSchedule(details)} />
                                <DetailRow label="所属学校" value={schoolName} />
                                <DetailRow label="创建时间" value={formatDateTime(details.createdAt)} />
                                <DetailRow label="更新时间" value={formatDateTime(details.updatedAt)} />
                            </DetailGrid>
                        </Stack>
                    </StyledPaper>
                ) : (
                    <Alert severity="info">暂无班级详情</Alert>
                )}
            </Stack>
        </StyledContainer>
    );
};

export default DanceClassDetails;

const StyledContainer = styled(Box)`padding: 2rem;`;
const StyledPaper = styled(Paper)`padding: 1.5rem; border-radius: 4px;`;
const DetailGrid = styled(Box)`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1rem;
`;
