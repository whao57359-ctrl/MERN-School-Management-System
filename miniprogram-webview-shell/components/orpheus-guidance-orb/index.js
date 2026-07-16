const normalizeMessage = (value) => String(value || "").trim();

const resolveMessage = (message, fallbackMessage) => (
  normalizeMessage(message) || normalizeMessage(fallbackMessage)
);

const buildAriaLabel = (message, expanded) => {
  if (!message) return "当前没有教学提示";
  return `${expanded ? "收起" : "打开"}教学提示：${message}`;
};

Component({
  properties: {
    message: { type: String, value: "" },
    fallbackMessage: { type: String, value: "" },
    autoExpand: { type: Boolean, value: true }
  },

  data: {
    resolvedMessage: "",
    expanded: false,
    hasMessage: false,
    logoAriaLabel: "当前没有教学提示",
    messageAriaLabel: "收起教学提示"
  },

  observers: {
    "message,fallbackMessage,autoExpand": function resolveGuidance(
      message,
      fallbackMessage,
      autoExpand
    ) {
      const resolvedMessage = resolveMessage(message, fallbackMessage);
      const hasMessage = Boolean(resolvedMessage);
      let expanded = hasMessage ? Boolean(this.data.expanded) : false;

      if (hasMessage && autoExpand && !this._didAutoExpand && !this._manuallyCollapsed) {
        expanded = true;
        this._didAutoExpand = true;
      }

      this.setData({
        resolvedMessage,
        hasMessage,
        expanded,
        logoAriaLabel: buildAriaLabel(resolvedMessage, expanded),
        messageAriaLabel: resolvedMessage ? `收起教学提示：${resolvedMessage}` : "收起教学提示"
      });
    }
  },

  lifetimes: {
    created() {
      this._didAutoExpand = false;
      this._manuallyCollapsed = false;
    }
  },

  methods: {
    setExpanded(expanded, manuallyCollapsed) {
      const nextExpanded = Boolean(expanded && this.data.hasMessage);
      this._manuallyCollapsed = Boolean(manuallyCollapsed);
      this.setData({
        expanded: nextExpanded,
        logoAriaLabel: buildAriaLabel(this.data.resolvedMessage, nextExpanded)
      });
    },
    handleLogoTap() {
      if (!this.data.hasMessage) return;
      const nextExpanded = !this.data.expanded;
      this.setExpanded(nextExpanded, !nextExpanded);
    },
    handleMessageTap() {
      if (!this.data.expanded) return;
      this.setExpanded(false, true);
    }
  }
});

module.exports = {
  buildAriaLabel,
  normalizeMessage,
  resolveMessage
};
