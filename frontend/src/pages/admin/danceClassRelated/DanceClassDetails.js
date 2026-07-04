import { useEffect, useMemo, useState } from "react";
import { Alert, Box, Button, CircularProgress, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import axios from "axios";
import API from "../../../config/api";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import styled from "styled-components";
import { createDanceClassStudent, getDanceClassDetails, getDanceClassStudents, updateDanceClassBasicInfo, updateDanceClassSchedule } from "../../../redux/danceClassRelated/danceClassHandle";

const DANCE_STYLES = ['拉丁舞', '芭蕾', '街舞', '中国舞', '爵士舞', '其他'];
const GENDER_OPTIONS = ['男', '女'];
const LEVELS = ['初级', '中级', '高级'];
const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const SCORE_LABELS = {
    physical: "课堂表现",
    flexibility: "动作完成",
    coordination: "节奏音乐",
    technique: "学习状态",
    performance: "配合度",
};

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

const getScheduleDraftFromClass = (danceClass) => {
    const weeklySlots = Array.isArray(danceClass?.weeklyScheduleSlots)
        ? danceClass.weeklyScheduleSlots
            .filter((slot) => slot?.dayOfWeek && slot?.startTime && slot?.endTime)
            .map((slot) => ({
                dayOfWeek: slot.dayOfWeek,
                startTime: slot.startTime,
                endTime: slot.endTime,
            }))
        : [];

    if (weeklySlots.length > 0) {
        return weeklySlots;
    }

    const days = Array.isArray(danceClass?.scheduleDays)
        ? danceClass.scheduleDays.filter(Boolean)
        : [];
    const startTime = typeof danceClass?.startTime === "string" ? danceClass.startTime : "";
    const endTime = typeof danceClass?.endTime === "string" ? danceClass.endTime : "";

    if (days.length > 0 && startTime && endTime) {
        return days.map((dayOfWeek) => ({ dayOfWeek, startTime, endTime }));
    }

    return [{ dayOfWeek: "", startTime: "", endTime: "" }];
};

const formatDateTime = (value) => {
    if (!value) return "暂无";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "暂无";
    return date.toLocaleString("zh-CN", { hour12: false });
};

const formatDateLabel = (value) => {
    if (!value) return "日期未记录";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "日期未记录";
    return date.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" });
};

const getAttendanceText = (status) => {
    if (!status) return "考勤未记录";
    if (status === "present") return "已到课";
    if (status === "absent") return "缺课";
    if (status === "leave") return "请假";
    if (status === "late") return "迟到";
    return "考勤状态未知";
};

const getTextOrEmpty = (value) => {
    if (!value || typeof value !== "string") return "暂无";
    const text = value.trim();
    return text || "暂无";
};

const normalizeTextValue = (value) => {
    if (typeof value !== "string") return "";
    const text = value.trim();
    return text;
};

const normalizeNumber = (value) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return null;
    return num;
};

const getScoreRows = (scores = {}) => {
    return Object.entries(SCORE_LABELS).map(([key, label]) => ({
        label,
        value: normalizeNumber(scores?.[key]),
    }));
};

const hasScoreData = (scores = {}) => getScoreRows(scores).some((item) => item.value !== null && item.value > 0);

const hasGrowthText = (growthFeedback = {}) => {
    return [
        growthFeedback.trainingContent,
        growthFeedback.observedChange,
        growthFeedback.completion,
        growthFeedback.nextGoal,
        growthFeedback.parentSupport,
        growthFeedback.parentMessage,
    ].some((value) => Boolean(normalizeTextValue(value)));
};

const hasFeedbackContent = (record) => {
    const feedback = record?.growthFeedback || {};
    return Boolean(
        getTextOrEmpty(feedback.trainingContent) !== "暂无" ||
        getTextOrEmpty(feedback.observedChange) !== "暂无" ||
        getTextOrEmpty(feedback.completion) !== "暂无" ||
        getTextOrEmpty(feedback.nextGoal) !== "暂无" ||
        getTextOrEmpty(feedback.parentSupport) !== "暂无" ||
        getTextOrEmpty(feedback.parentMessage) !== "暂无" ||
        getTextOrEmpty(record?.teacherComment) !== "暂无"
    );
};

const toDateKey = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
};

const getProgressRecordId = (record) => record?.id || record?._id || record?.recordId || "";

const getProgressStudentId = (record) => {
    const student = record?.student;
    if (!student) return "";
    if (typeof student === "string") return student;
    return student?.id || student?._id || student?.recordId || "";
};

const getStudentIdFromDraft = (student) => {
    if (!student) return "";
    if (typeof student === "string") return student;
    return student._id || student.id || student?.recordId || "";
};

