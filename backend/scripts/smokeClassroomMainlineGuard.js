const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..", "..");

const read = (relativePath) => {
  const absolutePath = path.join(repoRoot, relativePath);
  return fs.readFileSync(absolutePath, "utf8");
};

const checks = [];

const addIncludesCheck = (label, relativePath, expected) => {
  checks.push(() => {
    const content = read(relativePath);
    return {
      label,
      pass: content.includes(expected),
      detail: `${relativePath} includes ${JSON.stringify(expected)}`,
    };
  });
};

const addNotIncludesCheck = (label, relativePath, unexpected) => {
  checks.push(() => {
    const content = read(relativePath);
    return {
      label,
      pass: !content.includes(unexpected),
      detail: `${relativePath} does not include ${JSON.stringify(unexpected)}`,
    };
  });
};

const addRegexCheck = (label, relativePath, pattern) => {
  checks.push(() => {
    const content = read(relativePath);
    return {
      label,
      pass: pattern.test(content),
      detail: `${relativePath} matches ${pattern}`,
    };
  });
};

addIncludesCheck(
  "backend retired legacy dance class list route",
  "backend/routes/route.js",
  "router.get('/DanceClassList/:id', quarantineLegacyDestructiveRoute)"
);
addIncludesCheck(
  "backend protected dance class detail route",
  "backend/routes/route.js",
  "router.get('/DanceClass/:id', authenticateToken, requireRole(\"Admin\", \"Teacher\"), getDanceClassDetail)"
);
addIncludesCheck(
  "backend dance class students route",
  "backend/routes/route.js",
  "router.get('/DanceClass/Students/:id', authenticateToken, requireRole(\"Teacher\", \"Admin\"), minorDataGate(\"DANCE_CLASS_PARAM\"), getDanceClassStudents)"
);
addIncludesCheck(
  "backend teacher dance classes route",
  "backend/routes/route.js",
  "router.get('/Teacher/DanceClasses/:teacherId', authenticateToken, requireRole(\"Teacher\"), teacherDanceClassList)"
);
addIncludesCheck(
  "backend retired campus delete route",
  "backend/routes/route.js",
  'router.delete("/AdminCampus/:id", quarantineLegacyDestructiveRoute)'
);
addIncludesCheck(
  "backend teacher delete blocks assigned dance classes",
  "backend/controllers/teacher-controller.js",
  "DanceClass.findOne({ teacher: req.params.id })"
);
addIncludesCheck(
  "backend campus delete checks dance classes",
  "backend/controllers/admin-controller.js",
  "DanceClass.countDocuments({ school: campusId })"
);
addIncludesCheck(
  "backend lesson snapshot route",
  "backend/routes/route.js",
  'router.get("/Teacher/LessonSnapshots", authenticateToken, requireRole("Teacher"), getTeacherLessonSnapshots)'
);
addIncludesCheck(
  "backend health check route",
  "backend/index.js",
  "app.get('/health'"
);
addIncludesCheck(
  "backend uses CORS allowlist",
  "backend/index.js",
  "app.use(cors(corsOptions))"
);
addIncludesCheck(
  "backend staging requires CORS origin",
  "backend/index.js",
  "CORS_ORIGIN is required when NODE_ENV is staging or production"
);
addIncludesCheck(
  "backend env example uses port 5001",
  "backend/.env.example",
  "PORT=5001"
);
addIncludesCheck(
  "backend env example documents staging CORS",
  "backend/.env.example",
  "# CORS_ORIGIN=https://<h5-staging-domain>"
);

addIncludesCheck(
  "admin dance classes route",
  "frontend/src/pages/admin/AdminDashboard.js",
  '<Route path="/Admin/danceclasses" element={<ShowDanceClasses />} />'
);
addIncludesCheck(
  "admin dance class detail route",
  "frontend/src/pages/admin/AdminDashboard.js",
  '<Route path="/Admin/danceclasses/class/:id" element={<DanceClassDetails />} />'
);
addIncludesCheck(
  "admin legacy classes route remains available",
  "frontend/src/pages/admin/AdminDashboard.js",
  '<Route path="/Admin/classes" element={<ShowClasses />} />'
);
addIncludesCheck(
  "teacher class route",
  "frontend/src/pages/teacher/TeacherDashboard.js",
  '<Route path="/Teacher/class" element={<TeacherClassDetails />} />'
);
addIncludesCheck(
  "teacher training record route",
  "frontend/src/pages/teacher/TeacherDashboard.js",
  '<Route path="/Teacher/training-record" element={<TrainingRecord />} />'
);

