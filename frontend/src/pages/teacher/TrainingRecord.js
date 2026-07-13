import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactDOM from "react-dom";
import { Box, Button, Chip, CircularProgress, Divider, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import axios from "axios";
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createProgress, getProgressByStudent } from '../../redux/studentProgressRelated/studentProgressHandle';
import { clearSubmitState } from '../../redux/studentProgressRelated/studentProgressSlice';
import { getDanceClassStudents } from '../../redux/danceClassRelated/danceClassHandle';
import API from "../../config/api";
import styled from "styled-components";
import { toPng } from "html-to-image";
import {
    getTeacherFriendlyError,
    teacherMobileActionBarSx,
    teacherMobileContextCapsuleSx,
    teacherMobilePrimaryButtonSx,
    teacherMobileSecondaryButtonSx,
    teacherMobileTokens,
    TeacherStateNotice,
} from "./TeacherMobileShell";

export const SKILL_LABELS = { physical: '体能', flexibility: '软开', coordination: '协调', technique: '动作', performance: '表现力' };
const EMPTY_SCORES = { physical: null, flexibility: null, coordination: null, technique: null, performance: null };
const EMPTY_QA_SELECTIONS = {
    completion: "",
    observedChange: [],
    improvement: [],
    nextGoal: [],
    parentSupport: [],
    expressionBehavior: [],
};
const BEHAVIOR_RULES = {
    "敢发声": ["开口", "发声", "回答", "主动说", "主动表达", "喊", "说出", "表达"],
    "敢数节奏": ["节奏", "数拍", "跟拍", "拍子", "口令", "开始", "停止", "换动作"],
    "敢跳": ["跳", "跟着", "参与", "不退缩", "敢动", "主动练", "舞动"],
    "敢完整展示": ["完整", "连贯", "一段", "组合", "从头到尾", "完成展示", "展示完整"],
    "敢表演": ["表演", "上前", "站到前面", "面对同学", "面对家长", "被看见", "展示"],
};
export const LATIN_DANCES = ["恰恰", "伦巴", "桑巴", "斗牛", "牛仔"];
export const LATIN_CATEGORIES = ["基本步", "复杂花步", "竞赛技巧", "竞技组合", "情绪表达", "音乐节奏"];
export const FOUNDATION_CATEGORIES = ["站姿体态", "乐理常识", "节奏感", "协调性", "身体控制", "表达基础", "课堂习惯", "表现力与舞台感", "双人配合", "组合与成品舞"];
export const PHYSICAL_CATEGORIES = ["静态体能", "动态体能", "舞蹈专项体能"];
const TEACHER_CUSTOM_FEEDBACK_OPTIONS_STORAGE_KEY = "teacherCustomFeedbackOptions:v1";
const FEEDBACK_OPTION_CHAR_MIN = 2;
const FEEDBACK_OPTION_CHAR_MAX = 12;
const QA_PRESETS = {
    completion: ["很好", "基本完成", "需要带练", "还在熟悉", "状态一般", "有明显进步"],
    observedChange: ["注意力集中", "更敢表达", "节奏更稳", "动作更完整", "身体更协调", "记动作更快", "愿意展示", "课堂状态好"],
    improvement: ["节奏更清楚", "动作细节", "重心控制", "身体协调", "表达自信", "注意力保持", "动作记忆", "力量控制"],
    nextGoal: ["节奏更清楚", "完整完成", "加强重心", "提升表达", "巩固旧动作", "连接组合", "提高熟练度", "减少提醒"],
    parentSupport: ["简单复习即可", "听音乐数拍", "鼓励展示", "不用加压", "复习动作顺序", "练习站姿", "跟口令练", "观察兴趣"],
    expressionBehavior: Object.keys(BEHAVIOR_RULES),
};
const CUSTOM_QA_SECTION_KEYS = ["completion", "observedChange", "improvement", "nextGoal", "parentSupport", "expressionBehavior"];
const DEFAULT_CUSTOM_QA_OPTIONS = Object.fromEntries(CUSTOM_QA_SECTION_KEYS.map((key) => [key, []]));
const DEFAULT_CUSTOM_QA_INPUT_STATE = Object.fromEntries(CUSTOM_QA_SECTION_KEYS.map((key) => [key, false]));
const DEFAULT_CUSTOM_QA_DRAFTS = Object.fromEntries(CUSTOM_QA_SECTION_KEYS.map((key) => [key, ""]));
const CUSTOM_QA_OPTION_PLACEHOLDER = "请输入老师自定义评价";
const getParentDraftStorageKey = (classId, studentId, lessonDate) => (
    `teacherParentDraft:${classId || 'unknown'}:${studentId || 'unknown'}:${lessonDate || 'unknown'}`
);

const buildDefaultCustomQaOptions = () => ({ ...DEFAULT_CUSTOM_QA_OPTIONS });

const loadCustomQaOptions = () => {
    const defaultOptions = buildDefaultCustomQaOptions();
    if (typeof window === "undefined") return defaultOptions;

    try {
        const raw = localStorage.getItem(TEACHER_CUSTOM_FEEDBACK_OPTIONS_STORAGE_KEY);
        if (!raw) return defaultOptions;

        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return defaultOptions;

        return CUSTOM_QA_SECTION_KEYS.reduce((next, key) => ({
            ...next,
            [key]: normalizeStoredFeedbackOptions(parsed[key], QA_PRESETS[key] || []),
        }), defaultOptions);
    } catch (error) {
        return defaultOptions;
    }
};

const IMPROVEMENT_TO_NEXT_GOAL_LINK = {
    "动作细节": "动作细节",
};

const PARENT_DRAFT_ANGLES = [
    "A. 先肯定课堂状态，再说一个具体进步。",
    "B. 先描述动作表现，再给一个家长配合建议。",
    "C. 先说今天变化，再说下节课目标。",
    "D. 先说节奏/音乐/专注状态，再衔接动作细节。",
    "E. 先说老师观察到的小亮点，再加一句温和提醒。",
];

const createLatinItems = (dance, category, names, parentExplanation, growthMeaning) => names.map((name) => ({
    id: `latin-${dance}-${category}-${name}`,
    branch: "latin",
    dance,
    category,
    name,
    parentExplanation,
    growthMeaning,
}));

const createFoundationItems = (category, names, parentExplanation, growthMeaning) => names.map((name) => ({
    id: `foundation-${category}-${name}`,
    branch: "foundation",
    category,
    name,
    parentExplanation,
    growthMeaning,
}));

const createPhysicalItems = (category, names, parentExplanation, growthMeaning) => names.map((name) => ({
    id: `physical-${category}-${name}`,
    branch: "physical",
    category,
    name,
    parentExplanation,
    growthMeaning,
}));

export const COURSE_CONTENT_PRESETS = [
    // V1.0-D 静态动作补充：优先补齐真实课堂里会高频点选的动作名称。
    ...createLatinItems("恰恰", "基本步", ["时间步", "前进锁步", "后退锁步", "原地换重心", "前进后退步", "旁步控制"], "这些动作主要帮助孩子练习移动中的节奏更清楚和重心控制。", "对孩子来说，能边移动边保持节奏，是从会做动作到会跳舞的重要一步。"),
    ...createLatinItems("恰恰", "复杂花步", ["纽约步", "手接手", "定点转", "开式扭胯", "阿里曼娜", "螺旋转", "闭式扭胯", "影子位基础动作"], "这些花步会让孩子在方向变化中保持身体和脚步配合。", "能把变化动作连接起来，说明孩子开始理解动作之间的关系。"),
    ...createLatinItems("恰恰", "竞赛技巧", ["脚踝推地", "膝盖弹性", "胯部延迟", "重心速度"], "这些技巧不是追求难度，而是让动作更清楚、更有节奏感。", "这些基础更清楚后，孩子后面学组合会更轻松。"),
    ...createLatinItems("恰恰", "竞技组合", ["基础组合", "铜牌组合", "银牌组合", "短组合记忆", "动作衔接", "规定组合完成"], "组合练习会把单个动作串起来，训练孩子的动作记忆和连接能力。", "孩子能完成一小段组合，就更容易建立课堂信心。"),
    ...createLatinItems("恰恰", "情绪表达", ["眼神方向", "手臂延展", "表情自信", "表情管理", "自信展示"], "表达练习会帮助孩子把动作跳出来，而不是只记住脚步。", "孩子愿意展示自己，是表现力慢慢建立的开始。"),
    ...createLatinItems("恰恰", "音乐节奏", ["2-3-4&1", "重音识别", "切分节奏", "启动停顿", "节拍识别", "数拍进入", "音乐停顿", "快慢节奏变化", "动作与音乐同步", "听音乐完成组合", "节奏延迟", "重拍表达"], "节奏练习帮助孩子知道什么时候开始、什么时候停、什么时候换动作。", "节奏更清楚后，孩子跳舞会更有安全感。"),

    ...createLatinItems("伦巴", "基本步", ["基本步", "库克拉恰", "前进走步", "后退走步", "方步", "原地换重心"], "伦巴基本步速度不快，但会训练孩子把重心换清楚。", "能慢下来做清楚，说明孩子开始有身体控制意识。"),
    ...createLatinItems("伦巴", "复杂花步", ["纽约步", "手接手", "定点转", "阿里曼娜", "螺旋转", "影子位基础动作"], "这些动作会训练孩子在转身和方向变化里保持控制。", "孩子能连接这些变化，动作就会更完整。"),
    ...createLatinItems("伦巴", "竞赛技巧", ["胯部延迟", "重心转移", "脚掌控制", "身体延展"], "这些技巧让孩子理解动作不是只看脚，而是全身一起配合。", "身体控制更清楚后，孩子的动作会更细腻。"),
    ...createLatinItems("伦巴", "竞技组合", ["基础组合", "铜牌组合", "银牌组合", "成品舞片段", "完整套路展示", "组合流畅度"], "组合练习帮助孩子把节奏、方向和情绪连在一起。", "能完成组合，说明孩子的记忆和完成度在进步。"),
    ...createLatinItems("伦巴", "情绪表达", ["呼吸感", "眼神交流", "手臂线条", "完整表演", "亮相动作"], "伦巴表达不是夸张表演，而是让动作更有呼吸和方向。", "孩子愿意抬头表达，会让舞蹈更有完整感。"),
    ...createLatinItems("伦巴", "音乐节奏", ["慢快快", "重音识别", "延迟启动", "音乐停顿", "基础节奏更清楚"], "音乐节奏练习让孩子学会听到节奏后再行动。", "这能帮助孩子从跟动作变成跟音乐跳。"),

    ...createLatinItems("桑巴", "基本步", ["基本弹动", "桑巴走步", "博塔佛戈", "沃尔塔", "原地换重心", "旁步控制"], "桑巴基础会训练膝盖、脚踝和重心的弹性配合。", "孩子找到弹动感觉后，身体会更放松，也更容易跟上音乐。"),
    ...createLatinItems("桑巴", "复杂花步", ["影子博塔佛戈", "交叉沃尔塔", "桑巴锁步", "开式扭胯", "闭式扭胯"], "这些动作会训练孩子在移动中保持弹性和方向。", "移动时还能保持节奏，是很重要的协调进步。"),
    ...createLatinItems("桑巴", "竞赛技巧", ["膝盖弹性", "身体反弹", "重心转换", "脚下速度", "核心控制"], "这些技巧让孩子知道桑巴不是简单上下跳，而是身体整体配合。", "弹性更清楚后，孩子的动作会更轻松自然。"),
    ...createLatinItems("桑巴", "竞技组合", ["基础组合", "铜牌组合", "银牌组合", "短组合记忆", "动作衔接", "规定组合完成"], "组合练习会训练孩子连续动作中的体力和节奏保持。", "孩子能跟住一段组合，说明课堂专注和节奏能力在提高。"),
    ...createLatinItems("桑巴", "情绪表达", ["身体弹性", "热情状态", "手臂打开", "表演状态保持", "自信展示"], "桑巴表达帮助孩子把身体打开，感受更明亮的舞蹈状态。", "孩子敢把状态跳出来，是表现力发展的好信号。"),
    ...createLatinItems("桑巴", "音乐节奏", ["1 a 2", "弹动节奏", "重音识别", "连续节奏保持", "数拍进入", "节拍识别"], "桑巴节奏练习会帮助孩子在快节奏里保持清楚的拍点。", "节奏连续后，孩子会更容易完成整段动作。"),

    ...createLatinItems("斗牛", "基本步", ["斗牛基本步", "原地步", "行进步", "结束造型", "方步"], "斗牛基础会训练身体架型、方向感和动作收住的能力。", "孩子能把身体立起来，舞台上的力量感会更清楚。"),
    ...createLatinItems("斗牛", "复杂花步", ["披风动作", "侧行造型", "转身造型", "螺旋转"], "这些动作会训练孩子在造型变化中保持身体线条。", "孩子知道动作开始和结束，展示会更完整。"),
    ...createLatinItems("斗牛", "竞赛技巧", ["身体架型", "重心推进", "脚步力量", "线条控制", "身体打开"], "这些技巧让孩子理解斗牛需要有控制、有方向的身体状态。", "架型更清楚后，孩子会更敢把动作展示出来。"),
    ...createLatinItems("斗牛", "竞技组合", ["基础组合", "铜牌组合", "造型展示段落", "完整套路展示", "结尾造型"], "组合练习帮助孩子把步伐、造型和音乐段落连起来。", "能完成段落展示，说明孩子的记忆和舞台感在成长。"),
    ...createLatinItems("斗牛", "情绪表达", ["眼神坚定", "身体张力", "手臂线条", "舞台站姿", "结尾定格"], "表达练习会让孩子学会用眼神和身体线条表现动作。", "这能帮助孩子从完成动作走向主动展示。"),
    ...createLatinItems("斗牛", "音乐节奏", ["进行曲节奏", "重音启动", "停顿造型", "段落变化", "音乐停顿"], "斗牛节奏强调启动、停顿和造型的清楚表达。", "孩子能听懂段落变化，展示会更有层次。"),

    ...createLatinItems("牛仔", "基本步", ["基本弹跳", "换步", "追步", "踢腿", "原地换重心"], "牛仔基础会训练孩子在快节奏里保持轻巧和有控制。", "脚下反应变快后，孩子会更容易跟住音乐。"),
    ...createLatinItems("牛仔", "复杂花步", ["美式旋转", "鸡走步", "甩腿组合", "换位配合"], "这些动作训练孩子在快速变化中保持协调。", "孩子能完成变化动作，说明反应和身体控制都在进步。"),
    ...createLatinItems("牛仔", "竞赛技巧", ["脚踝弹性", "膝盖放松", "快速换重心", "身体轻巧", "方向配合"], "这些技巧让牛仔动作更轻、更有弹性。", "身体更轻巧后，孩子跳快节奏也会更有信心。"),
    ...createLatinItems("牛仔", "竞技组合", ["基础组合", "铜牌组合", "快节奏展示段落", "集体配合"], "组合练习会训练孩子在快音乐中保持动作顺序。", "能跟住组合，说明孩子的专注和节奏反应在提升。"),
    ...createLatinItems("牛仔", "情绪表达", ["表情明亮", "动作俏皮", "手臂配合", "自信展示"], "牛仔表达帮助孩子把活力和动作一起表现出来。", "孩子愿意展示活力，是舞台状态慢慢建立的表现。"),
    ...createLatinItems("牛仔", "音乐节奏", ["快节奏跟拍", "弹跳节奏", "重音识别", "连续启动", "数拍进入"], "快节奏练习帮助孩子在音乐里找到清楚的拍点。", "节奏跟稳后，孩子会更敢完成连续动作。"),

    ...createFoundationItems("站姿体态", ["站姿", "收腹", "立背", "肩膀放松", "头位", "手位"], "站姿体态不是简单站直，而是让孩子学会身体放松又有控制。", "体态更清楚后，后面的移动、转身和展示都会更容易。"),
    ...createFoundationItems("乐理常识", ["强弱拍", "节拍数", "音乐段落", "起拍", "收拍", "重音", "节拍识别", "数拍进入", "音乐停顿", "重拍表达"], "乐理常识帮助孩子听懂音乐里的开始、重音和段落变化。", "听得更清楚后，孩子就更容易跟音乐完成动作。"),
    ...createFoundationItems("节奏感", ["跟拍", "抢拍", "拖拍", "切分", "停顿", "节奏更清楚", "快慢节奏变化", "动作与音乐同步", "听音乐完成组合", "节奏延迟"], "节奏感不是要求孩子马上数得很专业，而是知道什么时候开始、什么时候停、什么时候换动作。", "这个能力练清楚以后，孩子跳舞会更有安全感，也更容易跟上老师和音乐。"),
    ...createFoundationItems("协调性", ["手脚配合", "上下身配合", "方向转换", "左右协调", "动作连接", "方向配合", "换位配合", "等待与回应"], "协调性练习让孩子学会多个身体部位一起配合。", "协调更清楚后，孩子做组合会更完整。"),
    ...createFoundationItems("身体控制", ["重心控制", "核心控制", "脚踝控制", "膝盖弹性", "胯部控制", "重心转换", "身体律动", "胯部律动", "旋转控制"], "身体控制帮助孩子知道力量放在哪里、重心怎么移动。", "这个基础更清楚后，孩子学新动作会更稳，也更不容易慌。"),
    ...createFoundationItems("表达基础", ["敢发声", "敢展示", "敢看老师", "敢表演", "舞台自信", "眼神方向", "表情管理"], "表达基础不是要求孩子马上表演得很夸张，而是愿意抬头、回应和展示。", "孩子愿意被看见，会慢慢建立课堂表现力。"),
    ...createFoundationItems("课堂习惯", ["注意力", "听口令", "排队", "独立完成", "课堂纪律"], "课堂习惯帮助孩子更清楚地进入学习状态。", "这些习惯更清楚后，孩子会更容易吸收课堂内容。"),
    ...createFoundationItems("表现力与舞台感", ["手位展示", "身体打开", "舞台站姿", "结尾定格", "自信展示", "完整表演", "表演状态保持", "亮相动作"], "表现力与舞台感帮助孩子把动作跳出来，也把状态带出来。", "孩子愿意站出来展示，会让家长更容易看见成长。"),
    ...createFoundationItems("双人配合", ["手位连接", "引带跟随", "距离保持", "转身配合", "方向配合", "双人节奏统一", "造型配合", "换位配合", "等待与回应"], "双人配合帮助孩子学会跟随、回应和和同伴保持一致。", "这些能力更清楚后，孩子在双人舞里会更有默契。"),
    ...createFoundationItems("组合与成品舞", ["短组合记忆", "动作衔接", "规定组合完成", "成品舞片段", "完整套路展示", "队形变化", "集体配合", "开场动作", "结尾造型", "组合流畅度"], "组合与成品舞帮助孩子把单个动作串成更完整的展示。", "能完成一段组合，说明孩子对动作和节奏的整体感更强了。"),

    ...createPhysicalItems("静态体能", ["平板支撑", "靠墙蹲", "静态保持", "核心保持", "控腿", "定点保持"], "静态体能帮助孩子在不移动时保持身体控制和力量感。", "这类练习能让孩子在做动作时更容易站住、收住，也更有安全感。"),
    ...createPhysicalItems("动态体能", ["跳跃", "跑动", "高抬腿", "开合跳", "快速移动", "连续练习"], "动态体能帮助孩子在移动和连续练习中保持反应和体力。", "体能跟上后，孩子完成组合时会更轻松，也更愿意持续练习。"),
    ...createPhysicalItems("舞蹈专项体能", ["核心力量", "脚踝力量", "爆发力", "转体控制", "胯部控制", "连续组合耐力", "拉丁专项体能"], "舞蹈专项体能会服务于具体舞蹈动作，不是单独追求运动量。", "专项体能变好后，孩子做拉丁动作时会更有控制，也更容易完成连续组合。"),
];

const normalizeFeedbackOptionText = (value) => (typeof value === "string" ? value.trim() : "");
const getCharCount = (value) => Array.from(value).length;

const normalizeStoredFeedbackOptions = (rawList, builtinOptions = []) => {
    if (!Array.isArray(rawList)) return [];
    const builtSet = new Set(builtinOptions);
    const result = [];
    const seen = new Set();

    rawList.forEach((item) => {
        const next = normalizeFeedbackOptionText(item);
        const len = getCharCount(next);
        if (!next || len < FEEDBACK_OPTION_CHAR_MIN || len > FEEDBACK_OPTION_CHAR_MAX) return;
        if (builtSet.has(next) || seen.has(next)) return;
        seen.add(next);
        result.push(next);
    });

    return result;
};

const getRecordStudentId = (record) => {
    const student = record?.student;
    if (!student) return "";
    if (typeof student === "object") return String(student._id || student.id || "");
    return String(student);
};

const formatRecordDate = (date) => {
    if (!date) return "暂无日期";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return String(date).slice(0, 10);
    return parsed.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" });
};

const toDateTimeLocalValue = (date = new Date()) => {
    const parsed = date instanceof Date ? date : new Date(date);
    const safeDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    const localDate = new Date(safeDate.getTime() - (safeDate.getTimezoneOffset() * 60000));
    return localDate.toISOString().slice(0, 16);
};

const normalizeLessonTime = (time) => {
    if (typeof time !== "string") return "";
    const match = time.trim().match(/^(\d{1,2}):(\d{2})/);
    if (!match) return "";
    const hour = match[1].padStart(2, "0");
    return `${hour}:${match[2]}`;
};

const buildLessonDateTimeValue = (lessonDate, startTime) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(lessonDate || "")) return "";
    const normalizedStart = normalizeLessonTime(startTime);
    if (!normalizedStart) return "";
    return `${lessonDate}T${normalizedStart}`;
};

const formatLessonTimeRange = (startTime, endTime) => {
    const normalizedStart = normalizeLessonTime(startTime);
    const normalizedEnd = normalizeLessonTime(endTime);
    if (normalizedStart && normalizedEnd) return `${normalizedStart}-${normalizedEnd}`;
    return normalizedStart || normalizedEnd;
};

const formatCourseTimeDisplay = (courseTime) => {
    if (!courseTime) return "";
    const value = String(courseTime).slice(0, 16);
    return value.replace("T", " ");
};

const getLessonSourceLabel = (source) => {
    if (source === "lesson_snapshot") return "课程快照";
    if (source === "local_fallback") return "固定课表";
    if (source === "manual") return "手动入口";
    return source || "";
};

const getDanceClassContext = (currentUser, selectedStudent) => {
    const studentDanceClass = typeof selectedStudent?.danceClass === "object" ? selectedStudent.danceClass : null;
    const teacherClass = typeof currentUser?.teachSclass === "object" ? currentUser.teachSclass : null;
    return studentDanceClass || teacherClass || null;
};

