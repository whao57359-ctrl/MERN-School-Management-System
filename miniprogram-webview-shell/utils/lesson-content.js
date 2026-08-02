const LATIN_DANCES = ["恰恰", "伦巴", "桑巴", "斗牛", "牛仔"];
const LATIN_CATEGORIES = ["基本步", "复杂花步", "竞赛技巧", "竞技组合", "情绪表达", "音乐节奏"];
const FOUNDATION_CATEGORIES = ["站姿体态", "乐理常识", "节奏感", "协调性", "身体控制", "表达基础", "胯位", "软开", "课堂习惯", "表现力与舞台感", "双人配合", "组合与成品舞"];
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
  胯位: ["平胯", "开式位", "闭式位"],
  软开: ["肩", "腰", "腿", "胯"],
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

const makeMenuItem = ({ primary, secondary, branch, dance = "", category, name, source = "" }) => ({
  id: [branch, dance || "shared", category, name].join("|"),
  primary,
  secondary,
  branch,
  dance: branch === "latin" ? dance : "",
  category,
  name,
  source: source || dance || category
});

const menuItems = ({ primary, secondary, branch, dance = "", category, names, source = "" }) => (
  (names || getItems(branch, dance, category).map((item) => item.name)).map((name) => makeMenuItem({
    primary,
    secondary,
    branch,
    dance,
    category,
    name,
    source
  }))
);

const latinMenuItems = (primary, secondary, dance, category, names) => (
  menuItems({ primary, secondary, branch: "latin", dance, category, names, source: dance })
);

const foundationMenuItems = (primary, secondary, category, names, source = "") => (
  menuItems({ primary, secondary, branch: "foundation", category, names, source })
);

const physicalMenuItems = (primary, secondary, category, names) => (
  menuItems({ primary, secondary, branch: "physical", category, names, source: category })
);

const mergeMenuItems = (...groups) => groups.flat();