addIncludesCheck(
  "admin sidebar keeps dance classes entry",
  "frontend/src/pages/admin/SideBar.js",
  'to="/Admin/danceclasses"'
);
addNotIncludesCheck(
  "admin sidebar keeps legacy classes out of main navigation",
  "frontend/src/pages/admin/SideBar.js",
  'to="/Admin/classes"'
);

addIncludesCheck(
  "teacher homepage loads assigned dance classes",
  "frontend/src/pages/teacher/TeacherHomePage.js",
  "getTeacherDanceClasses(currentUser)"
);
addIncludesCheck(
  "teacher homepage loads assigned class student counts",
  "frontend/src/pages/teacher/TeacherHomePage.js",
  "/DanceClass/Students/"
);
checks.push(() => {
  const homePath = "frontend/src/pages/teacher/TeacherHomePage.js";
  const home = read(homePath);
  const {
    findTransitionPublicApiPolicy,
    TRANSITION_PUBLIC_API_STATUSES,
  } = require(path.join(repoRoot, "backend/security/transitionPublicApiPolicy.js"));
  const lessonSnapshots = findTransitionPublicApiPolicy("GET", "/Teacher/LessonSnapshots");
  const privateLessons = findTransitionPublicApiPolicy("GET", "/Teacher/PrivateLessonSchedules/example");
  const optionalRequestsRemoved = !home.includes("axios.get(`${API}/Teacher/LessonSnapshots`")
    && !home.includes("axios.get(`${API}/Teacher/PrivateLessonSchedules/");
  const coreFlowPresent = home.includes("getTeacherDanceClasses(currentUser)")
    && home.includes("/DanceClass/Students/")
    && home.includes("openClassEntry(primaryTodayTaskEntry)")
    && home.includes("openTrainingEntry(primaryTodayTaskEntry)");
  return {
    label: "teacher homepage keeps snapshots blocked while native private routes are secured",
    pass: lessonSnapshots?.status === TRANSITION_PUBLIC_API_STATUSES.BLOCKED_TRANSITION
      && privateLessons?.status === TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE
      && optionalRequestsRemoved
      && coreFlowPresent,
    detail: "LessonSnapshots stays BLOCKED_TRANSITION, private routes are SECURED_CORE for the native candidate, legacy H5 optional requests stay off its homepage, and the established class flow remains present",
  };
});
addIncludesCheck(
  "teacher homepage emphasizes next lesson",
  "frontend/src/pages/teacher/TeacherHomePage.js",
  "查看本节课"
);
addIncludesCheck(
  "teacher homepage keeps enter class action",
  "frontend/src/pages/teacher/TeacherHomePage.js",
  "openClassEntry(primaryTodayTaskEntry)"
);
addIncludesCheck(
  "teacher homepage keeps post-class feedback action",
  "frontend/src/pages/teacher/TeacherHomePage.js",
  "写本节反馈"
);
addIncludesCheck(
  "teacher homepage gives useful unassigned teacher guidance",
  "frontend/src/pages/teacher/TeacherHomePage.js",
  "当前账号还没有可用班级"
);
addIncludesCheck(
  "teacher weekly schedule board can highlight today",
  "frontend/src/components/DanceWeeklyScheduleBoard.js",
  "currentDay"
);
addIncludesCheck(
  "teacher class details loads assigned dance classes",
  "frontend/src/pages/teacher/TeacherClassDetails.js",
  "getTeacherDanceClasses(currentUser)"
);
addIncludesCheck(
  "teacher class details loads assigned class students",
  "frontend/src/pages/teacher/TeacherClassDetails.js",
  "getDanceClassStudents(classID)"
);
addIncludesCheck(
  "teacher class details allows class-level training entry without undefined student query",
  "frontend/src/pages/teacher/TeacherClassDetails.js",
  'if (row.id) params.set("studentId", row.id);'
);
addIncludesCheck(
  "teacher class details passes lesson date to training record",
  "frontend/src/pages/teacher/TeacherClassDetails.js",
  'if (lessonContext.lessonDate) params.set("lessonDate", lessonContext.lessonDate);'
);
addIncludesCheck(
  "teacher class details top feedback action reuses full training context builder",
  "frontend/src/pages/teacher/TeacherClassDetails.js",
  'onClick={() => openTrainingRecord()}'
);
addIncludesCheck(
  "teacher class details blocks feedback without an explicit lesson date",
  "frontend/src/pages/teacher/TeacherClassDetails.js",
  "系统不会用今天日期代替"
);
addRegexCheck(
  "teacher class student request requires current session bearer token",
  "frontend/src/redux/danceClassRelated/danceClassHandle.js",
  /getDanceClassStudents[\s\S]*?if \(!token\)[\s\S]*?Authorization: `Bearer \$\{token\}`/
);
addRegexCheck(
  "teacher class student success clears stale request error",
  "frontend/src/redux/danceClassRelated/danceClassSlice.js",
  /getDanceClassStudentsSuccess:[\s\S]*?state\.error = null;/
);
addIncludesCheck(
  "training record loads dance class students",
  "frontend/src/pages/teacher/TrainingRecord.js",
  "getDanceClassStudents(classID)"
);
addIncludesCheck(
  "training record waits for requested student progress before review lookup",
  "frontend/src/pages/teacher/TrainingRecord.js",
  "progressRequestedStudentId !== String(studentId)"
);
addRegexCheck(
  "training record preserves selected student query support",
  "frontend/src/pages/teacher/TrainingRecord.js",
  /selectedStudentId|studentId/
);
addIncludesCheck(
  "training record saves the selected lesson timestamp instead of the page-open time",
  "frontend/src/pages/teacher/TrainingRecord.js",
  "courseTime: lessonCourseTime"
);
addIncludesCheck(
  "training record reads normalized student ids from the secured progress response",
  "frontend/src/pages/teacher/TrainingRecord.js",
  "student._id || student.id"
);
addIncludesCheck(
  "growth record review restores its saved lesson context",
  "frontend/src/pages/teacher/TeacherMobileShell.js",
  "getLessonContextFromRecord"
);

