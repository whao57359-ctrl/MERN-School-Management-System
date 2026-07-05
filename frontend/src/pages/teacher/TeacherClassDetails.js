import { useEffect } from "react";
import * as React from 'react';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom'
import { createTeacherDanceClassStudent, getDanceClassStudents, getTeacherDanceClasses } from "../../redux/danceClassRelated/danceClassHandle";
import { Alert, Paper, Box, Typography, ButtonGroup, Button, Popper, Grow, ClickAwayListener, MenuList, MenuItem, CircularProgress, Stack, useMediaQuery, TextField, Chip, Divider } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { BlackButton, BlueButton} from "../../components/buttonStyles";
import TableTemplate from "../../components/TableTemplate";
import { ContentCopy, KeyboardArrowDown, KeyboardArrowUp, RestartAlt } from "@mui/icons-material";
import API from "../../config/api";
import {
  COURSE_CONTENT_PRESETS,
  FOUNDATION_CATEGORIES,
  getCourseItemLabel,
  LATIN_CATEGORIES,
  LATIN_DANCES,
  PHYSICAL_CATEGORIES,
} from "./TrainingRecord";

const STUDENT_PROJECTS = ['拉丁舞', '芭蕾', '街舞', '中国舞', '爵士舞', '其他'];
const GENDER_OPTIONS = ['男', '女'];
const ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW = process.env.REACT_APP_ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW === "true";
const EMPTY_CLASS_REPORT_DRAFT = {
    trainingContent: "",
    progressPoint: "",
    nextFocus: "",
    teacherNote: "",
};

