import { Box, Button, ButtonBase, Container, Dialog, DialogContent, Grid, IconButton, Paper, Slide, Stack, Typography } from '@mui/material'
import axios from 'axios';
import { getSubjectDetails } from '../../redux/sclassRelated/sclassHandle';
import { getTeacherDanceClasses } from '../../redux/danceClassRelated/danceClassHandle';
import API from '../../config/api';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CloseIcon from '@mui/icons-material/Close';
import {
    getStablePresetColor,
    getTeacherFriendlyError,
    teacherMobileContextCapsuleSx,
    teacherMobilePrimaryButtonSx,
    teacherMobileSecondaryButtonSx,
    teacherMobileTokens,
    TeacherStateNotice,
} from './TeacherMobileShell';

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

const getTeacherIdentity = (teacher) => {
    if (!teacher) {
        return { id: "", email: "", name: "", key: "" };
    }

    const id = getId(teacher);
    const email = teacher.email || teacher.username || "";
    const name = teacher.name || teacher.teacherName || "";

    return {
        id,
        email,
        name,
        key: email || id || name,
    };
};

const getSchoolName = (school) => {
    if (!school) return "";
    if (typeof school === "object") return school.schoolName || school.name || "";
    return String(school);
};

const getLessonStatusLabel = (status) => ({
    scheduled: "待上课",
    in_progress: "进行中",
    completed: "已完成",
    cancelled: "已取消",
    postponed: "已调整",
}[status] || "状态待确认");

const normalizeTime = (value) => (
    typeof value === "string" && value.trim() ? value.trim().slice(0, 5) : ""
);

const getTodayDay = () => {
    const jsDay = new Date().getDay();
    return WEEKDAYS[jsDay === 0 ? 6 : jsDay - 1];
};

const getTodayDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const getWeekDateNumbers = () => {
    const today = new Date();
    const jsDay = today.getDay();
    const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
    const monday = new Date(today);
    monday.setDate(today.getDate() + mondayOffset);

    return WEEKDAYS.reduce((acc, day, index) => {
        const date = new Date(monday);
        date.setDate(monday.getDate() + index);
        acc[day] = date.getDate();
        return acc;
    }, {});
};

const getWeekDateStrings = () => {
    const today = new Date();
    const jsDay = today.getDay();
    const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
    const monday = new Date(today);
    monday.setDate(today.getDate() + mondayOffset);
    return WEEKDAYS.reduce((acc, day, index) => {
        const date = new Date(monday);
        date.setDate(monday.getDate() + index);
        acc[day] = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
        return acc;
    }, {});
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
        scheduleId: snapshot.scheduleId || "",
    };
};

const buildClassNavigationPath = (entry, selectedDate = '') => {
    const params = new URLSearchParams();

    if (entry?.kind === "snapshot" && entry.lessonSnapshot) {
        const snapshot = entry.lessonSnapshot;
        if (snapshot.classId) params.set("classId", snapshot.classId);
        if (snapshot.className) params.set("className", snapshot.className);
        if (snapshot.lessonDate) params.set("lessonDate", snapshot.lessonDate);
        if (snapshot.startTime) params.set("startTime", snapshot.startTime);
        if (snapshot.endTime) params.set("endTime", snapshot.endTime);
        if (entry.lessonSnapshotId) params.set("lessonSnapshotId", entry.lessonSnapshotId);
        if (entry.scheduleId) params.set("scheduleId", entry.scheduleId);
        params.set("source", "lesson_snapshot");
    } else {
        if (entry?.classId) params.set("classId", entry.classId);
        if (entry?.className) params.set("className", entry.className);
        if (entry?.startTime) params.set("startTime", entry.startTime);
        if (entry?.endTime) params.set("endTime", entry.endTime);
        if (entry?.scheduleText) params.set("scheduleText", entry.scheduleText);
        if (entry?.schoolName) params.set("schoolName", entry.schoolName);
        if (selectedDate) params.set("lessonDate", selectedDate);
        params.set("source", "local_fallback");
    }

    const query = params.toString();
    return query ? `/Teacher/class?${query}` : "/Teacher/class";
};