const formatDanceClassSchedule = (danceClass) => {
    const days = Array.isArray(danceClass?.scheduleDays)
        ? danceClass.scheduleDays.filter(Boolean)
        : [];
    const start = typeof danceClass?.startTime === "string" ? danceClass.startTime.slice(0, 5) : "";
    const end = typeof danceClass?.endTime === "string" ? danceClass.endTime.slice(0, 5) : "";

    if (days.length > 0 && start && end) {
        return `每${days.join("、")} ${start}-${end}`;
    }
    return "上课时间待设置";
};

const copyTextToClipboard = async (text) => {
    if (navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (err) {
            // Fall through to the textarea path for mobile HTTP browsers.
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

const touchButtonSx = {
    minWidth: 0,
    minHeight: { xs: 44, sm: 32 },
    px: { xs: 1.25, sm: 1.5 },
    py: { xs: 0.75, sm: 0.5 },
    lineHeight: 1.25,
    whiteSpace: "normal",
    textAlign: "center",
};

const getTodayDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const SHARED_CLASS_CONTENT_STORAGE_PREFIX = "teacherClassSharedContent";

const getSharedClassContentStorageKey = (classId, lessonDate) => (
    `${SHARED_CLASS_CONTENT_STORAGE_PREFIX}:${classId || "no-class"}:${lessonDate || getTodayDateString()}`
);

const getSharedCourseItemsFromRawInput = (rawItems) => {
    if (!Array.isArray(rawItems)) return [];
    const seen = new Set();
    const result = [];

    rawItems.forEach((item) => {
        let resolved = null;
        if (typeof item === "string") {
            resolved = COURSE_CONTENT_PRESETS.find((preset) => preset.id === item || preset.name === item);
        } else if (item && typeof item === "object") {
            if (item.id) {
                resolved = COURSE_CONTENT_PRESETS.find((preset) => preset.id === item.id);
            } else if (typeof item.name === "string") {
                resolved = COURSE_CONTENT_PRESETS.find((preset) => preset.name === item.name);
            }
        }
        if (resolved && !seen.has(resolved.id)) {
            seen.add(resolved.id);
            result.push(resolved);
        }
    });

    return result;
};

const getCourseCategories = (branch) => {
    if (branch === "latin") return LATIN_CATEGORIES;
    if (branch === "physical") return PHYSICAL_CATEGORIES;
    return FOUNDATION_CATEGORIES;
};

const chipWrapSx = {
    maxWidth: "100%",
    minHeight: { xs: 32, sm: 24 },
    "& .MuiChip-label": {
        whiteSpace: "normal",
        overflow: "visible",
        textOverflow: "clip",
        py: { xs: 0.4, sm: 0 },
    },
};

const wrapRowSx = {
    width: "100%",
    overflowX: "hidden",
};

const COURSE_TYPE_STYLES = {
    latin: { label: "拉丁", bgcolor: "#edf4ff", borderColor: "#9fc0f5", color: "#24518f" },
    foundation: { label: "舞蹈基础", bgcolor: "#edf8f2", borderColor: "#9ed8b8", color: "#256346" },
    physical: { label: "素质训练", bgcolor: "#fff4e6", borderColor: "#e5b16d", color: "#8a520c" },
    expression: { label: "表达/其他", bgcolor: "#f7efff", borderColor: "#c8a6e3", color: "#684083" },
    other: { label: "其他", bgcolor: "#f4f5f7", borderColor: "#c9ccd3", color: "#545962" },
};

const QUICK_FEEDBACK_GROUP_STYLES = {
    completion: { bgcolor: "#eef8ff", borderColor: "#b9def4", color: "#245d7c" },
    observedChange: { bgcolor: "#effaf3", borderColor: "#b9e2c6", color: "#2f6a45" },
    expressionBehavior: { bgcolor: "#f7f0ff", borderColor: "#d7bdea", color: "#654087" },
    improvement: { bgcolor: "#fff5e8", borderColor: "#edc894", color: "#8a520c" },
    nextGoal: { bgcolor: "#eef3ff", borderColor: "#becff2", color: "#2f4f91" },
    parentSupport: { bgcolor: "#fffbea", borderColor: "#e5d48b", color: "#735f16" },
};

const getCourseItemStyleKey = (item) => {
    if (item?.branch === "latin") return "latin";
    if (item?.branch === "physical") return "physical";
    if (["表达基础", "表现力与舞台感", "双人配合", "组合与成品舞"].includes(item?.category)) return "expression";
    if (item?.branch === "foundation") return "foundation";
    return "other";
};

const getCourseItemChipSx = (item) => {
    const style = COURSE_TYPE_STYLES[getCourseItemStyleKey(item)];
    return {
        ...chipWrapSx,
        bgcolor: style.bgcolor,
        color: style.color,
        border: `1px solid ${style.borderColor}`,
    };
};

const getDefaultClassName = (currentUser, selectedStudent) => {
    const teacherClass = typeof currentUser?.teachSclass === "object" ? currentUser.teachSclass : null;
    const studentDanceClass = typeof selectedStudent?.danceClass === "object" ? selectedStudent.danceClass : null;
    const studentSclass = typeof selectedStudent?.sclassName === "object" ? selectedStudent.sclassName : null;

    return (
        teacherClass?.danceClassName ||
        teacherClass?.sclassName ||
        studentDanceClass?.danceClassName ||
        studentSclass?.sclassName ||
        "少儿拉丁课堂"
    );
};

const buildRecordText = (record) => {
    const feedback = record?.growthFeedback || {};
    return [
        feedback.trainingContent,
        feedback.completion,
        feedback.observedChange,
        feedback.nextGoal,
        feedback.parentSupport,
        feedback.parentMessage,
        record?.teacherComment,
    ].filter(Boolean).join(" ");
};

const detectBehaviorLevel = (records, keywords) => {
    const hitCount = (records || []).reduce((count, record) => {
        const text = buildRecordText(record);
        return count + (keywords.some((keyword) => text.includes(keyword)) ? 1 : 0);
    }, 0);

    if (hitCount >= 3) return "表现清楚";
    if (hitCount === 2) return "明显进步";
    if (hitCount === 1) return "开始出现";
    return "未观察到";
};

const buildBehaviorRows = (records) => Object.entries(BEHAVIOR_RULES).map(([metric, keywords]) => ({
    metric,
    level: detectBehaviorLevel(records, keywords),
}));

const buildSmallChangeSummary = (studentName, records, behaviorRows) => {
    const visibleRows = behaviorRows.filter((row) => row.level !== "未观察到");
    const focusMetrics = visibleRows.slice(0, 2).map((row) => row.metric);

    if (records.length === 0) {
        return `今天先看${studentName}本节课的表现。课堂上能跟着老师进入练习，整体配合是可以的。`;
    }

    if (focusMetrics.length > 0) {
        return `这几次课能看到${studentName}有一些清楚的小变化，尤其是在${focusMetrics.join("、")}方面，比之前更愿意尝试。这个变化不用写得很重，但对当前阶段是有意义的。`;
    }

    return `这几次课能看到${studentName}还在慢慢适应课堂节奏。先把发声、节奏和完整展示这些小点练清楚，会更容易建立信心。`;
};

const safeReportText = (value, fallback) => {
    if (typeof value !== "string") return fallback;
    const trimmed = value.trim();
    return trimmed || fallback;
};

const withSentenceEnd = (text) => {
    const value = safeReportText(text, "");
    if (!value) return "";
    return /[。！？!?]$/.test(value) ? value : `${value}。`;
};

const inlineReportText = (value, fallback) => safeReportText(value, fallback).replace(/[。！？!?]+$/, "");

const cleanParentWeChatText = (value) => {
    let text = safeReportText(value, "");
    if (!text) return "";

    const blockedPatterns = [
        /五维观察里，?[^。\n]*[。]?/g,
        /[^，。、；;\n]*\d+分是本节课的重点记录[。]?/g,
        /(?:体能|软开|乐感|表现|专注|协调|动作|表现力|软开度|专注度)\d+分/g,
        /本条记录仅用于出勤说明，不评价五维能力，也不生成课堂内容完成情况。?/g,
        /课堂变化还在继续观察中/g,
        /暂无历史变化/g,
        /系统还在观察/g,
        /数据不足/g,
        /首次记录，无法比较/g,
    ];

    blockedPatterns.forEach((pattern) => {
        text = text.replace(pattern, "");
    });

    text = text
        .replace(/(对孩子来说，)\s*对孩子来说，/g, "$1")
        .replace(/(今天这节课，)\s*今天这节课，/g, "$1")
        .replace(/(同时[，、\s]*){2,}/g, "同时，")
        .replace(/(并且[，、\s]*){2,}/g, "并且，")
        .replace(/(另外[，、\s]*){2,}/g, "另外，")
        .replace(/(后面[，、\s]*){2,}/g, "后面，")
        .replace(/同时，另外/g, "另外")
        .replace(/同时，并且/g, "并且")
        .replace(/，同时，也/g, "，也")
        .replace(/([，。；：])\1+/g, "$1")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n");

    return text.trim();
};

export const getCourseItemLabel = (item) => (
    item.branch === "latin"
        ? `${item.dance} · ${item.category} · ${item.name}`
        : item.branch === "physical"
            ? `素质训练 · ${item.category} · ${item.name}`
            : `舞蹈基础 · ${item.category} · ${item.name}`
);

const getTextSeed = (parts) => parts.join("|").split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);

const pickBySeed = (items, seed) => items[seed % items.length];

const joinSelectedText = (items) => {
    const cleanItems = items.filter(Boolean);
    if (cleanItems.length <= 2) return cleanItems.join("和");
    return `${cleanItems.slice(0, -1).join("、")}和${cleanItems[cleanItems.length - 1]}`;
};

const buildCombinedFeedbackText = (selectedValues, fallback = "") => {
    const selected = Array.isArray(selectedValues) ? selectedValues.filter(Boolean) : [selectedValues].filter(Boolean);
    return joinSelectedText(selected) || fallback;
};

const buildParentCompletionText = (completion) => {
    const value = safeReportText(completion, "");
    if (!value) return "课堂上能跟着老师完成主要练习";
    const naturalMap = {
        "很好": "本节课整体完成得比较好",
        "基本完成": "本节课主要练习内容基本能跟下来",
        "需要带练": "有些动作还需要老师带着一起练",
        "还在熟悉": "新内容还在熟悉中",
        "状态一般": "本节课状态有起伏，但能继续跟着课堂走",
        "有明显进步": "这节课能看到比之前更愿意尝试",
    };
    return naturalMap[value] || value;
};

const buildScoreSummaryText = (scores = {}) => {
    const activeScores = Object.entries(SKILL_LABELS)
        .map(([key, label]) => ({ label, value: getRatedScore(scores[key]) }))
        .filter((item) => item.value !== null)
        .sort((a, b) => b.value - a.value);
    if (activeScores.length === 0) return "";

    const topScores = activeScores.slice(0, 2).map((item) => `${item.label}${item.value}分`);
    return `五维观察里，${topScores.join("、")}是本节课的重点记录`;
};

const buildCourseContentText = (selectedCourseItems) => {
    if (!selectedCourseItems.length) return "本节课的基础练习内容";

    const latinItems = selectedCourseItems
        .filter((item) => item.branch === "latin")
        .map((item) => `${item.dance}里的${item.name}`);
    const foundationItems = selectedCourseItems
        .filter((item) => item.branch === "foundation")
        .map((item) => item.name);
    const physicalItems = selectedCourseItems
        .filter((item) => item.branch === "physical")
        .map((item) => item.name);
    const parts = [];

    if (latinItems.length > 0) {
        parts.push(latinItems.join("、"));
    }
    if (foundationItems.length > 0) {
        parts.push(`舞蹈基础里的${foundationItems.join("、")}`);
    }
    if (physicalItems.length > 0) {
        parts.push(`素质训练里的${physicalItems.join("、")}`);
    }
    if (parts.length <= 1) return parts.join("");
    if (parts.length === 2) return `${parts[0]}，也练习了${parts[1]}`;
    return `${parts[0]}，也练习了${parts[1]}，还练习了${parts.slice(2).join("、")}`;
};

const getRecordTimestamp = (record) => {
    const parsed = new Date(record?.date || record?.courseTime || record?.createdAt || 0);
    return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
};

const toPaddedTimeValue = (value) => {
    if (typeof value !== "string") return "";
    const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
    if (!match) return "";
    return `${match[1].padStart(2, "0")}:${match[2]}`;
};

const getRecordDateTimeMeta = (record) => {
    const raw = record?.courseTime || record?.date || record?.createdAt;
    if (!raw) return null;
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return null;

    return {
        date: `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`,
        time: `${String(parsed.getHours()).padStart(2, "0")}:${String(parsed.getMinutes()).padStart(2, "0")}`,
    };
};

const getRecordForLessonContext = (records, lessonDate, lessonStartTime) => {
    if (!Array.isArray(records) || records.length === 0) return null;
    if (!lessonDate) return null;

    const sameDateRecords = records
        .map((record) => ({ record, meta: getRecordDateTimeMeta(record) }))
        .filter((entry) => entry.meta && entry.meta.date === lessonDate)
        .map((entry) => entry.record);

    if (!sameDateRecords.length) return records[0] || null;
    if (!lessonStartTime) return sameDateRecords[0];

    const expectedTime = toPaddedTimeValue(lessonStartTime);
    if (!expectedTime) return sameDateRecords[0];

    return sameDateRecords.find((record) => {
        const meta = getRecordDateTimeMeta(record);
        return meta && meta.time === expectedTime;
    }) || sameDateRecords[0];
};

const getRecordId = (record) => String(record?._id || record?.id || record?.recordId || "");
const resolveRecordClassId = (record) => {
    const raw = record?.danceClass || record?.danceClassId || record?.classId;
    if (!raw) return "";
    if (typeof raw === "string") return raw.trim();
    if (typeof raw === "object") return String(raw._id || raw.id || "");
    return "";
};

const parseQaSelectionFromText = (text, candidates = []) => {
    if (!text) return [];
    const candidateSet = new Set(candidates);
    const values = String(text)
        .split(/[，,；;、]/)
        .map((item) => item.trim())
        .filter(Boolean);
    const filtered = values.filter((value) => candidateSet.has(value));
    return Array.from(new Set(filtered));
};

const buildCourseMatchText = (record) => {
    const feedback = record?.growthFeedback || {};
    return [
        feedback.trainingContent,
        feedback.parentMessage,
        record?.teacherComment,
    ].filter(Boolean).join(" ");
};

const matchCourseItemsFromRecord = (record) => {
    const text = buildCourseMatchText(record);
    if (!text || text.includes("本节课的基础练习内容")) return [];

    const matched = COURSE_CONTENT_PRESETS.filter((item) => {
        if (!item?.name || !text.includes(item.name)) return false;
        if (item.branch === "latin") return text.includes(item.dance);
        if (item.branch === "physical") return text.includes("素质训练") || text.includes("体能训练") || text.includes(item.category);
        if (item.branch === "foundation") return text.includes("舞蹈基础") || text.includes(item.category);
        return false;
    });

    return Array.from(new Map(matched.map((item) => [item.id, item])).values());
};

const buildExpressionBehaviorText = (selectedBehaviors = [], behaviorRows = []) => {
    const selected = selectedBehaviors.filter(Boolean);
    if (selected.length > 0) return joinSelectedText(selected);

    return behaviorRows
        .filter((row) => row.level !== "未观察到")
        .slice(0, 2)
        .map((row) => row.metric)
        .join("、");
};

const buildAutoGrowthFeedback = ({
    selectedCourseItems,
    scores,
    qaSelections,
    smallChangeSummary,
    behaviorRows,
}) => {
    const expressionText = buildExpressionBehaviorText(qaSelections.expressionBehavior, behaviorRows);
    const scoreSummary = buildScoreSummaryText(scores);
    const observedParts = [
        buildCombinedFeedbackText(qaSelections.observedChange),
        expressionText ? `表达行为上能看到${expressionText}` : "",
        smallChangeSummary,
    ].filter(Boolean);

    return {
        trainingContent: buildCourseContentText(selectedCourseItems),
        completion: buildParentCompletionText(qaSelections.completion),
        observedChange: observedParts.join("；") || "课堂上能看到孩子愿意跟着老师尝试，状态会继续记录",
        nextGoal: buildCombinedFeedbackText(qaSelections.nextGoal, "下节课继续把今天练过的内容做得更清楚"),
        parentSupport: buildCombinedFeedbackText(qaSelections.parentSupport, "在家轻松聊一聊今天学了什么，给孩子一点鼓励就很好"),
        parentMessage: "",
        expressionBehavior: expressionText,
        scoreSummary,
        smallChangeSummary,
    };
};

const buildSparseGrowthFeedback = ({ selectedCourseItems, scores, qaSelections, behaviorRows }) => {
    const expressionText = buildExpressionBehaviorText(qaSelections.expressionBehavior, behaviorRows);
    return {
        trainingContent: selectedCourseItems.length > 0 ? buildCourseContentText(selectedCourseItems) : "",
        completion: buildCombinedFeedbackText(qaSelections.completion),
        observedChange: buildCombinedFeedbackText(qaSelections.observedChange),
        nextGoal: buildCombinedFeedbackText(qaSelections.nextGoal),
        parentSupport: buildCombinedFeedbackText(qaSelections.parentSupport),
        parentMessage: "",
        expressionBehavior: expressionText,
        scoreSummary: buildScoreSummaryText(scores),
        smallChangeSummary: "",
    };
};

const truncateChineseText = (value, maxLength = 80) => {
    const text = safeReportText(value, "");
    if (!text || text.length <= maxLength) return text;
    return `${text.slice(0, maxLength)}...`;
};

const extractTeacherObservationClause = (text, keywords = []) => {
    const sourceText = cleanPostClassTextField("teacherObservationText", text);
    if (!sourceText) return "";
    const clauses = sourceText
        .split(/[，,。；;！!？?\n]/)
        .map((item) => item.trim())
        .filter(Boolean);
    return truncateChineseText(
        clauses.find((clause) => keywords.some((keyword) => clause.includes(keyword))) || "",
        70
    );
};

const buildInternalAdviceDraft = ({
    teacherObservationText,
    growthFeedback = {},
    qaSelections = {},
}) => {
    const cleanTeacherObservation = cleanPostClassTextField("teacherObservationText", teacherObservationText);
    const hasTeacherObservation = Boolean(cleanTeacherObservation);
    const observationBlocker = extractTeacherObservationClause(cleanTeacherObservation, [
        "还需提高",
        "有待提高",
        "待提高",
        "卡在",
        "不稳定",
        "需要加强",
        "继续加强",
        "不够",
        "注意",
    ]);
    const observationNextFocus = extractTeacherObservationClause(cleanTeacherObservation, [
        "下节课",
        "接下来",
        "继续",
        "增加",
        "巩固",
        "加强",
    ]);
    const improvementSeed = Array.isArray(qaSelections.improvement) ? qaSelections.improvement.filter(Boolean) : [];
    const bottleneckSeed = observationBlocker
        ? [observationBlocker]
        : hasTeacherObservation
            ? []
        : improvementSeed.length > 0
        ? improvementSeed
        : safeReportText(growthFeedback.observedChange)
            ? [growthFeedback.observedChange]
            : [];
    const nextGoalSeed = Array.isArray(qaSelections.nextGoal) ? qaSelections.nextGoal.filter(Boolean) : [];

    const currentBlocker = bottleneckSeed.length > 0
            ? joinSelectedText(bottleneckSeed)
            : hasTeacherObservation
                ? "请根据老师观察补充当前卡点"
            : "可关注课堂参与度、动作完整性和课堂节奏。";
    const nextLessonFocus = observationNextFocus
            ? observationNextFocus
            : hasTeacherObservation
                ? "请根据老师观察补充下节课重点"
            : nextGoalSeed.length > 0
            ? joinSelectedText(nextGoalSeed)
            : safeReportText(growthFeedback.nextGoal, "下节课建议延续今日重点动作并强化节奏衔接。");
    const shouldUseManualStrategyPlaceholder = hasTeacherObservation
        && (currentBlocker.includes("请根据老师观察") || nextLessonFocus.includes("请根据老师观察"));

    return {
        lessonObservation: "",
        currentBlocker,
        nextLessonFocus,
        teachingStrategy: shouldUseManualStrategyPlaceholder
            ? "请根据老师观察补充下节课教法"
            : `${currentBlocker} 下节课可用慢速分解、数拍提示和短组合复练来巩固。`,
        parentSupportSuggestion: "",
        teacherNote: "",
        status: "draft",
        source: "rule_based",
        confirmedAt: "",
    };
};

const INTERNAL_ADVICE_CARD_FIELDS = [
    { key: "lessonObservation", label: "本节观察", minRows: 3 },
    { key: "currentBlocker", label: "当前卡点", minRows: 2 },
    { key: "nextLessonFocus", label: "下节课重点", minRows: 2 },
    { key: "teachingStrategy", label: "下节课教法", minRows: 2 },
    { key: "parentSupportSuggestion", label: "家长配合建议", minRows: 2 },
    { key: "teacherNote", label: "老师备注", minRows: 2 },
];
const VISIBLE_INTERNAL_ADVICE_CARD_FIELDS = INTERNAL_ADVICE_CARD_FIELDS.filter((field) => (
    ["currentBlocker", "nextLessonFocus", "teachingStrategy"].includes(field.key)
));

const INTERNAL_ADVICE_RAW_FIELD_KEYS = INTERNAL_ADVICE_CARD_FIELDS.map((field) => field.key);
const ISO_TIMESTAMP_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const PROJECT_TASK_LOG_PREFIX_PATTERN = /^P\d+(?:-[A-Z0-9]+)+(?:-HOTFIX-\d+)?\s+\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z\b/i;
const INVALID_INTERNAL_ADVICE_PLACEHOLDERS = [
    "test",
    "testing",
    "测试",
    "占位",
    "placeholder",
    "todo",
    "null",
    "undefined",
    "n/a",
    "na",
    "-",
    "--",
];
const PROJECT_LOG_KEYWORDS = [
    "commit",
    "tag",
    "push",
    "git status",
    "head",
    "hotfix",
    "页面同等链接权限验证",
    "权限验证",
    "项目日志",
];

const cleanPostClassTextField = (fieldKey, value) => {
    const text = safeReportText(value, "");
    if (!text) return "";

    const rawFieldKeys = Array.from(new Set([
        ...INTERNAL_ADVICE_RAW_FIELD_KEYS,
        "teacherObservation",
        "teacherObservationText",
        "lessonObservation",
    ]));

    const strippedText = rawFieldKeys.reduce((nextText, key) => {
        const rawKeyPrefixPattern = new RegExp(`^${key}\\s*[:：,，\\-—]*\\s*`, "i");
        return rawKeyPrefixPattern.test(nextText) ? nextText.replace(rawKeyPrefixPattern, "").trim() : nextText;
    }, text).replace(new RegExp(`^${fieldKey}\\s*[:：,，\\-—]*\\s*`, "i"), "").trim();

    const normalizedText = strippedText.toLowerCase();
    if (!strippedText) return "";
    if (ISO_TIMESTAMP_ONLY_PATTERN.test(strippedText)) return "";
    if (PROJECT_TASK_LOG_PREFIX_PATTERN.test(strippedText)) return "";
    if (rawFieldKeys.some((key) => normalizedText === key.toLowerCase())) return "";
    if (INVALID_INTERNAL_ADVICE_PLACEHOLDERS.includes(normalizedText)) return "";
    if (PROJECT_LOG_KEYWORDS.some((keyword) => normalizedText.includes(keyword.toLowerCase()))) return "";

    return strippedText;
};

const normalizeInternalAdviceCardForForm = (card = {}) => ({
    lessonObservation: "",
    currentBlocker: cleanPostClassTextField("currentBlocker", card.currentBlocker),
    nextLessonFocus: cleanPostClassTextField("nextLessonFocus", card.nextLessonFocus),
    teachingStrategy: cleanPostClassTextField("teachingStrategy", card.teachingStrategy),
    parentSupportSuggestion: "",
    teacherNote: "",
    status: card.status === "confirmed" ? "confirmed" : "draft",
    source: "rule_based",
    confirmedAt: card.confirmedAt || "",
});

const hasInternalAdviceCardContent = (card = {}) => (
    INTERNAL_ADVICE_CARD_FIELDS.some((field) => safeReportText(card[field.key], ""))
);

const buildAttendanceGrowthFeedback = (attendanceStatus) => {
    if (attendanceStatus === "leave") {
        const message = "本次因请假未参与课堂训练，暂无课堂表现评价。下次回课后，我们会继续观察孩子的课堂投入、节奏和表达状态。";
        return {
            attendanceStatus,
            trainingContent: "本次请假，未参与课堂训练",
            completion: "本次请假，暂无课堂完成情况记录",
            observedChange: message,
            nextGoal: "下次回课后，老师会继续观察孩子的课堂状态和动作衔接。",
            parentSupport: "请假期间不用额外加压，正常回课后再跟上课堂节奏即可。",
            parentMessage: "",
            expressionBehavior: "",
            scoreSummary: "",
            smallChangeSummary: "",
        };
    }

    if (attendanceStatus === "absent") {
        const message = "本次未到课，暂无课堂训练记录。建议下次正常上课后再生成完整成长反馈。";
        return {
            attendanceStatus,
            trainingContent: "本次未到课，暂无课堂训练内容",
            completion: "本次缺课，暂无课堂完成情况记录",
            observedChange: message,
            nextGoal: "下次正常上课后，老师会继续记录课堂训练和成长变化。",
            parentSupport: "保持正常回课节奏即可，下次到课后再生成完整成长反馈。",
            parentMessage: "",
            expressionBehavior: "",
            scoreSummary: "",
            smallChangeSummary: "",
        };
    }

    return null;
};

const getProfessionalObservationTarget = (selectedCourseItems) => {
    const foundationPriority = selectedCourseItems.find((item) => (
        item.branch === "foundation" && ["表现力与舞台感", "双人配合", "组合与成品舞", "节奏感", "身体控制", "表达基础"].includes(item.category)
    ));
    if (foundationPriority) return foundationPriority;

    const physicalPriority = selectedCourseItems.find((item) => item.branch === "physical");
    if (physicalPriority) return physicalPriority;

    const latinPriority = selectedCourseItems.find((item) => (
        item.branch === "latin" && ["基本步", "竞赛技巧"].includes(item.category)
    ));
    if (latinPriority) return latinPriority;

    return selectedCourseItems[0];
};

const buildProfessionalObservation = (selectedCourseItems, growthFeedback = {}) => {
    const item = getProfessionalObservationTarget(selectedCourseItems);
    const seed = getTextSeed([
        ...selectedCourseItems.map(getCourseItemLabel),
        growthFeedback.observedChange || "",
        growthFeedback.nextGoal || "",
        growthFeedback.parentSupport || "",
    ]);

    if (!item) {
        return pickBySeed([
            "今天这节课，老师主要观察孩子在课堂投入和动作完成度上的状态。这个阶段不急着追求动作难度，更重要的是让孩子逐渐建立节奏、身体控制和表达的基础。",
            "这节课老师更关注孩子能不能清楚进入课堂状态。对现在这个阶段来说，先把节奏、身体控制和表达基础慢慢搭起来，比一下子追求难动作更重要。",
            "今天老师看的不是单个动作有多难，而是孩子能不能跟着课堂节奏完成练习。这个基础更清楚后，后面学习新动作会更顺。"
        ], seed);
    }

    const subject = item.branch === "latin" ? `${item.dance}里的${item.name}` : `${item.category}里的${item.name}`;
    const openings = [
        `今天练到的${subject}，老师主要看的是动作背后的基础能力。`,
        `这节课有个小点可以和家长说一下：${subject}不只是把动作做出来。`,
        `从老师观察看，${subject}对孩子现在的阶段是比较有帮助的。`,
        `今天的${subject}，重点不是追求难度，而是看孩子能不能慢慢做清楚。`,
    ];
    const bridges = [
        "换句话说，",
        "放到孩子现在的阶段来看，",
        "对孩子来说，",
        "后面继续练的时候，",
    ];

    const bridge = pickBySeed(bridges, seed + 1);
    const growthMeaning = withSentenceEnd(item.growthMeaning);
    const bridgeText = growthMeaning.startsWith(bridge) ? "" : bridge;
    return cleanParentWeChatText(`${pickBySeed(openings, seed)}${withSentenceEnd(item.parentExplanation)}${bridgeText}${growthMeaning}`);
};

const buildWeChatReportText = ({ studentName, growthFeedback, selectedCourseItems = [], reportMeta = {} }) => {
    const childName = studentName && studentName !== "该学员" ? studentName : "孩子";
    const metaLine = [
        reportMeta.studentName ? `学生：${reportMeta.studentName}` : "",
        reportMeta.className ? `班级：${reportMeta.className}` : "",
        reportMeta.scheduleText ? `上课时间：${reportMeta.scheduleText}` : "",
    ].filter(Boolean).join("｜");

    if (growthFeedback?.attendanceStatus === "leave" || growthFeedback?.attendanceStatus === "absent") {
        const isLeave = growthFeedback.attendanceStatus === "leave";
        return cleanParentWeChatText([
            "【课后成长反馈】",
            "",
            metaLine,
            metaLine ? "" : null,
            isLeave ? "本次因请假未参与课堂训练，暂无课堂表现评价。" : "本次未到课，暂无课堂训练记录。",
            isLeave
                ? "下次回课后，我们会继续观察孩子的课堂投入、节奏和表达状态。"
                : "建议下次正常上课后，再生成完整成长反馈。",
        ].filter((line) => line !== null).join("\n"));
    }

    const training = withSentenceEnd(safeReportText(growthFeedback.trainingContent, "本节课的基础练习内容"));
    const positive = withSentenceEnd(safeReportText(growthFeedback.observedChange || growthFeedback.completion, "课堂上能看到孩子愿意跟着老师尝试，也比一开始更放松了一些"));
    const nextGoal = inlineReportText(growthFeedback.nextGoal, "今天练过的内容");
    const parentSupport = withSentenceEnd(safeReportText(growthFeedback.parentSupport, "在家可以轻松地和孩子聊一聊今天学了什么，给孩子一点鼓励就很好"));
    const professionalObservation = buildProfessionalObservation(selectedCourseItems, growthFeedback);
    const expressionLine = safeReportText(growthFeedback.expressionBehavior, "");
    const smallChangeLine = safeReportText(growthFeedback.smallChangeSummary, "");
    const shouldShowSmallChange = smallChangeLine
        && !/^今天先以/.test(smallChangeLine)
        && !/^今天先看/.test(smallChangeLine)
        && !/^这次先按/.test(smallChangeLine)
        && !smallChangeLine.includes("本节课的表现为主")
        && !smallChangeLine.includes("整体配合是可以的");
    const shouldShowExpression = expressionLine
        && !positive.includes(expressionLine)
        && !training.includes(expressionLine)
        && !smallChangeLine.includes(expressionLine);
    const smallChangeContent = [
        shouldShowSmallChange ? smallChangeLine : "",
        shouldShowExpression ? `今天也能看到${expressionLine}，可以继续自然巩固。` : "",
    ].filter(Boolean).join("\n");
    const reportSections = [
        "【课后成长反馈】",
        "",
        metaLine,
        metaLine ? "" : null,
        "1️⃣ 老师专业观察",
        professionalObservation,
        "",
        "2️⃣ 今天练习内容",
        `今天这节课，${childName}主要练习了${training}${positive}`,
    ];

    if (smallChangeContent) {
        reportSections.push("", "3️⃣ 小变化", smallChangeContent);
    }

    reportSections.push(
        "",
        `${smallChangeContent ? "4️⃣" : "3️⃣"} 下节课目标`,
        `接下来可以继续把小目标放在${nextGoal}上，不用一下子追求很多，先把这个点练稳定，孩子会更有信心。`,
        "",
        `${smallChangeContent ? "5️⃣" : "4️⃣"} 家长配合建议`,
        `家里这几天可以简单配合一下：${parentSupport}不用练太久，重点是让孩子保持熟悉感和信心。`,
    );

    return cleanParentWeChatText(reportSections.filter((line) => line !== null).join("\n"));
};

const isInvalidCardText = (value) => /undefined|null|nan|\[object object\]|object object/i.test(value);

const cleanCardText = (value, fallback) => {
    if (typeof value !== "string") return fallback;
    const trimmed = value.trim();
    if (!trimmed || isInvalidCardText(trimmed)) return fallback;
    return trimmed;
};

const buildScreenshotCourseTags = (selectedCourseItems, growthFeedback) => {
    if (growthFeedback?.attendanceStatus === "leave") return ["请假记录", "未参与课堂训练"];
    if (growthFeedback?.attendanceStatus === "absent") return ["缺课记录", "暂无课堂训练"];

    const selectedTags = (selectedCourseItems || [])
        .map((item) => cleanCardText(item?.name, ""))
        .filter(Boolean);
    const feedbackTags = cleanCardText(growthFeedback?.trainingContent, "")
        .split(/[，,、。；;\s]+/)
        .map((item) => cleanCardText(item, ""))
        .filter((item) => item.length >= 2 && item.length <= 12);
    const fallbackTags = ["课堂专注", "节奏练习", "动作完成"];

    return Array.from(new Set([...selectedTags, ...feedbackTags, ...fallbackTags]))
        .map(clarifyVisualReportText)
        .slice(0, 6);
};

const buildScreenshotCourseType = (selectedCourseItems) => {
    const firstItem = selectedCourseItems?.[0];
    if (!firstItem) return "舞蹈成长课";
    if (firstItem.branch === "latin") return `${firstItem.dance} · ${firstItem.category}`;
    if (firstItem.branch === "physical") return `素质训练 · ${firstItem.category}`;
    return `舞蹈基础 · ${firstItem.category}`;
};

const clampScore = (value, fallback = 0) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.max(0, Math.min(100, Math.round(number)));
};

const getRatedScore = (value) => {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    if (!Number.isFinite(number)) return null;
    return Math.max(0, Math.min(100, Math.round(number)));
};

const textHasAny = (text, keywords) => keywords.some((keyword) => text.includes(keyword));

const buildVisualText = (growthFeedback, selectedCourseItems) => [
    growthFeedback?.trainingContent,
    growthFeedback?.completion,
    growthFeedback?.observedChange,
    growthFeedback?.nextGoal,
    growthFeedback?.parentSupport,
    growthFeedback?.expressionBehavior,
    growthFeedback?.smallChangeSummary,
    ...(selectedCourseItems || []).map(getCourseItemLabel),
].filter(Boolean).join(" ");

const buildSignalScore = (baseScore, text, keywords) => {
    const safeBase = getRatedScore(baseScore);
    if (safeBase === null) return null;
    if (!textHasAny(text, keywords)) return safeBase;
    return safeBase;
};

const getAbilityLevelLabel = (score) => {
    if (score === null || score === undefined) return "未评分";
    if (score >= 80) return "掌握较好";
    if (score >= 65) return "进步中";
    if (score >= 45) return "持续记录";
    if (score > 0) return "刚开始";
    return "待记录";
};

const buildVisualAbilityRows = ({ scores = {}, growthFeedback = {}, selectedCourseItems = [] }) => {
    if (growthFeedback?.attendanceStatus === "leave" || growthFeedback?.attendanceStatus === "absent") {
        return [
            { label: "软开度", value: null, note: "本次未参与课堂训练" },
            { label: "节奏感", value: null, note: "本次未参与课堂训练" },
            { label: "专注度", value: null, note: "本次未参与课堂训练" },
            { label: "表现力", value: null, note: "本次未参与课堂训练" },
            { label: "动作完成度", value: null, note: "本次未参与课堂训练" },
            { label: "配合度", value: null, note: "本次未参与课堂训练" },
        ];
    }

    const text = buildVisualText(growthFeedback, selectedCourseItems);
    const coordination = getRatedScore(scores.coordination);
    const technique = getRatedScore(scores.technique);
    const physical = getRatedScore(scores.physical);
    const focusBase = physical !== null && coordination !== null
        ? Math.round((physical + coordination) / 2)
        : null;

    return [
        { label: "软开度", value: getRatedScore(scores.flexibility), note: "软开总分" },
        { label: "节奏感", value: buildSignalScore(coordination, text, ["节奏", "数拍", "跟拍", "音乐", "拍子"]), note: "由协调评分和节奏记录推导" },
        { label: "专注度", value: buildSignalScore(focusBase, text, ["注意力", "专注", "听口令", "课堂状态"]), note: "由课堂观察推导" },
        { label: "表现力", value: getRatedScore(scores.performance), note: "表现力评分" },
        { label: "动作完成度", value: buildSignalScore(technique, text, ["稳定", "完整", "重心", "熟练", "减少提醒"]), note: "由动作评分和完成情况推导" },
        { label: "配合度", value: buildSignalScore(coordination, text, ["配合", "双人", "等待", "回应", "集体"]), note: "由协调评分和配合记录推导" },
    ];
};

const TRAINING_COMPOSITION_RULES = [
    { key: "latin", label: "拉丁舞动作", color: "#5b8def", keywords: ["恰恰", "伦巴", "桑巴", "牛仔", "斗牛", "拉丁", "基本步", "方步", "纽约步", "手接手", "定点转", "库克拉恰", "walk", "lock step"] },
    { key: "foundation", label: "舞蹈基础", color: "#43a680", keywords: ["舞蹈基础", "站姿体态", "收腹", "立背", "肩膀放松", "头位", "手位", "乐理常识", "节奏感", "协调性", "身体控制"] },
    { key: "physical", label: "素质训练", color: "#d18a35", keywords: ["素质训练", "体能训练", "静态体能", "动态体能", "舞蹈专项体能", "平板支撑", "靠墙蹲", "核心保持", "控腿", "跳跃", "高抬腿", "开合跳", "爆发力", "脚踝力量", "连续组合耐力", "快速移动", "拉丁专项体能"] },
    { key: "expression", label: "表现与配合", color: "#b66bd6", keywords: ["表达基础", "表现力与舞台感", "双人配合", "组合与成品舞", "舞台感", "表现力", "配合", "成品舞", "展示", "表演", "自信", "眼神", "亮相"] },
    { key: "other", label: "其他课堂训练", color: "#8c8f98", keywords: [] },
];

const getCompositionKeyForCourseItem = (item) => {
    if (item.branch === "physical") return "physical";
    if (item.branch === "latin") return "latin";
    if (["表达基础", "表现力与舞台感", "双人配合", "组合与成品舞"].includes(item.category)) return "expression";
    if (item.branch === "foundation") return "foundation";
    return "other";
};

const buildTrainingComposition = (selectedCourseItems, growthFeedback) => {
    if (growthFeedback?.attendanceStatus === "leave" || growthFeedback?.attendanceStatus === "absent") {
        return { total: 0, segments: [] };
    }

    const counts = TRAINING_COMPOSITION_RULES.reduce((result, item) => ({ ...result, [item.key]: 0 }), {});

    (selectedCourseItems || []).forEach((item) => {
        counts[getCompositionKeyForCourseItem(item)] += 1;
    });

    if ((selectedCourseItems || []).length === 0) {
        const rawText = cleanCardText(growthFeedback?.trainingContent, "");
        const hasManualText = rawText && !rawText.includes("本节课的基础练习内容");
        if (hasManualText) {
            let matched = false;
            TRAINING_COMPOSITION_RULES.forEach((rule) => {
                if (textHasAny(rawText, rule.keywords)) {
                    counts[rule.key] += 1;
                    matched = true;
                }
            });
            if (!matched) {
                counts.other += 1;
            }
        }
    }

    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    if (total === 0) return { total: 0, segments: [] };

    const activeSegments = TRAINING_COMPOSITION_RULES
        .map((rule) => ({
            ...rule,
            count: counts[rule.key],
        }))
        .filter((item) => item.count > 0);
    let usedPercent = 0;
    const segments = activeSegments.map((segment, index) => {
        const percent = index === activeSegments.length - 1
            ? Math.max(0, 100 - usedPercent)
            : Math.round((segment.count / total) * 100);
        usedPercent += percent;
        return { ...segment, percent };
    });

    return { total, segments };
};

const buildConicGradient = (segments) => {
    let cursor = 0;
    const parts = segments.map((segment) => {
        const start = cursor;
        const end = cursor + segment.percent;
        cursor = end;
        return `${segment.color} ${start}% ${end}%`;
    });
    return `conic-gradient(${parts.join(", ")})`;
};

const FIVE_DIMENSION_GROWTH_FIELDS = [
    { key: "flexibility", label: "软开度", color: "#e06f7e" },
    { key: "physical", label: "素质训练", color: "#4c7f9b" },
    { key: "coordination", label: "协调配合", color: "#43a680" },
    { key: "technique", label: "动作完成度", color: "#5b8def" },
    { key: "performance", label: "表现力", color: "#b66bd6" },
];

const buildFiveDimensionGrowthTrend = (records = []) => {
    const orderedRecords = records
        .filter((record) => record?.scores)
        .slice()
        .sort((a, b) => getRecordTimestamp(a) - getRecordTimestamp(b));
    const dates = orderedRecords.map((record) => formatRecordDate(record.date || record.courseTime).slice(5));
    const dateLabels = dates.length > 5 && dates.length > 0
        ? [dates[0], dates[dates.length - 1]]
        : dates;

    const series = FIVE_DIMENSION_GROWTH_FIELDS.map((field) => ({
        ...field,
        values: orderedRecords
            .map((record, recordIndex) => ({
                date: formatRecordDate(record.date || record.courseTime).slice(5),
                recordIndex,
                value: Number.isFinite(Number(record?.scores?.[field.key])) ? clampScore(record.scores[field.key]) : null,
            }))
            .filter((item) => item.value !== null),
    })).filter((field) => field.values.length >= 2);

    return {
        series,
        dates,
        dateLabels,
        showAllDates: dates.length <= 5,
        recordCount: orderedRecords.length,
    };
};

const buildTrackPoints = (trend, totalRecords) => {
    if (trend.length < 2) return "";
    const values = trend.map((item) => item.value);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const spread = Math.max(1, maxValue - minValue);
    return trend.map((item, index) => {
        const x = totalRecords <= 1 ? 160 : 18 + (item.recordIndex * (284 / (totalRecords - 1)));
        const y = 30 - (((item.value - minValue) / spread) * 18);
        return `${x},${Math.max(8, Math.min(32, y))}`;
    }).join(" ");
};

const clarifyVisualReportText = (text) => cleanCardText(text, "")
    .replace(/动作完成度/g, "动作完成度")
    .replace(/完成度/g, "完成度")
    .replace(/动作稳定/g, "动作完成")
    .replace(/稳定节奏/g, "节奏更清楚")
    .replace(/节奏更清楚/g, "节奏更清楚")
    .replace(/更清楚/g, "更清楚")
    .replace(/稳定/g, "清楚");

const ReportSection = ({ title, children }) => (
    <Box sx={{ p: 1.5, borderLeft: '4px solid #8bb6a3', bgcolor: '#fbfdfb', borderRadius: 1 }}>
        <Typography variant="subtitle2" sx={{ mb: 0.5, color: '#2f5f4d' }}>{title}</Typography>
        <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{children}</Typography>
    </Box>
);

const OutputRow = ({ label, children }) => (
    <Box>
        <Typography variant="caption" sx={{ color: '#6f5b34', fontWeight: 700 }}>
            {label}
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.25, whiteSpace: 'pre-line' }}>
            {children}
        </Typography>
    </Box>
);