const getClassName = (danceClass) => (
    danceClass?.danceClassName ||
    danceClass?.sclassName ||
    danceClass?.className ||
    danceClass?.name ||
    "舞蹈班级"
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

const formatLessonContextTime = (lessonContext) => {
    if (!lessonContext.lessonDate && !lessonContext.startTime && !lessonContext.endTime) {
        return "";
    }

    const start = typeof lessonContext.startTime === "string" ? lessonContext.startTime.slice(0, 5) : "";
    const end = typeof lessonContext.endTime === "string" ? lessonContext.endTime.slice(0, 5) : "";
    return [lessonContext.lessonDate, start && end ? `${start}-${end}` : ""].filter(Boolean).join(" ");
};

const hasDisplayableLessonContext = (lessonContext) => (
    lessonContext.source === "lesson_snapshot" ||
    lessonContext.source === "local_fallback" ||
    Boolean(lessonContext.className || lessonContext.lessonDate || lessonContext.scheduleText || lessonContext.schoolName)
);

const toPaddedTimeValue = (value) => {
    if (typeof value !== "string") return "";
    const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
    if (!match) return "";
    return `${match[1].padStart(2, "0")}:${match[2]}`;
};

const getRecordDateTimeKey = (record, lessonDate, lessonStartTime) => {
    const rawDate = record?.courseTime || record?.date || record?.createdAt;
    const parsed = rawDate ? new Date(rawDate) : null;
    if (!parsed || Number.isNaN(parsed.getTime())) return null;

    const recordDate = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
    const recordTime = `${String(parsed.getHours()).padStart(2, "0")}:${String(parsed.getMinutes()).padStart(2, "0")}`;

    if (!lessonDate) {
        return { recordDate, recordTime };
    }
    if (recordDate !== lessonDate) return null;
    if (!lessonStartTime) return { recordDate, recordTime };

    const expectedTime = toPaddedTimeValue(lessonStartTime);
    if (!expectedTime) return null;
    return recordTime === expectedTime ? { recordDate, recordTime } : null;
};

const getProgressStudentId = (record) => {
    const rawStudent = record?.student;
    if (!rawStudent) return "";
    if (typeof rawStudent === "string") return String(rawStudent);
    if (typeof rawStudent === "object") {
        return String(rawStudent._id || rawStudent.id || "");
    }
    return "";
};

const getSchoolName = (school) => {
    if (!school) return "";
    if (typeof school === "object") return school.schoolName || school.name || "";
    return "";
};

const cleanClassReportText = (value, fallback) => {
    const text = typeof value === "string" ? value.trim() : "";
    return text || fallback;
};

const SHARED_CLASS_CONTENT_STORAGE_PREFIX = "teacherClassSharedContent";
const ONE_MINUTE_DONE_STORAGE_PREFIX = "teacherOneMinuteDone";

const getClassGroupSharedContentKey = (classId, lessonDate) => (
    `${SHARED_CLASS_CONTENT_STORAGE_PREFIX}:${classId || "no-class"}:${lessonDate || getTodayDateString()}`
);

const getOneMinuteDoneStorageKey = (classId, lessonDate) => (
    `${ONE_MINUTE_DONE_STORAGE_PREFIX}:${classId || "no-class"}:${lessonDate || getTodayDateString()}`
);

const getSharedCourseContentByIds = (ids = []) => (
    (Array.isArray(ids) ? ids : [])
        .map((id) => COURSE_CONTENT_PRESETS.find((item) => String(item.id) === String(id)))
        .filter(Boolean)
);

const copyTextToClipboard = async (text) => {
    if (navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (err) {
            // Fall back to the textarea path for mobile HTTP browsers.
        }
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-1000px";
    textarea.style.left = "-1000px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    try {
        return document.execCommand("copy");
    } finally {
        document.body.removeChild(textarea);
    }
};

const getTodayDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const buildClassWeChatReportText = ({ draft, allowFallback = true }) => {
    const getText = (value, fallback) => (
        allowFallback ? cleanClassReportText(value, fallback) : (typeof value === "string" ? value.trim() : "")
    );
    const trainingContent = getText(draft.trainingContent, "今天主要围绕本阶段课堂重点进行练习，先把基础体态、音乐节奏和身体部分状态稳定下来。");
    const progressPoint = getText(draft.progressPoint, "整体看下来，孩子们进入课堂状态比之前更快，也更愿意跟着老师把动作做完整。");
    const nextFocus = getText(draft.nextFocus, "下节课会继续巩固动作清晰度、节奏稳定性和表现力，不急着追求难度，先把基础练扎实。");
    const teacherNote = getText(draft.teacherNote, "暑假课程密集，这段时间请家长多鼓励孩子保持上课节奏，有空可以简单聊聊今天课堂里练了什么[社会社会]");

    if (!allowFallback) {
        const sections = [];
        if (trainingContent) sections.push("1. 今天练习内容", trainingContent, "");
        if (progressPoint) sections.push("2. 班级整体进步", progressPoint, "");
        if (nextFocus) sections.push("3. 下节课重点", nextFocus, "");
        if (teacherNote) sections.push(teacherNote);
        return sections.length > 0 ? ["课堂小结", "", ...sections].filter(Boolean).join("\n") : "";
    }

    return [
        "课堂小结",
        "",
        "1. 今天练习内容",
        trainingContent,
        "",
        "2. 班级整体进步",
        progressPoint,
        "",
        "3. 下节课重点",
        nextFocus,
        "",
        teacherNote,
    ].filter(Boolean).join("\n");
};

const buildOneMinuteKeywords = ({ selectedItems, selectedTokens = [], classProgressText }) => {
    const itemKeywords = (Array.isArray(selectedItems) ? selectedItems : [])
        .map((item) => item.name || getCourseItemLabel(item))
        .filter(Boolean);
    const tokenKeywords = (Array.isArray(selectedTokens) ? selectedTokens : []).filter(Boolean);
    const textKeywords = (classProgressText || "")
        .split(/[，,。、\s\n]+/)
        .map((item) => item.trim())
        .filter((item) => item.length >= 2)
        .slice(0, 6);
    return Array.from(new Set([...tokenKeywords, ...itemKeywords, ...textKeywords])).slice(0, 12);
};

const hasOneMinuteClassInput = ({ classProgressText, keywords = [], classCopy = "" }) => (
    Boolean((classProgressText || "").trim() || (classCopy || "").trim() || keywords.length > 0)
);

const buildOneMinuteClassCopy = ({ className, keywords, classProgressText }) => {
    if (!hasOneMinuteClassInput({ classProgressText, keywords })) return "";

    return [
        "课堂小结",
        "",
        `今天${className || "班级"}主要围绕${keywords.length ? keywords.join("、") : "本节课进度"}进行练习。`,
        classProgressText ? `课堂进度：${classProgressText}` : "",
        "下节课会继续围绕今天的课堂重点进行巩固。",
    ].filter(Boolean).join("\n");
};

const buildOneMinuteTeacherAdviceFromClassInput = ({ classProgressText, keywords, classCopy }) => {
    if (!hasOneMinuteClassInput({ classProgressText, keywords, classCopy })) {
        return { progress: "", blocker: "", nextGoal: "" };
    }

    const keywordText = keywords.length ? keywords.join("、") : "本节课内容";
    return {
        progress: classProgressText || classCopy.split("\n").filter(Boolean).slice(0, 2).join(" ") || keywordText,
        blocker: keywords.length ? `${keywords[0]}的稳定性和完成度需要继续观察。` : "",
        nextGoal: keywords.length ? `下节课继续巩固${keywordText}。` : "",
    };
};

const buildOneMinuteParentCopy = ({ studentName, classContent, teacherNote, keywords }) => {
    if (!hasOneMinuteClassInput({ classProgressText: classContent, keywords }) || !teacherNote.trim()) {
        return "";
    }

    return [
        `${studentName || "孩子"}今天完成了本节课的主要练习。`,
        `班级重点：${classContent.split("\n").filter(Boolean).slice(0, 2).join(" ") || keywords.join("、")}`,
        `老师观察：${teacherNote.trim()}`,
        "回家后不用加压，简单回顾今天练过的内容即可。",
    ].join("\n");
};

const buildOneMinuteCardText = ({ studentName, parentCopy, keywords }) => (
    [
        `${studentName || "学生"} · 课后成长卡片`,
        keywords.length ? `关键词：${keywords.join("、")}` : "",
        parentCopy ? "家长文案已确认，可复制发送。" : "家长文案待补充。",
    ].filter(Boolean).join("\n")
);

const TeacherClassDetails = () => {
    const navigate = useNavigate()
    const location = useLocation();
    const dispatch = useDispatch();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const { danceClassesList, danceClassStudents, loading, error } = useSelector((state) => state.danceClass);
    const [studentDraft, setStudentDraft] = React.useState({
        name: "",
        gender: "",
        age: "",
        grade: "",
        guardianName: "",
        project: "",
        status: "active",
    });
    const [studentFormMessage, setStudentFormMessage] = React.useState("");
    const [studentFormError, setStudentFormError] = React.useState("");
    const [isSubmittingStudent, setIsSubmittingStudent] = React.useState(false);
    const [classReportDraft, setClassReportDraft] = React.useState(EMPTY_CLASS_REPORT_DRAFT);
    const [classReportNotice, setClassReportNotice] = React.useState("");
    const [classReportSaved, setClassReportSaved] = React.useState(false);
    const [classReportStatusLoading, setClassReportStatusLoading] = React.useState(false);
    const [classProgressRecords, setClassProgressRecords] = React.useState([]);
    const [classProgressLoading, setClassProgressLoading] = React.useState(false);
    const [classProgressError, setClassProgressError] = React.useState("");
    const [oneMinuteStep, setOneMinuteStep] = React.useState("A");
    const [oneMinuteClassProgress, setOneMinuteClassProgress] = React.useState("");
    const [oneMinuteKeywords, setOneMinuteKeywords] = React.useState([]);
    const [oneMinuteClassCopy, setOneMinuteClassCopy] = React.useState("");
    const [oneMinuteAdvice, setOneMinuteAdvice] = React.useState({
        progress: "",
        blocker: "",
        nextGoal: "",
    });
    const [oneMinuteAdviceEdited, setOneMinuteAdviceEdited] = React.useState(false);
    const [oneMinuteSelectedStudentId, setOneMinuteSelectedStudentId] = React.useState("");
    const [oneMinuteTeacherNote, setOneMinuteTeacherNote] = React.useState("");
    const [oneMinuteParentCopy, setOneMinuteParentCopy] = React.useState("");
    const [oneMinuteCardCopied, setOneMinuteCardCopied] = React.useState(false);
    const [oneMinuteStudentDrafts, setOneMinuteStudentDrafts] = React.useState({});
    const [oneMinuteDoneMap, setOneMinuteDoneMap] = React.useState({});
    const [oneMinuteDoneLoaded, setOneMinuteDoneLoaded] = React.useState(false);
    const [oneMinuteCopyNotice, setOneMinuteCopyNotice] = React.useState("");
    const [oneMinuteCoursePickerTouched, setOneMinuteCoursePickerTouched] = React.useState(false);
    const [sharedCourseBranch, setSharedCourseBranch] = React.useState("latin");
    const [sharedCourseDance, setSharedCourseDance] = React.useState(LATIN_DANCES[0]);
    const [sharedCourseCategory, setSharedCourseCategory] = React.useState(LATIN_CATEGORIES[0]);
    const [selectedSharedCourseItems, setSelectedSharedCourseItems] = React.useState([]);
    const classReportRef = React.useRef(null);
    const studentListRef = React.useRef(null);
    const classReportDraftTouchedRef = React.useRef(false);

    const { currentUser } = useSelector((state) => state.user);
    const lessonContext = React.useMemo(() => {
        const params = new URLSearchParams(location.search);
        return {
            classId: params.get("classId") || "",
            className: params.get("className") || "",
            lessonDate: params.get("lessonDate") || "",
            startTime: params.get("startTime") || "",
            endTime: params.get("endTime") || "",
            scheduleText: params.get("scheduleText") || "",
            schoolName: params.get("schoolName") || "",
            lessonSnapshotId: params.get("lessonSnapshotId") || "",
            scheduleId: params.get("scheduleId") || "",
            source: params.get("source") || "",
        };
    }, [location.search]);
    const getId = (value) => {
        if (!value) return undefined;
        if (typeof value === "object") return value._id || value.id;
        return value;
    };
    const teacherID = getId(currentUser);
    const teacherKey = teacherID || currentUser?.email || currentUser?.username || currentUser?.name || "";
    const localTeacherClassId = getId(currentUser?.teachSclass);
    const primaryAssignedClass = Array.isArray(danceClassesList) && danceClassesList.length > 0 ? danceClassesList[0] : null;
    const primaryAssignedClassId = getId(primaryAssignedClass);
    const classID = lessonContext.classId || primaryAssignedClassId || localTeacherClassId;
    const assignedClassIds = React.useMemo(
        () => (Array.isArray(danceClassesList) ? danceClassesList.map((danceClass) => getId(danceClass)).filter(Boolean) : []),
        [danceClassesList]
    );
    const hasTrustedLessonContext = Boolean(
        classID &&
        lessonContext.classId &&
        String(lessonContext.classId) === String(classID) &&
        (lessonContext.source === "lesson_snapshot" || lessonContext.source === "local_fallback" || lessonContext.className)
    );
    const isAssignedClass = Boolean(classID && (assignedClassIds.includes(String(classID)) || hasTrustedLessonContext));
    const subjectID = getId(currentUser?.teachSubject);
    const teacherClass = primaryAssignedClass || (typeof currentUser?.teachSclass === "object" ? currentUser.teachSclass : null);
    const studentDanceClass = Array.isArray(danceClassStudents)
        ? danceClassStudents.find((student) => typeof student?.danceClass === "object")?.danceClass
        : null;
    const courseClass = studentDanceClass || teacherClass;
    const className = lessonContext.className || getClassName(courseClass);
    const scheduleText = formatDanceClassSchedule(courseClass);
    const schoolName = lessonContext.schoolName || getSchoolName(courseClass?.school);
    const hasLessonContext = hasDisplayableLessonContext(lessonContext);
    const lessonContextTime = formatLessonContextTime(lessonContext);
    const lessonContextSchedule = lessonContextTime || lessonContext.scheduleText;
    const classReportDate = lessonContext.lessonDate || getTodayDateString();

    useEffect(() => {
        if (teacherKey) {
            dispatch(getTeacherDanceClasses(currentUser));
        }
    }, [dispatch, teacherKey, currentUser]);

    useEffect(() => {
        if (!classID || !isAssignedClass) return;
        dispatch(getDanceClassStudents(classID));
    }, [dispatch, classID, isAssignedClass])

    useEffect(() => {
        if (!teacherID || !classID || !isAssignedClass) {
            setClassReportSaved(false);
            return undefined;
        }

        let isMounted = true;
        setClassReportStatusLoading(true);

        axios.get(`${API}/Teacher/ClassSessionReports/${teacherID}`, {
            params: {
                teacherId: teacherID,
                reportDate: classReportDate,
            },
        }).then((result) => {
            if (!isMounted) return;
            const reports = Array.isArray(result.data?.data) ? result.data.data : [];
            const matchedReport = reports.find((report) => String(getId(report.danceClass)) === String(classID));
            setClassReportSaved(Boolean(matchedReport));
            if (matchedReport?.draft && !(ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW && classReportDraftTouchedRef.current)) {
                setClassReportDraft({
                    trainingContent: matchedReport.draft.trainingContent || "",
                    progressPoint: matchedReport.draft.progressPoint || "",
                    nextFocus: matchedReport.draft.nextFocus || "",
                    teacherNote: matchedReport.draft.teacherNote || "",
                });
            }
        }).catch(() => {
            if (!isMounted) return;
            setClassReportSaved(false);
            setClassReportNotice("今日班级群文案状态暂时无法同步。");
        }).finally(() => {
            if (isMounted) {
                setClassReportStatusLoading(false);
            }
        });

        return () => {
            isMounted = false;
        };
    }, [teacherID, classID, isAssignedClass, classReportDate]);

    React.useEffect(() => {
        if (!classID || !isAssignedClass) {
            setClassProgressRecords([]);
            setClassProgressError("");
            return;
        }

        let isMounted = true;
        setClassProgressLoading(true);
        setClassProgressError("");

        axios.get(`${API}/Teacher/DanceClass/${classID}/StudentProgress`)
            .then((result) => {
                if (!isMounted) return;
                const records = Array.isArray(result.data?.records) ? result.data.records : [];
                setClassProgressRecords(records);
            })
            .catch((err) => {
                if (!isMounted) return;
                setClassProgressRecords([]);
                setClassProgressError(err?.response?.data?.message || "课程课后反馈状态同步失败");
            })
            .finally(() => {
                if (isMounted) {
                    setClassProgressLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [classID, isAssignedClass]);

    if (error) {
        console.log(error)
    }

    const classProgressMap = React.useMemo(() => {
        const next = new Map();
        classProgressRecords.forEach((record) => {
            const studentId = getProgressStudentId(record);
            if (!studentId) return;
            const previous = next.get(studentId) || [];
            next.set(studentId, [...previous, record]);
        });
        return next;
    }, [classProgressRecords]);

    const hasCurrentLessonRecord = React.useCallback((studentId) => {
        if (!lessonContext.lessonDate) return false;
        const records = classProgressMap.get(String(studentId)) || [];
        return records.some((record) => getRecordDateTimeKey(record, lessonContext.lessonDate, lessonContext.startTime));
    }, [classProgressMap, lessonContext.lessonDate, lessonContext.startTime]);

    const studentColumns = [
        { id: 'name', label: 'Name', minWidth: 170 },
        { id: 'rollNum', label: 'Roll Number', minWidth: 100 },
        ...(ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW ? [{ id: 'oneMinuteStatus', label: '测试版状态', minWidth: 100 }] : []),
    ]

    const studentRows = (Array.isArray(danceClassStudents) ? danceClassStudents : []).map((student) => {
        return {
            name: student.name,
            rollNum: student.rollNum,
            oneMinuteStatus: ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW
                ? (
                    <Chip
                        label={oneMinuteDoneMap[student._id] ? "已完成" : "待办"}
                        color={oneMinuteDoneMap[student._id] ? "success" : "warning"}
                        size="small"
                    />
                )
                : undefined,
            id: student._id,
            hasEvaluatedForCurrentLesson: hasCurrentLessonRecord(student._id),
        };
    })
    const classStudentCount = studentRows.length;
    const classReportText = React.useMemo(() => buildClassWeChatReportText({
        className: lessonContext.className || className,
        draft: classReportDraft,
        allowFallback: !ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW,
    }), [className, classReportDraft, lessonContext.className]);
    const oneMinuteSelectedStudent = React.useMemo(() => (
        studentRows.find((row) => String(row.id) === String(oneMinuteSelectedStudentId)) || null
    ), [oneMinuteSelectedStudentId, studentRows]);
    const oneMinuteCourseTokens = React.useMemo(() => {
        const branchLabel = sharedCourseBranch === "latin" ? "拉丁" : sharedCourseBranch === "foundation" ? "舞蹈基础" : "素质训练";
        const selectedNames = selectedSharedCourseItems.map((item) => item.name || getCourseItemLabel(item)).filter(Boolean);
        const includePickerTokens = oneMinuteCoursePickerTouched || selectedNames.length > 0;
        return Array.from(new Set([
            includePickerTokens ? branchLabel : "",
            includePickerTokens && sharedCourseBranch === "latin" ? sharedCourseDance : "",
            includePickerTokens ? sharedCourseCategory : "",
            ...selectedNames,
        ].filter(Boolean)));
    }, [oneMinuteCoursePickerTouched, selectedSharedCourseItems, sharedCourseBranch, sharedCourseCategory, sharedCourseDance]);
    const oneMinuteInheritedClassContent = React.useMemo(() => {
        return [
            oneMinuteClassProgress,
            oneMinuteCourseTokens.length ? `已继承课堂词条：${oneMinuteCourseTokens.join("、")}` : "",
            oneMinuteKeywords.length ? `关键词：${oneMinuteKeywords.join("、")}` : "",
        ].filter(Boolean).join("\n");
    }, [oneMinuteClassProgress, oneMinuteCourseTokens, oneMinuteKeywords]);
    const oneMinuteDoneCount = React.useMemo(() => (
        studentRows.filter((row) => Boolean(oneMinuteDoneMap[row.id])).length
    ), [oneMinuteDoneMap, studentRows]);
    const oneMinutePendingCount = Math.max(studentRows.length - oneMinuteDoneCount, 0);
    const oneMinuteCardText = React.useMemo(() => buildOneMinuteCardText({
        studentName: oneMinuteSelectedStudent?.name,
        parentCopy: oneMinuteParentCopy,
        keywords: oneMinuteKeywords,
    }), [oneMinuteKeywords, oneMinuteParentCopy, oneMinuteSelectedStudent?.name]);

    const classProgressStatusNotice = classProgressError ? (
        <Alert severity="warning" sx={{ mt: 1 }}>
            {classProgressError}
        </Alert>
    ) : classProgressLoading ? (
        <Alert severity="info" sx={{ mt: 1 }}>
            正在同步学生课后反馈状态...
        </Alert>
    ) : null;

    const sharedCourseStorageKey = React.useMemo(() => (
        getClassGroupSharedContentKey(classID, classReportDate)
    ), [classID, classReportDate]);
    const oneMinuteDoneStorageKey = React.useMemo(() => (
        getOneMinuteDoneStorageKey(classID, classReportDate)
    ), [classID, classReportDate]);
    const visibleSharedCourseItems = React.useMemo(() => {
        if (sharedCourseBranch === "latin") {
            return COURSE_CONTENT_PRESETS.filter((item) => (
                item.branch === "latin" && item.dance === sharedCourseDance && item.category === sharedCourseCategory
            ));
        }
        if (sharedCourseBranch === "physical") {
            return COURSE_CONTENT_PRESETS.filter((item) => item.branch === "physical" && item.category === sharedCourseCategory);
        }
        return COURSE_CONTENT_PRESETS.filter((item) => item.branch === "foundation" && item.category === sharedCourseCategory);
    }, [sharedCourseBranch, sharedCourseDance, sharedCourseCategory]);

    React.useEffect(() => {
        if (!classID || !isAssignedClass) {
            setSelectedSharedCourseItems([]);
            return;
        }
        try {
            const saved = sessionStorage.getItem(sharedCourseStorageKey);
            if (!saved) {
                return;
            }
            const parsed = JSON.parse(saved);
            const resolved = getSharedCourseContentByIds(parsed);
            setSelectedSharedCourseItems(resolved);
        } catch (err) {
            // ignore
        }
    }, [classID, isAssignedClass, sharedCourseStorageKey]);

    React.useEffect(() => {
        if (!classID) return;
        try {
            const payload = selectedSharedCourseItems.map((item) => item.id);
            sessionStorage.setItem(sharedCourseStorageKey, JSON.stringify(payload));
        } catch (err) {
            // ignore
        }
    }, [classID, sharedCourseStorageKey, selectedSharedCourseItems]);

    React.useEffect(() => {
        if (!ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW || !classID || !isAssignedClass) {
            return;
        }
        setOneMinuteDoneLoaded(false);
        try {
            const saved = sessionStorage.getItem(oneMinuteDoneStorageKey);
            if (!saved) {
                setOneMinuteDoneMap({});
                setOneMinuteDoneLoaded(true);
                return;
            }
            const parsed = JSON.parse(saved);
            setOneMinuteDoneMap(parsed && typeof parsed === "object" ? parsed : {});
            setOneMinuteDoneLoaded(true);
        } catch (err) {
            setOneMinuteDoneMap({});
            setOneMinuteDoneLoaded(true);
        }
    }, [classID, isAssignedClass, oneMinuteDoneStorageKey]);

    React.useEffect(() => {
        if (!ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW || !classID) return;
        if (!oneMinuteDoneLoaded) return;
        try {
            sessionStorage.setItem(oneMinuteDoneStorageKey, JSON.stringify(oneMinuteDoneMap));
        } catch (err) {
            // Local staging status persistence is best-effort only.
        }
    }, [classID, oneMinuteDoneLoaded, oneMinuteDoneMap, oneMinuteDoneStorageKey]);

    const toggleSharedCourseItem = (item) => {
        setOneMinuteCoursePickerTouched(true);
        setOneMinuteAdviceEdited(false);
        setOneMinuteKeywords([]);
        setSelectedSharedCourseItems((current) => {
            const exists = current.some((selected) => selected.id === item.id);
            if (exists) {
                return current.filter((selected) => selected.id !== item.id);
            }
            return [...current, item];
        });
    };

    const openTrainingRecord = (row, mode = "edit") => {
        const inheritedClassContent = selectedSharedCourseItems.map((item) => item.id);
        const params = new URLSearchParams();
        params.set("studentId", row.id);
        if (classID) params.set("classId", classID);
        if (row.name) params.set("studentName", row.name);
        if (className) params.set("className", className);
        if (lessonContext.lessonDate) params.set("lessonDate", lessonContext.lessonDate);
        if (lessonContext.startTime) params.set("startTime", lessonContext.startTime);
        if (lessonContext.endTime) params.set("endTime", lessonContext.endTime);
        if (lessonContext.scheduleText || lessonContextSchedule || scheduleText) {
            params.set("scheduleText", lessonContext.scheduleText || lessonContextSchedule || scheduleText);
        }
        if (schoolName) params.set("schoolName", schoolName);
        if (lessonContext.lessonSnapshotId) params.set("lessonSnapshotId", lessonContext.lessonSnapshotId);
        if (lessonContext.scheduleId) params.set("scheduleId", lessonContext.scheduleId);
        if (lessonContext.source) params.set("source", lessonContext.source);
        if (mode === "view") {
            params.set("mode", "view");
        }
        navigate(`/Teacher/training-record?${params.toString()}`, {
            state: {
                inheritedClassContent,
                inheritedClassContentSource: "classGroupCopy",
            },
        });
        try {
            sessionStorage.setItem(sharedCourseStorageKey, JSON.stringify(inheritedClassContent));
        } catch (err) {
            // ignore
        }
    };

    const handleSharedCourseBranchChange = (branch) => {
        setOneMinuteCoursePickerTouched(true);
        setOneMinuteAdviceEdited(false);
        setOneMinuteKeywords([]);
        setSharedCourseBranch(branch);
        if (branch === "latin") {
            setSharedCourseDance(LATIN_DANCES[0]);
            setSharedCourseCategory(LATIN_CATEGORIES[0]);
        } else if (branch === "physical") {
            setSharedCourseCategory(PHYSICAL_CATEGORIES[0]);
        } else {
            setSharedCourseCategory(FOUNDATION_CATEGORIES[0]);
        }
    };

    const handleSharedCourseDanceChange = (dance) => {
        setOneMinuteCoursePickerTouched(true);
        setOneMinuteAdviceEdited(false);
        setOneMinuteKeywords([]);
        setSharedCourseDance(dance);
    };

    const handleSharedCourseCategoryChange = (category) => {
        setOneMinuteCoursePickerTouched(true);
        setOneMinuteAdviceEdited(false);
        setOneMinuteKeywords([]);
        setSharedCourseCategory(category);
    };

    const scrollToSection = (ref) => {
        ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const handleStudentDraftChange = (event) => {
        const { name, value } = event.target;
        setStudentDraft((current) => ({ ...current, [name]: value }));
        setStudentFormError("");
        setStudentFormMessage("");
    };

    const handleClassReportDraftChange = (event) => {
        const { name, value } = event.target;
        classReportDraftTouchedRef.current = true;
        setClassReportDraft((current) => ({ ...current, [name]: value }));
        setClassReportNotice("");
        setClassReportSaved(false);
    };

    const resetClassReportDraft = () => {
        classReportDraftTouchedRef.current = true;
        setClassReportDraft(EMPTY_CLASS_REPORT_DRAFT);
        setClassReportSaved(false);
        setClassReportNotice("已清空班级微信群文案，可以重新填写。");
    };

    const copyClassReport = async () => {
        try {
            const copied = await copyTextToClipboard(classReportText);
            if (!copied) throw new Error("copy failed");
            await axios.put(`${API}/Teacher/ClassSessionReport`, {
                teacherId: teacherID,
                classId: classID,
                reportDate: classReportDate,
                className: lessonContext.className || className,
                scheduleText: lessonContextSchedule || scheduleText,
                draft: classReportDraft,
                generatedText: classReportText,
            });
            setClassReportSaved(true);
            setClassReportNotice("班级微信群文案已复制，并标记为今日已处理。");
        } catch (err) {
            setClassReportNotice("复制或保存状态失败，请检查网络后重试；如已复制成功，可先粘贴到微信。");
        }
    };

    const handleOneMinuteClassProgressChange = (event) => {
        setOneMinuteClassProgress(event.target.value);
        setOneMinuteAdviceEdited(false);
        setOneMinuteCopyNotice("");
    };

    const refreshOneMinuteClassDraft = () => {
        const keywords = buildOneMinuteKeywords({
            selectedItems: selectedSharedCourseItems,
            selectedTokens: oneMinuteCourseTokens,
            classProgressText: oneMinuteClassProgress,
        });
        if (!hasOneMinuteClassInput({ classProgressText: oneMinuteClassProgress, keywords })) {
            setOneMinuteKeywords([]);
            setOneMinuteClassCopy("");
            if (!oneMinuteAdviceEdited) {
                setOneMinuteAdvice({ progress: "", blocker: "", nextGoal: "" });
            }
            setOneMinuteCopyNotice("请先输入班级进度，或点选本节课公共课堂内容。");
            return;
        }
        const generatedClassCopy = buildOneMinuteClassCopy({
            className: lessonContext.className || className,
            keywords,
            classProgressText: oneMinuteClassProgress,
        });
        setOneMinuteKeywords(keywords);
        setOneMinuteClassCopy(generatedClassCopy);
        if (!oneMinuteAdviceEdited) {
            setOneMinuteAdvice(buildOneMinuteTeacherAdviceFromClassInput({
                classProgressText: oneMinuteClassProgress,
                keywords,
                classCopy: generatedClassCopy,
            }));
        }
        setOneMinuteCopyNotice("已整理关键词，并生成测试版草稿。");
    };

    const goToOneMinuteStep = (step) => {
        if (step === "B" && !oneMinuteAdviceEdited) {
            const keywords = oneMinuteKeywords.length > 0 ? oneMinuteKeywords : buildOneMinuteKeywords({
                selectedItems: selectedSharedCourseItems,
                selectedTokens: oneMinuteCourseTokens,
                classProgressText: oneMinuteClassProgress,
            });
            setOneMinuteKeywords(keywords);
            setOneMinuteAdvice(buildOneMinuteTeacherAdviceFromClassInput({
                classProgressText: oneMinuteClassProgress,
                keywords,
                classCopy: oneMinuteClassCopy,
            }));
            if (!hasOneMinuteClassInput({ classProgressText: oneMinuteClassProgress, keywords, classCopy: oneMinuteClassCopy })) {
                setOneMinuteCopyNotice("请先在 A 班级进度中输入本节课内容。");
            }
        }
        setOneMinuteStep(step);
    };

    const handleOneMinuteAdviceChange = (field, value) => {
        setOneMinuteAdvice((current) => ({ ...current, [field]: value }));
        setOneMinuteAdviceEdited(true);
        setOneMinuteCopyNotice("");
    };

    const copyOneMinuteText = async (text, successMessage) => {
        try {
            const copied = await copyTextToClipboard(text || "");
            setOneMinuteCopyNotice(copied ? successMessage : "复制失败，请手动选择文本复制。");
            return copied;
        } catch (err) {
            setOneMinuteCopyNotice("复制失败，请手动选择文本复制。");
            return false;
        }
    };

    const selectOneMinuteStudent = (row) => {
        const existingDraft = oneMinuteStudentDrafts[row.id] || {};
        setOneMinuteSelectedStudentId(row.id);
        setOneMinuteTeacherNote(existingDraft.teacherNote || "");
        setOneMinuteParentCopy(existingDraft.parentCopy || "");
        setOneMinuteCardCopied(Boolean(existingDraft.cardCopied));
        setOneMinuteStep("C1");
        setOneMinuteCopyNotice("");
    };

    const handleOneMinuteTeacherNoteChange = (event) => {
        const nextNote = event.target.value;
        setOneMinuteTeacherNote(nextNote);
        if (oneMinuteSelectedStudentId) {
            setOneMinuteStudentDrafts((current) => ({
                ...current,
                [oneMinuteSelectedStudentId]: {
                    ...(current[oneMinuteSelectedStudentId] || {}),
                    teacherNote: nextNote,
                },
            }));
        }
        setOneMinuteCopyNotice("");
    };

    const handleOneMinuteParentCopyChange = (event) => {
        const nextCopy = event.target.value;
        setOneMinuteParentCopy(nextCopy);
        if (oneMinuteSelectedStudentId) {
            setOneMinuteStudentDrafts((current) => ({
                ...current,
                [oneMinuteSelectedStudentId]: {
                    ...(current[oneMinuteSelectedStudentId] || {}),
                    parentCopy: nextCopy,
                },
            }));
        }
        setOneMinuteCopyNotice("");
    };

    const generateOneMinuteParentDraft = () => {
        if (!oneMinuteSelectedStudent) {
            setOneMinuteCopyNotice("请先在 C 页选择学生。");
            return;
        }
        const nextCopy = buildOneMinuteParentCopy({
            studentName: oneMinuteSelectedStudent.name,
            classContent: oneMinuteInheritedClassContent || oneMinuteClassCopy,
            teacherNote: oneMinuteTeacherNote,
            keywords: oneMinuteKeywords,
        });
        if (!nextCopy) {
            setOneMinuteCopyNotice("请先输入班级进度和老师补充。");
            return;
        }
        setOneMinuteParentCopy(nextCopy);
        setOneMinuteStudentDrafts((current) => ({
            ...current,
            [oneMinuteSelectedStudentId]: {
                ...(current[oneMinuteSelectedStudentId] || {}),
                teacherNote: oneMinuteTeacherNote,
                parentCopy: nextCopy,
            },
        }));
        setOneMinuteCopyNotice("");
    };

    const copyOneMinuteCardSummary = async () => {
        const copied = await copyOneMinuteText(oneMinuteCardText, "家长卡片摘要已复制。");
        if (!copied || !oneMinuteSelectedStudentId) return;
        setOneMinuteCardCopied(true);
        setOneMinuteStudentDrafts((current) => ({
            ...current,
            [oneMinuteSelectedStudentId]: {
                ...(current[oneMinuteSelectedStudentId] || {}),
                teacherNote: oneMinuteTeacherNote,
                parentCopy: oneMinuteParentCopy,
                cardCopied: true,
            },
        }));
    };

    const confirmOneMinuteStudent = () => {
        if (!oneMinuteSelectedStudentId) return;
        setOneMinuteStudentDrafts((current) => ({
            ...current,
            [oneMinuteSelectedStudentId]: {
                ...(current[oneMinuteSelectedStudentId] || {}),
                teacherNote: oneMinuteTeacherNote,
                parentCopy: oneMinuteParentCopy,
                cardCopied: oneMinuteCardCopied,
            },
        }));
        setOneMinuteDoneMap((current) => ({
            ...current,
            [oneMinuteSelectedStudentId]: true,
        }));
        setOneMinuteStep("C");
        setOneMinuteCopyNotice(`${oneMinuteSelectedStudent?.name || "当前学生"}已标记为 done。`);
    };

    const handleCreateStudent = async (event) => {
        event.preventDefault();
        if (!classID || !isAssignedClass) {
            setStudentFormError("当前班级未分配给此教师，不能添加学生。");
            return;
        }
        if (!studentDraft.name.trim()) {
            setStudentFormError("请填写学生姓名。");
            return;
        }

        setIsSubmittingStudent(true);
        setStudentFormError("");
        setStudentFormMessage("");
        try {
            await dispatch(createTeacherDanceClassStudent(classID, {
                name: studentDraft.name,
                gender: studentDraft.gender,
                age: studentDraft.age,
                grade: studentDraft.grade,
                guardianName: studentDraft.guardianName,
                project: studentDraft.project,
                status: studentDraft.status,
            }));
            await dispatch(getDanceClassStudents(classID));
            setStudentDraft({
                name: "",
                gender: "",
                age: "",
                grade: "",
                guardianName: "",
                project: "",
                status: "active",
            });
            setStudentFormMessage("学生已添加到当前舞蹈班级。");
        } catch (err) {
            setStudentFormError(err.message || "添加学生失败，请稍后重试。");
        } finally {
            setIsSubmittingStudent(false);
        }
    };

    const openStudentProfile = (row) => {
        navigate("/Teacher/class/student/" + row.id);
    };

    const openAttendance = (row) => {
        if (!subjectID) {
            return;
        }
        navigate(`/Teacher/class/student/attendance/${row.id}/${subjectID}`)
    };

    const openMarks = (row) => {
        if (!subjectID) {
            return;
        }
        navigate(`/Teacher/class/student/marks/${row.id}/${subjectID}`)
    };

    const StudentsButtonHaver = ({ row }) => {
        const options = ['Take Attendance', 'Provide Marks'];

        const [open, setOpen] = React.useState(false);
        const anchorRef = React.useRef(null);
        const [selectedIndex, setSelectedIndex] = React.useState(0);

        const handleClick = () => {
            console.info(`You clicked ${options[selectedIndex]}`);
            if (selectedIndex === 0) {
                openAttendance(row);
            } else if (selectedIndex === 1) {
                openMarks(row);
            }
        };

        const handleMenuItemClick = (event, index) => {
            setSelectedIndex(index);
            setOpen(false);
        };

        const handleToggle = () => {
            setOpen((prevOpen) => !prevOpen);
        };

        const handleClose = (event) => {
            if (anchorRef.current && anchorRef.current.contains(event.target)) {
                return;
            }

            setOpen(false);
        };
        return (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "stretch", sm: "center" }}>
                {ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW ? (
                    <Chip
                        label={oneMinuteDoneMap[row.id] ? "已完成" : "待办"}
                        color={oneMinuteDoneMap[row.id] ? "success" : "warning"}
                        size="small"
                    />
                ) : null}
                {row.hasEvaluatedForCurrentLesson ? (
                    <>
                        <Chip label="已评价" color="success" size="small" />
                        <BlueButton
                            variant="outlined"
                            onClick={() => openTrainingRecord(row, "view")}
                        >
                            查看评价
                        </BlueButton>
                        <BlueButton
                            variant="contained"
                            onClick={() => openTrainingRecord(row, "edit")}
                        >
                            修改评价
                        </BlueButton>
                    </>
                ) : (
                    <BlueButton
                        variant="contained"
                        onClick={() => openTrainingRecord(row, "edit")}
                    >
                        课后评价
                    </BlueButton>
                )}
                <BlueButton
                    variant="contained"
                    onClick={() => openStudentProfile(row)}
                >
                    View
                </BlueButton>
                {subjectID ? (
                    <React.Fragment>
                        <ButtonGroup variant="contained" ref={anchorRef} aria-label="split button" fullWidth>
                            <Button onClick={handleClick} disabled={!subjectID}>{options[selectedIndex]}</Button>
                            <BlackButton
                                size="small"
                                aria-controls={open ? 'split-button-menu' : undefined}
                                aria-expanded={open ? 'true' : undefined}
                                aria-label="select merge strategy"
                                aria-haspopup="menu"
                                onClick={handleToggle}
                            >
                                {open ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                            </BlackButton>
                        </ButtonGroup>
                        <Popper
                            sx={{
                                zIndex: 1,
                            }}
                            open={open}
                            anchorEl={anchorRef.current}
                            role={undefined}
                            transition
                            disablePortal
                        >
                            {({ TransitionProps, placement }) => (
                                <Grow
                                    {...TransitionProps}
                                    style={{
                                        transformOrigin:
                                            placement === 'bottom' ? 'center top' : 'center bottom',
                                    }}
                                >
                                    <Paper>
                                        <ClickAwayListener onClickAway={handleClose}>
                                            <MenuList id="split-button-menu" autoFocusItem>
                                                {options.map((option, index) => (
                                                    <MenuItem
                                                        key={option}
                                                        disabled={index === 2}
                                                        selected={index === selectedIndex}
                                                        onClick={(event) => handleMenuItemClick(event, index)}
                                                    >
                                                        {option}
                                                    </MenuItem>
                                                ))}
                                            </MenuList>
                                        </ClickAwayListener>
                                    </Paper>
                                </Grow>
                            )}
                        </Popper>
                    </React.Fragment>
                ) : null}
            </Stack>
        );
    };

    const MobileStudentCard = ({ row }) => (
        <Paper variant="outlined" sx={{ p: 1.5, borderColor: '#d8e8d8' }}>
            <Stack spacing={1.25}>
                <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, wordBreak: 'break-word' }}>
                        {row.name || "未命名学生"}
                    </Typography>
                    {ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW ? (
                        <Chip
                            label={oneMinuteDoneMap[row.id] ? "已完成" : "待办"}
                            color={oneMinuteDoneMap[row.id] ? "success" : "warning"}
                            size="small"
                            sx={{ mt: 0.75 }}
                        />
                    ) : null}
                    <Typography variant="body2" color="text.secondary">
                        Roll Number: {row.rollNum ?? "-"}
                    </Typography>
                </Box>
                <Stack spacing={1}>
                    {row.hasEvaluatedForCurrentLesson ? (
                        <>
                            <Chip label="已评价" color="success" size="small" />
                            <BlueButton
                                fullWidth
                                size="large"
                                variant="outlined"
                                onClick={() => openTrainingRecord(row, "view")}
                                sx={{ minHeight: 44 }}
                            >
                                查看评价
                            </BlueButton>
                            <BlueButton
                                fullWidth
                                size="large"
                                variant="contained"
                                onClick={() => openTrainingRecord(row, "edit")}
                                sx={{ minHeight: 44 }}
                            >
                                修改评价
                            </BlueButton>
                        </>
                    ) : (
                        <BlueButton
                            fullWidth
                            size="large"
                            variant="contained"
                            onClick={() => openTrainingRecord(row, "edit")}
                            sx={{ minHeight: 44 }}
                        >
                            课后评价
                        </BlueButton>
                    )}
                </Stack>
            </Stack>
        </Paper>
    );

    const oneMinuteFlowPanel = ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW ? (
        <Paper sx={{ p: { xs: 1.5, sm: 2 }, borderLeft: "4px solid #7b1fa2", bgcolor: "#fcf8ff" }}>
            <Stack spacing={1.5}>
                <Box>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        <Typography variant="h5" sx={{ fontSize: { xs: '1.15rem', sm: '1.5rem' }, fontWeight: 800 }}>
                            一分钟评价测试版
                        </Typography>
                        <Chip size="small" color="secondary" label="staging feature flag" />
                    </Stack>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        仅用于测试 A / B / C / C1 / C2 前端流程；旧课后评价入口和保存逻辑不变。
                    </Typography>
                </Box>

                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {["A", "B", "C", "C1", "C2"].map((step) => (
                        <Button
                            key={step}
                            type="button"
                            size="small"
                            variant={oneMinuteStep === step ? "contained" : "outlined"}
                            onClick={() => goToOneMinuteStep(step)}
                        >
                            {step}
                        </Button>
                    ))}
                </Stack>

                {oneMinuteCopyNotice ? (
                    <Alert severity={oneMinuteCopyNotice.includes("失败") ? "warning" : "info"}>
                        {oneMinuteCopyNotice}
                    </Alert>
                ) : null}

                {oneMinuteStep === "A" ? (
                    <Stack spacing={1.5}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                            A：班级进度
                        </Typography>
                        <TextField
                            label="本节课班级进度"
                            value={oneMinuteClassProgress}
                            onChange={handleOneMinuteClassProgressChange}
                            placeholder="例如：今天练习恰恰前进锁步、节奏数拍和核心控制。"
                            multiline
                            minRows={2}
                            fullWidth
                            size="small"
                        />
                        <Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }}>
                                可复用已点选公共课堂内容：
                            </Typography>
                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                {oneMinuteCourseTokens.length > 0 ? oneMinuteCourseTokens.map((token) => (
                                    <Chip key={token} size="small" label={token} />
                                )) : (
                                    <Typography variant="body2" color="text.secondary">暂未点选公共课堂内容。</Typography>
                                )}
                            </Stack>
                        </Box>
                        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                            <Button type="button" variant="contained" onClick={refreshOneMinuteClassDraft}>
                                整理关键词 / 生成测试草稿
                            </Button>
                            <Button type="button" variant="outlined" onClick={() => goToOneMinuteStep("B")}>
                                下一步：教师建议版
                            </Button>
                        </Stack>
                        <Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }}>
                                关键词
                            </Typography>
                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                {oneMinuteKeywords.length > 0 ? oneMinuteKeywords.map((keyword) => (
                                    <Chip key={keyword} size="small" color="primary" variant="outlined" label={keyword} />
                                )) : (
                                    <Typography variant="body2" color="text.secondary">点击生成后显示。</Typography>
                                )}
                            </Stack>
                        </Box>
                        <TextField
                            label="班级群文案"
                            value={oneMinuteClassCopy}
                            onChange={(event) => {
                                setOneMinuteClassCopy(event.target.value);
                                setOneMinuteAdviceEdited(false);
                                setOneMinuteCopyNotice("");
                            }}
                            multiline
                            minRows={5}
                            fullWidth
                            size="small"
                        />
                        <Button
                            type="button"
                            variant="outlined"
                            startIcon={<ContentCopy />}
                            onClick={() => copyOneMinuteText(oneMinuteClassCopy, "班级群文案已复制。")}
                            disabled={!oneMinuteClassCopy}
                            sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}
                        >
                            复制班级群文案
                        </Button>
                    </Stack>
                ) : null}

                {oneMinuteStep === "B" ? (
                    <Stack spacing={1.5}>
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                B：教师建议版
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                老师内部使用，不默认发给家长。
                            </Typography>
                        </Box>
                        <Box sx={{ p: 1.25, bgcolor: "white", border: "1px solid #eadff2", borderRadius: 1 }}>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }}>
                                已继承课堂词条
                            </Typography>
                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                {oneMinuteCourseTokens.length > 0 ? oneMinuteCourseTokens.map((token) => (
                                    <Chip key={token} size="small" label={token} />
                                )) : (
                                    <Typography variant="body2" color="text.secondary">暂无词条，请先在 A 班级进度中点选或输入本节课内容。</Typography>
                                )}
                            </Stack>
                        </Box>
                        <TextField
                            label="进度"
                            value={oneMinuteAdvice.progress}
                            onChange={(event) => handleOneMinuteAdviceChange("progress", event.target.value)}
                            placeholder="请先在 A 班级进度中输入本节课内容。"
                            multiline
                            minRows={2}
                            fullWidth
                            size="small"
                        />
                        <TextField
                            label="卡点"
                            value={oneMinuteAdvice.blocker}
                            onChange={(event) => handleOneMinuteAdviceChange("blocker", event.target.value)}
                            placeholder="请先在 A 班级进度中输入本节课内容。"
                            multiline
                            minRows={2}
                            fullWidth
                            size="small"
                        />
                        <TextField
                            label="下节课目标"
                            value={oneMinuteAdvice.nextGoal}
                            onChange={(event) => handleOneMinuteAdviceChange("nextGoal", event.target.value)}
                            placeholder="请先在 A 班级进度中输入本节课内容。"
                            multiline
                            minRows={2}
                            fullWidth
                            size="small"
                        />
                        <Button type="button" variant="contained" onClick={() => goToOneMinuteStep("C")}>
                            下一步：学生待办
                        </Button>
                    </Stack>
                ) : null}

                {oneMinuteStep === "C" ? (
                    <Stack spacing={1.5}>
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                C：学生评价待办页
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                点击学生进入个人评价，自动继承 A 页班级内容。
                            </Typography>
                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                                <Chip size="small" color="warning" label={`待办 ${oneMinutePendingCount} 人`} />
                                <Chip size="small" color="success" label={`已完成 ${oneMinuteDoneCount} 人`} />
                            </Stack>
                        </Box>
                        <Box sx={{ p: 1.25, bgcolor: "white", border: "1px solid #eadff2", borderRadius: 1, whiteSpace: "pre-wrap" }}>
                            <Typography variant="body2">{oneMinuteInheritedClassContent || "暂无班级内容，可先回到 A 补充。"}</Typography>
                        </Box>
                        <Stack spacing={1}>
                            {studentRows.length > 0 ? studentRows.map((row) => {
                                const isDone = Boolean(oneMinuteDoneMap[row.id]);
                                return (
                                <Paper
                                    key={row.id}
                                    variant="outlined"
                                    sx={{
                                        p: 1.25,
                                        borderColor: isDone ? "#81c784" : "#f0b45c",
                                        bgcolor: isDone ? "#f6fff7" : "#fffaf1",
                                    }}
                                >
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between">
                                        <Box>
                                            <Typography variant="subtitle2">{row.name || "未命名学生"}</Typography>
                                            <Chip
                                                size="small"
                                                color={isDone ? "success" : "warning"}
                                                label={isDone ? "已完成" : "待办"}
                                            />
                                        </Box>
                                        <Button type="button" variant={isDone ? "outlined" : "contained"} onClick={() => selectOneMinuteStudent(row)}>
                                            {isDone ? "查看/修改本地草稿" : "进入该学员评价"}
                                        </Button>
                                    </Stack>
                                </Paper>
                            );}) : (
                                <Typography variant="body2" color="text.secondary">暂无学生列表。</Typography>
                            )}
                        </Stack>
                    </Stack>
                ) : null}

                {oneMinuteStep === "C1" ? (
                    <Stack spacing={1.5}>
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                C1：生成/编辑家长文案
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                当前学生：{oneMinuteSelectedStudent?.name || "未选择"}
                            </Typography>
                        </Box>
                        <Box sx={{ p: 1.25, bgcolor: "white", border: "1px solid #eadff2", borderRadius: 1, whiteSpace: "pre-wrap" }}>
                            <Typography variant="body2">{oneMinuteInheritedClassContent || "暂无继承班级内容。"}</Typography>
                        </Box>
                        <TextField
                            label="老师补充"
                            value={oneMinuteTeacherNote}
                            onChange={handleOneMinuteTeacherNoteChange}
                            placeholder="例如：今天节奏进入更快，前进锁步还需要继续稳定。"
                            multiline
                            minRows={2}
                            fullWidth
                            size="small"
                            disabled={!oneMinuteSelectedStudent}
                        />
                        <TextField
                            label="家长文案"
                            value={oneMinuteParentCopy}
                            onChange={handleOneMinuteParentCopyChange}
                            placeholder="请先输入老师补充，再点击“生成/更新家长文案”。"
                            multiline
                            minRows={5}
                            fullWidth
                            size="small"
                            disabled={!oneMinuteSelectedStudent}
                        />
                        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                            <Button
                                type="button"
                                variant="contained"
                                onClick={generateOneMinuteParentDraft}
                                disabled={!oneMinuteSelectedStudent}
                            >
                                生成/更新家长文案
                            </Button>
                            <Button
                                type="button"
                                variant="outlined"
                                startIcon={<ContentCopy />}
                                onClick={() => copyOneMinuteText(oneMinuteParentCopy, "家长文案已复制。")}
                                disabled={!oneMinuteParentCopy}
                            >
                                复制家长文案
                            </Button>
                            <Button
                                type="button"
                                variant="contained"
                                onClick={() => goToOneMinuteStep("C2")}
                                disabled={!oneMinuteSelectedStudent}
                            >
                                下一步：确认保存家长卡片
                            </Button>
                        </Stack>
                    </Stack>
                ) : null}

                {oneMinuteStep === "C2" ? (
                    <Stack spacing={1.5}>
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                C2：确认保存家长卡片
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                当前学生：{oneMinuteSelectedStudent?.name || "未选择"}
                            </Typography>
                        </Box>
                        <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "white" }}>
                            <Stack spacing={1}>
                                <Typography variant="h6" sx={{ fontSize: "1.05rem" }}>
                                    {oneMinuteSelectedStudent?.name || "学生"} · 课后成长卡片
                                </Typography>
                                <Divider />
                                <Chip
                                    size="small"
                                    color={oneMinuteParentCopy ? "success" : "warning"}
                                    label={oneMinuteParentCopy ? "家长文案已生成" : "家长文案待生成"}
                                    sx={{ alignSelf: "flex-start" }}
                                />
                                <Chip
                                    size="small"
                                    color={oneMinuteCardCopied ? "success" : "default"}
                                    label={oneMinuteCardCopied ? "已复制" : "未复制"}
                                    sx={{ alignSelf: "flex-start" }}
                                />
                                <Typography variant="body2" color="text.secondary">
                                    关键词：{oneMinuteKeywords.length ? oneMinuteKeywords.join("、") : "待补充"}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    老师补充：{oneMinuteTeacherNote || "待补充"}
                                </Typography>
                            </Stack>
                        </Paper>
                        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                            <Button
                                type="button"
                                variant="outlined"
                                startIcon={<ContentCopy />}
                                onClick={copyOneMinuteCardSummary}
                                disabled={!oneMinuteCardText}
                            >
                                复制家长卡片
                            </Button>
                            <Button
                                type="button"
                                variant="outlined"
                                onClick={() => goToOneMinuteStep("C")}
                            >
                                返回待办
                            </Button>
                            <Button
                                type="button"
                                variant="contained"
                                onClick={confirmOneMinuteStudent}
                                disabled={!oneMinuteSelectedStudent}
                            >
                                确认保存并返回待办
                            </Button>
                        </Stack>
                    </Stack>
                ) : null}
            </Stack>
        </Paper>
    ) : null;

    const addStudentForm = (
        <Paper
            component="form"
            onSubmit={handleCreateStudent}
            sx={{ p: { xs: 1.5, sm: 2 }, borderLeft: "4px solid #1565c0" }}
        >
            <Stack spacing={1.5}>
                <Box>
                    <Typography variant="h5" sx={{ fontSize: { xs: '1.15rem', sm: '1.5rem' } }}>
                        添加学生
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        低频管理操作，需要新增学员时再填写。
                    </Typography>
                </Box>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                    <TextField
                        name="name"
                        label="学生姓名"
                        value={studentDraft.name}
                        onChange={handleStudentDraftChange}
                        required
                        fullWidth
                        size="small"
                        disabled={!isAssignedClass || isSubmittingStudent}
                    />
                    <TextField
                        name="gender"
                        label="性别"
                        select
                        value={studentDraft.gender}
                        onChange={handleStudentDraftChange}
                        fullWidth
                        size="small"
                        disabled={!isAssignedClass || isSubmittingStudent}
                    >
                        <MenuItem value="">未选择</MenuItem>
                        {GENDER_OPTIONS.map((gender) => (
                            <MenuItem key={gender} value={gender}>{gender}</MenuItem>
                        ))}
                    </TextField>
                </Stack>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                    <TextField
                        name="age"
                        label="年龄"
                        value={studentDraft.age}
                        onChange={handleStudentDraftChange}
                        fullWidth
                        size="small"
                        disabled={!isAssignedClass || isSubmittingStudent}
                    />
                    <TextField
                        name="grade"
                        label="年级"
                        value={studentDraft.grade}
                        onChange={handleStudentDraftChange}
                        fullWidth
                        size="small"
                        disabled={!isAssignedClass || isSubmittingStudent}
                    />
                </Stack>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                    <TextField
                        name="guardianName"
                        label="家长微信名"
                        value={studentDraft.guardianName}
                        onChange={handleStudentDraftChange}
                        fullWidth
                        size="small"
                        disabled={!isAssignedClass || isSubmittingStudent}
                    />
                    <TextField
                        name="project"
                        label="项目（可选）"
                        select
                        value={studentDraft.project}
                        onChange={handleStudentDraftChange}
                        fullWidth
                        size="small"
                        disabled={!isAssignedClass || isSubmittingStudent}
                    >
                        <MenuItem value="">未选择</MenuItem>
                        {STUDENT_PROJECTS.map((project) => (
                            <MenuItem key={project} value={project}>{project}</MenuItem>
                        ))}
                    </TextField>
                </Stack>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                    <TextField
                        name="status"
                        label="学习状态"
                        select
                        value={studentDraft.status}
                        onChange={handleStudentDraftChange}
                        fullWidth
                        size="small"
                        disabled={!isAssignedClass || isSubmittingStudent}
                    >
                        <MenuItem value="active">active</MenuItem>
                        <MenuItem value="paused">paused</MenuItem>
                    </TextField>
                </Stack>
                {studentFormError ? <Alert severity="warning">{studentFormError}</Alert> : null}
                {studentFormMessage ? <Alert severity="success">{studentFormMessage}</Alert> : null}
                <Box>
                    <BlueButton
                        type="submit"
                        variant="contained"
                        disabled={!isAssignedClass || isSubmittingStudent}
                        sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
                    >
                        {isSubmittingStudent ? "添加中..." : "添加到当前班级"}
                    </BlueButton>
                </Box>
            </Stack>
        </Paper>
    );

    return (
        <Box sx={{ width: '100%', maxWidth: '100%', p: { xs: 1, sm: 3 } }}>
            <Stack spacing={2}>
                <Typography variant="h4" align="center" gutterBottom sx={{ fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
                    班级详情
                </Typography>
                {!classID && (
                    <Alert severity="warning">
                        当前老师账号没有分配班级，请先补齐老师班级信息。
                    </Alert>
                )}
                {classID && !isAssignedClass && !hasTrustedLessonContext && (
                    <Alert severity="warning">
                        当前班级未分配给此教师，请从老师首页进入已分配班级。
                    </Alert>
                )}
                {error && (
                    <Alert severity="warning">
                        班级学生暂时加载失败：{String(error)}。当前课程信息已保留，可返回首页后重试。
                    </Alert>
                )}
                <Paper sx={{ p: { xs: 1.5, sm: 2 }, borderLeft: "4px solid #2e7d32" }}>
                    <Typography variant="h5" gutterBottom sx={{ fontSize: { xs: '1.15rem', sm: '1.5rem' } }}>
                        {lessonContext.className || className}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        固定时间：{lessonContextSchedule || scheduleText}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        学生：{classStudentCount || 0} 位
                    </Typography>
                    {schoolName ? (
                        <Typography variant="body2" color="text.secondary">
                            学校/校区：{schoolName}
                        </Typography>
                    ) : null}
                </Paper>
                {hasLessonContext && (
                    <Alert severity="info">
                        当前课程：{lessonContext.className || className}
                        {lessonContextSchedule ? ` / ${lessonContextSchedule}` : ""}
                        {schoolName ? ` / ${schoolName}` : ""}
                        {lessonContext.lessonSnapshotId ? ` / 快照：${lessonContext.lessonSnapshotId}` : ""}
                    </Alert>
                )}
                {classProgressStatusNotice}
                <Paper sx={{ p: { xs: 1.5, sm: 2 }, borderLeft: "4px solid #1976d2", bgcolor: "#f8fbff" }}>
                    <Stack spacing={1.5}>
                        <Box>
                            <Typography variant="h5" sx={{ fontSize: { xs: '1.15rem', sm: '1.5rem' }, fontWeight: 800 }}>
                                今天先处理
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                班级群文案用于快速发群，学生课后点评进入个人成长记录。
                            </Typography>
                        </Box>
                        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                            <Button
                                type="button"
                                variant="contained"
                                onClick={() => scrollToSection(classReportRef)}
                                disabled={!isAssignedClass}
                                sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
                            >
                                写班级群文案
                            </Button>
                            <Button
                                type="button"
                                variant="outlined"
                                onClick={() => scrollToSection(studentListRef)}
                                disabled={!isAssignedClass}
                                sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
                            >
                                选学生做课后点评
                            </Button>
                        </Stack>
                    </Stack>
                </Paper>
                <Paper ref={classReportRef} sx={{ p: { xs: 1.5, sm: 2 }, borderLeft: "4px solid #8a6b35", bgcolor: "#fffdf8" }}>
                    <Stack spacing={1.5}>
                        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1.5, flexWrap: "wrap", alignItems: "flex-start" }}>
                            <Box>
                                <Typography variant="h5" sx={{ fontSize: { xs: '1.15rem', sm: '1.5rem' } }}>
                                    今日班级群文案
                                </Typography>
                                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
                                    <Chip
                                        size="small"
                                        color={classReportSaved ? "primary" : "warning"}
                                        label={classReportStatusLoading ? "状态同步中" : (classReportSaved ? "今日已处理" : "今日待处理")}
                                    />
                                    <Chip size="small" variant="outlined" label={`${classStudentCount || 0} 位同学`} />
                                </Stack>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                                    {lessonContext.className || className} · {lessonContextSchedule || scheduleText}
                                </Typography>
                            </Box>
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ width: { xs: "100%", sm: "auto" } }}>
                                <Button
                                    type="button"
                                    variant="outlined"
                                    startIcon={<RestartAlt />}
                                    onClick={resetClassReportDraft}
                                    disabled={!isAssignedClass}
                                    sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
                                >
                                    清空重写
                                </Button>
                                <Button
                                    type="button"
                                    variant="contained"
                                    startIcon={<ContentCopy />}
                                    onClick={copyClassReport}
                                    disabled={!classID || !isAssignedClass || (ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW && !classReportText)}
                                    sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
                                >
                                    复制到微信群
                                </Button>
                            </Stack>
                        </Box>
                        <Box sx={{ p: 1.25, borderRadius: 1, bgcolor: '#f1f6ff', border: '1px solid #cfe0fa' }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, color: '#24518f' }}>本节课公共课堂内容（本节课所有孩子可复用）</Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                先在这里点选内容，再进入学生课后评价会默认带入；可在学生页继续增删调整。
                            </Typography>
                                <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 0.75 }}>
                                    <Button
                                        type="button"
                                        variant={sharedCourseBranch === "latin" ? "contained" : "outlined"}
                                        size="small"
                                        onClick={() => handleSharedCourseBranchChange("latin")}
                                    >
                                        拉丁
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={sharedCourseBranch === "foundation" ? "contained" : "outlined"}
                                        size="small"
                                        onClick={() => handleSharedCourseBranchChange("foundation")}
                                    >
                                        舞蹈基础
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={sharedCourseBranch === "physical" ? "contained" : "outlined"}
                                        size="small"
                                        onClick={() => handleSharedCourseBranchChange("physical")}
                                    >
                                        素质训练
                                    </Button>
                                </Stack>
                            {sharedCourseBranch === "latin" && (
                                <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 0.75 }}>
                                    {LATIN_DANCES.map((dance) => (
                                        <Button
                                            type="button"
                                            key={dance}
                                            variant={sharedCourseDance === dance ? "contained" : "outlined"}
                                            size="small"
                                            onClick={() => handleSharedCourseDanceChange(dance)}
                                        >
                                            {dance}
                                        </Button>
                                    ))}
                                </Stack>
                            )}
                            <Stack direction="row" flexWrap="wrap" gap={1}>
                                {(sharedCourseBranch === "latin" ? LATIN_CATEGORIES : sharedCourseBranch === "physical" ? PHYSICAL_CATEGORIES : FOUNDATION_CATEGORIES).map((category) => (
                                    <Button
                                        type="button"
                                        key={category}
                                        variant={sharedCourseCategory === category ? "contained" : "outlined"}
                                        size="small"
                                        onClick={() => handleSharedCourseCategoryChange(category)}
                                    >
                                        {category}
                                    </Button>
                                ))}
                            </Stack>
                        </Box>
                        <Box sx={{ p: 1.25, borderRadius: 1, bgcolor: '#fff7ed', border: '1px solid #efd2ad' }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, color: '#8a520c' }}>动作项</Typography>
                            <Stack direction="row" flexWrap="wrap" gap={1}>
                                {visibleSharedCourseItems.map((item) => {
                                    const selected = selectedSharedCourseItems.some((selectedItem) => selectedItem.id === item.id);
                                    return (
                                        <Button
                                            type="button"
                                            key={item.id}
                                            variant={selected ? "contained" : "outlined"}
                                            size="small"
                                            onClick={() => toggleSharedCourseItem(item)}
                                        >
                                            {item.name}
                                        </Button>
                                    );
                                })}
                            </Stack>
                        </Box>
                        <Box sx={{ mt: 0.75 }}>
                            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>已选公共课堂内容</Typography>
                            {selectedSharedCourseItems.length > 0 ? (
                                <Stack direction="row" flexWrap="wrap" spacing={1}>
                                    {selectedSharedCourseItems.map((item) => (
                                        <Chip
                                            key={item.id}
                                            label={item.name || getCourseItemLabel(item)}
                                            onDelete={() => toggleSharedCourseItem(item)}
                                            size="small"
                                        />
                                    ))}
                                </Stack>
                            ) : (
                                <Typography variant="body2" color="text.secondary">暂未选择本节课公共内容，点击按钮继续添加。</Typography>
                            )}
                        </Box>
                        {classReportNotice ? (
                            <Alert severity={classReportNotice.includes("失败") ? "warning" : "success"}>
                                {classReportNotice}
                            </Alert>
                        ) : null}
                        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                            <TextField
                                name="trainingContent"
                                label="本节课/本阶段练习内容"
                                value={classReportDraft.trainingContent}
                                onChange={handleClassReportDraftChange}
                                placeholder="例如：今天主要练习恰恰基本步、节奏口令和手位配合。"
                                fullWidth
                                multiline
                                minRows={2}
                                size="small"
                                disabled={!isAssignedClass}
                            />
                            <TextField
                                name="progressPoint"
                                label="班级整体进步点"
                                value={classReportDraft.progressPoint}
                                onChange={handleClassReportDraftChange}
                                placeholder="例如：整体节奏进入更快，孩子们能跟着老师完成整组动作。"
                                fullWidth
                                multiline
                                minRows={2}
                                size="small"
                                disabled={!isAssignedClass}
                            />
                        </Stack>
                        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                            <TextField
                                name="nextFocus"
                                label="常见问题 / 下节课重点"
                                value={classReportDraft.nextFocus}
                                onChange={handleClassReportDraftChange}
                                placeholder="例如：下节课继续把脚下重心和动作收尾练清楚。"
                                fullWidth
                                multiline
                                minRows={2}
                                size="small"
                                disabled={!isAssignedClass}
                            />
                            <TextField
                                name="teacherNote"
                                label="老师补充一句"
                                value={classReportDraft.teacherNote}
                                onChange={handleClassReportDraftChange}
                                placeholder="例如：这周家里不用练太久，能跟孩子聊聊今天学了什么就很好。"
                                fullWidth
                                multiline
                                minRows={2}
                                size="small"
                                disabled={!isAssignedClass}
                            />
                        </Stack>
                        <Box sx={{ p: 1.5, bgcolor: "white", border: "1px solid #eadbbd", borderRadius: 1, whiteSpace: "pre-wrap" }}>
                            <Typography variant="body2" sx={{ lineHeight: 1.8 }}>
                                {classReportText || (ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW ? "暂无可预览内容" : "")}
                            </Typography>
                        </Box>
                    </Stack>
                </Paper>
                {oneMinuteFlowPanel}
                <Paper ref={studentListRef} sx={{ width: '100%', overflowX: { xs: 'visible', sm: 'auto' }, p: { xs: 1.5, sm: 2 } }}>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "flex-start", sm: "center" }} justifyContent="space-between" sx={{ mb: 1.5 }}>
                        <Typography variant="h5" gutterBottom sx={{ fontSize: { xs: '1.15rem', sm: '1.5rem' }, mb: 0 }}>
                            学生课后点评
                        </Typography>
                        {ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW ? (
                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                <Chip size="small" color="warning" label={`今日待处理 ${oneMinutePendingCount}`} />
                                <Chip size="small" color="success" label={`已完成 ${oneMinuteDoneCount}`} />
                                <Chip size="small" variant="outlined" label={`共 ${classStudentCount || 0} 位同学`} />
                            </Stack>
                        ) : null}
                    </Stack>

                    {loading ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 3 }}>
                            <CircularProgress size={22} />
                            <Typography variant="body2">正在加载班级学生...</Typography>
                        </Box>
                    ) : isAssignedClass && Array.isArray(danceClassStudents) && danceClassStudents.length > 0 ? (
                        isMobile ? (
                            <Stack spacing={1.25}>
                                {studentRows.map((row) => (
                                    <MobileStudentCard key={row.id} row={row} />
                                ))}
                            </Stack>
                        ) : (
                            <Box sx={{ minWidth: { sm: 'auto' } }}>
                                <TableTemplate buttonHaver={StudentsButtonHaver} columns={studentColumns} rows={studentRows} />
                            </Box>
                        )
                    ) : (
                        <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', sm: 'flex-end' }, marginTop: '16px' }}>
                            {error ? "学生列表暂未加载成功，请检查网络后刷新。" : isAssignedClass ? "暂无学生" : "暂无可查看的分配班级学生"}
                        </Box>
                    )}
                </Paper>
                {addStudentForm}
            </Stack>
        </Box>
    );
};

export default TeacherClassDetails;