const groupProgressByDate = (records = []) => {
    const grouped = {};

    records.forEach((record) => {
        const dateKey = toDateKey(record?.date || record?.courseTime || record?.createdAt) || "date-unknown";
        const label = formatDateLabel(record?.date || record?.courseTime || record?.createdAt);
        const ts = new Date(record?.updatedAt || record?.createdAt || record?.date || record?.courseTime || 0).getTime();
        if (!grouped[dateKey]) {
            grouped[dateKey] = {
                dateKey,
                dateLabel: label,
                records: [],
                latestTs: Number.isNaN(ts) ? 0 : ts,
            };
        }
        grouped[dateKey].records.push(record);
        const safeTs = Number.isNaN(ts) ? 0 : ts;
        if (safeTs > grouped[dateKey].latestTs) {
            grouped[dateKey].latestTs = safeTs;
        }
    });

    return Object.values(grouped)
        .map((group) => {
            const records = [...group.records].sort((a, b) => {
                const aTime = new Date(a?.updatedAt || a?.createdAt || a?.date || 0).getTime();
                const bTime = new Date(b?.updatedAt || b?.createdAt || b?.date || 0).getTime();
                const aTs = Number.isNaN(aTime) ? 0 : aTime;
                const bTs = Number.isNaN(bTime) ? 0 : bTime;
                return bTs - aTs;
            });

            const teacherNames = records
                .map((record) => record?.teacher?.name || "")
                .filter(Boolean);
            const uniqueTeacherNames = [...new Set(teacherNames)];
            const hasFeedbackCount = records.filter((record) => hasFeedbackContent(record)).length;

            return {
                ...group,
                records,
                teacherNames: uniqueTeacherNames,
                hasFeedbackCount,
                recordCount: records.length,
                latestAt: group.latestTs ? formatDateTime(group.latestTs) : "暂无",
                updatedAtLabel: group.latestTs ? formatDateTime(group.latestTs) : "暂无",
            };
        })
        .sort((a, b) => (b.latestTs || 0) - (a.latestTs || 0));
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

const DetailItem = ({ label, value }) => (
    <Box>
        <Typography variant="caption" color="text.secondary">
            {label}
        </Typography>
        <Typography variant="body2">{value || "暂无"}</Typography>
    </Box>
);

const getSchoolId = (school) => {
    if (!school) return "";
    if (typeof school === "object") return school._id || school.id || "";
    return school;
};

const getSchoolName = (school) => {
    if (!school) return "";
    if (typeof school === "object") return school.schoolName || school.name || "";
    return String(school);
};

const getTeacherId = (teacher) => {
    if (!teacher) return "";
    if (typeof teacher === "object") return teacher._id || teacher.id || "";
    return teacher;
};

const getTeacherName = (teacher) => {
    if (!teacher) return "";
    if (typeof teacher === "object") return teacher.name || teacher.email || "";
    return String(teacher);
};

const DanceClassDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { danceClassDetails, danceClassStudents, loading, error } = useSelector((state) => state.danceClass);
    const { currentUser, currentRole } = useSelector((state) => state.user);
    const [classDraft, setClassDraft] = useState({
        danceClassName: "",
        danceStyle: "",
        level: "",
        school: "",
        teacher: "",
    });
    const [classMessage, setClassMessage] = useState("");
    const [classError, setClassError] = useState("");
    const [schoolOptions, setSchoolOptions] = useState([]);
    const [schoolListError, setSchoolListError] = useState("");
    const [teacherOptions, setTeacherOptions] = useState([]);
    const [teacherListError, setTeacherListError] = useState("");
    const [scheduleDraft, setScheduleDraft] = useState([{ dayOfWeek: "", startTime: "", endTime: "" }]);
    const [scheduleMessage, setScheduleMessage] = useState("");
    const [scheduleError, setScheduleError] = useState("");
    const [studentDraft, setStudentDraft] = useState({
        name: "",
        gender: "",
        age: "",
        grade: "",
        guardianName: "",
        project: "",
        status: "active",
    });
    const [studentMessage, setStudentMessage] = useState("");
    const [studentError, setStudentError] = useState("");
    const [progressLoading, setProgressLoading] = useState(false);
    const [progressError, setProgressError] = useState("");
    const [classProgress, setClassProgress] = useState([]);
    const [expandedSessionKeys, setExpandedSessionKeys] = useState({});
    const [expandedRecordKeys, setExpandedRecordKeys] = useState({});
    const [expandedChartKeys, setExpandedChartKeys] = useState({});
    const [deletingRecordId, setDeletingRecordId] = useState("");
    const [deleteError, setDeleteError] = useState("");
    const [selectedStudentSummaryId, setSelectedStudentSummaryId] = useState("");
    const currentUserId = currentUser?._id;
    const currentUserRole = currentRole;
    const students = useMemo(() => (Array.isArray(danceClassStudents) ? danceClassStudents : []), [danceClassStudents]);

    useEffect(() => {
        if (id) {
            dispatch(getDanceClassDetails(id));
            dispatch(getDanceClassStudents(id));
        }
    }, [dispatch, id]);

    useEffect(() => {
        if (!id) {
            setClassProgress([]);
            return;
        }

        if (!currentUserId || currentUserRole !== "Admin") {
            setProgressError("请先使用 Admin 身份登录后查看课后评价记录");
            setClassProgress([]);
            return;
        }

        let isMounted = true;

        const adminID = currentUserId;

        const fetchClassProgress = async () => {
                setProgressLoading(true);
                setProgressError("");
                setDeleteError("");

            try {
                const result = await axios.get(`${API}/Admin/DanceClass/${id}/StudentProgress`, {
                    params: { adminID },
                });
                if (!isMounted) return;
                const raw = result?.data;
                if (Array.isArray(raw)) {
                    setClassProgress(raw);
                } else if (Array.isArray(raw?.records)) {
                    setClassProgress(raw.records);
                } else {
                    setClassProgress([]);
                }
                setExpandedSessionKeys({});
                setExpandedRecordKeys({});
            } catch (err) {
                if (!isMounted) return;
                setProgressError(err.response?.data?.message || err.message || "课后评价记录加载失败");
                setClassProgress([]);
            } finally {
                if (isMounted) {
                    setProgressLoading(false);
                }
            }
        };

        fetchClassProgress();

        return () => {
            isMounted = false;
        };
    }, [id, currentUserId, currentUserRole]);

    const groupedProgress = useMemo(() => groupProgressByDate(classProgress), [classProgress]);
    const selectedStudentProgress = useMemo(
        () => (
            selectedStudentSummaryId
                ? classProgress.filter((record) => getProgressStudentId(record) === selectedStudentSummaryId)
                : []
        ),
        [classProgress, selectedStudentSummaryId]
    );
    const selectedStudentProgressGroups = useMemo(
        () => groupProgressByDate(selectedStudentProgress),
        [selectedStudentProgress]
    );
    const selectedStudentName = useMemo(() => {
        const target = students.find((student) => getStudentIdFromDraft(student) === selectedStudentSummaryId);
        return target?.name || "该学生";
    }, [students, selectedStudentSummaryId]);

    const toggleSessionExpand = (key) => {
        setExpandedSessionKeys((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const toggleRecordExpand = (key) => {
        setExpandedRecordKeys((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const toggleRecordChartExpand = (key) => {
        setExpandedChartKeys((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const deleteProgressRecord = async (record) => {
        const recordId = getProgressRecordId(record);
        if (!recordId) {
            setDeleteError("当前记录暂无可删除ID");
            return;
        }

        const studentName = record?.student?.name || "该学生";
        const dateLabel = formatDateTime(record?.date || record?.courseTime || record?.createdAt);
        const confirmText = `确认删除 ${studentName} 在 ${dateLabel} 的课后反馈？删除后不可恢复。`;
        if (!window.confirm(confirmText)) return;

        setDeletingRecordId(recordId);
        setDeleteError("");
        try {
            await axios.delete(`${API}/Progress/${recordId}`);
            setClassProgress((prev) => prev.filter((item) => getProgressRecordId(item) !== recordId));
        } catch (err) {
            setDeleteError(err.response?.data?.message || err.message || "删除失败，请重试");
        } finally {
            setDeletingRecordId("");
        }
    };

    useEffect(() => {
        let isMounted = true;

        const loadBasicOptions = async () => {
            setSchoolListError("");
            setTeacherListError("");
            try {
                const [schoolResult, teacherResult] = await Promise.all([
                    axios.get(`${API}/AdminList`),
                    axios.get(`${API}/TeacherList`),
                ]);
                if (!isMounted) return;
                setSchoolOptions(Array.isArray(schoolResult.data) ? schoolResult.data : []);
                setTeacherOptions(Array.isArray(teacherResult.data) ? teacherResult.data : []);
            } catch (err) {
                if (!isMounted) return;
                setSchoolListError("学校/校区或教师列表加载失败，暂时不能切换所属学校/授课教师。");
                setTeacherListError("教师列表加载失败，暂时不能设置授课教师。");
            }
        };

        loadBasicOptions();

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        const details = Array.isArray(danceClassDetails) ? null : danceClassDetails;
        if (details && !details.message) {
            setClassDraft({
                danceClassName: details.danceClassName || "",
                danceStyle: details.danceStyle || "",
                level: details.level || "",
                school: getSchoolId(details.school),
                teacher: getTeacherId(details.teacher),
            });
            setScheduleDraft(getScheduleDraftFromClass(details));
        }
    }, [danceClassDetails]);

    const updateClassDraft = (field, value) => {
        setClassDraft((prev) => ({ ...prev, [field]: value }));
    };

    const updateScheduleDraft = (index, field, value) => {
        setScheduleDraft((prev) => prev.map((slot, slotIndex) => (
            slotIndex === index ? { ...slot, [field]: value } : slot
        )));
    };

    const addScheduleSlot = () => {
        setScheduleDraft((prev) => {
            const lastSlot = prev[prev.length - 1] || { dayOfWeek: "", startTime: "", endTime: "" };
            return [...prev, { ...lastSlot }];
        });
    };

    const removeScheduleSlot = (index) => {
        setScheduleDraft((prev) => (
            prev.length > 1
                ? prev.filter((_, slotIndex) => slotIndex !== index)
                : [{ dayOfWeek: "", startTime: "", endTime: "" }]
        ));
    };

    const submitClassBasicInfo = async (event) => {
        event.preventDefault();
        setClassMessage("");
        setClassError("");

        if (!classDraft.danceClassName.trim() || !classDraft.danceStyle || !classDraft.level || !classDraft.school) {
            setClassError("请填写班级名称、舞种、级别和所属学校/校区");
            return;
        }

        try {
            await dispatch(updateDanceClassBasicInfo(id, classDraft));
            dispatch(getDanceClassDetails(id));
            setClassMessage("班级基础信息已保存");
        } catch (err) {
            setClassError(err.message || "班级基础信息保存失败");
        }
    };

    const submitSchedule = async (event) => {
        event.preventDefault();
        setScheduleMessage("");
        setScheduleError("");

        const weeklyScheduleSlots = scheduleDraft.map((slot) => ({
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
        }));
        const hasIncompleteSlot = weeklyScheduleSlots.some((slot) => !slot.dayOfWeek || !slot.startTime || !slot.endTime);

        if (weeklyScheduleSlots.length === 0 || hasIncompleteSlot) {
            setScheduleError("请填写每个上课时段的星期、开始时间和结束时间");
            return;
        }

        try {
            await dispatch(updateDanceClassSchedule(id, { weeklyScheduleSlots }));
            dispatch(getDanceClassDetails(id));
            setScheduleMessage("固定上课时间已保存");
        } catch (err) {
            setScheduleError(err.message || "固定上课时间保存失败");
        }
    };

    const updateStudentDraft = (field, value) => {
        setStudentDraft((prev) => ({ ...prev, [field]: value }));
    };

    const resetStudentDraft = () => {
        setStudentDraft({
            name: "",
            gender: "",
            age: "",
            grade: "",
            guardianName: "",
            project: "",
            status: "active",
        });
    };

    const submitStudent = async (event) => {
        event.preventDefault();
        setStudentMessage("");
        setStudentError("");

        if (!studentDraft.name.trim()) {
            setStudentError("请填写学生姓名");
            return;
        }

        try {
            await dispatch(createDanceClassStudent(id, studentDraft));
            resetStudentDraft();
            setStudentMessage("学生已添加到当前舞蹈班级");
            dispatch(getDanceClassStudents(id));
        } catch (err) {
            setStudentError(err.message || "学生添加失败");
        }
    };

    const details = Array.isArray(danceClassDetails) ? null : danceClassDetails;
    const notFoundMessage = details?.message;
    const schoolName = getSchoolName(details?.school);
    const teacherName = getTeacherName(details?.teacher);
    const currentSchoolId = getSchoolId(details?.school);
    const hasCurrentSchoolOption = schoolOptions.some((school) => school._id === currentSchoolId);
    const availableSchools = currentSchoolId && !hasCurrentSchoolOption
        ? [{ _id: currentSchoolId, schoolName: schoolName || "当前学校" }, ...schoolOptions]
        : schoolOptions;

    useEffect(() => {
        if (!selectedStudentSummaryId) return;
        const exists = students.some((student) => getStudentIdFromDraft(student) === selectedStudentSummaryId);
        if (!exists) {
            setSelectedStudentSummaryId("");
        }
    }, [students, selectedStudentSummaryId]);

    useEffect(() => {
        setSelectedStudentSummaryId("");
    }, [id]);

    return (
        <StyledContainer>
            <Stack spacing={2.5}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
                    <Box>
                        <Typography variant="h4">舞蹈班级详情</Typography>
                        <Typography color="text.secondary">基础信息、固定时间和学生名单</Typography>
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
                                <DetailRow label="当前固定上课时间" value={formatDanceClassSchedule(details)} />
                                <DetailRow label="所属学校" value={schoolName} />
                                <DetailRow label="授课教师" value={teacherName || "授课教师待设置"} />
                                <DetailRow label="创建时间" value={formatDateTime(details.createdAt)} />
                                <DetailRow label="更新时间" value={formatDateTime(details.updatedAt)} />
                                <DetailRow label="学生数量" value={`${students.length} 人`} />
                            </DetailGrid>
                        </Stack>
                    </StyledPaper>
                ) : (
                    <Alert severity="info">暂无班级详情</Alert>
                )}

                {details && !notFoundMessage && (
                    <FeedbackPaper>
                        <Stack spacing={1.5}>
                            <Box>
                                <Typography variant="h5">课后评价记录</Typography>
                                <Typography variant="body2" color="text.secondary">
                                    按日期查看本班学生提交的课后评价内容（最小查看入口）
                                </Typography>
                            </Box>

                            {progressLoading ? (
                                <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
                                    <CircularProgress size={28} />
                                </Box>
                            ) : progressError ? (
                                <Alert severity="error">课后评价记录加载失败：{progressError}</Alert>
                            ) : deleteError ? (
                                <Alert severity="error">删除失败：{deleteError}</Alert>
                            ) : groupedProgress.length === 0 ? (
                                <Alert severity="info">本班暂无课后评价记录</Alert>
                            ) : (
                                <Stack spacing={1.5}>
                                    {groupedProgress.map((group, index) => {
                                        const sessionKey = group.dateKey;
                                        const isSessionOpen = Boolean(expandedSessionKeys[sessionKey]);

                                        return (
                                            <FeedbackSession key={sessionKey}>
                                                <Box
                                                    sx={{
                                                        display: "flex",
                                                        justifyContent: "space-between",
                                                        alignItems: "flex-start",
                                                        gap: 2,
                                                        flexWrap: "wrap",
                                                    }}
                                                >
                                                    <Box>
                                                        <Typography variant="subtitle1">课次 {index + 1}</Typography>
                                                        <Typography variant="body2" color="text.secondary">
                                                            日期：{group.dateLabel}
                                                        </Typography>
                                                        <Typography variant="body2" color="text.secondary">
                                                            授课老师：{group.teacherNames.length > 0 ? group.teacherNames.join("、") : "未记录"} ·
                                                            提交情况：{group.hasFeedbackCount}/{group.recordCount}
                                                        </Typography>
                                                        <Typography variant="body2" color="text.secondary">
                                                            更新时间：{group.updatedAtLabel}
                                                        </Typography>
                                                    </Box>
                                                    <Button size="small" variant="outlined" onClick={() => toggleSessionExpand(sessionKey)}>
                                                        {isSessionOpen ? "收起" : "展开"}
                                                    </Button>
                                                </Box>

                                                {isSessionOpen ? (
                                                    <Stack spacing={1} sx={{ mt: 1 }}>
                                                        {group.records.map((record) => {
                                                            const recordId = record?.id || record?._id;
                                                            const recordKey = `${sessionKey}-${recordId || formatDateTime(record?.updatedAt)}`;
                                                            const studentName = record?.student?.name || "未命名学生";
                                                            const studentHasFeedback = hasFeedbackContent(record);
                                                            const isRecordOpen = Boolean(expandedRecordKeys[recordKey]);
                                                            const feedback = record?.growthFeedback || {};
                                                            const chartKey = `${recordKey}-chart`;
                                                            const isChartOpen = Boolean(expandedChartKeys[chartKey]);
                                                            const scoreRows = getScoreRows(record?.scores);
                                                            const hasScores = hasScoreData(record?.scores);
                                                            const hasGrowth = hasGrowthText(feedback);
                                                            const classContentText = getTextOrEmpty(feedback.trainingContent);
                                                            const growthFeedbackText = getTextOrEmpty(feedback.parentMessage);
                                                            const classDateText = formatDateLabel(record?.date || record?.courseTime || record?.createdAt);
                                                            const courseTimeText = formatDateTime(record?.courseTime || record?.date || record?.createdAt);
                                                            const lessonTeacherName = getTeacherName(record?.teacher);

                                                            return (
                                                                <FeedbackRecord key={recordKey}>
                                                                    <Box
                                                                        sx={{
                                                                            display: "flex",
                                                                            justifyContent: "space-between",
                                                                            alignItems: "flex-start",
                                                                            gap: 1,
                                                                            flexWrap: "wrap",
                                                                        }}
                                                                    >
                                                                        <Box>
                                                                            <Typography variant="subtitle1">{studentName}</Typography>
                                                                            <Typography variant="body2" color="text.secondary">
                                                                                {"课后评价："}{studentHasFeedback ? "已提交" : "暂无提交"}
                                                                                （{getAttendanceText(record?.attendanceStatus)}）
                                                                            </Typography>
                                                                            <Typography variant="body2" color="text.secondary">
                                                                                提交/更新时间：{formatDateTime(record?.createdAt)} / {formatDateTime(record?.updatedAt)}
                                                                            </Typography>
                                                                        </Box>
                                                                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1, alignItems: "flex-start" }}>
                                                                            <Button size="small" onClick={() => toggleRecordExpand(recordKey)}>
                                                                                {isRecordOpen ? "收起" : "查看"}
                                                                            </Button>
                                                                            <Button size="small" onClick={() => toggleRecordChartExpand(chartKey)}>
                                                                                {isChartOpen ? "收起图表" : "查看图表"}
                                                                            </Button>
                                                                            <Button
                                                                                size="small"
                                                                                variant="outlined"
                                                                                color="error"
                                                                                onClick={() => deleteProgressRecord(record)}
                                                                                disabled={!recordId || deletingRecordId === recordId}
                                                                            >
                                                                                {deletingRecordId === recordId ? <CircularProgress size={16} color="inherit" /> : "删除"}
                                                                            </Button>
                                                                        </Box>
                                                                    </Box>

                                                                    {isRecordOpen ? (
                                                                        <Stack spacing={0.8}>
                                                                            <DetailItem label="课堂内容" value={getTextOrEmpty(feedback.trainingContent)} />
                                                                            <DetailItem
                                                                                label="课堂表现/成长反馈"
                                                                                value={getTextOrEmpty(feedback.observedChange || feedback.completion)}
                                                                            />
                                                                            <DetailItem label="还需要加强的地方" value={getTextOrEmpty(feedback.completion)} />
                                                                            <DetailItem label="下节课小目标" value={getTextOrEmpty(feedback.nextGoal)} />
                                                                            <DetailItem label="家长微信文案" value={getTextOrEmpty(feedback.parentMessage)} />
                                                                                <DetailItem label="老师文字评价" value={getTextOrEmpty(record?.teacherComment)} />
                                                                        </Stack>
                                                                    ) : null}

                                                                    {isChartOpen ? (
                                                                        <Stack spacing={1}>
                                                                            <DetailItem label="学生姓名" value={studentName} />
                                                                            <DetailItem label="上课日期" value={classDateText} />
                                                                            <DetailItem label="课次时间" value={courseTimeText} />
                                                                            <DetailItem label="授课老师" value={lessonTeacherName || "未记录"} />
                                                                            <DetailItem label="课堂内容" value={classContentText === "暂无" ? "暂无课堂内容" : classContentText} />
                                                                            <Box>
                                                                                <Typography variant="subtitle2" sx={{ mb: 0.3 }}>
                                                                                    五维表现
                                                                                </Typography>
                                                                                {hasScores ? (
                                                                                    <Stack spacing={0.4}>
                                                                                        {scoreRows
                                                                                            .filter((row) => row.value !== null)
                                                                                            .map((row) => (
                                                                                                <Typography variant="body2" key={row.label}>
                                                                                                    {row.label}：{row.value}
                                                                                                </Typography>
                                                                                            ))}
                                                                                    </Stack>
                                                                                ) : (
                                                                                    <Typography variant="body2" color="text.secondary">
                                                                                        暂无五维图表数据
                                                                                    </Typography>
                                                                                )}
                                                                            </Box>
                                                                            <Box>
                                                                                <Typography variant="subtitle2" sx={{ mb: 0.3 }}>
                                                                                    成长反馈文案
                                                                                </Typography>
                                                                                {hasGrowth ? (
                                                                                    <Stack spacing={0.4}>
                                                                                        <DetailItem label="课堂表现/成长反馈" value={getTextOrEmpty(feedback.observedChange || feedback.completion)} />
                                                                                        <DetailItem label="下节课小目标" value={getTextOrEmpty(feedback.nextGoal)} />
                                                                                        <DetailItem
                                                                                            label="家长成长反馈文案"
                                                                                            value={growthFeedbackText === "暂无" ? "暂无成长反馈文案" : growthFeedbackText}
                                                                                        />
                                                                                    </Stack>
                                                                                ) : (
                                                                                    <Typography variant="body2" color="text.secondary">
                                                                                        暂无成长反馈文案
                                                                                    </Typography>
                                                                                )}
                                                                            </Box>
                                                                        </Stack>
                                                                    ) : null}
                                                                </FeedbackRecord>
                                                            );
                                                        })}
                                                    </Stack>
                                                ) : null}
                                            </FeedbackSession>
                                        );
                                    })}
                                </Stack>
                            )}
                        </Stack>
                    </FeedbackPaper>
                )}

                {details && !notFoundMessage && (
                    <StyledPaper>
                        <Box component="form" onSubmit={submitSchedule}>
                            <Stack spacing={1.5}>
                                <Box>
                                    <Typography variant="h5">编辑固定上课时间</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        设置当前班级每周固定上课时段。
                                    </Typography>
                                </Box>
                                {scheduleMessage && <Alert severity="success">{scheduleMessage}</Alert>}
                                {scheduleError && <Alert severity="error">{scheduleError}</Alert>}
                                <Stack spacing={1.5}>
                                    {scheduleDraft.map((slot, index) => (
                                        <Stack key={`schedule-slot-${index}`} direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                            <TextField
                                                label="星期"
                                                select
                                                value={slot.dayOfWeek}
                                                onChange={(event) => updateScheduleDraft(index, "dayOfWeek", event.target.value)}
                                                required
                                                fullWidth
                                            >
                                                {WEEKDAYS.map((day) => (
                                                    <MenuItem key={day} value={day}>{day}</MenuItem>
                                                ))}
                                            </TextField>
                                            <TextField
                                                label="开始时间"
                                                type="time"
                                                value={slot.startTime}
                                                onChange={(event) => updateScheduleDraft(index, "startTime", event.target.value)}
                                                InputLabelProps={{ shrink: true }}
                                                inputProps={{ step: 300 }}
                                                required
                                                fullWidth
                                            />
                                            <TextField
                                                label="结束时间"
                                                type="time"
                                                value={slot.endTime}
                                                onChange={(event) => updateScheduleDraft(index, "endTime", event.target.value)}
                                                InputLabelProps={{ shrink: true }}
                                                inputProps={{ step: 300 }}
                                                required
                                                fullWidth
                                            />
                                            <Button
                                                variant="outlined"
                                                color="error"
                                                onClick={() => removeScheduleSlot(index)}
                                                sx={{ minWidth: { sm: 88 } }}
                                            >
                                                移除
                                            </Button>
                                        </Stack>
                                    ))}
                                </Stack>
                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                    <Button variant="outlined" type="button" onClick={addScheduleSlot}>
                                        添加时段
                                    </Button>
                                    <Button variant="contained" type="submit" disabled={loading}>
                                        {loading ? "保存中..." : "保存固定时间"}
                                    </Button>
                                </Stack>
                            </Stack>
                        </Box>
                    </StyledPaper>
                )}

                {details && !notFoundMessage && (
                    <StyledPaper>
                        <Box component="form" onSubmit={submitClassBasicInfo}>
                            <Stack spacing={1.5}>
                                <Box>
                                    <Typography variant="h5">班级基础信息</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        维护班级名称、舞种、级别、所属学校/校区和授课教师。
                                    </Typography>
                                </Box>
                                {classMessage && <Alert severity="success">{classMessage}</Alert>}
                                {classError && <Alert severity="error">{classError}</Alert>}
                                {schoolListError && <Alert severity="warning">{schoolListError}</Alert>}
                                {teacherListError && <Alert severity="warning">{teacherListError}</Alert>}
                                <TextField
                                    label="班级名称"
                                    value={classDraft.danceClassName}
                                    onChange={(event) => updateClassDraft("danceClassName", event.target.value)}
                                    required
                                    fullWidth
                                />
                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                    <TextField
                                        label="舞种"
                                        select
                                        value={classDraft.danceStyle}
                                        onChange={(event) => updateClassDraft("danceStyle", event.target.value)}
                                        required
                                        fullWidth
                                    >
                                        {DANCE_STYLES.map((style) => (
                                            <MenuItem key={style} value={style}>{style}</MenuItem>
                                        ))}
                                    </TextField>
                                    <TextField
                                        label="级别"
                                        select
                                        value={classDraft.level}
                                        onChange={(event) => updateClassDraft("level", event.target.value)}
                                        required
                                        fullWidth
                                    >
                                        {LEVELS.map((level) => (
                                            <MenuItem key={level} value={level}>{level}</MenuItem>
                                        ))}
                                    </TextField>
                                </Stack>
                                <TextField
                                    label="所属学校/校区"
                                    select
                                    value={classDraft.school}
                                    onChange={(event) => updateClassDraft("school", event.target.value)}
                                    helperText="本轮只更新班级所属学校/校区，不迁移学生学校字段。"
                                    required
                                    fullWidth
                                    disabled={availableSchools.length === 0}
                                >
                                    {availableSchools.map((school) => (
                                        <MenuItem key={school._id} value={school._id}>
                                            {school.schoolName || school.name || school.email || school._id}
                                        </MenuItem>
                                    ))}
                                </TextField>
                                <TextField
                                    label="授课教师"
                                    select
                                    value={classDraft.teacher}
                                    onChange={(event) => updateClassDraft("teacher", event.target.value)}
                                    helperText="本轮只支持一个主授课教师；班级绑定后教师端只显示自己负责的班级。"
                                    fullWidth
                                    disabled={teacherOptions.length === 0}
                                >
                                    <MenuItem value="">授课教师待设置</MenuItem>
                                    {teacherOptions.map((teacher) => (
                                        <MenuItem key={teacher._id} value={teacher._id}>
                                            {teacher.name || teacher.email || teacher._id}
                                            {teacher.email ? `（${teacher.email}）` : ""}
                                            {getSchoolName(teacher.school) ? `（${getSchoolName(teacher.school)}）` : ""}
                                        </MenuItem>
                                    ))}
                                </TextField>
                                <Button variant="contained" type="submit" disabled={loading}>
                                    {loading ? "保存中..." : "保存班级信息"}
                                </Button>
                            </Stack>
                        </Box>
                    </StyledPaper>
                )}

                {details && !notFoundMessage && (
                    <StyledPaper>
                        <Stack spacing={2}>
                            <Box>
                                <Typography variant="h5">学生名单</Typography>
                                <Typography variant="body2" color="text.secondary">
                                    给当前舞蹈班级添加学生，老师端班级详情会读取同一份名单。
                                </Typography>
                            </Box>

                            {students.length > 0 ? (
                                <Stack spacing={1}>
                                    {students.map((student) => {
                                        const studentId = getStudentIdFromDraft(student);
                                        const isViewingSummary = Boolean(studentId && studentId === selectedStudentSummaryId);

                                        return (
                                            <Box key={studentId || student.name || "student"}>
                                                <StudentRow>
                                                    <Box>
                                                        <Typography variant="subtitle1">{student.name || "未命名学生"}</Typography>
                                                        <Typography variant="body2" color="text.secondary">
                                                            {[student.project, student.gender, student.age || student.grade, student.guardianName, student.status === "paused" ? "暂停" : "active"].filter(Boolean).join(" · ")}
                                                        </Typography>
                                                    </Box>
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        onClick={() => setSelectedStudentSummaryId(isViewingSummary ? "" : studentId)}
                                                        disabled={!studentId}
                                                    >
                                                        查看课后总结
                                                    </Button>
                                                </StudentRow>
                                                {isViewingSummary ? (
                                                    <StudentSummaryPaper>
                                                        <Stack spacing={1}>
                                                            <Typography variant="subtitle1">
                                                                {selectedStudentName}课后总结
                                                            </Typography>
                                                            {selectedStudentProgress.length === 0 ? (
                                                                <Alert severity="info">暂无课后总结</Alert>
                                                            ) : (
                                                                <Stack spacing={1.2}>
                                                                    {selectedStudentProgressGroups.map((group) => (
                                                                        <FeedbackSession key={group.dateKey}>
                                                                            <Box>
                                                                                <Typography variant="subtitle2" color="text.secondary">
                                                                                    日期：{group.dateLabel}
                                                                                </Typography>
                                                                                <Typography variant="body2" color="text.secondary">
                                                                                    提交数量：{selectedStudentProgress.length} 条
                                                                                </Typography>
                                                                            </Box>
                                                                            <Stack spacing={1} sx={{ mt: 1 }}>
                                                                                {group.records.map((record) => {
                                                                                    const feedback = record?.growthFeedback || {};
                                                                                    const lessonTeacherName = getTeacherName(record?.teacher);
                                                                                    const recordId = getProgressRecordId(record);
                                                                                    const scoreRows = getScoreRows(record?.scores);
                                                                                    const hasScores = hasScoreData(record?.scores);
                                                                                    const recordStudentName = record?.student?.name || selectedStudentName;
                                                                                    const classContentText = getTextOrEmpty(feedback.trainingContent);
                                                                                    const completionText = getTextOrEmpty(feedback.completion);
                                                                                    const observedText = getTextOrEmpty(feedback.observedChange);
                                                                                    const nextGoalText = getTextOrEmpty(feedback.nextGoal);
                                                                                    const growthFeedbackText = getTextOrEmpty(feedback.parentMessage);
                                                                                    const parentSupportText = getTextOrEmpty(feedback.parentSupport);
                                                                                    const teacherCommentText = getTextOrEmpty(record?.teacherComment);
                                                                                    const classDateText = formatDateLabel(record?.date || record?.courseTime || record?.createdAt);

                                                                                    return (
                                                                                        <FeedbackRecord key={recordId || `${group.dateKey}-${classDateText}`}>
                                                                                            <Box
                                                                                                sx={{
                                                                                                    display: "flex",
                                                                                                    justifyContent: "space-between",
                                                                                                    alignItems: "flex-start",
                                                                                                    gap: 1,
                                                                                                    flexWrap: "wrap",
                                                                                                }}
                                                                                            >
                                                                                                <Box>
                                                                                                    <Typography variant="subtitle1">{recordStudentName}</Typography>
                                                                                                    <Typography variant="body2" color="text.secondary">
                                                                                                        日期：{classDateText}
                                                                                                    </Typography>
                                                                                                    <Typography variant="body2" color="text.secondary">
                                                                                                        授课老师：{lessonTeacherName || "未记录"}
                                                                                                    </Typography>
                                                                                                </Box>
                                                                                                <Button
                                                                                                    size="small"
                                                                                                    variant="outlined"
                                                                                                    color="error"
                                                                                                    onClick={() => deleteProgressRecord(record)}
                                                                                                    disabled={!recordId || deletingRecordId === recordId}
                                                                                                >
                                                                                                    {deletingRecordId === recordId ? <CircularProgress size={16} color="inherit" /> : "删除"}
                                                                                                </Button>
                                                                                            </Box>
                                                                                            <Stack spacing={0.8} sx={{ mt: 0.8 }}>
                                                                                                <DetailItem label="日期" value={classDateText} />
                                                                                                <DetailItem label="学生姓名" value={recordStudentName} />
                                                                                                <DetailItem label="授课老师" value={lessonTeacherName || "未记录"} />
                                                                                                <DetailItem label="课堂内容 / 训练内容" value={classContentText === "暂无" ? "暂无课堂内容" : classContentText} />
                                                                                                <DetailItem label="完成情况" value={completionText} />
                                                                                                <DetailItem label="表现好的地方" value={observedText} />
                                                                                                <DetailItem label="需要改进的地方" value={nextGoalText} />
                                                                                                <DetailItem label="成长反馈文案" value={observedText} />
                                                                                                <DetailItem label="家长反馈文案" value={growthFeedbackText} />
                                                                                                {parentSupportText !== "暂无" ? (
                                                                                                    <DetailItem label="家长配合建议" value={parentSupportText} />
                                                                                                ) : null}
                                                                                                {teacherCommentText !== "暂无" ? (
                                                                                                    <DetailItem label="老师文字评价" value={teacherCommentText} />
                                                                                                ) : null}
                                                                                                <Box>
                                                                                                    <Typography variant="subtitle2" sx={{ mb: 0.3 }}>
                                                                                                        五维评分
                                                                                                    </Typography>
                                                                                                    {hasScores ? (
                                                                                                        <Stack spacing={0.4}>
                                                                                                            {scoreRows
                                                                                                                .filter((row) => row.value !== null)
                                                                                                                .map((row) => (
                                                                                                                    <Typography variant="body2" key={row.label}>
                                                                                                                        {row.label}：{row.value}
                                                                                                                    </Typography>
                                                                                                                ))}
                                                                                                        </Stack>
                                                                                                    ) : (
                                                                                                        <Typography variant="body2" color="text.secondary">
                                                                                                            暂无五维评分
                                                                                                        </Typography>
                                                                                                    )}
                                                                                                </Box>
                                                                                            </Stack>
                                                                                        </FeedbackRecord>
                                                                                    );
                                                                                })}
                                                                            </Stack>
                                                                        </FeedbackSession>
                                                                    ))}
                                                                </Stack>
                                                            )}
                                                        </Stack>
                                                    </StudentSummaryPaper>
                                                ) : null}
                                            </Box>
                                        );
                                    })}
                                </Stack>
                            ) : (
                                <Alert severity="info">当前班级暂无学生，请先添加一个学生。</Alert>
                            )}

                            <Box component="form" onSubmit={submitStudent}>
                                <Stack spacing={1.5}>
                                    <Typography variant="subtitle1">添加学生</Typography>
                                    {studentMessage && <Alert severity="success">{studentMessage}</Alert>}
                                    {studentError && <Alert severity="error">{studentError}</Alert>}
                                    <TextField
                                        label="学生姓名"
                                        value={studentDraft.name}
                                        onChange={(event) => updateStudentDraft("name", event.target.value)}
                                        required
                                        fullWidth
                                    />
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                        <TextField
                                            label="性别"
                                            select
                                            value={studentDraft.gender}
                                            onChange={(event) => updateStudentDraft("gender", event.target.value)}
                                            fullWidth
                                        >
                                            <MenuItem value="">未选择</MenuItem>
                                            {GENDER_OPTIONS.map((gender) => (
                                                <MenuItem key={gender} value={gender}>{gender}</MenuItem>
                                            ))}
                                        </TextField>
                                        <TextField
                                            label="年龄"
                                            value={studentDraft.age}
                                            onChange={(event) => updateStudentDraft("age", event.target.value)}
                                            fullWidth
                                        />
                                        <TextField
                                            label="年级"
                                            value={studentDraft.grade}
                                            onChange={(event) => updateStudentDraft("grade", event.target.value)}
                                            fullWidth
                                        />
                                    </Stack>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                        <TextField
                                            label="家长微信名"
                                            value={studentDraft.guardianName}
                                            onChange={(event) => updateStudentDraft("guardianName", event.target.value)}
                                            fullWidth
                                        />
                                        <TextField
                                            label="项目（可选）"
                                            select
                                            value={studentDraft.project}
                                            onChange={(event) => updateStudentDraft("project", event.target.value)}
                                            fullWidth
                                        >
                                            <MenuItem value="">未选择</MenuItem>
                                            {DANCE_STYLES.map((style) => (
                                                <MenuItem key={style} value={style}>{style}</MenuItem>
                                            ))}
                                        </TextField>
                                    </Stack>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                        <TextField
                                            label="学习状态"
                                            select
                                            value={studentDraft.status}
                                            onChange={(event) => updateStudentDraft("status", event.target.value)}
                                            fullWidth
                                        >
                                            <MenuItem value="active">active</MenuItem>
                                            <MenuItem value="paused">paused</MenuItem>
                                        </TextField>
                                    </Stack>
                                    <Button variant="contained" type="submit" disabled={loading}>
                                        {loading ? "保存中..." : "保存学生"}
                                    </Button>
                                </Stack>
                            </Box>
                        </Stack>
                    </StyledPaper>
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
const FeedbackPaper = styled(Paper)`
  padding: 1.5rem;
  border-radius: 4px;
`;
const FeedbackSession = styled(Box)`
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 0.9rem;
`;
const FeedbackRecord = styled(Box)`
  border: 1px solid #ececec;
  border-radius: 3px;
  padding: 0.75rem;
  background: #fafafa;
`;
const StudentRow = styled(Box)`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
`;
const StudentSummaryPaper = styled(Box)`
  margin-top: 0.75rem;
  margin-bottom: 0.75rem;
  border: 1px dashed #c9d7e1;
  border-radius: 4px;
  padding: 0.75rem;
`;