const TRAINING_RECORD_WIZARD_STEPS = [
    "本节课内容",
    "学生表现",
    "老师补充",
    "结果总览",
];

// Temporary staging-only gate: keep the internal advice card hidden unless explicitly enabled.
const ENABLE_INTERNAL_ADVICE_CARD = process.env.REACT_APP_ENABLE_INTERNAL_ADVICE_CARD === "true";
const ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW = process.env.REACT_APP_ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW === "true";

const getTrainingRecordWizardSteps = (enableInternalAdviceCard) => (
    enableInternalAdviceCard
        ? TRAINING_RECORD_WIZARD_STEPS
        : TRAINING_RECORD_WIZARD_STEPS.filter((step) => step !== "老师补充")
);

const WizardProgress = ({ currentStep, steps = TRAINING_RECORD_WIZARD_STEPS, progressRef }) => (
    <Paper ref={progressRef} sx={{ p: 1.25, borderRadius: `${teacherMobileTokens.radius.card}px`, bgcolor: teacherMobileTokens.colors.surfaceSoft, border: 'none', boxShadow: 'none' }}>
        <Stack spacing={1}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: teacherMobileTokens.colors.ink }}>
                第 {currentStep + 1} 步 / 共 {steps.length} 步：{steps[currentStep]}
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.75} sx={wrapRowSx}>
                {steps.map((label, index) => (
                    <Chip
                        key={label}
                        size="small"
                        sx={index === currentStep ? { bgcolor: teacherMobileTokens.colors.primary, color: '#fff', fontWeight: 800 } : { bgcolor: teacherMobileTokens.colors.surface, color: teacherMobileTokens.colors.muted }}
                        variant="filled"
                        label={`${index + 1}. ${label}`}
                    />
                ))}
            </Stack>
        </Stack>
    </Paper>
);

