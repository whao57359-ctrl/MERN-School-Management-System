# Phase 2 P1-C-B-33 Teacher Home LessonSnapshot Read Plan

## 1. Goal

P1-C-B-33 connects the teacher homepage `今日/本周课程` card to the LessonSnapshot layer generated in P1-C-B-32.

The target chain for this round is:

```text
Feishu Students / Classes / Enrollments / ClassSchedule
-> normalized facts
-> LessonSnapshot
-> GET /Teacher/LessonSnapshots
-> TeacherHomePage course card
```

## 2. Backend API Contract

Endpoint:

```text
GET /Teacher/LessonSnapshots
```

Success response:

```json
{
  "success": true,
  "data": {
    "today": [],
    "week": []
  },
  "summary": {
    "todayCount": 0,
    "weekCount": 0,
    "source": "feishu_fact_source",
    "fallback": false
  }
}
```

Failure response:

```json
{
  "success": false,
  "data": {
    "today": [],
    "week": []
  },
  "summary": {
    "todayCount": 0,
    "weekCount": 0,
    "source": "feishu_fact_source",
    "fallback": true
  },
  "error": {
    "code": "LESSON_SNAPSHOT_UNAVAILABLE",
    "message": "Lesson snapshot is temporarily unavailable."
  }
}
```

The controller reads Feishu facts, normalizes them, generates today and week snapshots, and returns only safe generated snapshot data. It does not return Feishu secrets, tenant tokens, authorization headers, table ids, env var names, or raw Bitable records.

## 3. Homepage Read Priority

`TeacherHomePage.js` selects the course card source in this order:

1. First valid `today` LessonSnapshot.
2. First valid `week` LessonSnapshot.
3. Existing local teacher class fallback from `teachSclass`, `teachSubject`, and `getDanceClassStudents(classID)`.

Malformed snapshots are skipped before fallback is used.

## 4. Fallback Rules

The old `/Teacher/class` button behavior remains unchanged.

If the snapshot API is unavailable, missing Feishu env configuration, or returns unusable data, the homepage shows a non-blocking message and keeps the existing local班级入口 available.

No snapshot student list is passed to `TeacherClassDetails` in this round.

## 5. State Handling

The homepage handles:

- Loading: `正在同步今日课程…`
- Today empty with week available: show the first valid weekly snapshot.
- Today and week empty: show the local class fallback.
- API failure: show `课程快照暂不可用，已显示本地班级入口`.
- Non-`scheduled` snapshot status: show a light status line on the card.

## 6. File Boundary

Files changed in this round:

- `backend/controllers/lessonSnapshotController.js`
- `backend/routes/route.js`
- `frontend/src/pages/teacher/TeacherHomePage.js`
- `PHASE2_P1CB33_TEACHER_HOME_LESSON_SNAPSHOT_READ_PLAN.md`

## 7. Non-Goals

This round does not:

- Modify `TeacherDashboard.js`
- Modify `TeacherClassDetails.js`
- Modify `TrainingRecord.js`
- Read or write Mongo
- Add Redux state, actions, or reducers
- Add dependencies
- Run build or full tests
- Push or tag
- Enter P1-C-B-34

P1-C-B-34 is the earliest point to connect LessonSnapshot to the class student list flow.