const buildTrainingRecordPath = (entry, selectedDate = '') => {
    const params = new URLSearchParams();
    if (entry?.classId) params.set("classId", entry.classId);
    if (entry?.className) params.set("className", entry.className);
    if (entry?.kind === "snapshot" && entry.lessonSnapshot) {
        const snapshot = entry.lessonSnapshot;
        if (snapshot.lessonDate) params.set("lessonDate", snapshot.lessonDate);
        if (snapshot.startTime) params.set("startTime", snapshot.startTime);
        if (snapshot.endTime) params.set("endTime", snapshot.endTime);
        if (entry.scheduleText) params.set("scheduleText", entry.scheduleText);
        if (entry.lessonSnapshotId) params.set("lessonSnapshotId", entry.lessonSnapshotId);
        if (entry.scheduleId) params.set("scheduleId", entry.scheduleId);
        params.set("source", "lesson_snapshot");
    } else {
        if (entry?.startTime) params.set("startTime", entry.startTime);
        if (entry?.endTime) params.set("endTime", entry.endTime);
        if (entry?.scheduleText) params.set("scheduleText", entry.scheduleText);
        if (entry?.schoolName) params.set("schoolName", entry.schoolName);
        if (selectedDate) params.set("lessonDate", selectedDate);
        if (entry?.classId || entry?.className || entry?.scheduleText) {
            params.set("source", "local_fallback");
        }
    }
    const query = params.toString();
    return query ? `/Teacher/training-record?${query}` : "/Teacher/training-record";
};

const formatStudentCount = (entry) => {
    if (entry?.studentText) return entry.studentText;
    if (typeof entry?.studentCount === "number") return `学生 ${entry.studentCount} 人`;
    if (entry?.studentCountStatus === "loading") return "学生人数确认中";
    return "学生人数待确认";
};

const getWeekCalendarDays = (entries, todayDay) => {
    const dateNumbers = getWeekDateNumbers();
    const dateStrings = getWeekDateStrings();
    return (
    WEEKDAYS.map((day) => {
        const dayEntries = entries.filter((entry) => (
            entry.dayOfWeek === day && (!entry.lessonDate || entry.lessonDate === dateStrings[day])
        ));
        return {
            day,
            dateNumber: dateNumbers[day],
            isToday: day === todayDay,
            entries: dayEntries,
        };
    })
    );
};

const buildPrivateScheduleEntries = (schedules) => (
    (Array.isArray(schedules) ? schedules : []).map((schedule) => {
        const lessonDate = schedule?.lessonDate || "";
        const parsed = lessonDate ? new Date(`${lessonDate}T12:00:00`) : null;
        if (!parsed || Number.isNaN(parsed.getTime())) return null;
        return {
            kind: "private",
            privateLesson: true,
            classId: `private-${getId(schedule)}`,
            scheduleId: getId(schedule),
            className: `${schedule.studentName || schedule.student?.name || "学生"} · 私教课`,
            studentName: schedule.studentName || schedule.student?.name || "学生",
            studentText: "1 名学生",
            dayOfWeek: WEEKDAYS[(parsed.getDay() + 6) % 7],
            lessonDate,
            startTime: schedule.startTime || "",
            endTime: schedule.endTime || "",
            scheduleText: `${WEEKDAYS[(parsed.getDay() + 6) % 7]} ${schedule.startTime || ""}-${schedule.endTime || ""}`,
            schoolName: schedule.school?.schoolName || schedule.school?.name || "校区待确认",
            subjectName: "私教课",
            lessonStatus: schedule.status === "approved" ? "completed" : "scheduled",
        };
    }).filter(Boolean)
);

