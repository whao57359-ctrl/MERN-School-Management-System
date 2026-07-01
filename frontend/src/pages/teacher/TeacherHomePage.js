import { Alert, Box, Button, Container, Grid, Paper, Stack, Typography } from '@mui/material'
import axios from 'axios';
import SeeNotice from '../../components/SeeNotice';
import CountUp from 'react-countup';
import styled from 'styled-components';
import Students from "../../assets/img1.png";
import Lessons from "../../assets/subjects.svg";
import Tests from "../../assets/assignment.svg";
import Time from "../../assets/time.svg";
import { getSubjectDetails } from '../../redux/sclassRelated/sclassHandle';
import { getDanceClassStudents, getTeacherDanceClasses } from '../../redux/danceClassRelated/danceClassHandle';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';

const getClassName = (danceClass) => (
    danceClass?.danceClassName ||
    danceClass?.sclassName ||
    danceClass?.className ||
    danceClass?.name ||
    "已分配舞蹈班级"
);

const formatDanceClassSchedule = (danceClass) => {
    const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
        ? danceClass.weeklyScheduleSlots.filter((slot) => slot?.dayOfWeek && slot?.startTime && slot?.endTime)
        : [];

    if (weeklySlots.length > 0) {
        return weeklySlots
            .map((slot) => `每${slot.dayOfWeek} ${slot.startTime.slice(0, 5)}-${slot.endTime.slice(0, 5)}`)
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

const isValidLessonSnapshot = (snapshot) => (
    snapshot &&
    typeof snapshot === "object" &&
    typeof snapshot.className === "string" &&
    snapshot.className.trim() &&
    typeof snapshot.lessonDate === "string" &&
    snapshot.lessonDate.trim() &&
    typeof snapshot.startTime === "string" &&
    snapshot.startTime.trim() &&
    typeof snapshot.endTime === "string" &&
    snapshot.endTime.trim()
);

const getFirstValidLessonSnapshot = (snapshots) => (
    Array.isArray(snapshots) ? snapshots.find(isValidLessonSnapshot) : null
);

const formatLessonSnapshotSchedule = (snapshot) => {
    if (!snapshot) return "";
    const start = typeof snapshot.startTime === "string" ? snapshot.startTime.slice(0, 5) : "";
    const end = typeof snapshot.endTime === "string" ? snapshot.endTime.slice(0, 5) : "";
    return [snapshot.lessonDate, start && end ? `${start}-${end}` : ""].filter(Boolean).join(" ");
};

const formatLessonSnapshotStudents = (snapshot) => {
    const studentIds = Array.isArray(snapshot?.studentIds) ? snapshot.studentIds : [];
    const studentNames = Array.isArray(snapshot?.studentNames) ? snapshot.studentNames.filter(Boolean) : [];
    const count = studentIds.length || studentNames.length;
    const names = studentNames.slice(0, 4).join("、");

    if (count > 0 && names) {
        return `学生 ${count} 人 · ${names}${studentNames.length > 4 ? "等" : ""}`;
    }
    return `学生 ${count} 人`;
};

const getLessonSnapshotId = (snapshot) => (
    snapshot?.lessonSnapshotId ||
    snapshot?.snapshotId ||
    snapshot?._id ||
    snapshot?.id ||
    ""
);

const buildClassNavigationPath = ({ lessonSnapshot, fallbackClassId, fallbackClassName, fallbackScheduleText, fallbackSchoolName }) => {
    const params = new URLSearchParams();

    if (lessonSnapshot) {
        if (lessonSnapshot.classId) params.set("classId", lessonSnapshot.classId);
        if (lessonSnapshot.className) params.set("className", lessonSnapshot.className);
        if (lessonSnapshot.lessonDate) params.set("lessonDate", lessonSnapshot.lessonDate);
        if (lessonSnapshot.startTime) params.set("startTime", lessonSnapshot.startTime);
        if (lessonSnapshot.endTime) params.set("endTime", lessonSnapshot.endTime);
        const lessonSnapshotId = getLessonSnapshotId(lessonSnapshot);
        if (lessonSnapshotId) params.set("lessonSnapshotId", lessonSnapshotId);
        params.set("source", "lesson_snapshot");
    } else {
        if (fallbackClassId) params.set("classId", fallbackClassId);
        if (fallbackClassName) params.set("className", fallbackClassName);
        if (fallbackScheduleText) params.set("scheduleText", fallbackScheduleText);
        if (fallbackSchoolName) params.set("schoolName", fallbackSchoolName);
        params.set("source", "local_fallback");
    }

    const query = params.toString();
    return query ? `/Teacher/class?${query}` : "/Teacher/class";
};

const getId = (value) => {
    if (!value) return "";
    if (typeof value === "object") return value._id || value.id || "";
    return value;
};

const getSchoolName = (school) => {
    if (!school) return "";
    if (typeof school === "object") return school.schoolName || school.name || "";
    return "";
};

const ClassEntryBox = ({ children, onClick }) => (
    <Box
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick();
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
        {children}
    </Box>
);

const TeacherHomePage = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [lessonSnapshotLoading, setLessonSnapshotLoading] = useState(false);
    const [lessonSnapshotError, setLessonSnapshotError] = useState("");
    const [todayLessonSnapshots, setTodayLessonSnapshots] = useState([]);
    const [weekLessonSnapshots, setWeekLessonSnapshots] = useState([]);

    const { currentUser } = useSelector((state) => state.user);
    const { subjectDetails } = useSelector((state) => state.sclass);
    const { danceClassesList, danceClassStudents } = useSelector((state) => state.danceClass);

    const classID = getId(currentUser?.teachSclass);
    const teacherID = getId(currentUser);
    const teacherKey = teacherID || currentUser?.email || currentUser?.username || currentUser?.name || "";
    const subjectID = getId(currentUser?.teachSubject);

    useEffect(() => {
        if (subjectID) {
            dispatch(getSubjectDetails(subjectID, "Subject"));
        }
        if (teacherKey) {
            dispatch(getTeacherDanceClasses(currentUser));
        }
    }, [dispatch, subjectID, teacherKey, currentUser]);

    useEffect(() => {
        let isMounted = true;

        const loadLessonSnapshots = async () => {
            setLessonSnapshotLoading(true);
            setLessonSnapshotError("");

            try {
                const result = await axios.get(`${API}/Teacher/LessonSnapshots`);
                const payload = result.data || {};

                if (!payload.success) {
                    throw new Error("lesson_snapshot_unavailable");
                }

                if (!isMounted) return;
                setTodayLessonSnapshots(Array.isArray(payload.data?.today) ? payload.data.today : []);
                setWeekLessonSnapshots(Array.isArray(payload.data?.week) ? payload.data.week : []);
            } catch (error) {
                if (!isMounted) return;
                setTodayLessonSnapshots([]);
                setWeekLessonSnapshots([]);
                setLessonSnapshotError("课程快照暂不可用，已显示本地班级入口");
            } finally {
                if (isMounted) {
                    setLessonSnapshotLoading(false);
                }
            }
        };

        loadLessonSnapshots();

        return () => {
            isMounted = false;
        };
    }, []);

    const assignedDanceClasses = useMemo(
        () => (Array.isArray(danceClassesList) ? danceClassesList : []),
        [danceClassesList]
    );
    const primaryAssignedClass = assignedDanceClasses[0] || null;
    const primaryAssignedClassId = getId(primaryAssignedClass);
    const assignedClassIds = useMemo(
        () => assignedDanceClasses.map((danceClass) => getId(danceClass)).filter(Boolean),
        [assignedDanceClasses]
    );
    const numberOfStudents = Array.isArray(danceClassStudents) ? danceClassStudents.length : 0;
    const numberOfSessions = subjectDetails?.sessions || 0;
    const teacherClass = primaryAssignedClass || (typeof currentUser?.teachSclass === "object" ? currentUser.teachSclass : null);
    const studentDanceClass = Array.isArray(danceClassStudents)
        ? danceClassStudents.find((student) => typeof student?.danceClass === "object")?.danceClass
        : null;
    const courseClass = studentDanceClass || teacherClass;
    useEffect(() => {
        if (primaryAssignedClassId) {
            dispatch(getDanceClassStudents(primaryAssignedClassId));
        }
    }, [dispatch, primaryAssignedClassId]);

    const todayLessonSnapshot = useMemo(
        () => getFirstValidLessonSnapshot(todayLessonSnapshots.filter((snapshot) => (
            snapshot?.classId && assignedClassIds.includes(String(snapshot.classId))
        ))),
        [todayLessonSnapshots, assignedClassIds]
    );
    const weekLessonSnapshot = useMemo(
        () => getFirstValidLessonSnapshot(weekLessonSnapshots.filter((snapshot) => (
            snapshot?.classId && assignedClassIds.includes(String(snapshot.classId))
        ))),
        [weekLessonSnapshots, assignedClassIds]
    );
    const activeLessonSnapshot = todayLessonSnapshot || weekLessonSnapshot;
    const hasWeekLessonSnapshot = Boolean(weekLessonSnapshot);
    const courseName = activeLessonSnapshot?.className || getClassName(courseClass);
    const scheduleText = activeLessonSnapshot
        ? formatLessonSnapshotSchedule(activeLessonSnapshot)
        : formatDanceClassSchedule(courseClass);
    const subjectName = subjectDetails?.subName || courseClass?.danceStyle || "少儿拉丁课程";
    const danceClassCards = assignedDanceClasses;
    const snapshotStudentText = activeLessonSnapshot ? formatLessonSnapshotStudents(activeLessonSnapshot) : "";
    const lessonStatus = activeLessonSnapshot?.lessonStatus;
    const isNonScheduledLesson = lessonStatus && lessonStatus !== "scheduled";
    const openClassList = () => {
        navigate(buildClassNavigationPath({
            lessonSnapshot: activeLessonSnapshot,
            fallbackClassId: primaryAssignedClassId || classID,
            fallbackClassName: courseName,
            fallbackScheduleText: scheduleText,
            fallbackSchoolName: getSchoolName(courseClass?.school),
        }));
    };
    const openDanceClass = (danceClass) => {
        const className = getClassName(danceClass);
        const classScheduleText = formatDanceClassSchedule(danceClass);
        const schoolName = getSchoolName(danceClass?.school);

        navigate(buildClassNavigationPath({
            lessonSnapshot: null,
            fallbackClassId: getId(danceClass),
            fallbackClassName: className,
            fallbackScheduleText: classScheduleText,
            fallbackSchoolName: schoolName,
        }));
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
                                {!teacherKey || danceClassCards.length === 0 ? (
                                    <Alert severity="warning">
                                        暂无分配班级，请联系 Admin 在班级详情中设置授课教师。
                                    </Alert>
                                ) : null}
                                {lessonSnapshotLoading ? (
                                    <Alert severity="info">正在同步今日课程…</Alert>
                                ) : null}
                                {!lessonSnapshotLoading && lessonSnapshotError ? (
                                    <Alert severity="info">{lessonSnapshotError}</Alert>
                                ) : null}
                                {!lessonSnapshotLoading && !lessonSnapshotError && !todayLessonSnapshot && hasWeekLessonSnapshot ? (
                                    <Alert severity="info">今日暂无课程，已显示本周下一节课程。</Alert>
                                ) : null}
                                {!lessonSnapshotLoading && !lessonSnapshotError && !activeLessonSnapshot && danceClassCards.length > 0 ? (
                                    <Alert severity="info">今日暂无课程，已显示本地班级入口。</Alert>
                                ) : null}
                                {activeLessonSnapshot ? (
                                    <Stack
                                        direction={{ xs: "column", md: "row" }}
                                        spacing={2}
                                        alignItems={{ xs: "stretch", md: "center" }}
                                        justifyContent="space-between"
                                    >
                                        <ClassEntryBox onClick={openClassList}>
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
                                                {snapshotStudentText || `学生 ${numberOfStudents} 人`} · 进入后选择学生填写课后评价
                                            </Typography>
                                            {activeLessonSnapshot?.teacherName ? (
                                                <Typography variant="body2" color="text.secondary">
                                                    老师：{activeLessonSnapshot.teacherName}
                                                </Typography>
                                            ) : null}
                                            {isNonScheduledLesson ? (
                                                <Typography variant="body2" color="warning.main">
                                                    课程状态：{lessonStatus}
                                                </Typography>
                                            ) : null}
                                        </ClassEntryBox>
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
                                ) : null}
                                {danceClassCards.length > 0 ? (
                                    <Stack spacing={1.25}>
                                        {danceClassCards.map((danceClass) => {
                                            const className = getClassName(danceClass);
                                            const classScheduleText = formatDanceClassSchedule(danceClass);
                                            return (
                                                <Stack
                                                    key={getId(danceClass) || className}
                                                    direction={{ xs: "column", md: "row" }}
                                                    spacing={2}
                                                    alignItems={{ xs: "stretch", md: "center" }}
                                                    justifyContent="space-between"
                                                    sx={{ borderTop: "1px solid #e0e0e0", pt: 1.25 }}
                                                >
                                                    <ClassEntryBox onClick={() => openDanceClass(danceClass)}>
                                                        <Typography
                                                            variant="h6"
                                                            sx={{
                                                                fontSize: { xs: "1.1rem", sm: "1.25rem" },
                                                                color: "#1b5e20",
                                                                textDecoration: "underline",
                                                                textUnderlineOffset: "3px",
                                                            }}
                                                        >
                                                            {className}
                                                        </Typography>
                                                        <Typography variant="body2" color="text.secondary">
                                                            {(danceClass?.danceStyle || subjectName)} · {classScheduleText}
                                                        </Typography>
                                                        {getSchoolName(danceClass?.school) ? (
                                                            <Typography variant="body2" color="text.secondary">
                                                                学校/校区：{getSchoolName(danceClass.school)}
                                                            </Typography>
                                                        ) : null}
                                                        <Typography variant="body2" color="text.secondary">
                                                            进入后选择学生填写课后评价
                                                        </Typography>
                                                    </ClassEntryBox>
                                                    <Button
                                                        variant="contained"
                                                        size="large"
                                                        onClick={() => openDanceClass(danceClass)}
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
                                            );
                                        })}
                                    </Stack>
                                ) : null}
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
