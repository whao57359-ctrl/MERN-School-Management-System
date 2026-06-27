# Phase 2 Local Growth Feedback MVP QA

## 1. QA Summary

| Item | Result |
|---|---|
| Branch | codex/phase-2-parent-safe-api |
| Verified commit | 5741fc0 feat: add local growth feedback form and copy text |
| QA date | 2026-06-27 |
| Push executed | No |
| Code changes during QA | No |
| Result | Pass |

## 2. Current Phase 2 Priority

Phase 2 当前主线已调整为：5 天内本地可运行老师端课堂测试版优先，小程序后置。

第一阶段验证闭环：

```text
老师登录 → 打开训练记录页 → 选学生 → 记录训练 → 填写六字段 → 生成反馈文案 → 复制 → 提交保存 → MongoDB 可查
```

## 3. Local Environment Recovery

本次 QA 前遇到的本地环境问题：

| Problem | Cause | Resolution |
|---|---|---|
| Teacher login page showed Network Error | Backend / local API was not reliably reachable | Verified backend on port 5001 |
| curl localhost returned proxy-related error earlier | Local request was affected by proxy env | Used `unset HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy` and `--noproxy "*"` |
| Backend crashed on login | MongoDB was not running | Restarted MongoDB via Homebrew |
| `mongosh` returned `ECONNREFUSED 127.0.0.1:27017` | MongoDB service was not active | `brew services stop mongodb-community && brew services cleanup && brew services start mongodb-community` |
| `Teacher not found` | Current MongoDB had no seed teacher data | Ran `backend/scripts/seed.js` |

## 4. Local Services Verified

| Service | Port | Result |
|---|---|---|
| MongoDB | 27017 | Pass |
| Backend | 5001 | Pass |
| Frontend | 3000 | Pass |

MongoDB verification:

```text
mongosh --eval 'db.runCommand({ ping: 1 })'
=> { ok: 1 }
```

Teacher login verification:

```text
POST /TeacherLogin
teacher@dance.com / 123456
=> HTTP 200
```

## 5. Seed Data Verified

Seed script completed successfully and created SkillCategories, DanceActions, Teacher, Students, Parent, and StudentProgress records.

Available local test accounts:

| Role | Account | Password |
|---|---|---|
| Admin | admin@dance.com | 123456 |
| Teacher | teacher@dance.com | 123456 |
| Parent | 13800138000 | 123456 |

Note: frontend Guest Login uses legacy hardcoded credentials and should not be used for this project QA.

## 6. Teacher Flow Verified

Teacher login path:

```text
localhost:3000/choose → Teacher → /Teacherlogin → /Teacher/dashboard
```

Training record path:

```text
http://localhost:3000/Teacher/training-record
```

Verified teacher-side flow:

| Check | Result |
|---|---|
| Teacher login successful | Pass |
| Teacher dashboard opens | Pass |
| Training record page opens | Pass |
| Student can be selected | Pass |
| Training scores can be entered | Pass |
| P0 growth feedback fields are visible | Pass |
| Parent feedback message can be generated | Pass |
| Parent feedback message can be copied | Pass |
| Training record can be submitted | Pass |
| Submitted record is stored in MongoDB | Pass |

## 7. P0 Growth Feedback Fields Verified

The following six fields were verified in the teacher training record page:

| Field | Meaning | Result |
|---|---|---|
| `trainingContent` | 本节课练了什么 | Pass |
| `completion` | 孩子完成情况 | Pass |
| `observedChange` | 老师观察到的一个变化 | Pass |
| `nextGoal` | 下一步目标 | Pass |
| `parentSupport` | 家长在家如何配合 | Pass |
| `parentMessage` | 可复制给家长的成长反馈文案 | Pass |

## 8. Test Record Used

QA test input:

```text
本节课练了什么：
伦巴 basic walk + 手位控制

孩子完成情况：
能跟上节奏，但重心转换还不稳定

老师观察到的一个变化：
今天比上次更敢主动展示动作

下一步目标：
稳定重心转换，减少上身晃动

家长在家如何配合：
每天练 3 分钟 basic walk，重点看脚掌落地和身体稳定
```

Generated parent message:

```text
【本节课反馈】

今天主要练习：伦巴 basic walk + 手位控制

完成情况：能跟上节奏，但重心转换还不稳定

老师观察到的变化：今天比上次更敢主动展示动作

下一步目标：稳定重心转换，减少上身晃动

家长在家可以这样配合：每天练 3 分钟 basic walk，重点看脚掌落地和身体稳定
```

## 9. MongoDB Save Verification

MongoDB latest `StudentProgress` record was queried after submission. Latest record contained growthFeedback fields matching the test input.

Result: PASS: teacher-side growth feedback can be submitted and stored.

## 10. Product Validation Result

This QA confirms the first usable local MVP loop:

```text
老师记录训练 → 填写成长反馈 → 生成家长文案 → 复制 → 手动发微信群 → 保存记录
```

The generated feedback is readable by parents within approximately 30 seconds and clearly explains what was practiced, the child's completion, observed changes, next goals, and how parents can support.

## 11. Known Issues / Follow-ups

### P0

None found in this QA.

### P1

- Training record page is not exposed clearly in the teacher sidebar; direct route is currently used: `/Teacher/training-record`

### P2

- Frontend Guest Login still uses legacy hardcoded credentials and should not be used.
- Later iterations can add recent three-class comparison.
- Later iterations can add teacher-side history view.
- Later iterations can move toward parent-side report / miniapp after local teacher-side loop is validated in real class.

## 12. Recommendation

Do not add new features immediately. Recommended next step:

```text
Use this local MVP in one real class and record teacher friction:
1. Which field is hardest to fill?
2. Is the generated message good enough to send directly?
3. Does copying to WeChat feel natural?
4. Do parents respond differently to this message?
5. Do we need to add "recent three-class comparison" to the feedback?
```
