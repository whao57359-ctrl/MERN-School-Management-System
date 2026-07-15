const STORAGE_PREFIX = "teacherCustomCourseActions:v1";
const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 12;

const storageKey = (teacherId) => `${STORAGE_PREFIX}:${String(teacherId || "anonymous")}`;
const normalizeName = (value) => String(value || "").trim().replace(/\s+/g, " ");
const scopeKey = ({ branch, dance, category } = {}) => [
  String(branch || ""),
  branch === "latin" ? String(dance || "") : "shared",
  String(category || "")
].join("|");

const buildItem = ({ branch, dance, category, name } = {}) => ({
  id: `custom|${scopeKey({ branch, dance, category })}|${encodeURIComponent(name)}`,
  branch: String(branch || ""),
  dance: branch === "latin" ? String(dance || "") : "",
  category: String(category || ""),
  name,
  custom: true
});

const readLibrary = (teacherId) => {
  if (typeof wx === "undefined" || typeof wx.getStorageSync !== "function") return {};
  try {
    const value = wx.getStorageSync(storageKey(teacherId));
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch (error) {
    return {};
  }
};

const writeLibrary = (teacherId, library) => {
  if (!teacherId || typeof wx === "undefined" || typeof wx.setStorageSync !== "function") return false;
  try {
    wx.setStorageSync(storageKey(teacherId), library);
    return true;
  } catch (error) {
    return false;
  }
};

const getCustomCourseActions = ({ teacherId, branch, dance, category } = {}) => {
  if (!teacherId || !branch || !category) return [];
  const names = readLibrary(teacherId)[scopeKey({ branch, dance, category })];
  return (Array.isArray(names) ? names : [])
    .map(normalizeName)
    .filter(Boolean)
    .map((name) => buildItem({ branch, dance, category, name }));
};

const addCustomCourseAction = ({ teacherId, branch, dance, category, name, presetNames = [] } = {}) => {
  const normalizedName = normalizeName(name);
  if (!teacherId || !branch || !category) return { ok: false, reason: "scope" };
  if (normalizedName.length < MIN_NAME_LENGTH || normalizedName.length > MAX_NAME_LENGTH) {
    return { ok: false, reason: "length" };
  }
  const library = readLibrary(teacherId);
  const key = scopeKey({ branch, dance, category });
  const current = (Array.isArray(library[key]) ? library[key] : []).map(normalizeName).filter(Boolean);
  const comparable = [...current, ...(Array.isArray(presetNames) ? presetNames : [])]
    .map((item) => normalizeName(item).toLocaleLowerCase());
  if (comparable.includes(normalizedName.toLocaleLowerCase())) return { ok: false, reason: "duplicate" };
  if (!writeLibrary(teacherId, { ...library, [key]: [...current, normalizedName] })) {
    return { ok: false, reason: "storage" };
  }
  return { ok: true, item: buildItem({ branch, dance, category, name: normalizedName }) };
};

const deleteCustomCourseAction = ({ teacherId, branch, dance, category, itemId } = {}) => {
  if (!teacherId || !branch || !category || !itemId) return false;
  const library = readLibrary(teacherId);
  const key = scopeKey({ branch, dance, category });
  const current = (Array.isArray(library[key]) ? library[key] : []).map(normalizeName).filter(Boolean);
  const next = current.filter((name) => buildItem({ branch, dance, category, name }).id !== itemId);
  if (next.length === current.length) return false;
  const updated = { ...library };
  if (next.length) updated[key] = next;
  else delete updated[key];
  return writeLibrary(teacherId, updated);
};

module.exports = {
  MIN_NAME_LENGTH,
  MAX_NAME_LENGTH,
  getCustomCourseActions,
  addCustomCourseAction,
  deleteCustomCourseAction
};
