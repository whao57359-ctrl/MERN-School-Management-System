import { Alert, Box, Button, Container, Grid, Paper, Stack, Typography } from '@mui/material'
import SeeNotice from '../../components/SeeNotice';
import CountUp from 'react-countup';
import styled from 'styled-components';
import Students from "../../assets/img1.png";
import Lessons from "../../assets/subjects.svg";
import Tests from "../../assets/assignment.svg";
import Time from "../../assets/time.svg";
import { getSubjectDetails } from '../../redux/sclassRelated/sclassHandle';
import { getDanceClassStudents } from '../../redux/danceClassRelated/danceClassHandle';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const getClassName = (danceClass) => (
    danceClass?.danceClassName ||
    danceClass?.sclassName ||
    danceClass?.className ||
    danceClass?.name ||
    "已分配舞蹈班级"
);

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

const TeacherHomePage = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { currentUser } = useSelector((state) => state.user);
    const { subjectDetails } = useSelector((state) => state.sclass);
    const { danceClassStudents } = useSelector((state) => state.danceClass);

    const classID = typeof currentUser?.teachSclass === "object"
        ? currentUser.teachSclass?._id
        : currentUser?.teachSclass;
    const subjectID = typeof currentUser?.teachSubject === "object"
        ? currentUser.teachSubject?._id
        : currentUser?.teachSubject;

    useEffect(() => {
        if (subjectID) {
            dispatch(getSubjectDetails(subjectID, "Subject"));
        }
        if (classID) {
            dispatch(getDanceClassStudents(classID));
        }
    }, [dispatch, subjectID, classID]);

    const numberOfStudents = Array.isArray(danceClassStudents) ? danceClassStudents.length : 0;
    const numberOfSessions = subjectDetails?.sessions || 0;
    const teacherClass = typeof currentUser?.teachSclass === "object" ? currentUser.teachSclass : null;
    const studentDanceClass = Array.isArray(danceClassStudents)
        ? danceClassStudents.find((student) => typeof student?.danceClass === "object")?.danceClass
        : null;
    const courseClass = studentDanceClass || teacherClass;
    const courseName = getClassName(courseClass);
    const scheduleText = formatDanceClassSchedule(courseClass);
    const subjectName = subjectDetails?.subName || courseClass?.danceStyle || "少儿拉丁课程";
    const openClassList = () => {
        navigate("/Teacher/class");
    };

    return (
        <>
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Grid container spacing={3}>
                    <Grid item xs={12}>
                        <Paper sx={{ p: { xs: 2, sm: 2.5 }, borderLeft: "4px solid #2e7d32" }}>
                            <Stack spacing={2}>
                                <Box>
                                    <Typography variant="h5" sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" } }}>
                                        今日/本周课程
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        舞蹈班级 → 学生列表 → 课后评价 → 家长报告
                                    </Typography>
                                </Box>
                                {!classID ? (
                                    <Alert severity="warning">
                                        当前老师账号没有分配班级，请先补齐老师班级信息。
                                    </Alert>
                                ) : null}
                                <Stack
                                    direction={{ xs: "column", md: "row" }}
                                    spacing={2}
                                    alignItems={{ xs: "stretch", md: "center" }}
                                    justifyContent="space-between"
                                >
                                    <Box
                                        role="button"
                                        tabIndex={0}
                                        onClick={openClassList}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter" || event.key === " ") {
                                                event.preventDefault();
                                                openClassList();
                                            }
                                        }}
                                        sx={{
                                            flex: 1,
                                            cursor: "pointer",
                                            borderRadius: 1,
                                            p: { xs: 1, sm: 0 },
                                            mx: { xs: -1, sm: 0 },
                                            WebkitTapHighlightColor: "transparent",
                                            '&:focus-visible': {
                                                outline: "2px solid #2e7d32",
                                                outlineOffset: 2,
                                            },
                                        }}
                                    >
                                        <Typography
                                            variant="h6"
                                            sx={{
                                                fontSize: { xs: "1.1rem", sm: "1.25rem" },
                                                color: "#1b5e20",
                                                textDecoration: "underline",
                                                textUnderlineOffset: "3px",
                                            }}
                                        >
                                            {courseName}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {subjectName} · {scheduleText}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            学生 {numberOfStudents} 人 · 进入后选择学生填写课后评价
                                        </Typography>
                                    </Box>
                                    <Button
                                        variant="contained"
                                        size="large"
                                        onClick={openClassList}
                                        fullWidth
                                        sx={{
                                            minHeight: 48,
                                            alignSelf: { xs: "stretch", md: "center" },
                                            width: { xs: "100%", md: "auto" },
                                            px: { md: 3 },
                                            flexShrink: 0,
                                        }}
                                    >
                                        查看学生列表
                                    </Button>
                                </Stack>
                            </Stack>
                        </Paper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Students} alt="Students" />
                            <Title>
                                Class Students
                            </Title>
                            <Data start={0} end={numberOfStudents} duration={2.5} />
                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Lessons} alt="Lessons" />
                            <Title>
                                {subjectID ? "Total Lessons" : "未分配科目"}
                            </Title>
                            <Data start={0} end={numberOfSessions} duration={5} />
                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Tests} alt="Tests" />
                            <Title>
                                Tests Taken
                            </Title>
                            <Data start={0} end={24} duration={4} />
                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Time} alt="Time" />
                            <Title>
                                Total Hours
                            </Title>
                            <Data start={0} end={30} duration={4} suffix="hrs"/>                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12}>
                        <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column' }}>
                            <SeeNotice />
                        </Paper>
                    </Grid>
                </Grid>
            </Container>
        </>
    )
}

const StyledPaper = styled(Paper)`
  padding: 16px;
  display: flex;
  flex-direction: column;
  height: 200px;
  justify-content: space-between;
  align-items: center;
  text-align: center;
`;

const Title = styled.p`
  font-size: 1.25rem;
`;

const Data = styled(CountUp)`
  font-size: calc(1.3rem + .6vw);
  color: green;
`;

export default TeacherHomePage
