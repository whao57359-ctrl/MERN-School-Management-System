const COLORS = Object.freeze({
  brandPrimary: "#258DA8",
  brandPrimaryDark: "#1F748B",
  brandPrimarySoft: "#EAF4F6",
  growthCoral: "#F18F7E",
  growthCoralSoft: "#FFF0EC",
  textPrimary: "#17262D",
  textSecondary: "#53656D",
  textMuted: "#84939A",
  surface: "#FFFFFF",
  background: "#F5F7F8",
  border: "#DCE5E8",
  complete: "#2F8F6B",
  pending: "#B8791A",
  danger: "#C35A5A",
  info: "#258DA8"
});

const OBJECT_COLOR_PRESETS = Object.freeze([
  { key: "brand", label: "ORPHEUS 青蓝", accent: "#258DA8", surface: "#EAF4F6" },
  { key: "indigo", label: "靛青", accent: "#6574B9", surface: "#EEF0FA" },
  { key: "sage", label: "鼠尾草", accent: "#5E8B72", surface: "#EDF4EF" },
  { key: "amber", label: "琥珀", accent: "#B57A27", surface: "#FFF4DF" },
  { key: "violet", label: "紫灰", accent: "#846B95", surface: "#F4EFF6" },
  { key: "brick", label: "砖棕", accent: "#A36F5F", surface: "#F8EFEC" },
  { key: "slate", label: "石板蓝", accent: "#607A86", surface: "#EEF3F5" }
]);

const TYPE_SCALE = Object.freeze({
  metric: { size: 42, weight: 600 },
  pageTitle: { size: 36, weight: 600 },
  sectionTitle: { size: 31, weight: 600 },
  body: { size: 28, weight: 500 },
  helper: { size: 24, weight: 400 },
  primaryButton: { size: 30, weight: 600 }
});

const LAYOUT = Object.freeze({
  pageInset: 24,
  touchMinHeight: 88,
  cardRadius: 22,
  primaryButtonRadius: 22,
  safeAreaBottom: "env(safe-area-inset-bottom)"
});

module.exports = {
  COLORS,
  OBJECT_COLOR_PRESETS,
  TYPE_SCALE,
  LAYOUT
};
