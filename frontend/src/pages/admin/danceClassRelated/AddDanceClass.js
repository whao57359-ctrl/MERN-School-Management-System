import React, { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import axios from "axios";
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createDanceClass } from '../../../redux/danceClassRelated/danceClassHandle';
import { BlueButton } from "../../../components/buttonStyles";
import styled from "styled-components";

const DANCE_STYLES = ['拉丁舞', '芭蕾', '街舞', '中国舞', '爵士舞', '其他'];
const LEVELS = ['初级', '中级', '高级'];
const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';

const AddDanceClass = () => {
    const [danceClassName, setDanceClassName] = useState("");
    const [danceStyle, setDanceStyle] = useState("");
    const [level, setLevel] = useState("");
    const [school, setSchool] = useState("");
    const [teacher, setTeacher] = useState("");
    const [scheduleSlots, setScheduleSlots] = useState([{ dayOfWeek: "", startTime: "", endTime: "" }]);
    const [schoolOptions, setSchoolOptions] = useState([]);
    const [teacherOptions, setTeacherOptions] = useState([]);
    const [pageError, setPageError] = useState("");
    const [formError, setFormError] = useState("");

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { currentUser } = useSelector(state => state.user);
    const { loading } = useSelector(state => state.danceClass);

    useEffect(() => {
        if (currentUser?._id && !school) {
            setSchool(currentUser._id);
        }
    }, [currentUser?._id, school]);

    useEffect(() => {
        let isMounted = true;

        const loadOptions = async () => {
            setPageError("");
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
                setPageError("学校/校区或教师列表加载失败，请稍后重试。");
            }
        };

        loadOptions();

        return () => {
            isMounted = false;
        };
    }, []);

    const filteredTeacherOptions = teacherOptions.filter((item) => {
        const teacherSchool = typeof item.school === "object" ? item.school?._id : item.school;
        return !school || String(teacherSchool) === String(school);
    });
    const hasCurrentSchoolOption = schoolOptions.some((item) => String(item._id) === String(school));
    const availableSchools = school && !hasCurrentSchoolOption
        ? [{ _id: school, schoolName: currentUser?.schoolName || "当前学校/校区" }, ...schoolOptions]
        : schoolOptions;

    const updateScheduleSlot = (index, field, value) => {
        setScheduleSlots((prev) => prev.map((slot, slotIndex) => (
            slotIndex === index ? { ...slot, [field]: value } : slot
        )));
    };

    const addScheduleSlot = () => {
        setScheduleSlots((prev) => {
            const lastSlot = prev[prev.length - 1] || { dayOfWeek: "", startTime: "", endTime: "" };
            return [...prev, { ...lastSlot }];
        });
    };

    const removeScheduleSlot = (index) => {
        setScheduleSlots((prev) => (
            prev.length > 1
                ? prev.filter((_, slotIndex) => slotIndex !== index)
                : [{ dayOfWeek: "", startTime: "", endTime: "" }]
        ));
    };

    const submitHandler = async (event) => {
        event.preventDefault();
        setFormError("");

        const weeklyScheduleSlots = scheduleSlots.map((slot) => ({
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
        }));
        const hasIncompleteSlot = weeklyScheduleSlots.some((slot) => !slot.dayOfWeek || !slot.startTime || !slot.endTime);

        if (!danceClassName.trim() || !danceStyle || !level || !school) {
            setFormError("请填写班级名称、舞种、级别和所属学校/校区。");
            return;
        }
        if (weeklyScheduleSlots.length === 0 || hasIncompleteSlot) {
            setFormError("请填写每个上课时段的星期、开始时间和结束时间。");
            return;
        }

        try {
            const result = await dispatch(createDanceClass({
                danceClassName,
                danceStyle,
                level,
                school,
                teacher,
                weeklyScheduleSlots,
                adminID: currentUser._id,
            }));
            if (result?.message) {
                setFormError(result.message);
                return;
            }
            navigate("/Admin/danceclasses");
        } catch (err) {
            setFormError(err.message || "班级创建失败，请稍后重试。");
        }
    };

    return (
        <StyledContainer>
            <StyledBox>
                <form onSubmit={submitHandler}>
                    <Stack spacing={3}>
                        <Typography variant="h5">创建舞蹈班级</Typography>
                        {pageError ? <Alert severity="warning">{pageError}</Alert> : null}
                        {formError ? <Alert severity="error">{formError}</Alert> : null}
                        <TextField label="舞蹈班级名" variant="outlined" value={danceClassName}
                            onChange={(e) => setDanceClassName(e.target.value)} required />
                        <TextField label="舞种" select value={danceStyle}
                            onChange={(e) => setDanceStyle(e.target.value)} required>
                            {DANCE_STYLES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                        </TextField>
                        <TextField label="级别" select value={level}
                            onChange={(e) => setLevel(e.target.value)} required>
                            {LEVELS.map(l => <MenuItem key={l} value={l}>{l}</MenuItem>)}
                        </TextField>
                        <TextField
                            label="学校/校区"
                            select
                            value={school}
                            onChange={(e) => {
                                setSchool(e.target.value);
                                setTeacher("");
                            }}
                            required
                            disabled={availableSchools.length === 0}
                        >
                            {availableSchools.map((item) => (
                                <MenuItem key={item._id} value={item._id}>
                                    {item.schoolName || item.name || item.email || item._id}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            label="授课老师"
                            select
                            value={teacher}
                            onChange={(e) => setTeacher(e.target.value)}
                            helperText="创建时绑定授课老师，老师端首页会按该绑定显示班级。"
                            disabled={filteredTeacherOptions.length === 0}
                        >
                            <MenuItem value="">授课教师待设置</MenuItem>
                            {filteredTeacherOptions.map((item) => (
                                <MenuItem key={item._id} value={item._id}>
                                    {item.name || item.email || item._id}
                                    {item.email ? `（${item.email}）` : ""}
                                </MenuItem>
                            ))}
                        </TextField>
                        <Stack spacing={1}>
                            <Box sx={{ fontSize: 14, color: 'text.secondary' }}>固定上课时间</Box>
                            {scheduleSlots.map((slot, index) => (
                                <Stack key={`schedule-slot-${index}`} direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                                    <TextField
                                        label="星期"
                                        select
                                        value={slot.dayOfWeek}
                                        onChange={(event) => updateScheduleSlot(index, "dayOfWeek", event.target.value)}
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
                                        onChange={(event) => updateScheduleSlot(index, "startTime", event.target.value)}
                                        InputLabelProps={{ shrink: true }}
                                        inputProps={{ step: 300 }}
                                        required
                                        fullWidth
                                    />
                                    <TextField
                                        label="结束时间"
                                        type="time"
                                        value={slot.endTime}
                                        onChange={(event) => updateScheduleSlot(index, "endTime", event.target.value)}
                                        InputLabelProps={{ shrink: true }}
                                        inputProps={{ step: 300 }}
                                        required
                                        fullWidth
                                    />
                                    <Button
                                        variant="outlined"
                                        color="error"
                                        type="button"
                                        onClick={() => removeScheduleSlot(index)}
                                    >
                                        移除
                                    </Button>
                                </Stack>
                            ))}
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                <Button variant="outlined" type="button" onClick={addScheduleSlot}>
                                    添加时段
                                </Button>
                            </Stack>
                        </Stack>
                        <BlueButton fullWidth size="large" sx={{ mt: 3 }} variant="contained"
                            type="submit" disabled={loading}>
                            {loading ? <CircularProgress size={24} color="inherit" /> : "创建"}
                        </BlueButton>
                        <Button variant="outlined" type="button" onClick={() => navigate("/Admin/danceclasses")}>返回</Button>
                    </Stack>
                </form>
            </StyledBox>
        </StyledContainer>
    );
};

export default AddDanceClass;

const StyledContainer = styled(Box)`flex: 1 1 auto; align-items: center; display: flex; justify-content: center;`;
const StyledBox = styled(Box)`width: min(760px, 100%); padding: 50px 3rem; margin-top: 1rem; background-color: white; box-shadow: 0 0 10px rgba(0,0,0,0.2); border: 1px solid #ccc; border-radius: 4px;`;