const WizardSummaryCard = ({ title, tone = "default", children, collapsible = false, defaultExpanded = true }) => {
    const [expanded, setExpanded] = useState(defaultExpanded);
    const toneStyles = {
        lesson: { bgcolor: "#f8fbff", borderColor: "#cfe0fa", color: "#24518f" },
        performance: { bgcolor: "#fbfdfb", borderColor: "#d7e8dd", color: "#256346" },
        internal: { bgcolor: "#f4f7ff", borderColor: "#c8d9f2", color: "#2f4f91" },
        parent: { bgcolor: "#fffaf2", borderColor: "#efd1a5", color: "#8a520c" },
        default: { bgcolor: "#ffffff", borderColor: "#e1e7f0", color: "text.primary" },
    };
    const style = toneStyles[tone] || toneStyles.default;

    return (
        <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: style.bgcolor, borderColor: style.borderColor }}>
            <Stack spacing={1.1}>
                {collapsible ? (
                    <Button
                        type="button"
                        variant="text"
                        onClick={() => setExpanded((value) => !value)}
                        sx={{ minHeight: 36, p: 0, justifyContent: 'space-between', color: style.color, fontWeight: 800, borderRadius: `${teacherMobileTokens.radius.pill}px`, textTransform: 'none' }}
                    >
                        <span>{title}</span>
                        <span aria-hidden="true">{expanded ? '收起' : '展开'}</span>
                    </Button>
                ) : (
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: style.color }}>{title}</Typography>
                )}
                {(!collapsible || expanded) && children}
            </Stack>
        </Paper>
    );
};

const NOTICE_STYLES = {
    success: { background: teacherMobileTokens.colors.successSoft, border: "#b7ddc8", color: teacherMobileTokens.colors.successInk },
    error: { background: teacherMobileTokens.colors.errorSoft, border: "#e9b8ae", color: teacherMobileTokens.colors.errorInk },
    warning: { background: teacherMobileTokens.colors.warningSoft, border: "#ead39d", color: teacherMobileTokens.colors.warningInk },
    info: { background: teacherMobileTokens.colors.primarySoft, border: "#b8d9e8", color: teacherMobileTokens.colors.primary },
};

const GlobalMobileNotice = ({ notice, onClose }) => {
    if (!notice.open || typeof document === "undefined") return null;
    const style = NOTICE_STYLES[notice.severity] || NOTICE_STYLES.info;

    return ReactDOM.createPortal(
        <Box
            sx={{
                position: "fixed",
                top: 12,
                left: 12,
                right: 12,
                zIndex: 2147483647,
                pointerEvents: "none",
                display: "flex",
                justifyContent: "center",
            }}
        >
            <Box
                role="status"
                sx={{
                    width: "100%",
                    maxWidth: 520,
                    p: 1.25,
                    borderRadius: `${teacherMobileTokens.radius.card}px`,
                    color: style.color,
                    bgcolor: style.background,
                    border: `1px solid ${style.border}`,
                    boxShadow: teacherMobileTokens.shadow,
                    pointerEvents: "auto",
                    display: "flex",
                    gap: 1,
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                }}
            >
                <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.6 }}>
                    {notice.message}
                </Typography>
                <Button
                    type="button"
                    size="small"
                    onClick={onClose}
                    sx={{ minWidth: 0, color: style.color, borderColor: style.border, borderRadius: `${teacherMobileTokens.radius.pill}px`, p: 0.5, textTransform: "none", fontWeight: 800 }}
                >
                    关闭
                </Button>
            </Box>
        </Box>,
        document.body
    );
};

const GrowthImagePreview = ({ dataUrl, onClose }) => {
    if (!dataUrl || typeof document === "undefined") return null;

    return ReactDOM.createPortal(
        <Box
            sx={{
                position: "fixed",
                inset: 0,
                zIndex: 2147483646,
                bgcolor: "rgba(19, 16, 12, 0.86)",
                p: { xs: 1.5, sm: 3 },
                display: "flex",
                flexDirection: "column",
                gap: 1.25,
            }}
        >
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
                <Box>
                    <Typography variant="body2" sx={{ color: "white", fontWeight: 700, lineHeight: 1.55 }}>
                        保存方式：长按下方图片保存到相册
                    </Typography>
                    <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.82)", display: "block", lineHeight: 1.55 }}>
                        如果手机不支持长按保存，请直接使用系统截图后发送给家长。
                    </Typography>
                </Box>
                <Button type="button" variant="contained" size="small" onClick={onClose}>
                    关闭
                </Button>
            </Box>
            <Box sx={{ flex: 1, overflow: "auto", display: "flex", justifyContent: "center", alignItems: "flex-start" }}>
                <Box
                    component="img"
                    src={dataUrl}
                    alt="成长报告预览"
                    sx={{
                        width: "100%",
                        maxWidth: 430,
                        height: "auto",
                        bgcolor: "#fffaf0",
                        borderRadius: 1,
                        boxShadow: "0 14px 40px rgba(0,0,0,0.42)",
                    }}
                />
            </Box>
        </Box>,
        document.body
    );
};

const QuickButtonGroup = ({
    options,
    selectedValues,
    onToggle,
    customOptions = [],
    onRemoveCustom,
    disabled = false,
}) => {
    const selectedList = Array.isArray(selectedValues) ? selectedValues : [selectedValues].filter(Boolean);
    const customSet = new Set(customOptions || []);
    const hasRemove = typeof onRemoveCustom === "function";

    return (
        <Stack direction="row" flexWrap="wrap" gap={1} sx={wrapRowSx}>
            {options.map((option) => {
                const selected = selectedList.includes(option);
                const isCustom = customSet.has(option);
                const removeCustom = isCustom ? () => onRemoveCustom(option) : null;

                return (
                    <Box key={option} sx={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
                    <Button
                        type="button"
                        disabled={disabled}
                        variant={selected ? "contained" : "outlined"}
                        size="small"
                        onClick={() => {
                            if (disabled) return;
                            onToggle(option);
                        }}
                        sx={[
                            touchButtonSx,
                                isCustom ? {
                                    backgroundColor: "#eef2ff",
                                    borderColor: "#9ab4ff",
                                    color: "#2d4f9a",
                                    borderWidth: 2,
                                } : null,
                            ]}
                        >
                            <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}>
                                <Typography
                                    component="span"
                                    variant="caption"
                                    sx={{
                                        fontSize: "0.65rem",
                                        opacity: 0.9,
                                        display: isCustom ? "inline-flex" : "none",
                                        mr: 0.2,
                                    }}
                                >
                                    自定义
                                </Typography>
                                <span>{option}</span>
                            </Box>
                        </Button>
                        {isCustom && hasRemove && (
                            <Button
                                type="button"
                                variant="text"
                                disabled={disabled}
                                size="small"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    if (disabled) return;
                                    removeCustom();
                                }}
                                sx={{
                                    minWidth: 22,
                                    height: 22,
                                    px: 0,
                                    py: 0,
                                    ml: 0.3,
                                    fontSize: "1rem",
                                    lineHeight: 1,
                                    color: "#6f4a4a",
                                    backgroundColor: "#fff",
                                    border: "1px solid #f2c0c0",
                                }}
                                aria-label={`删除自定义选项：${option}`}
                            >
                                -
                            </Button>
                        )}
                    </Box>
                );
            })}
        </Stack>
    );
};

const CustomQaInput = ({
    sectionKey,
    isOpen,
    draftText,
    onDraftTextChange,
    onOpen,
    onCancel,
    onSubmit,
    disabled = false,
}) => {
    if (disabled) {
        return null;
    }

    if (!isOpen) {
        return (
            <Button
                type="button"
                variant="text"
                size="small"
                onClick={() => onOpen(sectionKey)}
                sx={touchButtonSx}
            >
                + 自定义
            </Button>
        );
    }

    return (
        <Box sx={{ mt: 1 }}>
            <TextField
                value={draftText}
                onChange={(event) => onDraftTextChange(sectionKey, event.target.value)}
                placeholder={CUSTOM_QA_OPTION_PLACEHOLDER}
                size="small"
                fullWidth
                multiline
                minRows={2}
            />
            <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: "wrap" }}>
                <Button
                    type="button"
                    variant="contained"
                    size="small"
                    onClick={() => onSubmit(sectionKey)}
                    sx={touchButtonSx}
                >
                    加入评价
                </Button>
                <Button
                    type="button"
                    variant="text"
                    size="small"
                    onClick={() => onCancel(sectionKey)}
                    sx={touchButtonSx}
                >
                    取消
                </Button>
            </Stack>
        </Box>
    );
};

const QuickFeedbackSection = ({ title, tone, children }) => {
    const style = QUICK_FEEDBACK_GROUP_STYLES[tone] || QUICK_FEEDBACK_GROUP_STYLES.completion;

    return (
        <Box sx={{ p: 1.5, borderRadius: 1, bgcolor: style.bgcolor, border: `1px solid ${style.borderColor}` }}>
            <Typography variant="subtitle2" sx={{ mb: 1, color: style.color }}>{title}</Typography>
            {children}
        </Box>
    );
};

const ScoreButtonControl = ({ label, value, onChange, disabled = false }) => {
    const ratedScore = getRatedScore(value);
    const displayScore = ratedScore === null ? "未评分" : ratedScore;
    const adjust = (delta) => onChange(clampScore((ratedScore ?? 60) + delta));

    return (
        <Box sx={{ p: 1.25, border: '1px solid #e3e7ef', borderRadius: 1, bgcolor: '#fbfcff' }}>
            <Stack spacing={1}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, alignItems: 'center' }}>
                    <Typography variant="subtitle2">{label}</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1 }}>
                        {displayScore}
                    </Typography>
                </Box>
                <Stack direction="row" flexWrap="wrap" gap={1} sx={wrapRowSx}>
                    <Button
                        type="button"
                        variant="outlined"
                        size="small"
                        disabled={disabled}
                        onClick={() => {
                            if (disabled) return;
                            adjust(-5);
                        }}
                        sx={touchButtonSx}
                    >
                        -5
                    </Button>
                    <Button
                        type="button"
                        variant="outlined"
                        size="small"
                        disabled={disabled}
                        onClick={() => {
                            if (disabled) return;
                            adjust(5);
                        }}
                        sx={touchButtonSx}
                    >
                        +5
                    </Button>
                    {[40, 60, 80, 100].map((preset) => (
                        <Button
                            type="button"
                            key={preset}
                            disabled={disabled}
                            variant={ratedScore === preset ? "contained" : "outlined"}
                            size="small"
                            onClick={() => {
                                if (disabled) return;
                                onChange(preset);
                            }}
                            sx={touchButtonSx}
                        >
                            {preset}
                        </Button>
                    ))}
                </Stack>
            </Stack>
        </Box>
    );
};

const AbilityBar = ({ item }) => (
    <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
            <Typography variant="caption" sx={{ color: '#3c3327', fontWeight: 700 }}>
                {item.label}
            </Typography>
            <Typography variant="caption" sx={{ color: '#6b5840' }}>
                {item.value !== null && item.value !== undefined ? `${item.value} · ${getAbilityLevelLabel(item.value)}` : "未评分"}
            </Typography>
        </Box>
        <Box sx={{ height: 8, bgcolor: '#efe6d8', borderRadius: 99, overflow: 'hidden' }}>
            <Box sx={{ width: `${item.value ?? 0}%`, height: '100%', bgcolor: '#5b8def', borderRadius: 99 }} />
        </Box>
    </Box>
);

const TrainingCompositionVisual = ({ composition }) => {
    if (composition.total === 0) {
        return (
            <Box sx={{ p: 1.5, bgcolor: '#fbf7ef', borderRadius: 1, border: '1px dashed #dbc9aa' }}>
                <Typography variant="body2" sx={{ color: '#6b5840' }}>
                    选择课堂内容后，这里会形成本节课训练内容构成。
                </Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '96px 1fr', sm: '116px 1fr' }, gap: 1.5, alignItems: 'center' }}>
            <Box
                sx={{
                    width: { xs: 88, sm: 104 },
                    height: { xs: 88, sm: 104 },
                    borderRadius: '50%',
                    background: buildConicGradient(composition.segments),
                    position: 'relative',
                    mx: 'auto',
                }}
            >
                <Box
                    sx={{
                        position: 'absolute',
                        inset: 18,
                        borderRadius: '50%',
                        bgcolor: '#fffaf0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                    }}
                >
                    <Typography variant="caption" sx={{ color: '#6b5840', fontWeight: 700 }}>
                        {composition.total} 项
                    </Typography>
                </Box>
            </Box>
            <Stack spacing={0.75}>
                {composition.segments.map((segment) => (
                    <Box key={segment.key}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                            <Typography variant="caption" sx={{ color: '#3c3327', fontWeight: 700 }}>
                                <Box component="span" sx={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', bgcolor: segment.color, mr: 0.75 }} />
                                {segment.label}
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#6b5840' }}>
                                {segment.percent}%
                            </Typography>
                        </Box>
                        <Box sx={{ height: 5, bgcolor: '#efe6d8', borderRadius: 99, overflow: 'hidden', mt: 0.35 }}>
                            <Box sx={{ width: `${segment.percent}%`, height: '100%', bgcolor: segment.color }} />
                        </Box>
                    </Box>
                ))}
            </Stack>
        </Box>
    );
};

const FiveDimensionGrowthVisual = ({ growthTrend }) => {
    if (growthTrend.series.length === 0) {
        return (
            <Box sx={{ p: 1.5, bgcolor: '#fbf7ef', borderRadius: 1, border: '1px dashed #dbc9aa' }}>
                <Typography variant="body2" sx={{ color: '#6b5840' }}>
                    继续记录几次课后，这里会形成五维成长状态图。
                </Typography>
            </Box>
        );
    }

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.75 }}>
                <Typography variant="caption" sx={{ color: '#6b5840' }}>
                    每个维度独占一条轨道
                </Typography>
                <Typography variant="caption" sx={{ color: '#8a6b35' }}>
                    仅展示已有历史字段
                </Typography>
            </Box>
            <Box sx={{ border: '1px solid #ecd9b8', borderRadius: 1, bgcolor: '#fffdf8', overflow: 'hidden', p: 1 }}>
                <Stack spacing={0.85}>
                    {growthTrend.series.map((line) => {
                        const points = buildTrackPoints(line.values, growthTrend.recordCount);
                        return (
                            <Box key={line.key} sx={{ display: 'grid', gridTemplateColumns: '70px 1fr', gap: 0.75, alignItems: 'center' }}>
                                <Typography variant="caption" sx={{ color: '#3c3327', fontWeight: 700 }}>
                                    {line.label}
                                </Typography>
                                <svg viewBox="0 0 320 40" width="100%" height="34" role="img" aria-label={`${line.label}成长轨道`}>
                                    <line x1="18" y1="30" x2="302" y2="30" stroke="#ead8b8" strokeWidth="1.5" strokeLinecap="round" />
                                    <polyline points={points} fill="none" stroke={line.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                                    {line.values.map((item, index) => {
                                        const [x, y] = points.split(" ")[index].split(",");
                                        return growthTrend.recordCount <= 12
                                            ? <circle key={`${line.key}-${item.date}-${index}`} cx={x} cy={y} r="4" fill={line.color} stroke="#fffdf8" strokeWidth="2" />
                                            : null;
                                    })}
                                </svg>
                            </Box>
                        );
                    })}
                </Stack>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '70px 1fr', gap: 0.75, mt: 0.6 }}>
                <Typography variant="caption" sx={{ color: '#8a6b35' }}>日期</Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 0.5 }}>
                    {growthTrend.dateLabels.map((date, index) => (
                        <Typography key={`${date}-${index}`} variant="caption" sx={{ color: '#8a6b35', fontSize: 10 }}>
                            {date}
                        </Typography>
                    ))}
                </Box>
            </Box>
            <Typography variant="caption" sx={{ display: 'block', mt: 0.6, color: '#7a684f' }}>
                每条轨道只表示该维度最近记录的起伏，不展示单点具体分值。
            </Typography>
        </Box>
    );
};

const ScreenshotGrowthReportCard = ({
    studentName,
    selectedStudent,
    growthFeedback,
    selectedCourseItems,
    scores,
    visualRecords,
    teacherName,
    organizationName,
    reportMeta,
    exportRef,
}) => {
    const displayName = selectedStudent ? cleanCardText(studentName, "孩子") : "请选择学员";
    const displayClassName = cleanCardText(reportMeta?.className, "少儿拉丁课堂");
    const displayCourseTime = cleanCardText(reportMeta?.scheduleText, "上课时间待设置");
    const courseType = buildScreenshotCourseType(selectedCourseItems);
    const courseTags = buildScreenshotCourseTags(selectedCourseItems, growthFeedback);
    const abilityRows = buildVisualAbilityRows({ scores, growthFeedback, selectedCourseItems });
    const composition = buildTrainingComposition(selectedCourseItems, growthFeedback);
    const fiveDimensionGrowthTrend = buildFiveDimensionGrowthTrend(visualRecords);
    const ratedAbilityRows = abilityRows.filter((item) => item.value !== null && item.value !== undefined);
    const strongestAbility = ratedAbilityRows.reduce((best, item) => (item.value > best.value ? item : best), ratedAbilityRows[0]);
    const displayOrganization = cleanCardText(organizationName, "舞蹈课堂");
    const displayTeacher = cleanCardText(teacherName, "老师");

    return (
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, mt: 1, bgcolor: '#f8fbff', borderColor: '#d9e6f2' }}>
            <Stack spacing={2}>
                <Box>
                    <Typography variant="overline" sx={{ color: '#5b7896', letterSpacing: 0 }}>
                        可截图成长报告卡片
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        手机截图友好版
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        以数据图表为主，可直接手动截图后发给家长。
                    </Typography>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                    <Box
                        ref={exportRef}
                        sx={{
                            width: '100%',
                            maxWidth: 390,
                            bgcolor: '#fffaf0',
                            border: '1px solid #ead8b8',
                            borderRadius: 2,
                            boxShadow: '0 10px 28px rgba(91, 68, 34, 0.14)',
                            overflow: 'hidden',
                        }}
                    >
                        <Box sx={{ p: 2.25, bgcolor: '#fff3db', borderBottom: '1px solid #ecd9b8' }}>
                            <Typography variant="caption" sx={{ color: '#8a6b35', fontWeight: 700 }}>
                                {displayCourseTime} · {courseType}
                            </Typography>
                            <Typography variant="h5" sx={{ mt: 0.75, fontWeight: 800, color: '#2f2a22' }}>
                                可视化成长报告
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 0.75, color: '#6b5840' }}>
                                {displayName}同学 · {displayClassName}
                            </Typography>
                        </Box>

                        <Stack spacing={1.65} sx={{ p: 2.25 }}>
                            <Box>
                                <Typography variant="caption" sx={{ color: '#8a6b35', fontWeight: 700 }}>
                                    本阶段成长关键词
                                </Typography>
                                <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mt: 0.75, ...wrapRowSx }}>
                                    {[strongestAbility?.label, ...courseTags].filter(Boolean).slice(0, 6).map((tag) => (
                                        <Chip
                                            key={tag}
                                            label={tag}
                                            size="small"
                                            sx={{
                                                ...chipWrapSx,
                                                bgcolor: '#edf7f1',
                                                color: '#2f5f4d',
                                                borderRadius: '6px',
                                                maxWidth: '100%',
                                            }}
                                        />
                                    ))}
                                </Stack>
                            </Box>

                            <Divider />

                            <Box>
                                <Typography variant="caption" sx={{ color: '#8a6b35', fontWeight: 700 }}>
                                    图 1 · 当前能力结构
                                </Typography>
                                <Stack spacing={0.9} sx={{ mt: 0.9 }}>
                                    {abilityRows.map((item) => <AbilityBar key={item.label} item={item} />)}
                                </Stack>
                            </Box>

                            <Divider />

                            <Box>
                                <Typography variant="caption" sx={{ color: '#8a6b35', fontWeight: 700 }}>
                                    图 2 · 训练内容构成
                                </Typography>
                                <Box sx={{ mt: 0.9 }}>
                                    <TrainingCompositionVisual composition={composition} />
                                </Box>
                                <Typography variant="caption" sx={{ display: 'block', mt: 0.75, color: '#8a6b35' }}>
                                    占比表示本节课记录中的训练内容构成，不代表能力高低。
                                </Typography>
                            </Box>

                            <Divider />

                            <Box>
                                <Typography variant="caption" sx={{ color: '#8a6b35', fontWeight: 700 }}>
                                    图 3 · 近几节课五维成长全面图
                                </Typography>
                                <Box sx={{ mt: 0.9 }}>
                                    <FiveDimensionGrowthVisual growthTrend={fiveDimensionGrowthTrend} />
                                </Box>
                            </Box>
                        </Stack>

                        <Box sx={{ px: 2.25, py: 1.5, bgcolor: '#fbf7ef', borderTop: '1px solid #ecd9b8' }}>
                            <Typography variant="caption" sx={{ color: '#7a684f' }}>
                                {displayOrganization} · {displayTeacher} | 持续记录孩子的成长
                            </Typography>
                        </Box>
                    </Box>
                </Box>
            </Stack>
        </Paper>
    );
};

