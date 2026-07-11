import React from "react";
import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import { teacherMobileContextCapsuleSx, teacherMobileTokens } from "../pages/teacher/TeacherMobileShell";

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const PERIODS = [
    { key: "morning", label: "上午", emptyText: "上午暂无固定课程" },
    { key: "afternoon", label: "下午", emptyText: "下午暂无固定课程" },
];
const EMPTY_CLASSES = [];
const DEFAULT_TEACHER_COLOR = teacherMobileTokens.colors.primary;

const LEVEL_STYLES = {
    初级: {
        border: "#b7ddc8",
        bg: "#e9f5ef",
        chipBg: "#d5ecdf",
        chipColor: teacherMobileTokens.colors.successInk,
    },
    中级: {
        border: "#b8d9e8",
        bg: teacherMobileTokens.colors.primarySoft,
        chipBg: "#c8e4f0",
        chipColor: teacherMobileTokens.colors.primary,
    },
    高级: {
        border: "#ead39d",
        bg: teacherMobileTokens.colors.warningSoft,
        chipBg: "#f5e6bd",
        chipColor: teacherMobileTokens.colors.warningInk,
    },
    default: {
        border: teacherMobileTokens.colors.line,
        bg: teacherMobileTokens.colors.surfaceSoft,
        chipBg: teacherMobileTokens.colors.surfaceSoft,
        chipColor: teacherMobileTokens.colors.muted,
    },
};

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

const getTeacherColor = (teacher) => {
    const value = typeof teacher === "object" ? teacher?.displayColor : "";
    return /^#[0-9a-fA-F]{6}$/.test(value || "") ? value : DEFAULT_TEACHER_COLOR;
};

const getLevelStyle = (level) => LEVEL_STYLES[level] || LEVEL_STYLES.default;

const normalizeTime = (value) => (
    typeof value === "string" && value.trim() ? value.trim().slice(0, 5) : ""
);

const getPeriodKey = (startTime) => (normalizeTime(startTime) < "12:00" ? "morning" : "afternoon");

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

const createEmptyDayGroups = () => (
    PERIODS.reduce((acc, period) => ({ ...acc, [period.key]: [] }), {})
);

const buildScheduleGroups = (danceClasses) => {
    const groups = WEEKDAYS.reduce((acc, day) => ({ ...acc, [day]: createEmptyDayGroups() }), {});
    const unscheduled = [];

    danceClasses.forEach((danceClass) => {
        const slots = getClassScheduleSlots(danceClass);
        if (slots.length === 0) {
            unscheduled.push(danceClass);
            return;
        }

        slots.forEach((slot) => {
            groups[slot.dayOfWeek][getPeriodKey(slot.startTime)].push({ danceClass, slot });
        });
    });

    WEEKDAYS.forEach((day) => {
        PERIODS.forEach((period) => {
            groups[day][period.key].sort((a, b) => (
                `${a.slot.startTime}-${getClassName(a.danceClass)}`.localeCompare(`${b.slot.startTime}-${getClassName(b.danceClass)}`)
            ));
        });
    });

    return { groups, unscheduled };
};

const getDaySlotCount = (dayGroups) => (
    PERIODS.reduce((total, period) => total + dayGroups[period.key].length, 0)
);

const ScheduleClassCard = ({ danceClass, slot, isToday, actionLabel, onClassClick, renderActions }) => {
    const className = getClassName(danceClass);
    const schoolName = getSchoolName(danceClass?.school);
    const teacherName = getTeacherName(danceClass?.teacher);
    const teacherColor = getTeacherColor(danceClass?.teacher);
    const levelStyle = getLevelStyle(danceClass?.level);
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
                p: 1.1,
                border: `1px solid ${isToday ? "#c77700" : levelStyle.border}`,
                borderLeft: `5px solid ${teacherColor}`,
                borderRadius: `${teacherMobileTokens.radius.control}px`,
                bgcolor: isToday ? "#fffdf8" : levelStyle.bg,
                cursor: clickable ? "pointer" : "default",
                minHeight: 124,
                WebkitTapHighlightColor: "transparent",
                "&:focus-visible": {
                    outline: `2px solid ${teacherColor}`,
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
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                    {danceClass?.level ? (
                        <Chip
                            size="small"
                            label={danceClass.level}
                            sx={{
                                height: 22,
                                bgcolor: levelStyle.chipBg,
                                color: levelStyle.chipColor,
                                border: `1px solid ${levelStyle.border}`,
                                fontWeight: 700,
                            }}
                        />
                    ) : null}
                    {danceClass?.danceStyle ? (
                        <Chip size="small" label={danceClass.danceStyle} sx={{ height: 22, bgcolor: "white" }} />
                    ) : null}
                </Stack>
                {schoolName ? (
                    <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.35 }}>
                        校区：{schoolName}
                    </Typography>
                ) : null}
                {teacherName ? (
                    <Stack direction="row" spacing={0.75} alignItems="center">
                        <Box
                            aria-hidden="true"
                            sx={{
                                width: 10,
                                height: 10,
                                borderRadius: "50%",
                                bgcolor: teacherColor,
                                flex: "0 0 auto",
                            }}
                        />
                        <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.35 }}>
                            老师：{teacherName}
                        </Typography>
                    </Stack>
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