// Storage fields (branch/dance/category/name) intentionally keep the existing lesson payload shape.
// primary/secondary/source are presentation-only and never reach the backend contract.
const TRAINING_MENU = [
  {
    key: "body",
    label: "身体基础",
    secondary: [
      {
        key: "line",
        label: "站姿线条",
        items: mergeMenuItems(
          foundationMenuItems("body", "line", "站姿体态", ["站姿", "收腹", "立背", "肩膀放松", "头位"]),
          foundationMenuItems("body", "line", "身体控制", ["重心控制"])
        )
      },
      {
        key: "hands",
        label: "手位",
        items: mergeMenuItems(
          foundationMenuItems("body", "hands", "站姿体态", ["手位"]),
          foundationMenuItems("body", "hands", "表现力与舞台感", ["手位展示"])
        )
      },
      {
        key: "feet",
        label: "脚位",
        items: foundationMenuItems("body", "feet", "身体控制", ["脚踝控制", "旋转控制"])
      },
      {
        key: "hips",
        label: "胯位",
        items: foundationMenuItems("body", "hips", "胯位")
      },
      {
        key: "stretch",
        label: "软开",
        items: foundationMenuItems("body", "stretch", "软开")
      },
      {
        key: "fitness",
        label: "体能",
        items: mergeMenuItems(
          foundationMenuItems("body", "fitness", "身体控制", ["核心控制", "膝盖弹性"]),
          physicalMenuItems("body", "fitness", "静态体能"),
          physicalMenuItems("body", "fitness", "动态体能"),
          physicalMenuItems("body", "fitness", "舞蹈专项体能"),
          latinMenuItems("body", "fitness", "桑巴", "竞赛技巧", ["核心控制"])
        )
      }
    ]
  },
  {
    key: "dance",
    label: "舞步",
    secondary: [
      {
        key: "rumba",
        label: "伦巴",
        items: mergeMenuItems(
          latinMenuItems("dance", "rumba", "伦巴", "基本步"),
          latinMenuItems("dance", "rumba", "伦巴", "复杂花步"),
          latinMenuItems("dance", "rumba", "伦巴", "竞赛技巧", ["重心转移", "脚掌控制"])
        )
      },
      {
        key: "cha",
        label: "恰恰",
        items: mergeMenuItems(
          latinMenuItems("dance", "cha", "恰恰", "基本步"),
          latinMenuItems("dance", "cha", "恰恰", "复杂花步"),
          latinMenuItems("dance", "cha", "恰恰", "竞赛技巧", ["重心速度"])
        )
      },
      {
        key: "jive",
        label: "牛仔",
        items: mergeMenuItems(
          latinMenuItems("dance", "jive", "牛仔", "基本步"),
          latinMenuItems("dance", "jive", "牛仔", "复杂花步"),
          latinMenuItems("dance", "jive", "牛仔", "竞赛技巧"),
          latinMenuItems("dance", "jive", "牛仔", "情绪表达", ["动作俏皮", "手臂配合"])
        )
      },
      {
        key: "samba",
        label: "桑巴",
        items: mergeMenuItems(
          latinMenuItems("dance", "samba", "桑巴", "基本步"),
          latinMenuItems("dance", "samba", "桑巴", "复杂花步"),
          latinMenuItems("dance", "samba", "桑巴", "竞赛技巧", ["膝盖弹性", "身体反弹", "重心转换"]),
          latinMenuItems("dance", "samba", "桑巴", "情绪表达", ["身体弹性", "热情状态"])
        )
      },
      {
        key: "paso",
        label: "斗牛",
        items: mergeMenuItems(
          latinMenuItems("dance", "paso", "斗牛", "基本步"),
          latinMenuItems("dance", "paso", "斗牛", "复杂花步"),
          latinMenuItems("dance", "paso", "斗牛", "竞赛技巧"),
          latinMenuItems("dance", "paso", "斗牛", "情绪表达")
        )
      }
    ]
  },
  {
    key: "performance",
    label: "组合与表现",
    secondary: [
      {
        key: "combo",
        label: "组合",
        items: mergeMenuItems(
          latinMenuItems("performance", "combo", "伦巴", "竞技组合"),
          latinMenuItems("performance", "combo", "恰恰", "竞技组合"),
          latinMenuItems("performance", "combo", "牛仔", "竞技组合", ["基础组合", "快节奏展示段落", "短组合记忆"]),
          [makeMenuItem({ primary: "performance", secondary: "combo", branch: "latin", dance: "牛仔", category: "竞技组合", name: "规定组合完成", source: "牛仔" })],
          latinMenuItems("performance", "combo", "桑巴", "竞技组合"),
          latinMenuItems("performance", "combo", "斗牛", "竞技组合"),
          foundationMenuItems("performance", "combo", "双人配合")
        )
      },
      {
        key: "show",
        label: "表演舞",
        items: mergeMenuItems(
          foundationMenuItems("performance", "show", "组合与成品舞", undefined, "成品舞"),
          foundationMenuItems("performance", "show", "表现力与舞台感", ["身体打开", "舞台站姿", "结尾定格", "自信展示"])
        )
      },
      {
        key: "music",
        label: "音乐",
        items: mergeMenuItems(
          foundationMenuItems("performance", "music", "乐理常识"),
          foundationMenuItems("performance", "music", "节奏感"),
          latinMenuItems("performance", "music", "伦巴", "音乐节奏"),
          latinMenuItems("performance", "music", "恰恰", "音乐节奏"),
          latinMenuItems("performance", "music", "牛仔", "音乐节奏"),
          latinMenuItems("performance", "music", "桑巴", "音乐节奏"),
          latinMenuItems("performance", "music", "斗牛", "音乐节奏"),
          latinMenuItems("performance", "music", "伦巴", "情绪表达", ["呼吸感"])
        )
      },
      {
        key: "expression",
        label: "表情",
        items: foundationMenuItems("performance", "expression", "表达基础", ["敢发声", "敢展示", "敢看老师", "敢表演"], "表现力与舞台感")
      }
    ]
  }
];

