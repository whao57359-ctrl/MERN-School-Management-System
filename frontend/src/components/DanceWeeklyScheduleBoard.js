import React from "react";
import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const EMPTY_CLASSES = [];

const getId = (value) => {
    if (!value) return "";
    if (typeof value === "object") return value._id || value.id || "";
    return value;
};

const getClassName = (danceClass) => (
    danceClass?.danceClassName ||
    danceClass?.className ||
    danceClass?.sclassName ||
    danceClass?.name ||
    "舞蹈班级"
);

const getSchoolName = (school) => {
    if (!school) return "";
    if (typeof school === "object") return school.schoolName || school.name || "";
    return String(school);
};

const getTeacherName = (teacher) => {
    if (!teacher) return "";
    if (typeof teacher === "object") return teacher.name || teacher.email || "";
    return String(teacher);
};

const normalizeTime = (value) => (
    typeof value === "string" && value.trim() ? value.trim().slice(0, 5) : ""
);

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

const buildScheduleGroups = (danceClasses) => {
    const groups = WEEKDAYS.reduce((acc, day) => ({ ...acc, [day]: [] }), {});
    const unscheduled = [];

    danceClasses.forEach((danceClass) => {
        const slots = getClassScheduleSlots(danceClass);
        if (slots.length === 0) {
            unscheduled.push(danceClass);
            return;
        }

        slots.forEach((slot) => {
            groups[slot.dayOfWeek].push({ danceClass, slot });
        });
    });

    WEEKDAYS.forEach((day) => {
        groups[day].sort((a, b) => (
            `${a.slot.startTime}-${getClassName(a.danceClass)}`.localeCompare(`${b.slot.startTime}-${getClassName(b.danceClass)}`)
        ));
    });

    return { groups, unscheduled };
};

const ScheduleClassCard = ({ danceClass, slot, isToday, actionLabel, onClassClick, renderActions }) => {
    const className = getClassName(danceClass);
    const schoolName = getSchoolName(danceClass?.school);
    const teacherName = getTeacherName(danceClass?.teacher);
    const clickable = Boolean(onClassClick);

    return (
        <Box
            role={clickable ? "button" : undefined}
            tabIndex={clickable ? 0 : undefined}
            onClick={clickable ? () => onClassClick(danceClass, slot) : undefined}
            onKeyDown={clickable ? (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onClassClick(danceClass, slot);
                }
            } : undefined}
            sx={{
                p: 1.25,
                border: isToday ? "1px solid #edc889" : "1px solid #d9e4db",
                borderLeft: isToday ? "4px solid #c77700" : "4px solid #2e7d32",
                borderRadius: 1,
                bgcolor: isToday ? "#fffdf8" : "white",
                cursor: clickable ? "pointer" : "default",
                WebkitTapHighlightColor: "transparent",
                "&:focus-visible": {
                    outline: "2px solid #2e7d32",
                    outlineOffset: 2,
                },
            }}
        >
            <Stack spacing={0.75}>
                {slot ? (
                    <Typography variant="caption" sx={{ color: "#1b5e20", fontWeight: 700 }}>
                        {slot.dayOfWeek} {slot.startTime}-{slot.endTime}
                        {isToday ? " · 今天" : ""}
                    </Typography>
                ) : (
                    <Typography variant="caption" sx={{ color: "#9a5b00", fontWeight: 700 }}>
                        待设置固定时间
                    </Typography>
                )}
                <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.35, wordBreak: "break-word" }}>
                    {className}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.45 }}>
                    {[danceClass?.danceStyle, danceClass?.level].filter(Boolean).join(" · ") || "舞蹈课程"}
                </Typography>
                {schoolName ? (
                    <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.35 }}>
                        校区：{schoolName}
                    </Typography>
                ) : null}
                {teacherName ? (
                    <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.35 }}>
                        老师：{teacherName}
                    </Typography>
                ) : null}
                {renderActions ? (
                    <Box onClick={(event) => event.stopPropagation()}>
                        {renderActions(danceClass, slot)}
                    </Box>
                ) : actionLabel && onClassClick ? (
                    <Button
                        type="button"
                        size="small"
                        variant="outlined"
                        onClick={(event) => {
                            event.stopPropagation();
                            onClassClick(danceClass, slot);
                        }}
                        sx={{ alignSelf: "flex-start" }}
                    >
                        {actionLabel}
                    </Button>
                ) : null}
            </Stack>
        </Box>
    );
};

