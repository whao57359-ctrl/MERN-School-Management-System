const LATIN_DANCES = ["恰恰", "伦巴", "桑巴", "斗牛", "牛仔"];
const LATIN_CATEGORIES = ["基本步", "复杂花步", "竞赛技巧", "竞技组合", "情绪表达", "音乐节奏"];
const FOUNDATION_CATEGORIES = ["站姿体态", "乐理常识", "节奏感", "协调性", "身体控制", "表达基础", "课堂习惯", "表现力与舞台感", "双人配合", "组合与成品舞"];
const PHYSICAL_CATEGORIES = ["静态体能", "动态体能", "舞蹈专项体能"];

const LATIN_ACTIONS = {
  恰恰: {
    基本步: ["时间步", "前进锁步", "后退锁步", "原地换重心"],
    复杂花步: ["纽约步", "手接手", "定点转", "阿里曼娜"],
    竞赛技巧: ["脚踝推地", "膝盖弹性", "胯部延迟", "重心速度"],
    竞技组合: ["基础组合", "短组合记忆", "动作衔接", "规定组合完成"],
    情绪表达: ["眼神方向", "手臂延展", "表情自信", "自信展示"],
    音乐节奏: ["2-3-4&1", "重音识别", "切分节奏", "动作与音乐同步"]
  },
  伦巴: {
    基本步: ["基本步", "库克拉恰", "前进走步", "后退走步"],
    复杂花步: ["纽约步", "手接手", "定点转", "螺旋转"],
    竞赛技巧: ["胯部延迟", "重心转移", "脚掌控制", "身体延展"],
    竞技组合: ["基础组合", "短组合记忆", "组合流畅度", "完整套路展示"],
    情绪表达: ["呼吸感", "眼神交流", "手臂线条", "亮相动作"],
    音乐节奏: ["慢快快", "重音识别", "延迟启动", "音乐停顿"]
  },
  桑巴: {
    基本步: ["基本弹动", "桑巴走步", "博塔佛戈", "沃尔塔"],
    复杂花步: ["影子博塔佛戈", "交叉沃尔塔", "桑巴锁步", "开式扭胯"],
    竞赛技巧: ["膝盖弹性", "身体反弹", "重心转换", "核心控制"],
    竞技组合: ["基础组合", "短组合记忆", "动作衔接", "规定组合完成"],
    情绪表达: ["身体弹性", "热情状态", "手臂打开", "自信展示"],
    音乐节奏: ["1 a 2", "弹动节奏", "重音识别", "连续节奏保持"]
  },
  斗牛: {
    基本步: ["斗牛基本步", "原地步", "行进步", "结束造型"],
    复杂花步: ["披风动作", "侧行造型", "转身造型", "螺旋转"],
    竞赛技巧: ["身体架型", "重心推进", "脚步力量", "线条控制"],
    竞技组合: ["基础组合", "造型展示段落", "完整套路展示", "结尾造型"],
    情绪表达: ["眼神坚定", "身体张力", "手臂线条", "结尾定格"],
    音乐节奏: ["进行曲节奏", "重音启动", "停顿造型", "段落变化"]
  },
  牛仔: {
    基本步: ["基本弹跳", "换步", "追步", "踢腿"],
    复杂花步: ["美式旋转", "鸡走步", "甩腿组合", "换位配合"],
    竞赛技巧: ["脚踝弹性", "膝盖放松", "快速换重心", "身体轻巧"],
    竞技组合: ["基础组合", "快节奏展示段落", "短组合记忆", "集体配合"],
    情绪表达: ["表情明亮", "动作俏皮", "手臂配合", "自信展示"],
    音乐节奏: ["快节奏跟拍", "弹跳节奏", "重音识别", "连续启动"]
  }
};

const FOUNDATION_ACTIONS = {
  站姿体态: ["站姿", "收腹", "立背", "肩膀放松", "头位", "手位"],
  乐理常识: ["强弱拍", "节拍数", "音乐段落", "起拍", "收拍", "重音"],
  节奏感: ["跟拍", "抢拍", "拖拍", "切分", "停顿", "动作与音乐同步"],
  协调性: ["手脚配合", "上下身配合", "方向转换", "左右协调", "动作连接"],
  身体控制: ["重心控制", "核心控制", "脚踝控制", "膝盖弹性", "旋转控制"],
  表达基础: ["敢发声", "敢展示", "敢看老师", "敢表演", "舞台自信"],
  课堂习惯: ["注意力", "听口令", "排队", "独立完成", "课堂纪律"],
  "表现力与舞台感": ["手位展示", "身体打开", "舞台站姿", "结尾定格", "自信展示"],
  双人配合: ["手位连接", "引带跟随", "距离保持", "转身配合", "等待与回应"],
  "组合与成品舞": ["短组合记忆", "动作衔接", "规定组合完成", "队形变化", "组合流畅度"]
};

