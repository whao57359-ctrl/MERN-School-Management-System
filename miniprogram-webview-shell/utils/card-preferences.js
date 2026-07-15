const { COLORS, OBJECT_COLOR_PRESETS } = require("./orpheus-ui");

const STORAGE_PREFIX = "orpheus_ui_color_v1";
const LEGACY_STORAGE_PREFIX = "teacherCardPreferences:v1";

const CARD_COLOR_PRESETS = OBJECT_COLOR_PRESETS.map((item) => ({
  ...item,
  swatch: item.accent,
  background: item.surface,
  border: COLORS.border
}));

const LEGACY_COLOR_KEYS = Object.freeze({
  ocean: "brand",
  coral: "brick",
  mint: "sage",
  amber: "amber",
  violet: "violet",
  slate: "slate"
});

const ENTITY_TYPES = ["class", "private", "student"];
const presetByKey = (key) => CARD_COLOR_PRESETS.find((item) => item.key === key) || null;
const storageKey = (teacherId, prefix = STORAGE_PREFIX) => `${prefix}:${String(teacherId || "anonymous")}`;

const defaultPreset = () => CARD_COLOR_PRESETS[0];

const normalizePreferenceKeys = (preferences = {}) => ENTITY_TYPES.reduce((result, type) => {
  const entries = preferences?.[type];
  if (!entries || typeof entries !== "object") return result;
  result[type] = Object.fromEntries(Object.entries(entries).map(([entityId, colorKey]) => (
    [entityId, LEGACY_COLOR_KEYS[colorKey] || colorKey]
  )));
  return result;
}, {});

const readPreferences = (teacherId) => {
  if (typeof wx === "undefined" || typeof wx.getStorageSync !== "function") return {};
  try {
    const value = wx.getStorageSync(storageKey(teacherId));
    if (value && typeof value === "object" && Object.keys(value).length > 0) {
      return normalizePreferenceKeys(value);
    }
    const legacy = wx.getStorageSync(storageKey(teacherId, LEGACY_STORAGE_PREFIX));
    return legacy && typeof legacy === "object" ? normalizePreferenceKeys(legacy) : {};
  } catch (error) {
    return {};
  }
};

const getCardPalette = ({ teacherId, type, entityId, fallbackSeed = "" } = {}) => {
  const preferences = readPreferences(teacherId);
  const savedKey = ENTITY_TYPES.includes(type) ? preferences?.[type]?.[String(entityId || "")] : "";
  return presetByKey(savedKey) || defaultPreset();
};

const resetCardPreference = ({ teacherId, type, entityId } = {}) => {
  if (!teacherId || !ENTITY_TYPES.includes(type) || !entityId) return false;
  if (typeof wx === "undefined" || typeof wx.setStorageSync !== "function") return false;
  try {
    const preferences = readPreferences(teacherId);
    const typePreferences = { ...(preferences[type] || {}) };
    delete typePreferences[String(entityId)];
    wx.setStorageSync(storageKey(teacherId), {
      ...preferences,
      [type]: typePreferences
    });
    return true;
  } catch (error) {
    return false;
  }
};

const saveCardPreference = ({ teacherId, type, entityId, colorKey } = {}) => {
  if (!teacherId || !ENTITY_TYPES.includes(type) || !entityId || !presetByKey(colorKey)) return false;
  if (typeof wx === "undefined" || typeof wx.setStorageSync !== "function") return false;
  try {
    const preferences = readPreferences(teacherId);
    const next = {
      ...preferences,
      [type]: {
        ...(preferences[type] || {}),
        [String(entityId)]: colorKey
      }
    };
    wx.setStorageSync(storageKey(teacherId), next);
    return true;
  } catch (error) {
    return false;
  }
};

const getColorOptions = () => CARD_COLOR_PRESETS.map((item) => ({
  ...item,
  swatchStyle: `background-color: ${item.swatch};`
}));

const getCardStyle = (palette) => (
  `--entity-accent: ${palette.accent}; background-color: ${palette.background}; border-color: ${palette.border};`
);

module.exports = {
  CARD_COLOR_PRESETS,
  getCardPalette,
  getColorOptions,
  getCardStyle,
  resetCardPreference,
  saveCardPreference
};