const GrowthReportPreview = ({
    studentName,
    selectedStudent,
    growthFeedback,
    behaviorRows,
    selectedCourseItems,
    onCopyReport,
    reportMeta,
    parentMessage,
    parentDraftSource,
    parentDraftWarnings,
    aiDraftLoading,
    onGenerateAiDraft,
    onParentMessageChange,
    isOneMinuteSparseMode = false,
    hideDetailCard = false,
}) => {
    const reportDate = new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" });
    const reportTitle = selectedStudent ? `${studentName}同学本节课成长报告` : "请选择学员后生成成长报告";
    const isAttendanceRecord = growthFeedback?.attendanceStatus === "leave" || growthFeedback?.attendanceStatus === "absent";

    return (
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, mt: 1, bgcolor: '#fffdf8', borderColor: '#d8bf8a' }}>
            <Stack spacing={2.25}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    <Box>
                        <Typography variant="overline" sx={{ color: '#8a6b35', letterSpacing: 0 }}>
                            课后成长报告已生成
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 700 }}>
                            家长可读版报告
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            {selectedStudent ? `${reportTitle} · ${reportDate}` : '选择学生后会自动带入姓名和最近成长记录'}
                        </Typography>
                    </Box>
                    <Stack direction="row" gap={1} flexWrap="wrap" sx={wrapRowSx}>
                        <Chip label="家长文案" size="small" sx={{ ...chipWrapSx, bgcolor: teacherMobileTokens.colors.warningSoft, color: teacherMobileTokens.colors.warningInk, fontWeight: 800 }} />
                        <Button type="button" variant="contained" size="small" onClick={onGenerateAiDraft} disabled={!selectedStudent || aiDraftLoading} sx={{ ...touchButtonSx, ...teacherMobilePrimaryButtonSx }}>
                            {aiDraftLoading ? <CircularProgress size={18} color="inherit" /> : (parentDraftSource === "ai" ? "重新生成" : "AI生成家长文案")}
                        </Button>
                        <Button type="button" variant="outlined" size="small" onClick={onCopyReport} disabled={!selectedStudent || (isOneMinuteSparseMode && !parentMessage)} sx={{ ...touchButtonSx, ...teacherMobileSecondaryButtonSx }}>
                            复制微信文字
                        </Button>
                    </Stack>
                </Box>

                <Divider />

                {!hideDetailCard && (
                    <Box sx={{ p: 2, bgcolor: 'white', border: '1px solid #eadbbd', borderRadius: 1 }}>
                        <Stack spacing={1.5}>
                            <OutputRow label="学生">
                                {selectedStudent ? studentName : "请选择学员"}
                            </OutputRow>
                            <OutputRow label="班级">
                                {cleanCardText(reportMeta?.className, "请填写班级")}
                            </OutputRow>
                            <OutputRow label="上课时间">
                                {cleanCardText(reportMeta?.scheduleText, "上课时间待设置")}
                            </OutputRow>
                            <OutputRow label="本节课练习内容">
                                {safeReportText(growthFeedback.trainingContent, isOneMinuteSparseMode ? "暂无内容，请先填写或生成。" : "老师填写后，这里会展示本节课练习内容。")}
                            </OutputRow>
                            <OutputRow label="今天表现好的地方">
                                {isAttendanceRecord
                                    ? safeReportText(growthFeedback.observedChange, "本次未参与课堂训练，暂无课堂表现评价。")
                                    : safeReportText(growthFeedback.observedChange || growthFeedback.completion, isOneMinuteSparseMode ? "暂无内容，请先填写或生成。" : "老师填写后，这里会展示孩子今天值得肯定的表现。")}
                            </OutputRow>
                            {!isAttendanceRecord && (
                                <>
                                    <OutputRow label="表达行为观察">
                                        {safeReportText(growthFeedback.expressionBehavior, isOneMinuteSparseMode ? "暂无内容，请先填写或生成。" : behaviorRows.filter((row) => row.level !== "未观察到").map((row) => `${row.metric} ${row.level}`).join("；") || "继续观察孩子在表达、节奏和展示上的小变化。")}
                                    </OutputRow>
                                    <OutputRow label="还需要加强的地方">
                                        {safeReportText(growthFeedback.completion, isOneMinuteSparseMode ? "暂无内容，请先填写或生成。" : "接下来继续把今天练习的内容做得更清楚。")}
                                    </OutputRow>
                                </>
                            )}
                            <OutputRow label="下周小目标">
                                {safeReportText(growthFeedback.nextGoal, isOneMinuteSparseMode ? "暂无内容，请先填写或生成。" : "老师填写后，这里会展示下一节课目标。")}
                            </OutputRow>
                            <OutputRow label="家长配合建议">
                                {safeReportText(growthFeedback.parentSupport, isOneMinuteSparseMode ? "暂无内容，请先填写或生成。" : "老师填写后，这里会展示家长在家可以怎样配合。")}
                            </OutputRow>
                        </Stack>
                    </Box>
                )}

                <ReportSection title="微信直发文案预览">
                    <Stack spacing={1}>
                        <TextField
                            value={parentMessage}
                            onChange={(event) => onParentMessageChange(event.target.value)}
                            multiline
                            minRows={7}
                            fullWidth
                            disabled={!selectedStudent}
                            placeholder="选择学员后，可使用AI生成家长文案，也可以直接手动编辑。"
                            inputProps={{ style: { lineHeight: 1.6 } }}
                        />
                        <Typography variant="caption" color="text.secondary">
                            {parentDraftSource === "ai" ? "AI已生成草稿，请老师确认和修改后再复制给家长。" : "当前为基础文案，可手动修改；AI不可用时也不影响提交。"}
                        </Typography>
                        {parentDraftWarnings.length > 0 ? (
                            <TeacherStateNotice severity="info" title="文案生成提示">
                                {parentDraftWarnings.join("；")}
                            </TeacherStateNotice>
                        ) : null}
                    </Stack>
                </ReportSection>

            </Stack>
        </Paper>
    );
};