const PeriodColumn = ({ period, slots, isToday, actionLabel, onClassClick, renderActions }) => (
    <Box
        sx={{
            border: "1px dashed #cdd8d0",
            borderRadius: `${teacherMobileTokens.radius.control}px`,
            bgcolor: "rgba(255,255,255,0.78)",
            p: 0.75,
            minHeight: { xs: 132, md: 250 },
        }}
    >
        <Stack spacing={0.75}>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center" }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: "#35533d" }}>
                    {period.label}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                    {slots.length}
                </Typography>
            </Box>
            {slots.length > 0 ? (
                slots.map(({ danceClass, slot }, index) => (
                    <ScheduleClassCard
                        key={`${getId(danceClass) || getClassName(danceClass)}-${slot.dayOfWeek}-${slot.startTime}-${period.key}-${index}`}
                        danceClass={danceClass}
                        slot={slot}
                        isToday={isToday}
                        actionLabel={actionLabel}
                        onClassClick={onClassClick}
                        renderActions={renderActions}
                    />
                ))
            ) : (
                <Box
                    sx={{
                        alignItems: "center",
                        border: "1px dashed #d8ded9",
                        borderRadius: 1,
                        color: "text.secondary",
                        display: "flex",
                        minHeight: 72,
                        justifyContent: "center",
                        px: 1,
                        textAlign: "center",
                    }}
                >
                    <Typography variant="caption">{period.emptyText}</Typography>
                </Box>
            )}
        </Stack>
    </Box>
);

const DanceWeeklyScheduleBoard = ({
    danceClasses = EMPTY_CLASSES,
    title = "每周课表",
    subtitle = "",
    actionLabel = "",
    emptyText = "暂无可显示的班级课表。",
    currentDay = "",
    periodLayout = false,
    onClassClick,
    renderActions,
}) => {
    const classes = React.useMemo(() => (
        Array.isArray(danceClasses) ? danceClasses : EMPTY_CLASSES
    ), [danceClasses]);
    const { groups, unscheduled } = React.useMemo(() => buildScheduleGroups(classes), [classes]);
    const scheduledSlotCount = WEEKDAYS.reduce((total, day) => total + getDaySlotCount(groups[day]), 0);
    const visibleDays = WEEKDAYS.filter((day) => getDaySlotCount(groups[day]) > 0);

    return (
        <Paper sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: `${teacherMobileTokens.radius.card}px`, bgcolor: teacherMobileTokens.colors.surface, border: `1px solid ${teacherMobileTokens.colors.line}`, boxShadow: teacherMobileTokens.shadow }}>
            <Stack spacing={2}>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1.5, flexWrap: "wrap", alignItems: "flex-start" }}>
                    <Box>
                        <Box component="span" sx={teacherMobileContextCapsuleSx}>本周课程</Box>
                        <Typography variant="h5" sx={{ mt: 1, fontSize: { xs: "1.2rem", sm: "1.5rem" }, fontWeight: 900, color: teacherMobileTokens.colors.ink }}>
                            {title}
                        </Typography>
                        {subtitle ? (
                            <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>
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
                        {visibleDays.length === 0 ? (
                            <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>本周暂无已设置课程。</Typography>
                        ) : visibleDays.map((day) => {
                            const isToday = day === currentDay;
                            const dayGroups = groups[day];
                            return (
                                <Paper
                                    key={day}
                                    variant="outlined"
                                    sx={{
                                        p: 1,
                                        bgcolor: isToday ? teacherMobileTokens.colors.primarySoft : teacherMobileTokens.colors.surfaceSoft,
                                        borderColor: isToday ? teacherMobileTokens.colors.primary : teacherMobileTokens.colors.line,
                                        borderRadius: `${teacherMobileTokens.radius.card}px`,
                                        minHeight: { md: 380 },
                                    }}
                                >
                                    <Stack spacing={1}>
                                        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
                                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                                {day}{isToday ? " · 今天" : ""}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {getDaySlotCount(dayGroups)}
                                            </Typography>
                                        </Box>
                                        {periodLayout ? (
                                            <Stack spacing={1}>
                                                {PERIODS.filter((period) => dayGroups[period.key].length > 0).map((period) => (
                                                    <PeriodColumn
                                                        key={`${day}-${period.key}`}
                                                        period={period}
                                                        slots={dayGroups[period.key]}
                                                        isToday={isToday}
                                                        actionLabel={actionLabel}
                                                        onClassClick={onClassClick}
                                                        renderActions={renderActions}
                                                    />
                                                ))}
                                            </Stack>
                                        ) : (
                                            <Stack spacing={1}>
                                                {PERIODS.flatMap((period) => dayGroups[period.key]).length > 0 ? (
                                                    PERIODS.flatMap((period) => dayGroups[period.key]).map(({ danceClass, slot }, index) => (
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