const getDayFromDateParam = () => {
    const raw = new URLSearchParams(window.location.search).get('date');
    if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return getTodayDay();
    const parsed = new Date(`${raw}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) return getTodayDay();
    return WEEKDAYS[(parsed.getDay() + 6) % 7];
};

const setSelectedDayQuery = (day, selectedDate) => {
    const now = new Date();
    const currentWeekday = now.getDay() || 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - currentWeekday + 1);
    const target = selectedDate instanceof Date ? new Date(selectedDate) : new Date(monday);
    if (!(selectedDate instanceof Date)) target.setDate(monday.getDate() + WEEKDAY_INDEX[day]);
    const params = new URLSearchParams(window.location.search);
    params.set('date', `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`);
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
};

const TeacherHomePage = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [lessonSnapshotLoading, setLessonSnapshotLoading] = useState(false);
    const [lessonSnapshotError, setLessonSnapshotError] = useState("");
    const [todayLessonSnapshots, setTodayLessonSnapshots] = useState([]);
    const [teacherClassFallback, setTeacherClassFallback] = useState([]);
    const [teacherClassFallbackLoading, setTeacherClassFallbackLoading] = useState(false);
    const [teacherClassFallbackError, setTeacherClassFallbackError] = useState("");
    const [classStudentCounts, setClassStudentCounts] = useState({});
    const [classSessionReports, setClassSessionReports] = useState([]);
    const [privateLessonSchedules, setPrivateLessonSchedules] = useState([]);
    const [privateLessonError, setPrivateLessonError] = useState("");
    const [classSessionReportError, setClassSessionReportError] = useState("");
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [calendarMonth, setCalendarMonth] = useState(() => new Date());
    const [selectedCalendarDay, setSelectedCalendarDay] = useState(getDayFromDateParam);

    useEffect(() => {
        const syncSelectedDay = () => setSelectedCalendarDay(getDayFromDateParam());
        window.addEventListener('popstate', syncSelectedDay);
        return () => window.removeEventListener('popstate', syncSelectedDay);
    }, []);

    const { currentUser } = useSelector((state) => state.user);
    const { danceClassesList } = useSelector((state) => state.danceClass);

    const teacherIdentity = useMemo(() => getTeacherIdentity(currentUser), [currentUser]);
    const teacherID = teacherIdentity.id;
    const teacherKey = teacherIdentity.key;
    const teacherDisplayName = teacherIdentity.name || teacherIdentity.email || "当前老师";
    const teacherEmail = teacherIdentity.email;
    const subjectID = getId(currentUser?.teachSubject);
    const todayReportDate = getTodayDateString();
    const teacherAuthConfig = useMemo(
        () => (currentUser?.token ? { headers: { Authorization: `Bearer ${currentUser.token}` } } : {}),
        [currentUser?.token]
    );

    useEffect(() => {
        if (subjectID) {
            dispatch(getSubjectDetails(subjectID, "Subject"));
        }
        if (teacherKey) {
            dispatch(getTeacherDanceClasses(currentUser));
        }
    }, [dispatch, subjectID, teacherKey, currentUser]);

    useEffect(() => {
        if (!teacherKey) {
            setTeacherClassFallback([]);
            setTeacherClassFallbackLoading(false);
            setTeacherClassFallbackError("");
            return undefined;
        }

        let isMounted = true;
        setTeacherClassFallbackLoading(true);
        setTeacherClassFallbackError("");
        axios.get(`${API}/Teacher/DanceClasses/${encodeURIComponent(teacherKey)}`, {
            ...teacherAuthConfig,
            params: {
                teacherEmail,
                teacherName: teacherDisplayName,
            },
        }).then((result) => {
            if (!isMounted) return;
            setTeacherClassFallback(Array.isArray(result.data) ? result.data : []);
            setTeacherClassFallbackError("");
        }).catch((error) => {
            if (!isMounted) return;
            setTeacherClassFallback([]);
            setTeacherClassFallbackError(getTeacherFriendlyError(error, "老师班级暂时无法同步。"));
        }).finally(() => {
            if (!isMounted) return;
            setTeacherClassFallbackLoading(false);
        });

        return () => {
            isMounted = false;
        };
    }, [teacherKey, teacherEmail, teacherDisplayName, teacherAuthConfig]);

    useEffect(() => {
        let isMounted = true;

        const loadLessonSnapshots = async () => {
            setLessonSnapshotLoading(true);
            setLessonSnapshotError("");

            try {
                const result = await axios.get(`${API}/Teacher/LessonSnapshots`, teacherAuthConfig);
                const payload = result.data || {};

                if (!payload.success) {
                    throw new Error("lesson_snapshot_unavailable");
                }

                if (!isMounted) return;
                setTodayLessonSnapshots(Array.isArray(payload.data?.today) ? payload.data.today : []);
            } catch (error) {
                if (!isMounted) return;
                setTodayLessonSnapshots([]);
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
    }, [teacherAuthConfig]);

    useEffect(() => {
        if (!teacherID) {
            setPrivateLessonSchedules([]);
            return undefined;
        }
        let isMounted = true;
        setPrivateLessonError("");
        axios.get(`${API}/Teacher/PrivateLessonSchedules/${encodeURIComponent(teacherID)}`, teacherAuthConfig)
            .then((result) => {
                if (!isMounted) return;
                setPrivateLessonSchedules(Array.isArray(result.data?.data) ? result.data.data : []);
            })
            .catch(() => {
                if (isMounted) {
                    setPrivateLessonSchedules([]);
                    setPrivateLessonError("私教课暂时无法同步，可点击重试。");
                }
            });
        return () => { isMounted = false; };
    }, [teacherID, teacherAuthConfig]);

    useEffect(() => {
        if (!teacherID) {
            setClassSessionReports([]);
            return undefined;
        }

        let isMounted = true;
        setClassSessionReportError("");

        axios.get(`${API}/Teacher/ClassSessionReports/${teacherID}`, {
            ...teacherAuthConfig,
            params: {
                teacherId: teacherID,
                reportDate: todayReportDate,
            },
        }).then((result) => {
            if (!isMounted) return;
            const payload = result.data || {};
            setClassSessionReports(Array.isArray(payload.data) ? payload.data : []);
        }).catch(() => {
            if (!isMounted) return;
            setClassSessionReports([]);
            setClassSessionReportError("今日班级群文案状态暂时无法同步");
        });

        return () => {
            isMounted = false;
        };
    }, [teacherID, todayReportDate, teacherAuthConfig]);

    const assignedDanceClasses = useMemo(
        () => {
            if (Array.isArray(danceClassesList) && danceClassesList.length > 0) return danceClassesList;
            return Array.isArray(teacherClassFallback) ? teacherClassFallback : [];
        },
        [danceClassesList, teacherClassFallback]
    );
    const hasReduxClassList = Array.isArray(danceClassesList) && danceClassesList.length > 0;
    const hasTeacherClassList = assignedDanceClasses.length > 0;
    const isTeacherClassLookupPending = Boolean(teacherKey && !hasReduxClassList && teacherClassFallbackLoading);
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
                const result = await axios.get(`${API}/DanceClass/Students/${classId}`, teacherAuthConfig);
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
    }, [assignedClassKey, assignedClassIds, teacherAuthConfig]);

    const todayDay = getTodayDay();
    const localScheduleEntries = useMemo(
        () => buildLocalScheduleEntries(assignedDanceClasses, classStudentCounts),
        [assignedDanceClasses, classStudentCounts]
    );
    const privateScheduleEntries = useMemo(
        () => buildPrivateScheduleEntries(privateLessonSchedules),
        [privateLessonSchedules]
    );
    const allScheduleEntries = useMemo(
        () => [...localScheduleEntries, ...privateScheduleEntries],
        [localScheduleEntries, privateScheduleEntries]
    );
    const todayLocalEntries = useMemo(
        () => allScheduleEntries.filter((entry) => entry.dayOfWeek === todayDay && (!entry.lessonDate || entry.lessonDate === getTodayDateString())),
        [allScheduleEntries, todayDay]
    );

    const todayLessonSnapshot = useMemo(
        () => getFirstValidLessonSnapshot(todayLessonSnapshots.filter((snapshot) => (
            snapshot?.classId && assignedClassIds.includes(String(snapshot.classId))
        ))),
        [todayLessonSnapshots, assignedClassIds]
    );

    const todaySnapshotEntry = useMemo(
        () => buildSnapshotEntry(todayLessonSnapshot, assignedDanceClasses, classStudentCounts, "今天"),
        [todayLessonSnapshot, assignedDanceClasses, classStudentCounts]
    );
    const hasTodayCourse = Boolean(todaySnapshotEntry || todayLocalEntries.length > 0);
    const todayTaskEntries = useMemo(() => {
        const entries = todayLocalEntries.length > 0
            ? todayLocalEntries
            : (todaySnapshotEntry ? [todaySnapshotEntry] : []);
        const seen = new Set();
        return entries.filter((entry) => {
            const key = [entry.classId, entry.startTime, entry.endTime].filter(Boolean).join("|");
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }, [todayLocalEntries, todaySnapshotEntry]);
    const completedClassReportIds = useMemo(() => new Set(
        classSessionReports
            .filter((report) => report?.status === "completed")
            .map((report) => String(getId(report.danceClass)))
            .filter(Boolean)
    ), [classSessionReports]);
    const primaryTodayTaskEntry = todayTaskEntries.find((entry) => (
        !completedClassReportIds.has(String(entry.classId))
    )) || todayTaskEntries[0] || null;
    const weekCalendarDays = useMemo(
        () => getWeekCalendarDays(allScheduleEntries, todayDay),
        [allScheduleEntries, todayDay]
    );
    const selectedDayEntries = useMemo(
        () => {
            const selectedDate = new URLSearchParams(window.location.search).get('date') || getWeekDateStrings()[selectedCalendarDay];
            return allScheduleEntries.filter((entry) => (
                entry.dayOfWeek === selectedCalendarDay && (!entry.lessonDate || entry.lessonDate === selectedDate)
            ));
        },
        [allScheduleEntries, selectedCalendarDay]
    );

    const getSelectedDateParam = () => new URLSearchParams(window.location.search).get('date') || '';

    const openClassEntry = (entry) => {
        if (entry?.privateLesson) {
            navigate(`/Teacher/private-lesson-reports?scheduleId=${encodeURIComponent(entry.scheduleId || '')}`);
            return;
        }
        navigate(buildClassNavigationPath(entry, getSelectedDateParam()));
    };

    const openTrainingEntry = (entry) => {
        if (entry?.privateLesson) {
            navigate(`/Teacher/private-lesson-reports?scheduleId=${encodeURIComponent(entry.scheduleId || '')}`);
            return;
        }
        navigate(buildTrainingRecordPath(entry, getSelectedDateParam()));
    };

    return (
        <>
            <Container maxWidth="lg" sx={{ mt: { xs: 1, sm: 4 }, mb: 4, px: { xs: 1, sm: 3 }, pb: { xs: 11, sm: 2 } }}>
                <Grid container spacing={2}>
                    <Grid item xs={12}>
                        <Paper sx={{
                            p: { xs: 0, sm: 2.5 },
                            borderRadius: { xs: `${teacherMobileTokens.radius.card}px`, sm: 3 },
                            bgcolor: { xs: 'transparent', sm: teacherMobileTokens.colors.surface },
                            border: { xs: 'none', sm: `1px solid ${teacherMobileTokens.colors.line}` },
                            boxShadow: { xs: 'none', sm: undefined },
                        }}>
                            <Stack spacing={1.75}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
                                    <Box>
                                        <Box component="span" sx={teacherMobileContextCapsuleSx}>课表</Box>
                                        <Typography variant="h5" sx={{ fontSize: { xs: "1.5rem", sm: "1.65rem" }, fontWeight: 900, color: teacherMobileTokens.colors.ink }}>
                                            {teacherDisplayName}，今天{hasTodayCourse ? "有课" : "暂无课程"}
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, mt: 0.5, lineHeight: 1.6 }}>
                                            先看今天的课程，需要时再进入本节课记录。
                                        </Typography>
                                    </Box>
                                </Box>

                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: -0.5 }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 900, color: teacherMobileTokens.colors.ink }}>{new Date().getMonth() + 1}月 · 第{Math.ceil(new Date().getDate() / 7)}周</Typography>
                                    <Stack direction="row" spacing={0.75} alignItems="center">
                                        <ButtonBase onClick={() => setCalendarOpen(true)} aria-label="打开月历" sx={{ minWidth: 44, minHeight: 44, borderRadius: `${teacherMobileTokens.radius.control}px`, color: teacherMobileTokens.colors.primary, bgcolor: teacherMobileTokens.colors.surfaceSoft, border: `1px solid ${teacherMobileTokens.colors.line}`, boxShadow: teacherMobileTokens.shadow }}>
                                            <CalendarMonthOutlinedIcon />
                                        </ButtonBase>
                                    </Stack>
                                </Box>
                                <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 0.75 }}>
                                    {weekCalendarDays.map((item) => (
                                        <ButtonBase
                                            key={item.day}
                                            component="button"
                                            type="button"
                                            onClick={() => { setSelectedCalendarDay(item.day); setSelectedDayQuery(item.day); }}
                                            aria-label={`查看${item.day}课程`}
                                            sx={{
                                                display: "block",
                                                width: "100%",
                                                textAlign: "initial",
                                                minHeight: 66,
                                                p: 0.75,
                                                borderRadius: 3,
                                                bgcolor: selectedCalendarDay === item.day ? teacherMobileTokens.colors.primarySoft : "#ffffff",
                                                border: `1px solid ${selectedCalendarDay === item.day ? teacherMobileTokens.colors.primary : teacherMobileTokens.colors.line}`,
                                                cursor: "pointer",
                                            }}
                                        >
                                            <Typography variant="caption" sx={{ display: "block", textAlign: "center", fontWeight: 800, color: item.isToday ? teacherMobileTokens.colors.primary : teacherMobileTokens.colors.muted }}>
                                                {item.day.replace("周", "")}
                                            </Typography>
                                            <Typography variant="body2" sx={{ display: "block", textAlign: "center", fontWeight: 800, color: item.isToday ? teacherMobileTokens.colors.primary : teacherMobileTokens.colors.ink, lineHeight: 1.1 }}>
                                                {item.dateNumber}
                                            </Typography>
                                            <Stack spacing={0.35} sx={{ mt: 0.5, alignItems: "center" }}>
                                                {item.entries.slice(0, 2).map((entry, index) => (
                                                    <Box
                                                        key={`${item.day}-${entry.classId}-${entry.startTime}-${index}`}
                                                        sx={{
                                                            width: "70%",
                                                            height: 4,
                                                            borderRadius: 999,
                                                            bgcolor: getStablePresetColor(entry.classId || index),
                                                        }}
                                                    />
                                                ))}
                                                {item.entries.length > 2 ? (
                                                    <Typography variant="caption" sx={{ fontSize: 12, color: teacherMobileTokens.colors.muted, lineHeight: 1 }}>
                                                        +{item.entries.length - 2}
                                                    </Typography>
                                                ) : null}
                                            </Stack>
                                        </ButtonBase>
                                    ))}
                                </Box>

                                <Dialog open={calendarOpen} onClose={() => setCalendarOpen(false)} fullWidth maxWidth="xs" TransitionComponent={Slide} TransitionProps={{ direction: 'up' }} sx={{ '& .MuiDialog-container': { alignItems: 'flex-end' } }} PaperProps={{ sx: { width: { xs: 'calc(100vw - 16px)', sm: '100%' }, maxWidth: 'none', borderRadius: '28px 28px 0 0', alignSelf: 'flex-end', mb: 0, bgcolor: teacherMobileTokens.colors.surface } }}>
                                    <DialogContent sx={{ p: { xs: 2.5, sm: 3 }, pb: 'calc(24px + env(safe-area-inset-bottom))' }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                            <Stack direction="row" spacing={0.75} alignItems="center">
                                                <ButtonBase onClick={() => setCalendarMonth((value) => new Date(value.getFullYear(), value.getMonth() - 1, 1))} sx={{ minWidth: 40, minHeight: 40, borderRadius: `${teacherMobileTokens.radius.control}px`, bgcolor: teacherMobileTokens.colors.surfaceSoft }}>‹</ButtonBase>
                                                <Typography variant="h5" sx={{ fontWeight: 900, color: teacherMobileTokens.colors.ink }}>{calendarMonth.getFullYear()}年{calendarMonth.getMonth() + 1}月</Typography>
                                                <ButtonBase onClick={() => setCalendarMonth((value) => new Date(value.getFullYear(), value.getMonth() + 1, 1))} sx={{ minWidth: 40, minHeight: 40, borderRadius: `${teacherMobileTokens.radius.control}px`, bgcolor: teacherMobileTokens.colors.surfaceSoft }}>›</ButtonBase>
                                            </Stack>
                                            <IconButton onClick={() => setCalendarOpen(false)} aria-label="关闭月历"><CloseIcon /></IconButton>
                                        </Box>
                                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5, textAlign: 'center' }}>
                                            {WEEKDAYS.map((day) => <Typography key={day} variant="caption" sx={{ color: teacherMobileTokens.colors.muted, fontWeight: 800 }}>{day.replace('周', '')}</Typography>)}
                                            {Array.from({ length: (new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay() + 6) % 7 }).map((_, index) => <Box key={`empty-${index}`} sx={{ minHeight: 44 }} />)}
                                            {Array.from({ length: new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate() }).map((_, index) => {
                                                const dateNumber = index + 1;
                                                const matchingDay = calendarMonth.getFullYear() === new Date().getFullYear() && calendarMonth.getMonth() === new Date().getMonth()
                                                    ? weekCalendarDays.find((item) => item.dateNumber === dateNumber)
                                                    : null;
                                                const selectedDate = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), dateNumber);
                                                const dateKey = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
                                                const entries = matchingDay?.entries || privateScheduleEntries.filter((entry) => entry.lessonDate === dateKey);
                                                const dayLabel = WEEKDAYS[(selectedDate.getDay() + 6) % 7];
                                                return <ButtonBase key={dateNumber} onClick={() => { setSelectedCalendarDay(dayLabel); setSelectedDayQuery(dayLabel, selectedDate); setCalendarOpen(false); }} aria-label={`查看${dayLabel}${dateNumber}日课程`} sx={{ minHeight: 52, flexDirection: 'column', borderRadius: 2, bgcolor: matchingDay?.isToday ? teacherMobileTokens.colors.primarySoft : 'transparent', color: matchingDay?.isToday ? teacherMobileTokens.colors.primary : teacherMobileTokens.colors.ink }}><Typography variant="body2" sx={{ fontWeight: matchingDay?.isToday ? 900 : 500 }}>{dateNumber}</Typography><Stack direction="row" spacing={0.25} sx={{ minHeight: 5, mt: 0.35 }}>{entries.slice(0, 2).map((entry, entryIndex) => <Box key={`${entry.classId}-${entryIndex}`} sx={{ width: 12, height: 4, borderRadius: 99, bgcolor: getStablePresetColor(entry.classId || entryIndex) }} />)}{entries.length > 2 ? <Typography variant="caption" sx={{ fontSize: 10, lineHeight: 0.5 }}>+{entries.length - 2}</Typography> : null}</Stack></ButtonBase>;
                                            })}
                                        </Box>
                                    </DialogContent>
                                </Dialog>

                                {selectedDayEntries.length > 0 ? (
                                    <Paper sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: `${teacherMobileTokens.radius.card}px`, bgcolor: '#f8f0df', boxShadow: 'none' }}>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 900, color: teacherMobileTokens.colors.ink, mb: 1 }}> {selectedCalendarDay}课程</Typography>
                                        <Stack spacing={1}>
                                            {selectedDayEntries.map((entry) => (
                                                <ButtonBase key={`${entry.classId}-${entry.startTime}`} onClick={() => openClassEntry(entry)} sx={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', p: 1.25, borderRadius: `${teacherMobileTokens.radius.control}px`, bgcolor: entry.privateLesson ? '#fff0dd' : '#fffaf0' }}>
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Typography variant="body1" sx={{ fontWeight: 900, color: teacherMobileTokens.colors.ink }}>{entry.className}</Typography>
                                                        <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, mt: 0.25 }}>{entry.startTime}-{entry.endTime} · {formatStudentCount(entry)}</Typography>
                                                    </Box>
                                                </ButtonBase>
                                            ))}
                                        </Stack>
                                    </Paper>
                                ) : null}

                                {privateLessonError ? (
                                    <TeacherStateNotice severity="warning" title="私教课同步失败" actionLabel="重试" onAction={() => window.location.reload()}>{privateLessonError}</TeacherStateNotice>
                                ) : null}
                                {isTeacherClassLookupPending || lessonSnapshotLoading ? (
                                    <TeacherStateNotice severity="info" title="正在同步课表">
                                        正在读取老师班级和今日课程，请稍等。
                                    </TeacherStateNotice>
                                ) : !teacherKey || !hasTeacherClassList ? (
                                    <TeacherStateNotice
                                        severity="warning"
                                        title="当前账号还没有可用班级"
                                        actionLabel="重新加载"
                                        onAction={() => window.location.reload()}
                                    >
                                        {teacherClassFallbackError || `请让管理员确认“${teacherDisplayName}”已关联到对应舞蹈班级。`}
                                    </TeacherStateNotice>
                                ) : lessonSnapshotError || classSessionReportError ? (
                                    <TeacherStateNotice
                                        severity="info"
                                        title="部分课堂信息暂未同步"
                                        actionLabel="刷新"
                                        onAction={() => window.location.reload()}
                                    >
                                        {[lessonSnapshotError, classSessionReportError].filter(Boolean).join('；')}
                                    </TeacherStateNotice>
                                ) : !hasTodayCourse ? (
                                    <TeacherStateNotice severity="info" title="今日暂无课程">
                                        需要查看其他日期的课程，请点击上方日历选择日期。
                                    </TeacherStateNotice>
                                ) : null}

                                {primaryTodayTaskEntry ? (
                                    <Paper sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: primaryTodayTaskEntry.privateLesson ? '#fff0dd' : "#f7efe2", border: 'none', borderRadius: 4, boxShadow: '0 10px 24px rgba(118, 95, 70, 0.08)' }}>
                                        <Stack spacing={1.25}>
                                            <Typography variant="overline" sx={{ color: "#31508f", fontWeight: 800, lineHeight: 1 }}>
                                                {primaryTodayTaskEntry.privateLesson ? '私教课' : '今日课程'}
                                            </Typography>
                                            <Box>
                                                <Typography variant="h5" sx={{ fontSize: { xs: "1.3rem", sm: "1.65rem" }, fontWeight: 900, color: "#172033", wordBreak: "break-word" }}>
                                                    {primaryTodayTaskEntry.scheduleText || "固定上课时间待设置"}
                                                </Typography>
                                                <Typography variant="h6" sx={{ fontSize: { xs: "1.1rem", sm: "1.3rem" }, fontWeight: 800, mt: 0.5, wordBreak: "break-word" }}>
                                                    {primaryTodayTaskEntry.className}
                                                </Typography>
                                            </Box>
                                            <Stack spacing={0.5}>
                                                <Typography variant="body2" color="text.secondary">
                                                    {primaryTodayTaskEntry.subjectName || "少儿拉丁课程"}
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    校区：{primaryTodayTaskEntry.schoolName || "校区待确认"}
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    {formatStudentCount(primaryTodayTaskEntry)}
                                                </Typography>
                                                {primaryTodayTaskEntry.teacherName ? (
                                                    <Typography variant="body2" color="text.secondary">
                                                        老师：{primaryTodayTaskEntry.teacherName}
                                                    </Typography>
                                                ) : null}
                                                {primaryTodayTaskEntry.lessonStatus && primaryTodayTaskEntry.lessonStatus !== "scheduled" ? (
                                                    <Typography variant="body2" color="warning.main">
                                                        课程状态：{getLessonStatusLabel(primaryTodayTaskEntry.lessonStatus)}
                                                    </Typography>
                                                ) : null}
                                                {primaryTodayTaskEntry.classId ? (
                                                    <Typography variant="body2" color={completedClassReportIds.has(String(primaryTodayTaskEntry.classId)) ? "primary.main" : "text.secondary"}>
                                                        课堂记录：{completedClassReportIds.has(String(primaryTodayTaskEntry.classId)) ? "已保存" : "可进入本节课"}
                                                    </Typography>
                                                ) : null}
                                            </Stack>
                                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                                <Button
                                                    type="button"
                                                    variant="contained"
                                                    size="large"
                                                    fullWidth
                                                    onClick={() => openClassEntry(primaryTodayTaskEntry)}
                                                    sx={{ ...teacherMobilePrimaryButtonSx, minHeight: 48 }}
                                                >
                                                    查看本节课
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outlined"
                                                    size="large"
                                                    fullWidth
                                                    onClick={() => openTrainingEntry(primaryTodayTaskEntry)}
                                                    sx={{ ...teacherMobileSecondaryButtonSx, minHeight: 48 }}
                                                >
                                                    写本节反馈
                                                </Button>
                                            </Stack>
                                        </Stack>
                                    </Paper>
                                ) : null}

                                {todayLocalEntries.length > 1 ? (
                                    <Box sx={{ pt: 0.5 }}>
                                        <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.75 }}>
                                            今日待处理课程
                                        </Typography>
                                        <Stack spacing={0.75}>
                                            {todayLocalEntries
                                                .filter((entry) => entry.classId !== primaryTodayTaskEntry?.classId || entry.startTime !== primaryTodayTaskEntry?.startTime)
                                                .slice(0, 3)
                                                .map((entry) => (
                                                    <Paper key={`${entry.classId}-${entry.startTime}`} sx={{ p: 1, bgcolor: "#f8f0df", border: 'none', boxShadow: 'none', borderRadius: `${teacherMobileTokens.radius.control}px` }}>
                                                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                                            {entry.startTime}-{entry.endTime} · {entry.className}
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary">
                                                            {entry.schoolName || "校区待确认"} · {formatStudentCount(entry)}
                                                        </Typography>
                                                        <Typography variant="caption" color={completedClassReportIds.has(String(entry.classId)) ? "primary.main" : "warning.main"} sx={{ display: "block" }}>
                                                            课堂记录：{completedClassReportIds.has(String(entry.classId)) ? "已保存" : "可进入本节课"}
                                                        </Typography>
                                                    </Paper>
                                                ))}
                                        </Stack>
                                    </Box>
                                ) : null}
                            </Stack>
                        </Paper>
                    </Grid>

                </Grid>
            </Container>
        </>
    )
}

export default TeacherHomePage