const PHYSICAL_ACTIONS = {
  静态体能: ["平板支撑", "靠墙蹲", "静态保持", "核心保持", "控腿", "定点保持"],
  动态体能: ["跳跃", "跑动", "高抬腿", "开合跳", "快速移动", "连续练习"],
  舞蹈专项体能: ["核心力量", "脚踝力量", "爆发力", "转体控制", "连续组合耐力", "拉丁专项体能"]
};

const BRANCHES = [
  { key: "latin", label: "拉丁舞" },
  { key: "foundation", label: "舞蹈基础" },
  { key: "physical", label: "素质训练" }
];

const getCategories = (branch) => branch === "latin"
  ? LATIN_CATEGORIES
  : branch === "physical" ? PHYSICAL_CATEGORIES : FOUNDATION_CATEGORIES;

const getItems = (branch, dance, category) => {
  const names = branch === "latin"
    ? (LATIN_ACTIONS[dance]?.[category] || [])
    : branch === "physical" ? (PHYSICAL_ACTIONS[category] || []) : (FOUNDATION_ACTIONS[category] || []);
  return names.map((name) => ({
    id: [branch, dance || "shared", category, name].join("|"),
    branch,
    dance: branch === "latin" ? dance : "",
    category,
    name
  }));
};

const buildSelectionFromRecord = (record = {}) => {
  const selections = [];
  const seen = new Set();
  const add = (item) => {
    if (!item?.name) return;
    const key = [item.branch, item.dance, item.category, item.name].join("|");
    if (seen.has(key)) return;
    seen.add(key);
    selections.push({ ...item, id: item.id || `saved|${key}` });
  };
  (Array.isArray(record.actions) ? record.actions : []).forEach((action) => {
    const name = String(action?.name || "").trim();
    const dance = String(action?.danceType || "").trim();
    const category = String(action?.category || "").trim();
    const preset = ["latin", "foundation", "physical"].flatMap((branch) => (
      getCategories(branch).flatMap((candidateCategory) => (
        (branch === "latin" ? LATIN_DANCES : [""]).flatMap((candidateDance) => getItems(branch, candidateDance, candidateCategory))
      ))
    )).find((item) => item.name === name && (!dance || item.dance === dance) && (!category || item.category === category));
    add(preset || { branch: dance && LATIN_DANCES.includes(dance) ? "latin" : "foundation", dance, category, name });
  });
  (Array.isArray(record.fitnessItems) ? record.fitnessItems : []).forEach((name) => {
    const preset = PHYSICAL_CATEGORIES.flatMap((category) => getItems("physical", "", category)).find((item) => item.name === name);
    add(preset || { branch: "physical", dance: "", category: "素质训练", name: String(name || "").trim() });
  });
  return selections;
};

const buildLessonContentPayload = (selections = []) => ({
  danceTypes: [...new Set(selections.filter((item) => item.branch === "latin" && item.dance).map((item) => item.dance))],
  actions: selections.map((item) => ({ name: item.name, danceType: item.dance || "", category: item.category || "" })),
  fitnessItems: [...new Set(selections.filter((item) => item.branch === "physical").map((item) => item.name))]
});

// This is deliberately a count of selected training items, not a duration split.
// ClassSessionReport does not contain reliable per-item minutes.
const buildLessonComposition = (record = {}) => {
  const counts = { latin: 0, foundation: 0, physical: 0 };
  buildSelectionFromRecord(record).forEach((item) => {
    if (Object.prototype.hasOwnProperty.call(counts, item.branch)) counts[item.branch] += 1;
  });
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return {
    total,
    items: [
      { key: "latin", label: "舞蹈动作", value: counts.latin },
      { key: "foundation", label: "舞蹈基本功", value: counts.foundation },
      { key: "physical", label: "素质训练", value: counts.physical }
    ]
  };
};

module.exports = {
  BRANCHES,
  LATIN_DANCES,
  getCategories,
  getItems,
  buildSelectionFromRecord,
  buildLessonContentPayload,
  buildLessonComposition
};
