import { Alert, Box, Button, Chip, Container, Grid, Paper, Stack, Typography } from '@mui/material'
import axios from 'axios';
import SeeNotice from '../../components/SeeNotice';
import CountUp from 'react-countup';
import styled from 'styled-components';
import Students from "../../assets/img1.png";
import Lessons from "../../assets/subjects.svg";
import Tests from "../../assets/assignment.svg";
import Time from "../../assets/time.svg";
import { getSubjectDetails } from '../../redux/sclassRelated/sclassHandle';
import { getTeacherDanceClasses } from '../../redux/danceClassRelated/danceClassHandle';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DanceWeeklyScheduleBoard from '../../components/DanceWeeklyScheduleBoard';

const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';
const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const WEEKDAY_INDEX = WEEKDAYS.reduce((acc, day, index) => ({ ...acc, [day]: index }), {});

const getClassName = (danceClass) => (
    danceClass?.danceClassName ||
    danceClass?.sclassName ||
    danceClass?.className ||
    danceClass?.name ||
    "已分配舞蹈班级"
);

const getId = (value) => {
    if (!value) return "";
    if (typeof value === "object") return value._id || value.id || "";
    return value;
};

const getSchoolName = (school) => {
    if (!school) return "";
    if (typeof school === "object") return school.schoolName || school.name || "";
    return String(school);
};

const normalizeTime = (value) => (
    typeof value === "string" && value.trim() ? value.trim().slice(0, 5) : ""
);

const getTodayDay = () => {
    const jsDay = new Date().getDay();
    return WEEKDAYS[jsDay === 0 ? 6 : jsDay - 1];
};

const getCurrentMinutes = () => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
};

const timeToMinutes = (time) => {
    const [hour, minute] = String(time || "").split(":").map((part) => Number(part));
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 0;
    return hour * 60 + minute;
};

const getClassScheduleSlots = (danceClass) => {
    const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
        ? danceClass.weeklyScheduleSlots
            .map((slot) => ({
                dayOfWeek: slot?.dayOfWeek || "",
                startTime: normalizeTime(slot?.startTime),
                endTime: normalizeTime(slot?.endTime),
            }))
            .filter((slot) => WEEKDAYS.includes(slot.dayOfWeek) && slot.startTime && slot.endTime)
        : [];

    if (weeklySlots.length > 0) return weeklySlots;

    const days = Array.isArray(danceClass?.scheduleDays)
        ? danceClass.scheduleDays.filter((day) => WEEKDAYS.includes(day))
        : [];
    const startTime = normalizeTime(danceClass?.startTime);
    const endTime = normalizeTime(danceClass?.endTime);

    if (days.length > 0 && startTime && endTime) {
        return days.map((dayOfWeek) => ({ dayOfWeek, startTime, endTime }));
    }

    return [];
};

const formatDanceClassSchedule = (danceClass) => {
    const slots = getClassScheduleSlots(danceClass);
    if (slots.length > 0) {
        return slots
            .map((slot) => `${slot.dayOfWeek} ${slot.startTime}-${slot.endTime}`)
            .join("；");
    }
    return "固定上课时间待设置";
};

const buildLocalScheduleEntries = (danceClasses, studentCounts) => (
    danceClasses.flatMap((danceClass) => {
        const classId = getId(danceClass);
        const slots = getClassScheduleSlots(danceClass);
        const schoolName = getSchoolName(danceClass?.school);
        const studentCountInfo = studentCounts[classId] || {};

        return slots.map((slot) => ({
            kind: "local",
            classId,
            className: getClassName(danceClass),
            danceClass,
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
            scheduleText: `${slot.dayOfWeek} ${slot.startTime}-${slot.endTime}`,
            schoolName,
            studentCount: studentCountInfo.count,
            studentCountStatus: studentCountInfo.status,
            subjectName: [danceClass?.danceStyle, danceClass?.level].filter(Boolean).join(" · ") || "少儿拉丁课程",
        }));
    }).sort((a, b) => (
        WEEKDAY_INDEX[a.dayOfWeek] - WEEKDAY_INDEX[b.dayOfWeek] ||
        a.startTime.localeCompare(b.startTime) ||
        a.className.localeCompare(b.className)
    ))
);

