const STATE_TYPES = Object.freeze(["empty", "error", "success", "info"]);
const STATE_TITLES = Object.freeze({
  empty: "暂无数据",
  error: "加载失败",
  success: "操作完成",
  info: "提示"
});

Component({
  properties: {
    type: { type: String, value: "info" },
    mode: { type: String, value: "card" },
    title: { type: String, value: "" },
    body: { type: String, value: "" },
    actionLabel: { type: String, value: "" },
    actionVariant: { type: String, value: "secondary" },
    loading: { type: Boolean, value: false },
    showIcon: { type: Boolean, value: true }
  },

  data: {
    resolvedType: "info",
    resolvedMode: "card",
    resolvedTitle: "提示",
    accessibilityRole: "status",
    accessibilityLabel: "提示"
  },

  observers: {
    "type,mode,title,body,loading": function resolveState(type, mode, title, body, loading) {
      const resolvedType = STATE_TYPES.includes(type) ? type : "info";
      const resolvedTitle = loading ? "正在加载" : (title || STATE_TITLES[resolvedType]);
      this.setData({
        resolvedType,
        resolvedMode: mode === "inline" ? "inline" : "card",
        resolvedTitle,
        accessibilityRole: resolvedType === "error" ? "alert" : "status",
        accessibilityLabel: [resolvedTitle, body].filter(Boolean).join("。")
      });
    }
  },

  methods: {
    handleAction() {
      if (this.data.loading) return;
      this.triggerEvent("action", { type: this.data.resolvedType });
    }
  }
});

module.exports = {
  STATE_TYPES
};