const TrainingRecord = () => {
    const dispatch = useDispatch(); const navigate = useNavigate();
    const location = useLocation();
    const reportCardRef = useRef(null);
    const initialCourseTimeRef = useRef(toDateTimeLocalValue());
    const lessonPrefillAppliedRef = useRef(false);
    const { currentUser } = useSelector(s => s.user);
    const { danceClassStudents } = useSelector(s => s.danceClass);
    const { progressList, response, error, loading } = useSelector(s => s.studentProgress);
    const entryContext = useMemo(() => {
        const params = new URLSearchParams(location.search);
        return {
            studentId: params.get("studentId") || "",
            classId: params.get("classId") || "",
            studentName: params.get("studentName") || "",
            className: params.get("className") || "",
            lessonDate: params.get("lessonDate") || "",
            startTime: params.get("startTime") || "",
            endTime: params.get("endTime") || "",
            scheduleText: params.get("scheduleText") || "",
            schoolName: params.get("schoolName") || "",
            lessonSnapshotId: params.get("lessonSnapshotId") || "",
            scheduleId: params.get("scheduleId") || "",
            source: params.get("source") || "",
            mode: params.get("mode") || "edit",
            reviewRecordId: params.get("reviewRecordId") || params.get("recordId") || "",
        };
    }, [location.search]);
    const sharedClassContentStorageKey = useMemo(
        () => getSharedClassContentStorageKey(entryContext.classId, entryContext.lessonDate),
        [entryContext.classId, entryContext.lessonDate]
    );
    const sharedClassContentFromState = useMemo(() => (
        getSharedCourseItemsFromRawInput(location.state?.inheritedClassContent)
    ), [location.state]);
    const sharedClassContentFromStorage = useMemo(() => {
        if (typeof window === "undefined") return [];
        try {
            const raw = sessionStorage.getItem(sharedClassContentStorageKey);
            const parsed = raw ? JSON.parse(raw) : [];
            return getSharedCourseItemsFromRawInput(parsed);
        } catch (error) {
            return [];
        }
    }, [sharedClassContentStorageKey]);
    const sharedClassContentItems = sharedClassContentFromState.length > 0 ? sharedClassContentFromState : sharedClassContentFromStorage;
    const sharedClassContentFingerprint = useMemo(
        () => sharedClassContentItems.map((item) => item?.id).filter(Boolean).sort().join("|"),
        [sharedClassContentItems]
    );
    const isOneMinuteTrainingRecordFlow = ENABLE_ONE_MINUTE_TRAINING_RECORD_FLOW && (
        location.state?.inheritedClassContentSource === "classGroupCopy"
        || sharedClassContentItems.length > 0
    );
    const inheritedCourseItemIds = useMemo(
        () => new Set(sharedClassContentItems.map((item) => item?.id).filter(Boolean)),
        [sharedClassContentItems]
    );

    const [studentId, setStudentId] = useState("");
    const [progressRequestedStudentId, setProgressRequestedStudentId] = useState("");
    const [classroomInfo, setClassroomInfo] = useState({
        studentName: "",
        className: "",
        courseTime: initialCourseTimeRef.current,
    });
    const [teacherObservationText, setTeacherObservationText] = useState("");
    const [attendance, setAttendance] = useState("present");
    const [scores, setScores] = useState(EMPTY_SCORES);
    const [courseBranch, setCourseBranch] = useState("latin");
    const [courseDance, setCourseDance] = useState(LATIN_DANCES[0]);
    const [courseCategory, setCourseCategory] = useState(LATIN_CATEGORIES[0]);
    const [selectedCourseItems, setSelectedCourseItems] = useState([]);
    const [removedInheritedCourseIds, setRemovedInheritedCourseIds] = useState([]);
    const [qaSelections, setQaSelections] = useState(EMPTY_QA_SELECTIONS);
    const [courseContinuationMessage, setCourseContinuationMessage] = useState("");
    const [continuationAttemptKey, setContinuationAttemptKey] = useState("");
    const [savingImage, setSavingImage] = useState(false);
    const [previewImageUrl, setPreviewImageUrl] = useState("");
    const [parentMessageDraft, setParentMessageDraft] = useState("");
    const [parentDraftSource, setParentDraftSource] = useState("fallback");
    const [parentDraftWarnings, setParentDraftWarnings] = useState([]);
    const [parentDraftLoading, setParentDraftLoading] = useState(false);
    const parentDraftAngleCursorRef = useRef(Date.now());
    const [customQaOptions, setCustomQaOptions] = useState(loadCustomQaOptions);
    const [customQaDrafts, setCustomQaDrafts] = useState(DEFAULT_CUSTOM_QA_DRAFTS);
    const [customQaInputOpen, setCustomQaInputOpen] = useState(DEFAULT_CUSTOM_QA_INPUT_STATE);
    const [internalAdviceCard, setInternalAdviceCard] = useState(() => normalizeInternalAdviceCardForForm());
    const [hasManualInternalAdviceEdit, setHasManualInternalAdviceEdit] = useState(false);
    const [internalAdviceNeedsReconfirmation, setInternalAdviceNeedsReconfirmation] = useState(false);
    const [internalAdviceSaving, setInternalAdviceSaving] = useState(false);
    const [isParentDraftAutoSync, setIsParentDraftAutoSync] = useState(true);
    const [prefillApplied, setPrefillApplied] = useState(false);
    const [hasCurrentLessonRecord, setHasCurrentLessonRecord] = useState(false);
    const [hydratedRecord, setHydratedRecord] = useState(null);
    const [notice, setNotice] = useState({ open: false, message: "", severity: "info" });
    const [deletingProgressId, setDeletingProgressId] = useState("");
    const [isReviewRecordReady, setIsReviewRecordReady] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [summaryDetailsExpanded, setSummaryDetailsExpanded] = useState(false);
    const wizardProgressRef = useRef(null);
    const [isSavingRecord, setIsSavingRecord] = useState(false);
    const [savedProgressRecordId, setSavedProgressRecordId] = useState("");
    const savingRecordRef = useRef(false);
    const isReadOnlyMode = entryContext.mode === "view";
    const isInternalAdviceCardEnabled = ENABLE_INTERNAL_ADVICE_CARD;
    const trainingRecordWizardSteps = useMemo(
        () => getTrainingRecordWizardSteps(isInternalAdviceCardEnabled),
        [isInternalAdviceCardEnabled]
    );
    const internalAdviceStepIndex = isInternalAdviceCardEnabled ? 2 : -1;
    const summaryStepIndex = trainingRecordWizardSteps.length - 1;

    useEffect(() => {
        const progressNode = wizardProgressRef.current;
        if (!progressNode || typeof window === 'undefined') return;
        const frame = window.requestAnimationFrame(() => {
            const top = progressNode.getBoundingClientRect().top + window.scrollY - 12;
            window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
            progressNode.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'smooth' });
        });
        return () => window.cancelAnimationFrame(frame);
    }, [currentStep]);

    const getNextParentDraftAngle = useCallback(() => {
        const index = Math.abs(parentDraftAngleCursorRef.current) % PARENT_DRAFT_ANGLES.length;
        parentDraftAngleCursorRef.current += 1;
        return PARENT_DRAFT_ANGLES[index];
    }, [parentDraftAngleCursorRef]);

    const classID = entryContext.classId || (typeof currentUser?.teachSclass === "object" ? currentUser.teachSclass?._id : currentUser?.teachSclass);
    const schoolId = typeof currentUser?.school === "object" ? currentUser.school?._id : currentUser?.school;
    const isAttendanceExcused = attendance === "absent" || attendance === "leave";
    const selectedStudent = (danceClassStudents || []).find((student) => String(student._id) === String(studentId));
    const studentRecords = useMemo(() => (
        (progressList || [])
            .filter((record) => String(getRecordStudentId(record)) === String(studentId))
            .sort((a, b) => getRecordTimestamp(b) - getRecordTimestamp(a))
    ), [progressList, studentId]);
    const recentRecords = studentRecords
        .slice(0, 3);
    const visualRecords = studentRecords;
    const behaviorRows = buildBehaviorRows(recentRecords);
    const studentName = cleanCardText(classroomInfo.studentName, selectedStudent?.name || "该学员");
    const lessonTimeRange = formatLessonTimeRange(entryContext.startTime, entryContext.endTime);
    const lessonContextScheduleText = entryContext.scheduleText || [entryContext.lessonDate, lessonTimeRange].filter(Boolean).join(" ");
    const lessonCourseTime = useMemo(
        () => buildLessonDateTimeValue(entryContext.lessonDate, entryContext.startTime),
        [entryContext.lessonDate, entryContext.startTime]
    );
    const lessonContextMetaRows = useMemo(() => ([
        { label: "来源", value: getLessonSourceLabel(entryContext.source) },
        { label: "课表", value: entryContext.scheduleText },
        { label: "校区", value: entryContext.schoolName },
        { label: "快照", value: entryContext.lessonSnapshotId },
        { label: "课表ID", value: entryContext.scheduleId },
    ].filter((row) => row.value)), [
        entryContext.scheduleId,
        entryContext.scheduleText,
        entryContext.lessonSnapshotId,
        entryContext.schoolName,
        entryContext.source,
    ]);
    const hasLessonContext = Boolean(entryContext.lessonDate || lessonTimeRange || lessonContextMetaRows.length > 0);
    const displayClassName = cleanCardText(classroomInfo.className, getDefaultClassName(currentUser, selectedStudent));
    const displayStudentName = studentName && studentName !== "该学员" ? studentName : "请选择学员";
    const lessonCoreRows = [
        { label: "学生", value: displayStudentName },
        { label: "班级", value: displayClassName || "班级待确认" },
        { label: "课程日期", value: entryContext.lessonDate || "本次课程日期未带入" },
        { label: "课程时间", value: lessonTimeRange || formatCourseTimeDisplay(classroomInfo.courseTime) || "未带入" },
    ];
    const reportMeta = {
        studentName,
        className: displayClassName,
        courseTime: lessonCourseTime,
        scheduleText: lessonContextScheduleText || formatDanceClassSchedule(getDanceClassContext(currentUser, selectedStudent)),
    };
    const currentLessonRecord = useMemo(() => (
        getRecordForLessonContext(studentRecords, entryContext.lessonDate, entryContext.startTime)
    ), [entryContext.lessonDate, entryContext.startTime, studentRecords]);
    const reviewRecord = useMemo(() => {
        const targetRecordId = entryContext.reviewRecordId;
        if (!targetRecordId) return null;
        return studentRecords.find((record) => getRecordId(record) === String(targetRecordId));
    }, [entryContext.reviewRecordId, studentRecords]);
    const isCurrentLessonFromContext = useMemo(() => {
        const meta = getRecordDateTimeMeta(currentLessonRecord);
        if (!entryContext.lessonDate || !meta) return false;
        if (meta.date !== entryContext.lessonDate) return false;
        if (!entryContext.startTime) return true;
        return meta.time === toPaddedTimeValue(entryContext.startTime);
    }, [currentLessonRecord, entryContext.lessonDate, entryContext.startTime]);
    const hasSubmittedCurrentLessonRecord = Boolean(
        (isCurrentLessonFromContext && hasCurrentLessonRecord)
            || (isCurrentLessonFromContext && hydratedRecord)
    );
    const handleSafeBack = useCallback(() => {
        if (parentDraftSource === "edited" && parentMessageDraft && !hasSubmittedCurrentLessonRecord) {
            if (!window.confirm("当前家长文案尚未提交，确定离开吗？草稿会保留。")) return;
        }
        if (typeof window !== 'undefined' && window.history.length > 1) {
            navigate(-1);
            return;
        }
        navigate('/Teacher/class');
    }, [navigate, parentDraftSource, parentMessageDraft, hasSubmittedCurrentLessonRecord]);
    const isReviewMode = isReadOnlyMode && Boolean(entryContext.reviewRecordId);
    const smallChangeSummary = buildSmallChangeSummary(studentName, recentRecords, behaviorRows);
    const teacherName = currentUser?.name || currentUser?.teacherName || "";
    const organizationName = typeof currentUser?.school === "object"
        ? (currentUser.school?.name || currentUser.school?.schoolName || currentUser.school?.title || "")
        : "";
    const visibleCourseItems = COURSE_CONTENT_PRESETS.filter((item) => {
        if (isAttendanceExcused) return false;
        if (courseBranch === "latin") {
            return item.branch === "latin" && item.dance === courseDance && item.category === courseCategory;
        }
        if (courseBranch === "physical") {
            return item.branch === "physical" && item.category === courseCategory;
        }
        return item.branch === "foundation" && item.category === courseCategory;
    });
    const reportCourseItems = isAttendanceExcused ? [] : selectedCourseItems;
    const reportGrowthFeedback = isAttendanceExcused
        ? buildAttendanceGrowthFeedback(attendance)
        : isOneMinuteTrainingRecordFlow
            ? buildSparseGrowthFeedback({
                selectedCourseItems: reportCourseItems,
                scores,
                qaSelections,
                behaviorRows,
            })
            : buildAutoGrowthFeedback({
                selectedCourseItems: reportCourseItems,
                scores,
                qaSelections,
                smallChangeSummary,
                behaviorRows,
            });
    const weChatReportText = isOneMinuteTrainingRecordFlow
        ? ""
        : buildWeChatReportText({ studentName, growthFeedback: reportGrowthFeedback, selectedCourseItems: reportCourseItems, reportMeta });
    const completionOptions = useMemo(() => Array.from(new Set([...QA_PRESETS.completion, ...customQaOptions.completion])), [customQaOptions.completion]);
    const observedChangeOptions = useMemo(() => Array.from(new Set([...QA_PRESETS.observedChange, ...customQaOptions.observedChange])), [customQaOptions.observedChange]);
    const improvementOptions = useMemo(() => Array.from(new Set([...QA_PRESETS.improvement, ...customQaOptions.improvement])), [customQaOptions.improvement]);
    const nextGoalOptions = useMemo(() => {
        const improvedNextGoal = [...QA_PRESETS.nextGoal, ...customQaOptions.nextGoal];
        const linkedGoal = IMPROVEMENT_TO_NEXT_GOAL_LINK["动作细节"];
        const shouldRecommend = qaSelections.improvement.includes("动作细节");
        const merged = new Set(improvedNextGoal);

        if ((shouldRecommend && linkedGoal) || qaSelections.nextGoal.includes(linkedGoal)) {
            merged.add(linkedGoal);
        }

        return Array.from(merged);
    }, [customQaOptions.nextGoal, qaSelections.improvement, qaSelections.nextGoal]);
    const parentSupportOptions = useMemo(() => Array.from(new Set([...QA_PRESETS.parentSupport, ...customQaOptions.parentSupport])), [customQaOptions.parentSupport]);
    const expressionBehaviorOptions = useMemo(
        () => Array.from(new Set([...QA_PRESETS.expressionBehavior, ...customQaOptions.expressionBehavior])),
        [customQaOptions.expressionBehavior],
    );
    const parentDraftInputKey = JSON.stringify({
        studentName: reportMeta.studentName,
        className: reportMeta.className,
        courseTime: reportMeta.courseTime,
        scheduleText: reportMeta.scheduleText,
        attendance,
        trainingContent: reportGrowthFeedback.trainingContent,
        completion: reportGrowthFeedback.completion,
        observedChange: reportGrowthFeedback.observedChange,
        expressionBehavior: reportGrowthFeedback.expressionBehavior,
        nextGoal: reportGrowthFeedback.nextGoal,
        parentSupport: reportGrowthFeedback.parentSupport,
        selectedCourseItems: reportCourseItems.map((item) => item.name),
    });
    const finalParentMessage = isOneMinuteTrainingRecordFlow ? parentMessageDraft : (parentMessageDraft || weChatReportText);
    const internalAdviceDraftInputKey = JSON.stringify({
        teacherObservationText,
        completion: reportGrowthFeedback.completion,
        observedChange: reportGrowthFeedback.observedChange,
        nextGoal: reportGrowthFeedback.nextGoal,
        parentSupport: reportGrowthFeedback.parentSupport,
        improvement: qaSelections.improvement,
    });
    const ruleBasedInternalAdviceDraft = useMemo(
        () => buildInternalAdviceDraft({
            teacherObservationText,
            growthFeedback: reportGrowthFeedback,
            qaSelections,
        }),
        // The JSON key above is the stable dependency for the rule-based draft inputs.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [internalAdviceDraftInputKey]
    );
    const activeEditableProgressRecord = (isReadOnlyMode || hasCurrentLessonRecord)
        ? (hydratedRecord || currentLessonRecord)
        : currentLessonRecord;
    const activeProgressRecordId = getRecordId(activeEditableProgressRecord);
    const isInternalAdviceConfirmed = internalAdviceCard.status === "confirmed";
    const isFirstWizardStep = currentStep === 0;
    const isLastWizardStep = currentStep === summaryStepIndex;
    const hasSavedRecordInCurrentFlow = Boolean(savedProgressRecordId);
    const hasPersistedCurrentLessonRecord = Boolean(
        hasSubmittedCurrentLessonRecord
            || hasSavedRecordInCurrentFlow
            || (isCurrentLessonFromContext && activeProgressRecordId)
    );
    const selectedCourseSummary = reportCourseItems.length > 0
        ? reportCourseItems.map(getCourseItemLabel).join("、")
        : (isAttendanceExcused ? "本次未参与课堂训练" : "暂未选择课堂内容");
    const scoreSummary = Object.entries(SKILL_LABELS)
        .map(([key, label]) => `${label}：${getRatedScore(scores[key]) ?? "未评分"}`)
        .join(" / ");
    const improvementSummary = qaSelections.improvement.length > 0
        ? qaSelections.improvement.join("、")
        : (isAttendanceExcused ? "本次未参与课堂训练" : "暂未选择加强点");
    const internalAdviceSummary = VISIBLE_INTERNAL_ADVICE_CARD_FIELDS
        .map((field) => {
            const value = safeReportText(internalAdviceCard[field.key], "");
            return value ? `${field.label}：${value}` : "";
        })
        .filter(Boolean)
        .join("\n");

    const scrollRecordTop = () => {
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const goToPreviousStep = () => {
        setCurrentStep((prev) => Math.max(0, prev - 1));
        scrollRecordTop();
    };

    const goToNextStep = () => {
        setCurrentStep((prev) => Math.min(summaryStepIndex, prev + 1));
        scrollRecordTop();
    };

    const showNotice = useCallback((message, severity = "info") => {
        setNotice({ open: true, message, severity });
    }, []);

    const enterEditMode = useCallback(() => {
        const params = new URLSearchParams(location.search);
        params.set("mode", "edit");
        params.delete("reviewRecordId");
        params.delete("recordId");
        setPrefillApplied(false);
        setIsReviewRecordReady(false);
        navigate(`/Teacher/training-record?${params.toString()}`);
    }, [location.search, navigate]);

    const applyProgressRecordToForm = useCallback((record, message) => {
        if (!record) return;
        const sourceFeedback = record?.growthFeedback || {};
        const matchedCourseItems = matchCourseItemsFromRecord(record);
        const completionValue = parseQaSelectionFromText(
            sourceFeedback.completion,
            QA_PRESETS.completion.concat(customQaOptions.completion)
        );
        const observedValue = parseQaSelectionFromText(
            sourceFeedback.observedChange,
            QA_PRESETS.observedChange.concat(customQaOptions.observedChange)
        );
        const improvementValue = parseQaSelectionFromText(
            sourceFeedback.improvement,
            QA_PRESETS.improvement.concat(customQaOptions.improvement)
        );
        const nextGoalValue = parseQaSelectionFromText(
            sourceFeedback.nextGoal,
            QA_PRESETS.nextGoal.concat(customQaOptions.nextGoal)
        );
        const parentSupportValue = parseQaSelectionFromText(
            sourceFeedback.parentSupport,
            QA_PRESETS.parentSupport.concat(customQaOptions.parentSupport)
        );
        const behaviorValue = parseQaSelectionFromText(
            sourceFeedback.expressionBehavior,
            QA_PRESETS.expressionBehavior.concat(customQaOptions.expressionBehavior)
        );

        setAttendance(record?.attendance?.status || "present");
        setScores({
            physical: record?.scores?.physical ?? 0,
            flexibility: record?.scores?.flexibility ?? 0,
            coordination: record?.scores?.coordination ?? 0,
            technique: record?.scores?.technique ?? 0,
            performance: record?.scores?.performance ?? 0,
        });
        setSelectedCourseItems(matchedCourseItems);
        setQaSelections({
            completion: completionValue.length > 0 ? completionValue[0] : "",
            observedChange: observedValue,
            improvement: improvementValue,
            nextGoal: nextGoalValue,
            parentSupport: parentSupportValue,
            expressionBehavior: behaviorValue,
        });
        setCourseContinuationMessage(message || "已恢复课后反馈内容。");
        setTeacherObservationText(cleanPostClassTextField(
            "teacherObservationText",
            record?.teacherObservationText || sourceFeedback.teacherObservationText
        ));
        setParentMessageDraft(
            safeReportText(sourceFeedback.parentMessage, isOneMinuteTrainingRecordFlow ? "" : weChatReportText)
        );
        setParentDraftSource("fallback");
        setIsParentDraftAutoSync(false);
        setHydratedRecord(record);
        setHasManualInternalAdviceEdit(false);
        setInternalAdviceNeedsReconfirmation(false);
    }, [
        customQaOptions.completion,
        customQaOptions.observedChange,
        customQaOptions.improvement,
        customQaOptions.nextGoal,
        customQaOptions.parentSupport,
        customQaOptions.expressionBehavior,
        weChatReportText,
        isOneMinuteTrainingRecordFlow,
    ]);

    const enterReviewMode = useCallback((record) => {
        const targetRecordId = getRecordId(record);
        if (!targetRecordId) {
            showNotice("当前记录未检测到可回看ID", "warning");
            return;
        }

        const params = new URLSearchParams(location.search);
        params.set("mode", "view");
        params.set("reviewRecordId", targetRecordId);
        navigate(`/Teacher/training-record?${params.toString()}`);
    }, [location.search, navigate, showNotice]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        try {
            localStorage.setItem(TEACHER_CUSTOM_FEEDBACK_OPTIONS_STORAGE_KEY, JSON.stringify(customQaOptions));
        } catch (error) {
            // 持久化失败不影响主流程
        }
    }, [customQaOptions]);

    useEffect(() => {
        if (!isParentDraftAutoSync) return;
        if (isOneMinuteTrainingRecordFlow) return;
        const storageKey = getParentDraftStorageKey(classID, studentId, entryContext.lessonDate);
        try {
            const savedDraft = localStorage.getItem(storageKey);
            if (savedDraft && savedDraft !== weChatReportText) {
                setParentMessageDraft(savedDraft);
                setParentDraftSource("edited");
                setParentDraftWarnings(["已恢复上次未提交的家长文案，可继续编辑。"]);
                setIsParentDraftAutoSync(false);
                return;
            }
        } catch (error) {
            // 草稿恢复失败不影响正常反馈流程
        }
        setParentMessageDraft(weChatReportText);
        setParentDraftSource("fallback");
        setParentDraftWarnings([]);
    }, [parentDraftInputKey, weChatReportText, isParentDraftAutoSync, isOneMinuteTrainingRecordFlow, classID, studentId, entryContext.lessonDate]);

    useEffect(() => {
        if (isOneMinuteTrainingRecordFlow || parentDraftSource !== "edited" || !parentMessageDraft) return;
        try {
            localStorage.setItem(getParentDraftStorageKey(classID, studentId, entryContext.lessonDate), parentMessageDraft);
        } catch (error) {
            // 本地存储不可用时保留当前页面内草稿
        }
    }, [classID, studentId, entryContext.lessonDate, parentMessageDraft, parentDraftSource, isOneMinuteTrainingRecordFlow]);

    useEffect(() => {
        if (!hasSubmittedCurrentLessonRecord) return;
        try {
            localStorage.removeItem(getParentDraftStorageKey(classID, studentId, entryContext.lessonDate));
        } catch (error) {
            // 清理失败不影响已提交记录
        }
    }, [classID, studentId, entryContext.lessonDate, hasSubmittedCurrentLessonRecord]);

    useEffect(() => {
        if (parentDraftSource !== "edited" || !parentMessageDraft || hasSubmittedCurrentLessonRecord) return undefined;
        const warnBeforeLeave = (event) => {
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("beforeunload", warnBeforeLeave);
        return () => window.removeEventListener("beforeunload", warnBeforeLeave);
    }, [parentDraftSource, parentMessageDraft, hasSubmittedCurrentLessonRecord]);

    useEffect(() => {
        if (!isInternalAdviceCardEnabled) {
            return;
        }
        if (isOneMinuteTrainingRecordFlow) {
            return;
        }
        if (internalAdviceNeedsReconfirmation) {
            return;
        }
        const savedCard = hydratedRecord?.internalAdviceCard;
        if (savedCard && hasInternalAdviceCardContent(savedCard)) {
            if (hasManualInternalAdviceEdit) {
                return;
            }
            setInternalAdviceCard(normalizeInternalAdviceCardForForm(savedCard));
            setHasManualInternalAdviceEdit(false);
            return;
        }
        if (hasManualInternalAdviceEdit || internalAdviceCard.status === "confirmed") {
            return;
        }
        setInternalAdviceCard(normalizeInternalAdviceCardForForm(ruleBasedInternalAdviceDraft));
    }, [
        hasManualInternalAdviceEdit,
        hydratedRecord,
        internalAdviceCard.status,
        isInternalAdviceCardEnabled,
        isOneMinuteTrainingRecordFlow,
        internalAdviceNeedsReconfirmation,
        ruleBasedInternalAdviceDraft,
    ]);

    useEffect(() => {
        if (!notice.open) return undefined;
        const timer = window.setTimeout(() => {
            setNotice(prev => ({ ...prev, open: false }));
        }, 4200);
        return () => window.clearTimeout(timer);
    }, [notice.open, notice.message]);

    useEffect(() => {
        if (classID) {
            dispatch(getDanceClassStudents(classID));
        }
    }, [dispatch, classID]);

    useEffect(() => {
        if (entryContext.studentId && !studentId) {
            setStudentId(entryContext.studentId);
        }
    }, [entryContext.studentId, studentId]);

    useEffect(() => {
        if (!studentId) {
            setProgressRequestedStudentId("");
            return;
        }
        const requestedStudentId = String(studentId);
        setProgressRequestedStudentId(requestedStudentId);
        dispatch(getProgressByStudent(requestedStudentId));
    }, [dispatch, studentId]);

    useEffect(() => {
        setIsReviewRecordReady(false);
    }, [entryContext.reviewRecordId, entryContext.studentId]);

    useEffect(() => {
        setSelectedCourseItems([]);
        setRemovedInheritedCourseIds([]);
        setCourseContinuationMessage("");
        setContinuationAttemptKey("");
        setPrefillApplied(false);
        setHasCurrentLessonRecord(false);
        setHydratedRecord(null);
        setIsReviewRecordReady(false);
        setTeacherObservationText("");
        setInternalAdviceCard(normalizeInternalAdviceCardForForm());
        setHasManualInternalAdviceEdit(false);
        setInternalAdviceNeedsReconfirmation(false);
        setSavedProgressRecordId("");
        setIsSavingRecord(false);
        savingRecordRef.current = false;
        if (!studentId || isReadOnlyMode) {
            return;
        }
    }, [isReadOnlyMode, studentId]);

    useEffect(() => {
        if (!isReadOnlyMode || !entryContext.reviewRecordId) {
            setIsReviewRecordReady(false);
            return;
        }
        if (isReviewRecordReady) return;
        if (!studentId || progressRequestedStudentId !== String(studentId)) return;
        if (entryContext.studentId && String(studentId) !== String(entryContext.studentId)) return;
        if (loading) return;

        if (!reviewRecord) {
            setIsReviewRecordReady(true);
            showNotice("未找到对应课后评价记录，请返回列表选择。", "warning");
            setCourseContinuationMessage("未找到对应课后评价记录。");
            setHydratedRecord(null);
            setParentMessageDraft(isOneMinuteTrainingRecordFlow ? "" : weChatReportText);
            setParentDraftSource("fallback");
            setHasCurrentLessonRecord(false);
            return;
        }

        applyProgressRecordToForm(reviewRecord, "已恢复回看内容，可查看并重新保存成长图片。");
        setHasCurrentLessonRecord(isCurrentLessonFromContext);
        setIsReviewRecordReady(true);
        setPrefillApplied(true);
    }, [
        applyProgressRecordToForm,
        entryContext.reviewRecordId,
        isCurrentLessonFromContext,
        isReadOnlyMode,
        isReviewRecordReady,
        loading,
        progressRequestedStudentId,
        reviewRecord,
        showNotice,
        studentId,
        entryContext.studentId,
        weChatReportText,
        isOneMinuteTrainingRecordFlow,
    ]);

    useEffect(() => {
        if (!studentId || prefillApplied || entryContext.reviewRecordId) return;
        if (loading) return;
        if (!entryContext.lessonDate) {
            if (studentRecords.length === 0) return;
            if (isInternalAdviceCardEnabled && !isOneMinuteTrainingRecordFlow) {
                const latestRecordWithObservation = studentRecords.find((record) => {
                    const recordClassId = resolveRecordClassId(record);
                    const matchesClass = !classID || !recordClassId || recordClassId === classID;
                    return matchesClass && cleanPostClassTextField("teacherObservationText", record?.teacherObservationText);
                });
                if (latestRecordWithObservation) {
                    applyProgressRecordToForm(latestRecordWithObservation, "已恢复最近一次课后观察内容。");
                    setHasCurrentLessonRecord(false);
                }
            }
            setPrefillApplied(true);
            return;
        }

        const targetRecord = currentLessonRecord;
        if (!targetRecord) {
            setPrefillApplied(true);
            return;
        }

        const targetRecordMeta = getRecordDateTimeMeta(targetRecord);
        const isCurrent = Boolean(entryContext.lessonDate && targetRecordMeta?.date === entryContext.lessonDate
            && (!entryContext.startTime || targetRecordMeta.time === toPaddedTimeValue(entryContext.startTime)));
        applyProgressRecordToForm(targetRecord, "已恢复本次课程已提交内容。");
        setHasCurrentLessonRecord(isCurrent);
        setPrefillApplied(true);
    }, [
        currentLessonRecord,
        entryContext.lessonDate,
        entryContext.startTime,
        entryContext.reviewRecordId,
        classID,
        isInternalAdviceCardEnabled,
        isOneMinuteTrainingRecordFlow,
        loading,
        prefillApplied,
        studentId,
        studentRecords,
        applyProgressRecordToForm,
    ]);

    useEffect(() => {
        if (isAttendanceExcused || !studentId) return;
        if (!sharedClassContentItems.length) return;
        if (isOneMinuteTrainingRecordFlow) {
            setSelectedCourseItems((current) => {
                const removedInheritedIdSet = new Set(removedInheritedCourseIds);
                const studentSpecificItems = current.filter((item) => !inheritedCourseItemIds.has(item.id));
                const inheritedItems = sharedClassContentItems.filter((item) => !removedInheritedIdSet.has(item.id));
                const merged = [...inheritedItems, ...studentSpecificItems];
                return Array.from(new Map(merged.map((item) => [item.id, item])).values());
            });
        } else {
            if (selectedCourseItems.length > 0) return;
            setSelectedCourseItems(sharedClassContentItems);
        }
        setCourseContinuationMessage("已带入班级群公共课堂内容，可按需调整");
        setContinuationAttemptKey("");
    }, [
        continuationAttemptKey,
        inheritedCourseItemIds,
        isAttendanceExcused,
        isOneMinuteTrainingRecordFlow,
        removedInheritedCourseIds,
        sharedClassContentItems,
        sharedClassContentFingerprint,
        selectedCourseItems.length,
        sharedClassContentItems.length,
        studentId,
    ]);

    useEffect(() => {
        if (!isAttendanceExcused) return;
        setSelectedCourseItems([]);
        setCourseContinuationMessage("");
        setContinuationAttemptKey("");
        setQaSelections(EMPTY_QA_SELECTIONS);
        setScores(EMPTY_SCORES);
        if (isReadOnlyMode) return;
        setIsParentDraftAutoSync(true);
    }, [isAttendanceExcused, isReadOnlyMode]);

    useEffect(() => {
        if (isOneMinuteTrainingRecordFlow) return;
        if (sharedClassContentItems.length > 0 || isAttendanceExcused || !studentId || selectedCourseItems.length > 0) return;

        const latestCourseRecord = studentRecords.find((record) => {
            const text = buildCourseMatchText(record);
            return text && !text.includes("本节课的基础练习内容");
        });
        if (!latestCourseRecord) return;

        const recordKey = String(latestCourseRecord._id || latestCourseRecord.date || latestCourseRecord.courseTime || "");
        if (!recordKey || continuationAttemptKey === recordKey) return;

        setContinuationAttemptKey(recordKey);
        const matchedItems = matchCourseItemsFromRecord(latestCourseRecord);
        if (matchedItems.length > 0) {
            setSelectedCourseItems(matchedItems);
            setCourseContinuationMessage("已延续上节课内容，可删除、增加或更改");
        }
    }, [
        continuationAttemptKey,
        isAttendanceExcused,
        isOneMinuteTrainingRecordFlow,
        selectedCourseItems.length,
        sharedClassContentItems.length,
        studentId,
        studentRecords,
    ]);

    useEffect(() => {
        setClassroomInfo(prev => {
            const defaultClassName = entryContext.className || getDefaultClassName(currentUser, selectedStudent);
            const canPrefillLessonTime = lessonCourseTime
                && !lessonPrefillAppliedRef.current
                && (!prev.courseTime || prev.courseTime === initialCourseTimeRef.current);
            if (canPrefillLessonTime) {
                lessonPrefillAppliedRef.current = true;
            }
            return {
                ...prev,
                studentName: selectedStudent?.name || entryContext.studentName || prev.studentName,
                className: defaultClassName,
                courseTime: canPrefillLessonTime ? lessonCourseTime : (prev.courseTime || initialCourseTimeRef.current),
            };
        });
    }, [currentUser, entryContext.className, entryContext.studentName, lessonCourseTime, selectedStudent]);

    const handleAttendanceChange = (nextAttendance) => {
        if (isReadOnlyMode) return;
        setIsParentDraftAutoSync(true);
        setAttendance(nextAttendance);
        if (nextAttendance === "absent" || nextAttendance === "leave") {
            setSelectedCourseItems([]);
            setRemovedInheritedCourseIds([]);
            setCourseContinuationMessage("");
            setContinuationAttemptKey("");
            setQaSelections(EMPTY_QA_SELECTIONS);
            setScores(EMPTY_SCORES);
        }
    };

    const handleScoreChange = (key, val) => {
        if (isReadOnlyMode) return;
        setIsParentDraftAutoSync(true);
        setScores(prev => ({ ...prev, [key]: val }));
    };

    const handleCourseBranchChange = (branch) => {
        if (isReadOnlyMode) return;
        setIsParentDraftAutoSync(true);
        setCourseBranch(branch);
        if (branch === "latin") {
            setCourseDance(LATIN_DANCES[0]);
            setCourseCategory(LATIN_CATEGORIES[0]);
        } else if (branch === "physical") {
            setCourseCategory(PHYSICAL_CATEGORIES[0]);
        } else {
            setCourseCategory(FOUNDATION_CATEGORIES[0]);
        }
    };

    const toggleCourseItem = (item) => {
        if (isAttendanceExcused) return;
        if (isReadOnlyMode) return;
        setIsParentDraftAutoSync(true);
        if (isOneMinuteTrainingRecordFlow && inheritedCourseItemIds.has(item.id)) {
            setRemovedInheritedCourseIds((current) => {
                const exists = current.includes(item.id);
                return exists ? current.filter((id) => id !== item.id) : [...current, item.id];
            });
        }
        setSelectedCourseItems(prev => (
            prev.some((selected) => selected.id === item.id)
                ? prev.filter((selected) => selected.id !== item.id)
                : [...prev, item]
        ));
    };

    const toggleSingleQa = (key, value) => {
        if (isReadOnlyMode) return;
        setIsParentDraftAutoSync(true);
        setQaSelections(prev => ({ ...prev, [key]: prev[key] === value ? "" : value }));
    };

    const toggleMultiQa = (key, value) => {
        if (isReadOnlyMode) return;
        setIsParentDraftAutoSync(true);
        setQaSelections(prev => {
            const current = prev[key] || [];
            const next = current.includes(value)
                ? current.filter((item) => item !== value)
                : [...current, value];
            return { ...prev, [key]: next };
        });
    };

    const handleCustomQaInputOpen = (targetKey) => {
        if (isReadOnlyMode) return;
        setCustomQaInputOpen((prev) => ({ ...prev, [targetKey]: true }));
    };

    const handleCustomQaInputCancel = (targetKey) => {
        setCustomQaDrafts((prev) => ({ ...prev, [targetKey]: "" }));
        setCustomQaInputOpen((prev) => ({ ...prev, [targetKey]: false }));
    };

    const handleCustomQaInputChange = (targetKey, nextText) => {
        setCustomQaDrafts((prev) => ({ ...prev, [targetKey]: normalizeFeedbackOptionText(nextText) }));
    };

    const handleAddCustomQaOption = (targetKey) => {
        const option = normalizeFeedbackOptionText(customQaDrafts[targetKey]);
        const len = getCharCount(option);
        const isSingleSelect = targetKey === "completion";
        const builtinOptions = QA_PRESETS[targetKey] || [];
        const customOptions = customQaOptions[targetKey] || [];
        const sourceOptions = Array.isArray(builtinOptions) ? builtinOptions : [];

        if (!option) {
            showNotice("自定义选项不能为空", "warning");
            return;
        }
        if (len < FEEDBACK_OPTION_CHAR_MIN || len > FEEDBACK_OPTION_CHAR_MAX) {
            showNotice("自定义选项请填写 2 到 12 个字符", "warning");
            return;
        }

        const existsInPresets = sourceOptions.includes(option);
        const existsInCustom = customOptions.includes(option);
        if (existsInPresets || existsInCustom) {
            setQaSelections((prev) => {
                if (isSingleSelect) {
                    if (prev[targetKey] === option) return prev;
                    return { ...prev, [targetKey]: option };
                }
                const current = Array.isArray(prev[targetKey]) ? prev[targetKey] : [];
                if (current.includes(option)) return prev;
                return { ...prev, [targetKey]: [...current, option] };
            });
            setIsParentDraftAutoSync(true);
            showNotice("该项已存在，已直接加入当前评价", "success");
            setCustomQaDrafts((prev) => ({ ...prev, [targetKey]: "" }));
            setCustomQaInputOpen((prev) => ({ ...prev, [targetKey]: false }));
            return;
        }

        setCustomQaOptions((prev) => ({
            ...prev,
            [targetKey]: Array.from(new Set([...(prev[targetKey] || []), option])),
        }));

        setQaSelections((prev) => {
            if (isSingleSelect) {
                return { ...prev, [targetKey]: option };
            }
            const current = Array.isArray(prev[targetKey]) ? prev[targetKey] : [];
            return { ...prev, [targetKey]: [...current, option] };
        });
        setIsParentDraftAutoSync(true);
        showNotice("已加入评价", "success");
        setCustomQaDrafts((prev) => ({ ...prev, [targetKey]: "" }));
        setCustomQaInputOpen((prev) => ({ ...prev, [targetKey]: false }));
    };

    const handleRemoveCustomQaOption = (targetKey, option) => {
        const safeOption = normalizeFeedbackOptionText(option);
        if (!safeOption) return;
        setCustomQaOptions(prev => ({
            ...prev,
            [targetKey]: (prev[targetKey] || []).filter((item) => item !== safeOption),
        }));
        setQaSelections((prev) => {
            const current = Array.isArray(prev[targetKey]) ? prev[targetKey] : [];
            if (!Array.isArray(current)) {
                return prev[targetKey] === safeOption ? { ...prev, [targetKey]: "" } : prev;
            }
            const next = current.filter((item) => item !== safeOption);
            return { ...prev, [targetKey]: next };
        });
        showNotice("已删除自定义选项", "success");
    };

    const shouldShowNextGoalRecommendation = qaSelections.improvement.includes("动作细节")
        && !QA_PRESETS.nextGoal.includes("动作细节");

    const generateGrowthImageDataUrl = async () => {
        if (!selectedStudent) {
            showNotice("请先选择学员", "warning");
            return "";
        }
        if (!reportCardRef.current) {
            showNotice("成长报告卡片还没有生成，暂时无法显示图片", "warning");
            return "";
        }

        return toPng(reportCardRef.current, {
            cacheBust: true,
            pixelRatio: 2,
            backgroundColor: "#fffaf0",
        });
    };

    const copyGrowthReport = async () => {
        if (!selectedStudent) {
            showNotice("请先选择学员", "warning");
            return;
        }
        if (isOneMinuteTrainingRecordFlow && !safeReportText(finalParentMessage, "")) {
            showNotice("暂无家长文案，请先填写或生成。", "warning");
            return;
        }
        try {
            const copied = await copyTextToClipboard(finalParentMessage);
            if (!copied) throw new Error("copy failed");
            showNotice("微信文字已复制，可以粘贴到微信", "success");
        } catch (err) {
            showNotice("复制失败，请长按预览文字手动复制", "error");
        }
    };

    const generateAiParentDraft = async () => {
        if (!selectedStudent) {
            showNotice("请先选择学员", "warning");
            return;
        }
        setParentDraftLoading(true);
        setParentDraftWarnings([]);
        try {
            const result = await axios.post(`${API}/Teacher/ParentFeedbackDraft`, {
                teacherId: currentUser?._id,
                studentName: reportMeta.studentName || "孩子",
                className: reportMeta.className,
                courseTime: reportMeta.scheduleText || reportMeta.courseTime,
                attendanceStatus: attendance,
                trainingContent: reportGrowthFeedback.trainingContent,
                completion: reportGrowthFeedback.completion,
                observedChange: reportGrowthFeedback.observedChange,
                expressionBehavior: reportGrowthFeedback.expressionBehavior,
                nextGoal: reportGrowthFeedback.nextGoal,
                parentSupport: reportGrowthFeedback.parentSupport,
                generationAngle: getNextParentDraftAngle(),
                parentCopyTone: window.localStorage.getItem('teacherParentCopyTone') || currentUser?.parentCopyTone || 'encouraging',
            }, {
                headers: currentUser?.token ? { Authorization: `Bearer ${currentUser.token}` } : {},
            });
            const draftText = safeReportText(result.data?.draftText, isOneMinuteTrainingRecordFlow ? "" : weChatReportText);
            setParentMessageDraft(draftText);
            setParentDraftSource(result.data?.source === "ai" ? "ai" : "fallback");
            setParentDraftWarnings(Array.isArray(result.data?.warnings) ? result.data.warnings : []);
            showNotice(result.data?.source === "ai" ? "AI家长文案已生成，请确认后复制" : "AI暂不可用，已使用基础文案", "info");
        } catch (err) {
            setParentMessageDraft(isOneMinuteTrainingRecordFlow ? "" : weChatReportText);
            setParentDraftSource("fallback");
            setParentDraftWarnings([isOneMinuteTrainingRecordFlow ? "AI生成失败，请先手动填写家长文案。" : "AI生成失败，已使用基础文案。"]);
            showNotice(isOneMinuteTrainingRecordFlow ? "AI生成失败，请先手动填写家长文案" : "AI生成失败，已使用基础文案", "warning");
        } finally {
            setParentDraftLoading(false);
        }
    };

    const previewGrowthImage = async () => {
        if (!activeProgressRecordId && !hasSavedRecordInCurrentFlow) {
            showNotice("请先保存课后记录，再显示成长图片。", "warning");
            return;
        }
        setSavingImage(true);
        try {
            const dataUrl = await generateGrowthImageDataUrl();
            if (!dataUrl) return;
            setPreviewImageUrl(dataUrl);
            showNotice("成长图片已显示：请长按图片保存；不支持长按时请使用系统截图。", "success");
        } catch (err) {
            showNotice("图片生成失败：请先确认成长报告卡片已显示，再重试；仍失败时可直接截图当前报告卡片。", "error");
        } finally {
            setSavingImage(false);
        }
    };

    const handleTeacherObservationTextChange = (value) => {
        if (!isInternalAdviceCardEnabled) return;
        if (isReadOnlyMode) return;
        setTeacherObservationText(value);
        if (!hasCurrentLessonRecord && !hasSavedRecordInCurrentFlow) {
            setHydratedRecord(null);
        }
        setInternalAdviceNeedsReconfirmation(true);
        if (!hasManualInternalAdviceEdit) {
            if (isOneMinuteTrainingRecordFlow && !cleanPostClassTextField("teacherObservationText", value)) {
                setInternalAdviceCard(normalizeInternalAdviceCardForForm());
                return;
            }
            setInternalAdviceCard(normalizeInternalAdviceCardForForm(buildInternalAdviceDraft({
                teacherObservationText: value,
                growthFeedback: reportGrowthFeedback,
                qaSelections,
            })));
            return;
        }
        setInternalAdviceCard((prev) => normalizeInternalAdviceCardForForm({
            ...prev,
            status: "draft",
            confirmedAt: "",
        }));
    };

    const handleInternalAdviceCardChange = (key, value) => {
        if (!isInternalAdviceCardEnabled) return;
        if (isReadOnlyMode) return;
        setHasManualInternalAdviceEdit(true);
        setInternalAdviceNeedsReconfirmation(true);
        setInternalAdviceCard((prev) => ({
            ...prev,
            [key]: value,
            status: "draft",
            source: "rule_based",
            confirmedAt: "",
        }));
    };

    const refreshInternalAdviceCardFromObservation = () => {
        if (!isInternalAdviceCardEnabled) return;
        if (isReadOnlyMode) {
            showNotice("当前为查看模式，请先点击“修改评价”进入编辑。", "warning");
            return;
        }
        if (isOneMinuteTrainingRecordFlow && !cleanPostClassTextField("teacherObservationText", teacherObservationText)) {
            setInternalAdviceCard(normalizeInternalAdviceCardForForm());
            setHasManualInternalAdviceEdit(false);
            setInternalAdviceNeedsReconfirmation(true);
            showNotice("请先填写老师课后观察，再更新教师建议卡。", "info");
            return;
        }
        setInternalAdviceCard(normalizeInternalAdviceCardForForm(buildInternalAdviceDraft({
            teacherObservationText,
            growthFeedback: reportGrowthFeedback,
            qaSelections,
        })));
        setHasManualInternalAdviceEdit(false);
        setInternalAdviceNeedsReconfirmation(true);
        showNotice(
            isInternalAdviceConfirmed
                ? "已取消确认，并根据老师观察更新规则草稿，请重新确认。"
                : "已根据老师观察更新规则草稿，请确认后再保存。",
            "success"
        );
    };

    const saveInternalAdviceCard = async () => {
        if (!isInternalAdviceCardEnabled) return;
        if (isReadOnlyMode) {
            showNotice("当前为查看模式，请先点击“修改评价”进入编辑。", "warning");
            return;
        }

        const nextCard = normalizeInternalAdviceCardForForm({
            ...internalAdviceCard,
            status: "confirmed",
            source: "rule_based",
            confirmedAt: new Date().toISOString(),
        });

        setInternalAdviceCard(nextCard);
        setHasManualInternalAdviceEdit(false);
        setInternalAdviceNeedsReconfirmation(false);

        if (!activeProgressRecordId) {
            showNotice("教师建议卡已确认，下一步保存课后记录。", "success");
            return;
        }

        setInternalAdviceSaving(true);
        try {
            const result = await axios.patch(`${API}/Progress/${activeProgressRecordId}/InternalAdviceCard`, {
                internalAdviceCard: nextCard,
                teacherId: currentUser?._id,
                adminID: schoolId || currentUser?._id,
                classId: classID,
                studentId,
            }, {
                headers: currentUser?.token ? { Authorization: `Bearer ${currentUser.token}` } : {},
            });
            const savedRecord = result.data || {};
            setHydratedRecord(savedRecord);
            setInternalAdviceCard(normalizeInternalAdviceCardForForm(savedRecord.internalAdviceCard || nextCard));
            setHasManualInternalAdviceEdit(false);
            setInternalAdviceNeedsReconfirmation(false);
            if (studentId) {
                dispatch(getProgressByStudent(studentId));
            }
            showNotice("教师建议卡已确认保存。", "success");
        } catch (err) {
            showNotice(getTeacherFriendlyError(err, "教师建议卡保存失败，请重试"), "error");
        } finally {
            setInternalAdviceSaving(false);
        }
    };

  const submitHandler = (e) => {
        e.preventDefault();
        if (isReadOnlyMode) {
            showNotice("当前为查看模式，请先点击“修改评价”进入编辑。", "warning");
            return;
        }
        if (savingRecordRef.current || isSavingRecord || loading) {
            showNotice("课后记录正在保存中，请勿重复点击。", "warning");
            return;
        }
        if (hasPersistedCurrentLessonRecord) {
            showNotice("本次课后评价已保存，请勿重复生成记录。如需调整，请先使用修改评价流程。", "warning");
            return;
        }
        if (!studentId) { showNotice('请选择学员', "warning"); return; }
        if (!classID) { showNotice('无法确定舞蹈班级', "error"); return; }
        if (!currentUser?._id) { showNotice('教师身份异常', "error"); return; }
        if (!entryContext.lessonDate || !lessonCourseTime) { showNotice('请从课表选择带日期和时间的本次课程后再保存。', "warning"); return; }
        if (!reportMeta.studentName || reportMeta.studentName === "该学员") { showNotice('请先选择有效学员', "warning"); return; }
        if (!reportMeta.className) { showNotice('无法确定班级，请刷新后重试', "error"); return; }
        if (!reportMeta.courseTime) { showNotice('无法确定上课时间，请刷新后重试', "error"); return; }
        const hasRatedScore = Object.values(scores).some((score) => getRatedScore(score) !== null);
        if (!isAttendanceExcused && !hasRatedScore) {
            showNotice('请至少调整一项评分', "warning");
            return;
        }
        const scoresForSubmit = Object.fromEntries(
            Object.keys(SKILL_LABELS).map((key) => [key, getRatedScore(scores[key]) ?? 0])
        );
        savingRecordRef.current = true;
        setIsSavingRecord(true);
        const progressPayload = {
            student: studentId, danceClass: classID, teacher: currentUser._id,
            studentName: reportMeta.studentName,
            className: reportMeta.className,
            courseTime: reportMeta.courseTime,
            date: reportMeta.courseTime,
            attendance: { status: attendance }, scores: scoresForSubmit, actions: [], teacherComment: "",
            growthFeedback: { ...reportGrowthFeedback, parentMessage: finalParentMessage },
            adminID: schoolId || currentUser._id
        };

        if (isInternalAdviceCardEnabled) {
            progressPayload.teacherObservationText = teacherObservationText;
            progressPayload.internalAdviceCard = normalizeInternalAdviceCardForForm({
                ...internalAdviceCard,
                status: internalAdviceCard.status === "confirmed" ? "confirmed" : "draft",
                source: "rule_based",
                confirmedAt: internalAdviceCard.status === "confirmed"
                    ? (internalAdviceCard.confirmedAt || new Date().toISOString())
                    : "",
            });
        }

        dispatch(createProgress(progressPayload));
    };

    const resolveRecordDisplayDate = (record) => formatRecordDate(record?.date || record?.courseTime || record?.createdAt);

    const getProgressRecordSummary = (record) => {
        const feedback = record?.growthFeedback || {};
        const safeTeacherObservation = cleanPostClassTextField("teacherObservationText", record?.teacherObservationText);
        if (safeTeacherObservation) return safeTeacherObservation;
        if (feedback.trainingContent) return feedback.trainingContent;
        if (feedback.observedChange) return feedback.observedChange;
        if (feedback.completion) return feedback.completion;
        if (record?.teacherComment) return record.teacherComment;
        return "课堂内容暂无文本记录";
    };

    const deleteProgressRecord = async (record) => {
        const targetRecordId = getRecordId(record);
        if (!targetRecordId) {
            showNotice('当前暂无可删除记录', "warning");
            return;
        }

        const confirmText = `确认删除 ${resolveRecordDisplayDate(record)} 的课后反馈？删除后不可恢复。`;
        if (!window.confirm(confirmText)) {
            return;
        }

        const targetClassId = resolveRecordClassId(record) || entryContext.classId || classID;
        const shouldRequireClassContext = currentUser?.role === "Admin" || currentUser?.Role === "Admin";

        setDeletingProgressId(targetRecordId);
        try {
            await axios.delete(`${API}/Progress/${targetRecordId}`, {
                data: {
                    teacherId: currentUser?._id || currentUser?.id,
                    adminID: schoolId || currentUser?._id || currentUser?.id,
                    classId: shouldRequireClassContext && targetClassId ? targetClassId : undefined,
                },
                headers: currentUser?.token ? { Authorization: `Bearer ${currentUser.token}` } : {},
            });
            showNotice("已删除课后反馈记录", "success");
            if (studentId) {
                dispatch(getProgressByStudent(studentId));
            }
        } catch (err) {
            showNotice(getTeacherFriendlyError(err, "删除失败，请重试"), "error");
        } finally {
            setDeletingProgressId("");
        }
    };

    useEffect(() => {
        if (response && response._id) {
            const nextRecordId = getRecordId(response);
            if (nextRecordId) {
                setSavedProgressRecordId(nextRecordId);
            }
            savingRecordRef.current = false;
            setIsSavingRecord(false);
            setHasCurrentLessonRecord(true);
            setHydratedRecord(response);
            setIsParentDraftAutoSync(false);
            showNotice('已提交，请勿反复提交。如需调整，请点击修改评价。', "success");
            if (studentId) {
                dispatch(getProgressByStudent(studentId));
            }
            dispatch(clearSubmitState());
        }
        else if (response && response.message) {
            savingRecordRef.current = false;
            setIsSavingRecord(false);
            showNotice(getTeacherFriendlyError(response.message, "提交未完成，请检查内容后重试"), "warning");
            dispatch(clearSubmitState());
        }
        else if (error && error !== '暂无训练记录') {
            savingRecordRef.current = false;
            setIsSavingRecord(false);
            showNotice("提交失败，请检查网络后重试", "error");
            dispatch(clearSubmitState());
        }
    }, [response, error, dispatch, showNotice, studentId]);

    return (
        <StyledContainer>
            <StyledBox>
                <Box sx={{ mb: 1.5 }}>
                    <Box component="span" sx={teacherMobileContextCapsuleSx}>反馈</Box>
                    <Typography variant="h5" sx={{ mt: 1.25, mb: 0.5, fontWeight: 800 }}>本节课</Typography>
                    <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted }}>按课堂观察完成反馈，保存后可生成家长文案。</Typography>
                </Box>
                {hasSubmittedCurrentLessonRecord ? (
                    <TeacherStateNotice severity="warning" title="本节课已提交">
                        已提交，请勿重复提交。如需调整，可点击“修改评价”后重新保存。
                    </TeacherStateNotice>
                ) : null}
                {isReviewMode ? (
                    <TeacherStateNotice severity="info" title="回看模式">
                        回看模式：该记录仅用于查看与保存成长图片；如需重新编辑，请点击“修改评价”。
                    </TeacherStateNotice>
                ) : null}
                {isReadOnlyMode ? (
                    <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
                        <Button type="button" variant="outlined" onClick={enterEditMode} sx={touchButtonSx}>
                            修改评价
                        </Button>
                    </Stack>
                ) : null}
                <form onSubmit={submitHandler}>
                    <Stack spacing={{ xs: 2.25, sm: 3 }} sx={{ width: "100%", overflowX: "hidden" }}>
                        <WizardProgress currentStep={currentStep} steps={trainingRecordWizardSteps} progressRef={wizardProgressRef} />
                        {currentStep === 0 && (
                            <>
                        <Paper
                            variant="outlined"
                            sx={{
                                p: { xs: 1.25, sm: 1.5 },
                                bgcolor: hasLessonContext ? "#f8fbff" : "#fffaf2",
                                borderColor: hasLessonContext ? "#cfe0fa" : "#efd1a5",
                                maxWidth: "100%",
                                overflowX: "hidden",
                            }}
                        >
                            <Stack spacing={1.1}>
                                <Box>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: hasLessonContext ? "#24518f" : "#8a520c" }}>
                                        本次课程
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>
                                        {hasLessonContext
                                            ? "课程信息仅用于本次记录提示，帮助老师确认当前学生、班级和上课时间。"
                                            : "未带入本次课程上下文，可继续选择学员并完成本次记录。"}
                                    </Typography>
                                </Box>
                                <Box
                                    sx={{
                                        display: "grid",
                                        gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
                                        gap: { xs: 0.75, sm: 1 },
                                    }}
                                >
                                    {lessonCoreRows.map((row) => (
                                        <Box
                                            key={row.label}
                                            sx={{
                                                minWidth: 0,
                                                p: { xs: 0.85, sm: 1 },
                                                borderRadius: 1,
                                                bgcolor: "#ffffff",
                                                border: "1px solid #e1e7f0",
                                            }}
                                        >
                                            <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.3 }}>
                                                {row.label}
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 800, lineHeight: 1.45, overflowWrap: "anywhere" }}>
                                                {row.value}
                                            </Typography>
                                        </Box>
                                    ))}
                                </Box>
                                {lessonContextMetaRows.length > 0 ? (
                                    <Stack direction="row" flexWrap="wrap" gap={0.75} sx={wrapRowSx} aria-label="课程来源静态信息">
                                        {lessonContextMetaRows.map((row) => (
                                            <Box
                                                key={row.label}
                                                sx={{
                                                    maxWidth: "100%",
                                                    minWidth: 0,
                                                    px: 0.9,
                                                    py: 0.45,
                                                    borderRadius: 1,
                                                    bgcolor: "rgba(255,255,255,0.72)",
                                                    border: "1px solid #e5edf7",
                                                    color: "text.secondary",
                                                    cursor: "default",
                                                    pointerEvents: "none",
                                                }}
                                            >
                                                <Typography variant="caption" sx={{ lineHeight: 1.35, overflowWrap: "anywhere" }}>
                                                    {row.label}：{row.value}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Stack>
                                ) : null}
                            </Stack>
                        </Paper>
                        <TextField
                            label="选择学员"
                            select
                            value={studentId}
                            onChange={(e) => setStudentId(e.target.value)}
                            required
                            disabled={isReadOnlyMode}
                        >
                            {danceClassStudents && danceClassStudents.map(s => (
                                <MenuItem key={s._id} value={s._id}>
                                    <Typography variant="body2" sx={{ whiteSpace: "normal", lineHeight: 1.45 }}>
                                        {`${getDefaultClassName(currentUser, s)}（${formatDanceClassSchedule(getDanceClassContext(currentUser, s))}）- ${s.name}`}
                                    </Typography>
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            label="出勤"
                            select
                            value={attendance}
                            onChange={(e) => handleAttendanceChange(e.target.value)}
                            required
                            disabled={isReadOnlyMode}
                        >
                            {[{ k: 'present', v: '出勤' }, { k: 'absent', v: '缺课' },
                              { k: 'leave', v: '请假' }, { k: 'late', v: '迟到' }]
                              .map(o => <MenuItem key={o.k} value={o.k}>{o.v}</MenuItem>)}
                        </TextField>
                            </>
                        )}
                        {currentStep === 1 && (
                            <>
                        <Typography variant="subtitle1">五维评分 (0-100)</Typography>
                        {isAttendanceExcused ? (
                            <TeacherStateNotice severity="info" title="本次不评价五维能力">
                                {attendance === "leave" ? "本次请假未参与课堂训练，不评价五维能力。" : "本次缺课未参与课堂训练，不评价五维能力。"}
                            </TeacherStateNotice>
                        ) : (
                            Object.entries(SKILL_LABELS).map(([key, label]) => (
                                <ScoreButtonControl
                                    key={key}
                                    label={label}
                                    value={scores[key]}
                                    onChange={(value) => handleScoreChange(key, value)}
                                    disabled={isReadOnlyMode}
                                />
                            ))
                        )}
                            </>
                        )}
                        {isInternalAdviceCardEnabled && currentStep === internalAdviceStepIndex && (
                            <>
                        <Paper
                            variant="outlined"
                            sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: '#f8fbff', borderColor: '#c8d9f2' }}
                        >
                            <Typography variant="subtitle2" sx={{ color: '#2f4f91', fontWeight: 700, mb: 0.5 }}>
                                老师课后观察
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
                                记录本节课老师对该学生的原始观察，后续用于教师内部建议卡和下节课教学决策。
                            </Typography>
                            <TextField
                                label="老师课后观察"
                                value={teacherObservationText}
                                onChange={(event) => handleTeacherObservationTextChange(event.target.value)}
                                multiline
                                minRows={3}
                                fullWidth
                                required={false}
                                disabled={isReadOnlyMode}
                                inputProps={{ maxLength: 800 }}
                                placeholder="例如：今天这位学生在恰恰前进锁步时节奏比上节课更稳定，但重心转换还会提前，下节课可以继续用慢速分解和数拍练习。"
                            />
                        </Paper>
                        <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: '#f4f7ff', borderColor: '#c8d9f2' }}>
                            <Stack spacing={1.25}>
                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "flex-start", sm: "center" }} justifyContent="space-between">
                                    <Typography variant="subtitle2" sx={{ color: '#2f4f91', fontWeight: 700 }}>
                                        教师内部建议卡（规则草稿）
                                    </Typography>
                                    {internalAdviceNeedsReconfirmation ? (
                                        <Chip size="small" color="warning" label="需重新确认" />
                                    ) : isInternalAdviceConfirmed ? (
                                        <Chip size="small" color="success" label="教师建议卡已确认" />
                                    ) : (
                                        <Chip size="small" variant="outlined" label="规则草稿，非AI生成" />
                                    )}
                                </Stack>
                                <Typography variant="body2" color="text.secondary">
                                    当前仅根据老师观察生成规则草稿；AI教师建议卡另开任务。
                                </Typography>
                                <Button
                                    type="button"
                                    variant="outlined"
                                    onClick={refreshInternalAdviceCardFromObservation}
                                    disabled={isReadOnlyMode}
                                    sx={touchButtonSx}
                                >
                                    {isInternalAdviceConfirmed ? "取消确认并根据老师观察更新" : "根据老师观察更新建议卡"}
                                </Button>
                                {VISIBLE_INTERNAL_ADVICE_CARD_FIELDS.map((field) => (
                                    <TextField
                                        key={field.key}
                                        label={field.label}
                                        value={internalAdviceCard[field.key] || ""}
                                        onChange={(event) => handleInternalAdviceCardChange(field.key, event.target.value)}
                                        multiline
                                        minRows={field.minRows}
                                        fullWidth
                                        disabled={isReadOnlyMode}
                                        inputProps={{ maxLength: 800 }}
                                    />
                                ))}
                                <Button
                                    type="button"
                                    variant="contained"
                                    onClick={saveInternalAdviceCard}
                                    disabled={isReadOnlyMode || internalAdviceSaving}
                                    sx={touchButtonSx}
                                >
                                    {internalAdviceSaving ? "保存中..." : "确认教师建议卡"}
                                </Button>
                            </Stack>
                        </Paper>
                            </>
                        )}
                        {currentStep === 0 && (
                        <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: isAttendanceExcused ? '#f7f7f7' : '#fbfdfb', borderColor: isAttendanceExcused ? '#d6d6d6' : '#d7e8dd', maxWidth: '100%', overflowX: 'hidden' }}>
                            <Stack spacing={1.5}>
                                <Box>
                                    <Typography variant="h6">课堂内容快捷选择</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        {isAttendanceExcused
                                            ? "本次未参与课堂训练，课堂内容已清空，不会带入家长报告。"
                                            : "按类型、分类和动作项逐层点选，本节课内容会自动进入家长报告。"}
                                    </Typography>
                                </Box>
                                {isAttendanceExcused ? (
                                    <TeacherStateNotice severity="info" title="课堂内容不会带入家长报告">
                                        {attendance === "leave"
                                            ? "请假记录只生成请假说明，不生成课堂内容完成情况。"
                                            : "缺课记录只生成缺课说明，不生成课堂内容完成情况。"}
                                    </TeacherStateNotice>
                                ) : (
                                    <>
                                <Box sx={{ p: 1.25, borderRadius: 1, bgcolor: '#f1f6ff', border: '1px solid #cfe0fa' }}>
                                    <Typography variant="subtitle2" sx={{ mb: 1, color: '#24518f' }}>类型</Typography>
                                    <Stack direction="row" flexWrap="wrap" gap={1} sx={wrapRowSx}>
                                        <Button
                                            type="button"
                                            variant={courseBranch === "latin" ? "contained" : "outlined"}
                                            size="small"
                                            onClick={() => handleCourseBranchChange("latin")}
                                            disabled={isReadOnlyMode}
                                            sx={touchButtonSx}
                                        >
                                            拉丁
                                        </Button>
                                        <Button
                                            type="button"
                                            variant={courseBranch === "foundation" ? "contained" : "outlined"}
                                            size="small"
                                            onClick={() => handleCourseBranchChange("foundation")}
                                            disabled={isReadOnlyMode}
                                            sx={touchButtonSx}
                                        >
                                            舞蹈基础
                                        </Button>
                                        <Button
                                            type="button"
                                            variant={courseBranch === "physical" ? "contained" : "outlined"}
                                            size="small"
                                            onClick={() => handleCourseBranchChange("physical")}
                                            disabled={isReadOnlyMode}
                                            sx={touchButtonSx}
                                        >
                                            素质训练
                                        </Button>
                                    </Stack>
                                </Box>
                                <Box sx={{ p: 1.25, borderRadius: 1, bgcolor: '#edf8f2', border: '1px solid #cbe7d6' }}>
                                    <Typography variant="subtitle2" sx={{ mb: 1, color: '#256346' }}>分类</Typography>
                                    {courseBranch === "latin" && (
                                        <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 1, ...wrapRowSx }}>
                                            {LATIN_DANCES.map((dance) => (
                                                <Button
                                                    type="button"
                                                    key={dance}
                                                    variant={courseDance === dance ? "contained" : "outlined"}
                                                    size="small"
                                                    onClick={() => setCourseDance(dance)}
                                                    disabled={isReadOnlyMode}
                                                    sx={touchButtonSx}
                                                >
                                                    {dance}
                                                </Button>
                                            ))}
                                        </Stack>
                                    )}
                                    <Stack direction="row" flexWrap="wrap" gap={1} sx={wrapRowSx}>
                                        {getCourseCategories(courseBranch).map((category) => (
                                                <Button
                                                    type="button"
                                                    key={category}
                                                    variant={courseCategory === category ? "contained" : "outlined"}
                                                    size="small"
                                                    onClick={() => setCourseCategory(category)}
                                                    disabled={isReadOnlyMode}
                                                    sx={touchButtonSx}
                                                >
                                                {category}
                                            </Button>
                                        ))}
                                    </Stack>
                                </Box>
                                <Box sx={{ p: 1.25, borderRadius: 1, bgcolor: '#fff7ed', border: '1px solid #efd2ad' }}>
                                    <Typography variant="subtitle2" sx={{ mb: 1, color: '#8a520c' }}>动作项</Typography>
                                    <Stack direction="row" flexWrap="wrap" gap={1} sx={wrapRowSx}>
                                        {visibleCourseItems.map((item) => {
                                            const selected = selectedCourseItems.some((selectedItem) => selectedItem.id === item.id);
                                            return (
                                                <Button
                                                    type="button"
                                                    key={item.id}
                                                    variant={selected ? "contained" : "outlined"}
                                                    size="small"
                                                    onClick={() => toggleCourseItem(item)}
                                                    disabled={isReadOnlyMode}
                                                    sx={touchButtonSx}
                                                >
                                                    {item.name}
                                                </Button>
                                            );
                                        })}
                                    </Stack>
                                </Box>
                                <Divider />
                                <Box>
                                    <Typography variant="subtitle2" sx={{ mb: 1 }}>已选课堂内容</Typography>
                                    {courseContinuationMessage && (
                                        <TeacherStateNotice severity="info" title="课堂内容提示">
                                            {courseContinuationMessage}
                                        </TeacherStateNotice>
                                    )}
                                    {selectedCourseItems.length > 0 ? (
                                        <Stack direction="row" flexWrap="wrap" gap={1} sx={wrapRowSx}>
                                            {selectedCourseItems.map((item) => (
                                                <Chip
                                                    key={item.id}
                                                    label={getCourseItemLabel(item)}
                                                    onDelete={isReadOnlyMode ? undefined : () => toggleCourseItem(item)}
                                                    size="small"
                                                    sx={getCourseItemChipSx(item)}
                                                />
                                            ))}
                                        </Stack>
                                    ) : (
                                        <Typography variant="body2" color="text.secondary">
                                            暂未选择，报告会使用默认课堂反馈。
                                        </Typography>
                                    )}
                                </Box>
                                    </>
                                )}
                            </Stack>
                        </Paper>
                        )}
                        {currentStep === 1 && !isAttendanceExcused && (
                            <>
                                <QuickFeedbackSection title="完成情况" tone="completion">
                                    <QuickButtonGroup
                                        options={completionOptions}
                                        selectedValues={qaSelections.completion}
                                        onToggle={(option) => toggleSingleQa("completion", option)}
                                        customOptions={customQaOptions.completion}
                                        onRemoveCustom={(option) => handleRemoveCustomQaOption("completion", option)}
                                        disabled={isReadOnlyMode}
                                    />
                                    <CustomQaInput
                                        sectionKey="completion"
                                        isOpen={customQaInputOpen.completion}
                                        draftText={customQaDrafts.completion}
                                        onDraftTextChange={handleCustomQaInputChange}
                                        onOpen={handleCustomQaInputOpen}
                                        onCancel={handleCustomQaInputCancel}
                                        onSubmit={handleAddCustomQaOption}
                                        disabled={isReadOnlyMode}
                                    />
                                </QuickFeedbackSection>
                                <QuickFeedbackSection title="今天表现好的地方" tone="observedChange">
                                    <QuickButtonGroup
                                        options={observedChangeOptions}
                                        selectedValues={qaSelections.observedChange}
                                        onToggle={(option) => toggleMultiQa("observedChange", option)}
                                        customOptions={customQaOptions.observedChange}
                                        onRemoveCustom={(option) => handleRemoveCustomQaOption("observedChange", option)}
                                        disabled={isReadOnlyMode}
                                    />
                                    <CustomQaInput
                                        sectionKey="observedChange"
                                        isOpen={customQaInputOpen.observedChange}
                                        draftText={customQaDrafts.observedChange}
                                        onDraftTextChange={handleCustomQaInputChange}
                                        onOpen={handleCustomQaInputOpen}
                                        onCancel={handleCustomQaInputCancel}
                                        onSubmit={handleAddCustomQaOption}
                                        disabled={isReadOnlyMode}
                                    />
                                </QuickFeedbackSection>
                                <QuickFeedbackSection title="表达行为观察" tone="expressionBehavior">
                                    <QuickButtonGroup
                                        options={expressionBehaviorOptions}
                                        selectedValues={qaSelections.expressionBehavior}
                                        onToggle={(option) => toggleMultiQa("expressionBehavior", option)}
                                        customOptions={customQaOptions.expressionBehavior}
                                        onRemoveCustom={(option) => handleRemoveCustomQaOption("expressionBehavior", option)}
                                        disabled={isReadOnlyMode}
                                    />
                                    <CustomQaInput
                                        sectionKey="expressionBehavior"
                                        isOpen={customQaInputOpen.expressionBehavior}
                                        draftText={customQaDrafts.expressionBehavior}
                                        onDraftTextChange={handleCustomQaInputChange}
                                        onOpen={handleCustomQaInputOpen}
                                        onCancel={handleCustomQaInputCancel}
                                        onSubmit={handleAddCustomQaOption}
                                        disabled={isReadOnlyMode}
                                    />
                                </QuickFeedbackSection>
                                <QuickFeedbackSection title="还需要加强的地方" tone="improvement">
                                    <QuickButtonGroup
                                        options={improvementOptions}
                                        selectedValues={qaSelections.improvement}
                                        onToggle={(option) => toggleMultiQa("improvement", option)}
                                        customOptions={customQaOptions.improvement}
                                        onRemoveCustom={(option) => handleRemoveCustomQaOption("improvement", option)}
                                        disabled={isReadOnlyMode}
                                    />
                                    <CustomQaInput
                                        sectionKey="improvement"
                                        isOpen={customQaInputOpen.improvement}
                                        draftText={customQaDrafts.improvement}
                                        onDraftTextChange={handleCustomQaInputChange}
                                        onOpen={handleCustomQaInputOpen}
                                        onCancel={handleCustomQaInputCancel}
                                        onSubmit={handleAddCustomQaOption}
                                        disabled={isReadOnlyMode}
                                    />
                                </QuickFeedbackSection>
                                <QuickFeedbackSection title="下次课小目标" tone="nextGoal">
                                    {shouldShowNextGoalRecommendation && (
                                        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.75 }}>
                                            推荐目标
                                        </Typography>
                                    )}
                                    <QuickButtonGroup
                                        options={nextGoalOptions}
                                        selectedValues={qaSelections.nextGoal}
                                        onToggle={(option) => toggleMultiQa("nextGoal", option)}
                                        customOptions={customQaOptions.nextGoal}
                                        onRemoveCustom={(option) => handleRemoveCustomQaOption("nextGoal", option)}
                                        disabled={isReadOnlyMode}
                                    />
                                    <CustomQaInput
                                        sectionKey="nextGoal"
                                        isOpen={customQaInputOpen.nextGoal}
                                        draftText={customQaDrafts.nextGoal}
                                        onDraftTextChange={handleCustomQaInputChange}
                                        onOpen={handleCustomQaInputOpen}
                                        onCancel={handleCustomQaInputCancel}
                                        onSubmit={handleAddCustomQaOption}
                                        disabled={isReadOnlyMode}
                                    />
                                </QuickFeedbackSection>
                                <QuickFeedbackSection title="家长配合建议" tone="parentSupport">
                                    <QuickButtonGroup
                                        options={parentSupportOptions}
                                        selectedValues={qaSelections.parentSupport}
                                        onToggle={(option) => toggleMultiQa("parentSupport", option)}
                                        customOptions={customQaOptions.parentSupport}
                                        onRemoveCustom={(option) => handleRemoveCustomQaOption("parentSupport", option)}
                                        disabled={isReadOnlyMode}
                                    />
                                    <CustomQaInput
                                        sectionKey="parentSupport"
                                        isOpen={customQaInputOpen.parentSupport}
                                        draftText={customQaDrafts.parentSupport}
                                        onDraftTextChange={handleCustomQaInputChange}
                                        onOpen={handleCustomQaInputOpen}
                                        onCancel={handleCustomQaInputCancel}
                                        onSubmit={handleAddCustomQaOption}
                                        disabled={isReadOnlyMode}
                                    />
                                </QuickFeedbackSection>
                            </>
                        )}
                        {currentStep === summaryStepIndex && (
                            <>
                        <WizardSummaryCard title="本节课记录" tone="lesson" collapsible defaultExpanded={false}>
                            <OutputRow label="学生">{displayStudentName}</OutputRow>
                            <OutputRow label="班级">{displayClassName || "班级待确认"}</OutputRow>
                            <OutputRow label="上课时间">{reportMeta.scheduleText || formatCourseTimeDisplay(reportMeta.courseTime) || "未带入"}</OutputRow>
                            <OutputRow label="出勤">{attendance || "未标记"}</OutputRow>
                            <OutputRow label="已选课堂内容">{selectedCourseSummary}</OutputRow>
                        </WizardSummaryCard>
                        <WizardSummaryCard title="学生表现" tone="performance" collapsible defaultExpanded={false}>
                            <OutputRow label="五维评分">{scoreSummary}</OutputRow>
                            <OutputRow label="完成情况">{safeReportText(reportGrowthFeedback.completion, isAttendanceExcused ? "本次未参与课堂训练" : "暂未选择完成情况")}</OutputRow>
                            <OutputRow label="表现好的地方">{safeReportText(reportGrowthFeedback.observedChange, isAttendanceExcused ? "本次未参与课堂训练" : "暂未选择表现记录")}</OutputRow>
                            <OutputRow label="需要加强">{improvementSummary}</OutputRow>
                            <OutputRow label="下次课小目标">{safeReportText(reportGrowthFeedback.nextGoal, isAttendanceExcused ? "本次未参与课堂训练" : "暂未选择下次目标")}</OutputRow>
                        </WizardSummaryCard>
                        {isInternalAdviceCardEnabled && (
                        <WizardSummaryCard title="老师下节课提醒 / 内部建议" tone="internal">
                            <OutputRow label="老师课后观察">{safeReportText(teacherObservationText, "暂未填写老师课后观察。")}</OutputRow>
                            <OutputRow label="教师内部建议卡">
                                {internalAdviceSummary || "暂未生成教师内部建议卡内容。"}
                            </OutputRow>
                            <OutputRow label="确认状态">
                                {internalAdviceNeedsReconfirmation
                                    ? "老师观察已修改，请返回第 3 步重新确认教师建议卡"
                                    : isInternalAdviceConfirmed
                                        ? "教师建议卡已确认"
                                        : "规则草稿，非 AI 生成，可返回第 3 步确认"}
                            </OutputRow>
                        </WizardSummaryCard>
                        )}
                        <WizardSummaryCard title="发给家长的内容" tone="parent" collapsible defaultExpanded={false}>
                            <OutputRow label="家长微信文案">{safeReportText(finalParentMessage, "暂未生成家长文案。")}</OutputRow>
                            <OutputRow label="成长报告 / 成长图片">下方保留现有家长可读版报告、微信复制和成长图片入口。</OutputRow>
                        </WizardSummaryCard>
                        <Button
                            type="button"
                            variant="outlined"
                            onClick={() => setSummaryDetailsExpanded((expanded) => !expanded)}
                            sx={{ ...touchButtonSx, alignSelf: 'stretch', borderRadius: `${teacherMobileTokens.radius.pill}px`, justifyContent: 'space-between', px: 2, color: teacherMobileTokens.colors.ink, borderColor: teacherMobileTokens.colors.border }}
                        >
                            <span>详细结果与成长报告</span>
                            <span aria-hidden="true">{summaryDetailsExpanded ? '收起' : '展开查看'}</span>
                        </Button>
                        {summaryDetailsExpanded && <>
                        <GrowthReportPreview
                            studentName={studentName}
                            selectedStudent={selectedStudent}
                            growthFeedback={reportGrowthFeedback}
                            behaviorRows={behaviorRows}
                            selectedCourseItems={reportCourseItems}
                            onCopyReport={copyGrowthReport}
                            reportMeta={reportMeta}
                            parentMessage={finalParentMessage}
                            parentDraftSource={parentDraftSource}
                            parentDraftWarnings={parentDraftWarnings}
                            aiDraftLoading={parentDraftLoading}
                            onGenerateAiDraft={generateAiParentDraft}
                            isOneMinuteSparseMode={isOneMinuteTrainingRecordFlow}
                            hideDetailCard={isOneMinuteTrainingRecordFlow}
                            onParentMessageChange={(value) => {
                                setParentMessageDraft(value);
                                setParentDraftSource("edited");
                                setParentDraftWarnings([]);
                            }}
                        />
                        {selectedStudent && (
                            <Stack spacing={1.25}>
                                <ScreenshotGrowthReportCard
                                    studentName={studentName}
                                    selectedStudent={selectedStudent}
                                    growthFeedback={reportGrowthFeedback}
                                    selectedCourseItems={reportCourseItems}
                                    scores={scores}
                                    visualRecords={visualRecords}
                                    teacherName={teacherName}
                                    organizationName={organizationName}
                                    reportMeta={reportMeta}
                                    exportRef={reportCardRef}
                                />
                                {studentId ? (
                                    <Paper variant="outlined" sx={{ p: 1.5, bgcolor: '#fff5f5', borderColor: '#ffd1d6' }}>
                                        <Typography variant="subtitle2" sx={{ mb: 1, color: '#8a3342' }}>
                                            可删除记录（最多展示最近 10 条）
                                        </Typography>
                                                {studentRecords.length > 0 ? (
                                                    <Stack spacing={0.75}>
                                                        {studentRecords.slice(0, 10).map((record) => {
                                                            const recordId = getRecordId(record);
                                                            const summary = getProgressRecordSummary(record);
                                                            return (
                                                                <Box
                                                                    key={recordId || record._id}
                                                                    sx={{
                                                                        display: 'grid',
                                                                        gridTemplateColumns: '1fr auto',
                                                                        gap: 0.85,
                                                                        alignItems: 'center',
                                                                    }}
                                                                >
                                                                    <Box sx={{ minWidth: 0 }}>
                                                                        <Typography variant="body2" sx={{ color: 'text.primary' }}>
                                                                            {resolveRecordDisplayDate(record)} · {record?.attendance?.status || '未标记'}
                                                                        </Typography>
                                                                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                            {summary}
                                                                        </Typography>
                                                                    </Box>
                                                                    <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", justifyContent: "flex-end" }}>
                                                                        <Button
                                                                            type="button"
                                                                            variant="outlined"
                                                                            onClick={() => enterReviewMode(record)}
                                                                            sx={touchButtonSx}
                                                                        >
                                                                            回看
                                                                        </Button>
                                                                        <Button
                                                                            type="button"
                                                                            variant="outlined"
                                                                            color="error"
                                                                            onClick={() => deleteProgressRecord(record)}
                                                                            disabled={deletingProgressId === recordId}
                                                                            sx={touchButtonSx}
                                                                        >
                                                                            {deletingProgressId === recordId ? <CircularProgress size={16} color="inherit" /> : "删除"}
                                                                        </Button>
                                                                    </Stack>
                                                                </Box>
                                                            );
                                                        })}
                                            </Stack>
                                        ) : (
                                            <Typography variant="body2" color="text.secondary">暂无可删除的课后反馈记录</Typography>
                                        )}
                                    </Paper>
                                ) : null}
                                    <Button
                                        type="button"
                                        variant="outlined"
                                        onClick={previewGrowthImage}
                                        disabled={savingImage}
                                        sx={[touchButtonSx, { alignSelf: { xs: 'stretch', sm: 'flex-start' } }]}
                                    >
                                    {savingImage ? <CircularProgress size={20} color="inherit" /> : "显示成长图片"}
                                </Button>
                                <TeacherStateNotice severity="info" title="成长图片保存提示">
                                    点击后会打开一张完整成长图片。老师在手机上长按图片保存到相册；如果当前手机或浏览器不支持长按保存，请使用系统截图作为备用保存方式。
                                </TeacherStateNotice>
                            </Stack>
                        )}
                        </>}
                            </>
                        )}
                        <Paper sx={{ ...teacherMobileActionBarSx, border: 'none', borderRadius: `${teacherMobileTokens.radius.card}px`, bgcolor: teacherMobileTokens.colors.surface, boxShadow: teacherMobileTokens.shadow }}>
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} justifyContent="space-between">
                                <Button
                                    type="button"
                                    variant="outlined"
                                    onClick={goToPreviousStep}
                                    disabled={isFirstWizardStep}
                                    sx={{ ...touchButtonSx, ...teacherMobileSecondaryButtonSx }}
                                >
                                    上一步
                                </Button>
                                <Button
                                    type="button"
                                    variant="contained"
                                    onClick={goToNextStep}
                                    disabled={isLastWizardStep}
                                    sx={{ ...touchButtonSx, ...teacherMobilePrimaryButtonSx }}
                                >
                                    下一步
                                </Button>
                                <Button
                                    type="submit"
                                    variant="contained"
                                    color="success"
                                    disabled={loading || isSavingRecord || isReadOnlyMode || !isLastWizardStep || hasPersistedCurrentLessonRecord}
                                    sx={{ ...touchButtonSx, ...teacherMobilePrimaryButtonSx, bgcolor: teacherMobileTokens.colors.successInk, '&:hover': { bgcolor: '#2d5a43' } }}
                                >
                                    {loading || isSavingRecord ? "保存中..." : (hasPersistedCurrentLessonRecord ? "已保存" : "保存记录")}
                                </Button>
                            </Stack>
                        </Paper>
                        <Button type="button" variant="outlined" onClick={handleSafeBack} sx={{ ...touchButtonSx, ...teacherMobileSecondaryButtonSx, alignSelf: { xs: 'stretch', sm: 'flex-start' } }}>返回</Button>
                    </Stack>
                </form>
            </StyledBox>
            <GlobalMobileNotice
                notice={notice}
                onClose={() => setNotice(prev => ({ ...prev, open: false }))}
            />
            <GrowthImagePreview
                dataUrl={previewImageUrl}
                onClose={() => setPreviewImageUrl("")}
            />
        </StyledContainer>
    );
};
export default TrainingRecord;
const StyledContainer = styled(Box)`
  padding: 2rem;
  display: flex;
  justify-content: center;
  width: 100%;
  max-width: 100%;
  overflow-x: hidden;

  @media (max-width: 600px) {
    padding: 0.75rem 0.25rem 1.5rem;
  }
`;

const StyledBox = styled(Box)`
  max-width: 700px;
  width: 100%;
  min-width: 0;
  padding: 30px 2rem;
  background: white;
  box-shadow: 0 10px 28px rgba(45, 52, 64, 0.07);
  border: 1px solid #e3e6ec;
  border-radius: 28px;
  overflow-x: hidden;

  & .MuiPaper-root {
    border-radius: 26px;
  }

  & .MuiOutlinedInput-root {
    border-radius: 18px;
    background: #ffffff;
  }

  & .MuiSelect-select {
    min-height: 1.4em;
  }

  @media (max-width: 600px) {
    padding: 18px 0.75rem;
    box-shadow: none;
    border-left: 0;
    border-right: 0;
    border-radius: 26px;
  }
`;