const findNextLocalEntry = (entries, todayDay) => {
    if (entries.length === 0) return null;

    const todayIndex = WEEKDAY_INDEX[todayDay] ?? 0;
    const nowMinutes = getCurrentMinutes();
    const ordered = entries
        .map((entry) => {
            const dayIndex = WEEKDAY_INDEX[entry.dayOfWeek] ?? 0;
            const offset = (dayIndex - todayIndex + 7) % 7;
            return { ...entry, sortOffset: offset };
        })
        .sort((a, b) => (
            a.sortOffset - b.sortOffset ||
            timeToMinutes(a.startTime) - timeToMinutes(b.startTime) ||
            a.className.localeCompare(b.className)
        ));

    return ordered.find((entry) => (
        entry.sortOffset > 0 || timeToMinutes(entry.endTime) >= nowMinutes
    )) || ordered[0];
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
    Array.isArray(snapshots)
        ? [...snapshots]
            .filter(isValidLessonSnapshot)
            .sort((a, b) => `${a.lessonDate} ${a.startTime}`.localeCompare(`${b.lessonDate} ${b.startTime}`))[0] || null
        : null
);

const getLessonSnapshotId = (snapshot) => (
    snapshot?.lessonSnapshotId ||
    snapshot?.snapshotId ||
    snapshot?._id ||
    snapshot?.id ||
    ""
);

const formatLessonSnapshotStudents = (snapshot) => {
    const studentIds = Array.isArray(snapshot?.studentIds) ? snapshot.studentIds : [];
    const studentNames = Array.isArray(snapshot?.studentNames) ? snapshot.studentNames.filter(Boolean) : [];
    const count = studentIds.length || studentNames.length;
    const names = studentNames.slice(0, 4).join("、");

    if (count > 0 && names) {
        return `学生 ${count} 人 · ${names}${studentNames.length > 4 ? "等" : ""}`;
    }
    if (count > 0) return `学生 ${count} 人`;
    return "";
};

const buildSnapshotEntry = (snapshot, assignedDanceClasses, studentCounts, todayLabel) => {
    if (!snapshot) return null;
    const classId = snapshot.classId || "";
    const matchedClass = assignedDanceClasses.find((danceClass) => String(getId(danceClass)) === String(classId));
    const startTime = normalizeTime(snapshot.startTime);
    const endTime = normalizeTime(snapshot.endTime);
    const studentText = formatLessonSnapshotStudents(snapshot);
    const studentCountInfo = studentCounts[classId] || {};

    return {
        kind: "snapshot",
        lessonSnapshot: snapshot,
        classId,
        className: snapshot.className || getClassName(matchedClass),
        dayOfWeek: todayLabel,
        startTime,
        endTime,
        scheduleText: [todayLabel, startTime && endTime ? `${startTime}-${endTime}` : ""].filter(Boolean).join(" "),
        schoolName: getSchoolName(snapshot.school || matchedClass?.school),
        studentText,
        studentCount: studentText ? undefined : studentCountInfo.count,
        studentCountStatus: studentText ? "ready" : studentCountInfo.status,
        subjectName: matchedClass?.danceStyle || "少儿拉丁课程",
        lessonStatus: snapshot.lessonStatus,
        teacherName: snapshot.teacherName || "",
        lessonSnapshotId: getLessonSnapshotId(snapshot),
    };
};

const buildClassNavigationPath = (entry) => {
    const params = new URLSearchParams();

    if (entry?.kind === "snapshot" && entry.lessonSnapshot) {
        const snapshot = entry.lessonSnapshot;
        if (snapshot.classId) params.set("classId", snapshot.classId);
        if (snapshot.className) params.set("className", snapshot.className);
        if (snapshot.lessonDate) params.set("lessonDate", snapshot.lessonDate);
        if (snapshot.startTime) params.set("startTime", snapshot.startTime);
        if (snapshot.endTime) params.set("endTime", snapshot.endTime);
        if (entry.lessonSnapshotId) params.set("lessonSnapshotId", entry.lessonSnapshotId);
        params.set("source", "lesson_snapshot");
    } else {
        if (entry?.classId) params.set("classId", entry.classId);
        if (entry?.className) params.set("className", entry.className);
        if (entry?.scheduleText) params.set("scheduleText", entry.scheduleText);
        if (entry?.schoolName) params.set("schoolName", entry.schoolName);
        params.set("source", "local_fallback");
    }

    const query = params.toString();
    return query ? `/Teacher/class?${query}` : "/Teacher/class";
};

