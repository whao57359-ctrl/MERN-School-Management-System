import { useEffect } from "react";
import * as React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom'
import { createTeacherDanceClassStudent, getDanceClassStudents, getTeacherDanceClasses } from "../../redux/danceClassRelated/danceClassHandle";
import { Alert, Paper, Box, Typography, ButtonGroup, Button, Popper, Grow, ClickAwayListener, MenuList, MenuItem, CircularProgress, Stack, useMediaQuery, TextField } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { BlackButton, BlueButton} from "../../components/buttonStyles";
import TableTemplate from "../../components/TableTemplate";
import { KeyboardArrowDown, KeyboardArrowUp } from "@mui/icons-material";

const STUDENT_PROJECTS = ['拉丁舞', '芭蕾', '街舞', '中国舞', '爵士舞', '其他'];
const GENDER_OPTIONS = ['男', '女'];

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

const getSchoolName = (school) => {
    if (!school) return "";
    if (typeof school === "object") return school.schoolName || school.name || "";
    return "";
};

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
    const isAssignedClass = Boolean(classID && assignedClassIds.includes(String(classID)));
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

    useEffect(() => {
        if (teacherKey) {
            dispatch(getTeacherDanceClasses(currentUser));
        }
    }, [dispatch, teacherKey, currentUser]);

    useEffect(() => {
        if (!classID || !isAssignedClass) return;
        dispatch(getDanceClassStudents(classID));
    }, [dispatch, classID, isAssignedClass])

    if (error) {
        console.log(error)
    }

    const studentColumns = [
        { id: 'name', label: 'Name', minWidth: 170 },
        { id: 'rollNum', label: 'Roll Number', minWidth: 100 },
    ]

    const studentRows = (Array.isArray(danceClassStudents) ? danceClassStudents : []).map((student) => {
        return {
            name: student.name,
            rollNum: student.rollNum,
            id: student._id,
        };
    })

    const openTrainingRecord = (row) => {
        const params = new URLSearchParams();
        params.set("studentId", row.id);
        if (classID) params.set("classId", classID);
        if (row.name) params.set("studentName", row.name);
        if (className) params.set("className", className);
        navigate(`/Teacher/training-record?${params.toString()}`);
    };

    const handleStudentDraftChange = (event) => {
        const { name, value } = event.target;
        setStudentDraft((current) => ({ ...current, [name]: value }));
        setStudentFormError("");
        setStudentFormMessage("");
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
                <BlueButton
                    variant="contained"
                    onClick={() => openTrainingRecord(row)}
                >
                    课后评价
                </BlueButton>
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
                    <Typography variant="body2" color="text.secondary">
                        Roll Number: {row.rollNum ?? "-"}
                    </Typography>
                </Box>
                <Stack spacing={1}>
                    <BlueButton
                        fullWidth
                        size="large"
                        variant="contained"
                        onClick={() => openTrainingRecord(row)}
                        sx={{ minHeight: 44 }}
                    >
                        课后评价
                    </BlueButton>
                </Stack>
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
                {classID && !isAssignedClass && (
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
                        {lessonContextSchedule || scheduleText} · 学生列表 · 课后评价 · 家长报告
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
                <Paper
                    component="form"
                    onSubmit={handleCreateStudent}
                    sx={{ p: { xs: 1.5, sm: 2 }, borderLeft: "4px solid #1565c0" }}
                >
                    <Stack spacing={1.5}>
                        <Typography variant="h5" sx={{ fontSize: { xs: '1.15rem', sm: '1.5rem' } }}>
                            添加学生
                        </Typography>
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
                <Paper sx={{ width: '100%', overflowX: { xs: 'visible', sm: 'auto' }, p: { xs: 1.5, sm: 2 } }}>
                    <Typography variant="h5" gutterBottom sx={{ fontSize: { xs: '1.15rem', sm: '1.5rem' } }}>
                        Students List:
                    </Typography>

                    {loading ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 3 }}>
                            <CircularProgress size={22} />
                            <Typography variant="body2">Loading class students...</Typography>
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
                            {error ? "学生列表暂未加载成功，请检查网络后刷新。" : isAssignedClass ? "No Students Found" : "暂无可查看的分配班级学生"}
                        </Box>
                    )}
                </Paper>
            </Stack>
        </Box>
    );
};

export default TeacherClassDetails;