const DanceWeeklyScheduleBoard = ({
    danceClasses = EMPTY_CLASSES,
    title = "每周课表",
    subtitle = "",
    actionLabel = "",
    emptyText = "暂无可显示的班级课表。",
    currentDay = "",
    onClassClick,
    renderActions,
}) => {
    const classes = React.useMemo(() => (
        Array.isArray(danceClasses) ? danceClasses : EMPTY_CLASSES
    ), [danceClasses]);
    const { groups, unscheduled } = React.useMemo(() => buildScheduleGroups(classes), [classes]);
    const scheduledSlotCount = WEEKDAYS.reduce((total, day) => total + groups[day].length, 0);

    return (
        <Paper sx={{ p: { xs: 1.5, sm: 2 }, borderLeft: "4px solid #1b5e20" }}>
            <Stack spacing={2}>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1.5, flexWrap: "wrap", alignItems: "flex-start" }}>
                    <Box>
                        <Typography variant="h5" sx={{ fontSize: { xs: "1.2rem", sm: "1.5rem" }, fontWeight: 700 }}>
                            {title}
                        </Typography>
                        {subtitle ? (
                            <Typography variant="body2" color="text.secondary">
                                {subtitle}
                            </Typography>
                        ) : null}
                    </Box>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                        <Chip size="small" label={`${classes.length} 个班级`} />
                        <Chip size="small" color="success" variant="outlined" label={`${scheduledSlotCount} 个时段`} />
                        {unscheduled.length > 0 ? (
                            <Chip size="small" color="warning" variant="outlined" label={`${unscheduled.length} 个待设置`} />
                        ) : null}
                    </Stack>
                </Box>

                {classes.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                        {emptyText}
                    </Typography>
                ) : (
                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: { xs: "1fr", md: "repeat(7, minmax(0, 1fr))" },
                            gap: 1,
                        }}
                    >
                        {WEEKDAYS.map((day) => {
                            const isToday = day === currentDay;
                            return (
                            <Paper
                                key={day}
                                variant="outlined"
                                sx={{
                                    p: 1,
                                    bgcolor: isToday ? "#fff8ed" : "#f8fbf7",
                                    borderColor: isToday ? "#edc889" : undefined,
                                    minHeight: { md: 220 },
                                }}
                            >
                                <Stack spacing={1}>
                                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
                                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                            {day}{isToday ? " · 今天" : ""}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {groups[day].length}
                                        </Typography>
                                    </Box>
                                    {groups[day].length > 0 ? (
                                        groups[day].map(({ danceClass, slot }, index) => (
                                            <ScheduleClassCard
                                                key={`${getId(danceClass) || getClassName(danceClass)}-${day}-${slot.startTime}-${index}`}
                                                danceClass={danceClass}
                                                slot={slot}
                                                isToday={isToday}
                                                actionLabel={actionLabel}
                                                onClassClick={onClassClick}
                                                renderActions={renderActions}
                                            />
                                        ))
                                    ) : (
                                        <Box sx={{ border: "1px dashed #cdd8d0", borderRadius: 1, p: 1, bgcolor: "white" }}>
                                            <Typography variant="caption" color="text.secondary">
                                                暂无固定课程
                                            </Typography>
                                        </Box>
                                    )}
                                </Stack>
                            </Paper>
                            );
                        })}
                    </Box>
                )}

                {unscheduled.length > 0 ? (
                    <Paper variant="outlined" sx={{ p: 1.25, bgcolor: "#fff8ed", borderColor: "#edc889" }}>
                        <Stack spacing={1}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#7a4d00" }}>
                                待设置固定时间
                            </Typography>
                            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" }, gap: 1 }}>
                                {unscheduled.map((danceClass, index) => (
                                    <ScheduleClassCard
                                        key={`${getId(danceClass) || getClassName(danceClass)}-unscheduled-${index}`}
                                        danceClass={danceClass}
                                        isToday={false}
                                        actionLabel={actionLabel}
                                        onClassClick={onClassClick}
                                        renderActions={renderActions}
                                    />
                                ))}
                            </Box>
                        </Stack>
                    </Paper>
                ) : null}
            </Stack>
        </Paper>
    );
};

export default DanceWeeklyScheduleBoard;