const buildTrainingRecordPath = (entry) => {
    const params = new URLSearchParams();
    if (entry?.classId) params.set("classId", entry.classId);
    if (entry?.className) params.set("className", entry.className);
    const query = params.toString();
    return query ? `/Teacher/training-record?${query}` : "/Teacher/training-record";
};

const formatStudentCount = (entry) => {
    if (entry?.studentText) return entry.studentText;
    if (typeof entry?.studentCount === "number") return `学生 ${entry.studentCount} 人`;
    if (entry?.studentCountStatus === "loading") return "学生人数确认中";
    return "学生人数待确认";
};

const TeacherHomePage = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [lessonSnapshotLoading, setLessonSnapshotLoading] = useState(false);
    const [lessonSnapshotError, setLessonSnapshotError] = useState("");
    const [todayLessonSnapshots, setTodayLessonSnapshots] = useState([]);
    const [weekLessonSnapshots, setWeekLessonSnapshots] = useState([]);
    const [classStudentCounts, setClassStudentCounts] = useState({});

    const { currentUser } = useSelector((state) => state.user);
    const { subjectDetails } = useSelector((state) => state.sclass);
    const { danceClassesList } = useSelector((state) => state.danceClass);

    const teacherID = getId(currentUser);
    const teacherKey = teacherID || currentUser?.email || currentUser?.username || currentUser?.name || "";
    const teacherDisplayName = currentUser?.name || currentUser?.teacherName || currentUser?.username || "当前老师";
    const teacherEmail = currentUser?.email || currentUser?.username || "";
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
    const assignedClassIds = useMemo(
        () => assignedDanceClasses.map((danceClass) => getId(danceClass)).filter(Boolean),
        [assignedDanceClasses]
    );
    const assignedClassKey = assignedClassIds.join("|");

    useEffect(() => {
        if (assignedClassIds.length === 0) {
            setClassStudentCounts({});
            return undefined;
        }

        let isMounted = true;
        setClassStudentCounts((current) => {
            const next = { ...current };
            assignedClassIds.forEach((classId) => {
                next[classId] = current[classId] || { status: "loading" };
            });
            return next;
        });

        Promise.all(assignedClassIds.map(async (classId) => {
            try {
                const result = await axios.get(`${API}/DanceClass/Students/${classId}`);
                const count = Array.isArray(result.data) ? result.data.length : undefined;
                return [classId, Number.isFinite(count) ? { count, status: "ready" } : { status: "failed" }];
            } catch (error) {
                return [classId, { status: "failed" }];
            }
        })).then((entries) => {
            if (!isMounted) return;
            setClassStudentCounts(Object.fromEntries(entries));
        });

        return () => {
            isMounted = false;
        };
    }, [assignedClassKey, assignedClassIds]);

    const todayDay = getTodayDay();
    const localScheduleEntries = useMemo(
        () => buildLocalScheduleEntries(assignedDanceClasses, classStudentCounts),
        [assignedDanceClasses, classStudentCounts]
    );
    const todayLocalEntries = useMemo(
        () => localScheduleEntries.filter((entry) => entry.dayOfWeek === todayDay),
        [localScheduleEntries, todayDay]
    );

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

    const todaySnapshotEntry = useMemo(
        () => buildSnapshotEntry(todayLessonSnapshot, assignedDanceClasses, classStudentCounts, "今天"),
        [todayLessonSnapshot, assignedDanceClasses, classStudentCounts]
    );
    const weekSnapshotEntry = useMemo(
        () => buildSnapshotEntry(weekLessonSnapshot, assignedDanceClasses, classStudentCounts, "本周"),
        [weekLessonSnapshot, assignedDanceClasses, classStudentCounts]
    );
    const nextLocalEntry = useMemo(
        () => findNextLocalEntry(localScheduleEntries, todayDay),
        [localScheduleEntries, todayDay]
    );

    const nextLessonEntry = todaySnapshotEntry || weekSnapshotEntry || nextLocalEntry;
    const hasTodayCourse = Boolean(todaySnapshotEntry || todayLocalEntries.length > 0);
    const numberOfStudents = Object.values(classStudentCounts).reduce((total, item) => (
        total + (Number.isFinite(item?.count) ? item.count : 0)
    ), 0);
    const numberOfSessions = subjectDetails?.sessions || 0;

    const openClassEntry = (entry) => {
        navigate(buildClassNavigationPath(entry));
    };

    const openTrainingEntry = (entry) => {
        navigate(buildTrainingRecordPath(entry));
    };

    const openDanceClass = (danceClass, slot) => {
        const classId = getId(danceClass);
        const entry = {
            kind: "local",
            classId,
            className: getClassName(danceClass),
            scheduleText: slot ? `${slot.dayOfWeek} ${slot.startTime}-${slot.endTime}` : formatDanceClassSchedule(danceClass),
            schoolName: getSchoolName(danceClass?.school),
        };
        openClassEntry(entry);
    };

    const openDanceClassTraining = (danceClass) => {
        openTrainingEntry({
            classId: getId(danceClass),
            className: getClassName(danceClass),
        });
    };

    return (
        <>
            <Container maxWidth="lg" sx={{ mt: { xs: 2, sm: 4 }, mb: 4, px: { xs: 1, sm: 3 } }}>
                <Grid container spacing={2}>
                    <Grid item xs={12}>
                        <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, borderLeft: "4px solid #2e7d32" }}>
                            <Stack spacing={1.5}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
                                    <Box>
                                        <Typography variant="h5" sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" }, fontWeight: 800 }}>
                                            今日课程
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            今天上什么课、点哪里、课后怎么反馈
                                        </Typography>
                                    </Box>
                                    <Chip size="small" color={hasTodayCourse ? "success" : "default"} label={hasTodayCourse ? "今天有课" : "今日暂无课程"} />
                                </Box>

                                {!teacherKey || assignedDanceClasses.length === 0 ? (
                                    <Alert severity="warning">
                                        <Stack spacing={0.5}>
                                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                                当前老师账号暂未关联舞蹈班级。
                                            </Typography>
                                            <Typography variant="body2">
                                                当前老师：{teacherDisplayName}{teacherEmail ? ` / 账号邮箱：${teacherEmail}` : ""}
                                            </Typography>
                                            <Typography variant="body2">
                                                请 Admin 到舞蹈班级详情中确认授课老师是否选择了当前账号。
                                            </Typography>
                                        </Stack>
                                    </Alert>
                                ) : null}

                                {lessonSnapshotLoading ? (
                                    <Alert severity="info">正在同步今日课程…</Alert>
                                ) : null}
                                {!lessonSnapshotLoading && lessonSnapshotError ? (
                                    <Alert severity="info">{lessonSnapshotError}</Alert>
                                ) : null}
                                {!lessonSnapshotLoading && !lessonSnapshotError && !hasTodayCourse && nextLessonEntry ? (
                                    <Alert severity="info">今日暂无课程，已突出显示本周下一节课。</Alert>
                                ) : null}

                                {nextLessonEntry ? (
                                    <Paper variant="outlined" sx={{ p: { xs: 1.25, sm: 1.75 }, bgcolor: "#fbfff8", borderColor: "#cfe4d1" }}>
                                        <Stack spacing={1.25}>
                                            <Typography variant="overline" sx={{ color: "#1b5e20", fontWeight: 800, lineHeight: 1 }}>
                                                下一节课
                                            </Typography>
                                            <Box>
                                                <Typography variant="h5" sx={{ fontSize: { xs: "1.3rem", sm: "1.65rem" }, fontWeight: 800, color: "#123f1f", wordBreak: "break-word" }}>
                                                    {nextLessonEntry.scheduleText || "固定上课时间待设置"}
                                                </Typography>
                                                <Typography variant="h6" sx={{ fontSize: { xs: "1.1rem", sm: "1.3rem" }, fontWeight: 800, mt: 0.5, wordBreak: "break-word" }}>
                                                    {nextLessonEntry.className}
                                                </Typography>
                                            </Box>
                                            <Stack spacing={0.5}>
                                                <Typography variant="body2" color="text.secondary">
                                                    {nextLessonEntry.subjectName || "少儿拉丁课程"}
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    校区：{nextLessonEntry.schoolName || "校区待确认"}
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    {formatStudentCount(nextLessonEntry)}
                                                </Typography>
                                                {nextLessonEntry.teacherName ? (
                                                    <Typography variant="body2" color="text.secondary">
                                                        老师：{nextLessonEntry.teacherName}
                                                    </Typography>
                                                ) : null}
                                                {nextLessonEntry.lessonStatus && nextLessonEntry.lessonStatus !== "scheduled" ? (
                                                    <Typography variant="body2" color="warning.main">
                                                        课程状态：{nextLessonEntry.lessonStatus}
                                                    </Typography>
                                                ) : null}
                                            </Stack>
                                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                                <Button
                                                    type="button"
                                                    variant="contained"
                                                    size="large"
                                                    fullWidth
                                                    onClick={() => openClassEntry(nextLessonEntry)}
                                                    sx={{ minHeight: 48 }}
                                                >
                                                    进入班级
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outlined"
                                                    size="large"
                                                    fullWidth
                                                    onClick={() => openTrainingEntry(nextLessonEntry)}
                                                    sx={{ minHeight: 48 }}
                                                >
                                                    课后评价
                                                </Button>
                                            </Stack>
                                        </Stack>
                                    </Paper>
                                ) : null}

                                {todayLocalEntries.length > 1 ? (
                                    <Box sx={{ pt: 0.5 }}>
                                        <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.75 }}>
                                            今日其他课程
                                        </Typography>
                                        <Stack spacing={0.75}>
                                            {todayLocalEntries
                                                .filter((entry) => entry.classId !== nextLessonEntry?.classId || entry.startTime !== nextLessonEntry?.startTime)
                                                .slice(0, 3)
                                                .map((entry) => (
                                                    <Paper key={`${entry.classId}-${entry.startTime}`} variant="outlined" sx={{ p: 1, bgcolor: "white" }}>
                                                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                                            {entry.startTime}-{entry.endTime} · {entry.className}
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary">
                                                            {entry.schoolName || "校区待确认"} · {formatStudentCount(entry)}
                                                        </Typography>
                                                    </Paper>
                                                ))}
                                        </Stack>
                                    </Box>
                                ) : null}
                            </Stack>
                        </Paper>
                    </Grid>

                    <Grid item xs={12}>
                        <DanceWeeklyScheduleBoard
                            danceClasses={assignedDanceClasses}
                            title="本周课程"
                            subtitle="每一条上课时间独立显示，今天的课程会高亮。"
                            emptyText="当前老师账号暂未关联舞蹈班级。请 Admin 到舞蹈班级详情中确认授课老师是否选择了当前账号。"
                            currentDay={todayDay}
                            onClassClick={openDanceClass}
                            renderActions={(danceClass, slot) => (
                                <Stack direction={{ xs: "column", sm: "row" }} spacing={0.75}>
                                    <Button
                                        type="button"
                                        size="small"
                                        variant="contained"
                                        onClick={() => openDanceClass(danceClass, slot)}
                                    >
                                        进入班级
                                    </Button>
                                    <Button
                                        type="button"
                                        size="small"
                                        variant="outlined"
                                        onClick={() => openDanceClassTraining(danceClass)}
                                    >
                                        课后评价
                                    </Button>
                                </Stack>
                            )}
                        />
                    </Grid>

                    <Grid item xs={12}>
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>
                            我的班级入口
                        </Typography>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Students} alt="Students" />
                            <Title>
                                班级学生
                            </Title>
                            <Data start={0} end={numberOfStudents} duration={2.5} />
                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Lessons} alt="Lessons" />
                            <Title>
                                {subjectID ? "课程节次" : "未分配科目"}
                            </Title>
                            <Data start={0} end={numberOfSessions} duration={5} />
                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Tests} alt="Tests" />
                            <Title>
                                课堂反馈
                            </Title>
                            <Data start={0} end={24} duration={4} />
                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Time} alt="Time" />
                            <Title>
                                课时统计
                            </Title>
                            <Data start={0} end={30} duration={4} suffix="hrs" />
                        </StyledPaper>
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
