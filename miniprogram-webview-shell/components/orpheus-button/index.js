const BUTTON_VARIANTS = Object.freeze([
  "primary",
  "secondary",
  "danger",
  "text",
  "success-state",
  "failure",
  "icon"
]);

Component({
  options: {
    multipleSlots: true
  },

  properties: {
    variant: { type: String, value: "primary" },
    label: { type: String, value: "" },
    loadingLabel: { type: String, value: "处理中" },
    disabled: { type: Boolean, value: false },
    loading: { type: Boolean, value: false },
    block: { type: Boolean, value: false },
    hasIcon: { type: Boolean, value: false },
    iconOnly: { type: Boolean, value: false },
    ariaLabel: { type: String, value: "" },
    formType: { type: String, value: "" },
    openType: { type: String, value: "" }
  },

  data: {
    resolvedVariant: "primary",
    resolvedLabel: "",
    resolvedAriaLabel: "按钮",
    isDisabled: false
  },

  observers: {
    "variant,label,loadingLabel,disabled,loading,iconOnly,ariaLabel": function resolveButton(
      variant,
      label,
      loadingLabel,
      disabled,
      loading,
      iconOnly,
      ariaLabel
    ) {
      const resolvedVariant = iconOnly
        ? "icon"
        : (BUTTON_VARIANTS.includes(variant) ? variant : "primary");
      const resolvedLabel = label;
      const idleAriaLabel = ariaLabel || resolvedLabel || (iconOnly ? "图标按钮" : "按钮");
      const resolvedAriaLabel = loading
        ? [idleAriaLabel, loadingLabel || "处理中"].filter(Boolean).join("，")
        : idleAriaLabel;
      this.setData({
        resolvedVariant,
        resolvedLabel,
        resolvedAriaLabel,
        isDisabled: Boolean(disabled || loading)
      });
    }
  },

  methods: {
    handlePress() {
      if (this.data.isDisabled) return;
      this.triggerEvent("press", { variant: this.data.resolvedVariant });
    }
  }
});

module.exports = {
  BUTTON_VARIANTS
};