const getMenuPrimaryOptions = () => TRAINING_MENU.map(({ key, label }) => ({ key, label }));
const getMenuSecondaryOptions = (primary) => (
  TRAINING_MENU.find((item) => item.key === primary)?.secondary.map(({ key, label }) => ({ key, label })) || []
);
const getMenuItems = (primary, secondary) => {
  const items = TRAINING_MENU.find((item) => item.key === primary)?.secondary
    .find((item) => item.key === secondary)?.items || [];
  const nameCounts = items.reduce((counts, item) => ({
    ...counts,
    [item.name]: (counts[item.name] || 0) + 1
  }), {});
  return items.map((item) => ({
    ...item,
    displayName: nameCounts[item.name] > 1 ? `${item.source} · ${item.name}` : item.name
  }));
};
const getMenuLabels = (primary, secondary = "") => {
  const primaryItem = TRAINING_MENU.find((item) => item.key === primary);
  const secondaryItem = primaryItem?.secondary.find((item) => item.key === secondary);
  return {
    primary: primaryItem?.label || "",
    secondary: secondaryItem?.label || ""
  };
};
const getMenuCustomScope = (primary, secondary) => {
  const firstItem = getMenuItems(primary, secondary)[0];
  return firstItem ? {
    branch: firstItem.branch,
    dance: firstItem.dance,
    category: firstItem.category
  } : null;
};
// A compact presentation menu can join several existing storage categories.
// Read their existing custom libraries together, but create a new custom item
// in the first existing scope so no new storage category is introduced.
const getMenuCustomScopes = (primary, secondary) => {
  const scopes = new Map();
  getMenuItems(primary, secondary).forEach(({ branch, dance, category }) => {
    const scope = { branch, dance, category };
    const key = [scope.branch, scope.dance || "shared", scope.category].join("|");
    if (!scopes.has(key)) scopes.set(key, scope);
  });
  return [...scopes.values()];
};
const getAllMenuItems = () => TRAINING_MENU.flatMap((primary) => primary.secondary.flatMap((secondary) => secondary.items));

const buildSelectionFromRecord = (record = {}) => {
  const selections = [];
  const seen = new Set();
  const currentMenuItems = getAllMenuItems();
  const add = (item) => {
    if (!item?.name) return;
    const key = [item.branch, item.dance, item.category, item.name].join("|");
    if (seen.has(key)) return;
    seen.add(key);
    selections.push({ ...item, id: item.id || `saved|${key}` });
  };
  const findCurrentMenuItem = ({ name, dance, category }) => currentMenuItems.find((item) => (
    item.name === name
    && (!dance || item.dance === dance)
    && (!category || item.category === category)
  ));
  const legacyItem = ({ name, dance, category, branch }) => ({
    id: `saved|${[branch, dance || "shared", category || "历史训练内容", name].join("|")}`,
    branch,
    dance,
    category: category || "历史训练内容",
    name,
    legacy: true,
    source: "历史保留"
  });
  (Array.isArray(record.actions) ? record.actions : []).forEach((action) => {
    const name = String(action?.name || "").trim();
    const dance = String(action?.danceType || "").trim();
    const category = String(action?.category || "").trim();
    if (!name) return;
    const preset = findCurrentMenuItem({ name, dance, category });
    add(preset || legacyItem({
      branch: dance && LATIN_DANCES.includes(dance) ? "latin" : "foundation",
      dance,
      category,
      name
    }));
  });
  (Array.isArray(record.fitnessItems) ? record.fitnessItems : []).forEach((name) => {
    const normalizedName = String(name || "").trim();
    if (!normalizedName) return;
    const preset = findCurrentMenuItem({ name: normalizedName, dance: "", category: "" });
    add(preset || legacyItem({ branch: "physical", dance: "", category: "素质训练", name: normalizedName }));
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
  getMenuPrimaryOptions,
  getMenuSecondaryOptions,
  getMenuItems,
  getMenuLabels,
  getMenuCustomScope,
  getMenuCustomScopes,
  buildSelectionFromRecord,
  buildLessonContentPayload,
  buildLessonComposition
};
