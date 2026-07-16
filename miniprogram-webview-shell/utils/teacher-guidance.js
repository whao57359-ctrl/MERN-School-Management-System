const normalizeCount = (value) => {
  const count = Number(value);
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
};

const buildTeacherGuidance = ({ page, loading = false, error = "", count = 0, completed = false } = {}) => {
  if (error || loading) return "";
  const total = normalizeCount(count);
  if (page === "schedule") {
    return total
      ? `当前日期有 ${total} 节课。先看清课程节奏，给备课和课后回看都留一点从容。`
      : "当前日期暂时没有排课，可以安心整理备课思路。";
  }
  if (page === "classes") {
    return total
      ? `熟悉每个班的节奏，会让备课更从容。当前有 ${total} 个本人班级。`
      : "当前还没有可用班级，班级建立后再慢慢熟悉每个孩子。";
  }
  if (page === "growth") {
    return total
      ? `每一条真实记录，都在帮助你更耐心地理解孩子。已读取 ${total} 份成长记录。`
      : "暂时没有真实成长记录；从一次具体观察开始就很好。";
  }
  if (page === "profile") {
    return total
      ? `稳定记录、持续回看，会让教学更有把握。当前账号已关联 ${total} 个班级。`
      : "账号资料已经读取；从下一节真实记录开始，慢慢积累教学把握。";
  }
  if (page === "review-list") {
    return total
      ? `先看见孩子这一节课的努力，再记录需要引导的地方。本节课有 ${total} 名学员。`
      : "本节课暂时没有可记录学员，请先确认班级与课次。";
  }
  if (page === "training-record") {
    return completed
      ? "这份真实记录已经安全回读，下一次引导会更有依据。"
      : "慢一点观察，多一点耐心；只记录这个孩子在本节课的真实表现。";
  }
  return "";
};

module.exports = { buildTeacherGuidance };