addIncludesCheck(
  "P1-C-B-70 admin schedule maintenance shows editable schedule header",
  "frontend/src/pages/admin/danceClassRelated/DanceClassDetails.js",
  "编辑固定上课时间"
);
addIncludesCheck(
  "P1-C-B-70 admin schedule maintenance shows read-only schedule label",
  "frontend/src/pages/admin/danceClassRelated/DanceClassDetails.js",
  "当前固定上课时间"
);
addIncludesCheck(
  "P1-C-B-70 admin class list shows schedule in cards",
  "frontend/src/pages/admin/danceClassRelated/ShowDanceClasses.js",
  "上课时间"
);
addIncludesCheck(
  "P1-C-B-70 admin class list shows irregular schedule helper",
  "frontend/src/pages/admin/danceClassRelated/ShowDanceClasses.js",
  "formatDanceClassSchedule"
);
addIncludesCheck(
  "P1-C-B-70 admin class detail shows student count in overview",
  "frontend/src/pages/admin/danceClassRelated/DanceClassDetails.js",
  "学生数量"
);
const run = () => {
  const results = checks.map((check) => {
    try {
      return check();
    } catch (error) {
      return {
        label: "check failed before assertion",
        pass: false,
        detail: error.message,
      };
    }
  });

  const failed = results.filter((result) => !result.pass);

  console.log("Classroom mainline static smoke");
  results.forEach((result) => {
    console.log(`${result.pass ? "PASS" : "FAIL"} ${result.label}`);
    if (!result.pass) {
      console.log(`  ${result.detail}`);
    }
  });

  if (failed.length > 0) {
    console.error(`Classroom mainline static smoke failed: ${failed.length} check(s) failed.`);
    process.exitCode = 1;
    return;
  }

  console.log(`Classroom mainline static smoke passed: ${results.length} checks.`);
};

run();
