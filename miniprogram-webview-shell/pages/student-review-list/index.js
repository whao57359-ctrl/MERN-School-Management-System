const {
  ERROR_CODES,
  getTeacherSession,
  getMatchingLessonContext,
  saveLessonContext,
  teacherRequest
} = require("../../utils/teacher-request");
const { getCardPalette, getCardStyle } = require("../../utils/card-preferences");
const { buildTeacherGuidance } = require("../../utils/teacher-guidance");

const getEntityId = (value) => String(value?._id || value?.id || value || "");
const buildLessonKey = ({ classId, lessonDate, startTime, endTime } = {}) => (
  ["native-v1", classId, lessonDate, startTime, endTime].map((value) => String(value || "")).join("|")
);
const buildCourseTime = ({ lessonDate, startTime } = {}) => (
  /^\d{4}-\d{2}-\d{2}$/.test(lessonDate || "") && /^\d{2}:\d{2}$/.test(startTime || "")
    ? `${lessonDate}T${startTime}:00+08:00`
    : ""
);

const errorMessage = (error, fallback) => ({
  [ERROR_CODES.SESSION_EXPIRED]: "登录状态已失效，请返回课表重新登录。",
  [ERROR_CODES.FORBIDDEN]: "当前老师无权查看该班级或课次。",
  [ERROR_CODES.NETWORK_ERROR]: "学员状态暂时无法同步，请检查网络后重试。"
}[error?.code] || error?.payload?.message || fallback);

Page({
  data: {
    classId: "",
    lessonDate: "",
    startTime: "",
    endTime: "",
    lessonTimeText: "",
    className: "",
    loading: true,
    error: "",
    studentCards: [],
    completedCount: 0,
    pendingCount: 0,
    guidanceText: ""
  },

  onLoad(options) {
    wx.setNavigationBarTitle({ title: "点评学员" });
    const classId = String(options?.classId || "");
    const lessonContext = getMatchingLessonContext(options);
    if (!classId || !lessonContext || lessonContext.classId !== classId) {
      this.setData({ loading: false, error: "请先从课表进入具体班级课次并保存班级记录。" });
      return;
    }
    saveLessonContext(lessonContext);
    this.setData({
      classId,
      lessonDate: lessonContext.lessonDate,
      startTime: lessonContext.startTime,
      endTime: lessonContext.endTime,
      lessonTimeText: `${lessonContext.startTime}-${lessonContext.endTime}`
    });
  },

  onShow() {
    if (this.data.classId) this.loadReviewList();
  },

  async loadReviewList() {
    const session = getTeacherSession();
    if (!session?.teacher?.id) {
      this.setData({ loading: false, error: "登录状态已失效，请返回课表重新登录。" });
      return;
    }
    this.setData({ loading: true, error: "" });
    try {
      const [classResponse, studentResponse, progressResponse, reportResponse] = await Promise.all([
        teacherRequest({ path: `/DanceClass/${encodeURIComponent(this.data.classId)}` }),
        teacherRequest({ path: `/DanceClass/Students/${encodeURIComponent(this.data.classId)}` }),
        teacherRequest({ path: `/Teacher/DanceClass/${encodeURIComponent(this.data.classId)}/StudentProgress` }),
        teacherRequest({ path: `/Teacher/ClassSessionReports/${encodeURIComponent(session.teacher.id)}?reportDate=${encodeURIComponent(this.data.lessonDate)}` })
      ]);
      const lessonKey = buildLessonKey(this.data);
      const reports = Array.isArray(reportResponse.data?.data) ? reportResponse.data.data : [];
      const classReport = reports.find((item) => (
        getEntityId(item?.danceClass) === this.data.classId && item?.lessonKey === lessonKey
      ));
      if (!classReport) {
        this.setData({ loading: false, error: "本节班级记录尚未保存，请返回班级页先完成班级记录。" });
        return;
      }
      const courseTime = buildCourseTime(this.data);
      const records = Array.isArray(progressResponse.data?.records) ? progressResponse.data.records : [];
      const completedStudentIds = new Set(records.filter((record) => (
        getEntityId(record?.classLessonRecordId) === getEntityId(classReport)
        && Date.parse(record?.courseTime || "") === Date.parse(courseTime)
      )).map((record) => getEntityId(record?.student)).filter(Boolean));
      const students = Array.isArray(studentResponse.data) ? studentResponse.data : [];
      const studentCards = students.map((student) => {
        const id = getEntityId(student);
        const name = student?.name || "学生";
        const completed = completedStudentIds.has(id);
        const palette = getCardPalette({ teacherId: session.teacher.id, type: "student", entityId: id, fallbackSeed: id || name });
        return {
          id,
          name,
          initial: name.slice(0, 1),
          avatarColor: palette.swatch,
          cardStyle: getCardStyle(palette),
          completed,
          statusText: completed ? "已点评" : "待点评"
        };
      }).filter((student) => student.id);
      const completedCount = studentCards.filter((student) => student.completed).length;
      this.setData({
        loading: false,
        error: "",
        className: classResponse.data?.danceClassName || classReport.className || "未命名班级",
        studentCards,
        completedCount,
        pendingCount: studentCards.length - completedCount,
        guidanceText: buildTeacherGuidance({ page: "review-list", count: studentCards.length })
      });
    } catch (error) {
      this.setData({ loading: false, error: errorMessage(error, "学员点评状态暂时无法读取，请稍后重试。"), guidanceText: "" });
    }
  },

  retryLoad() {
    this.loadReviewList();
  },

  openStudentReview(event) {
    const studentId = String(event.currentTarget.dataset.studentId || "");
    if (!studentId) return;
    const query = {
      classId: this.data.classId,
      studentId,
      lessonDate: this.data.lessonDate,
      startTime: this.data.startTime,
      endTime: this.data.endTime
    };
    const queryText = Object.entries(query).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
    wx.navigateTo({ url: `/pages/training-record/index?${queryText}` });
  }
});
