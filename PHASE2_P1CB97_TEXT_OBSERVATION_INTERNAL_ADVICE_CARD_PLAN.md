# Phase 2 P1-C-B-97 Text Observation And Internal Advice Card Plan

## 1. Current Baseline

This is a docs-only planning task.

Verified baseline before this plan:

| Field | Value |
|---|---|
| Branch | `codex/phase-2-parent-safe-api` |
| HEAD | `6aceefb` |
| HEAD tag | `v0.2-p0dep02-release-flow-close-accepted` |
| Git status | only `?? PROJECT-BRAIN.md` is expected before this document |
| Production URL | `https://dance-2026.vip.cpolar.cn/` |
| Staging URL | `https://dance-2026-staging.vip.cpolar.cn/` |

P0-DEP-02 has already separated production and staging. Future feature work must be tested in staging first and must not directly affect production.

This round does not modify frontend code, backend code, package files, env files, database data, cpolar configuration, API behavior, schema/model files, or existing lesson feedback logic.

## 2. Product Positioning

The dance-school system should not be treated as a simple AI parent-message generator.

The next product direction is a teaching memory and experience evolution system for children's Latin dance teachers:

- It helps teachers record what they actually observed after class.
- It turns raw teacher observations into structured teaching memory.
- It separates parent-facing feedback from teacher-only judgment.
- It preserves each student's recurring blockers, likely causes, next-class focus, and teaching method adjustments.
- It helps the teacher improve future lessons instead of only producing one WeChat message.

The core product value should move from:

```text
generate one after-class parent message
```

to:

```text
accumulate each student's teaching memory, blocker history, cause judgment, next-class method, and growth trajectory
```

This keeps the project focused on the existing classroom-growth-feedback mainline, not a general-purpose school management system.

## 3. Minimum Closed Loop

The minimum future closed loop is:

```text
Teacher enters raw text observation
-> AI extracts structured draft fields
-> Teacher reviews, edits, and confirms
-> System generates parent-facing feedback
-> System generates teacher-only internal advice card
-> Confirmed content becomes next-class teaching memory
```

### 3.1 Teacher Text Input

The teacher enters a natural-language classroom observation inside the existing `TrainingRecord` mainline.

Example intent:

```text
今天小宇恰恰基本步节奏比上周稳一些，但是转体的时候肩膀会抢，脚下重心没有完全踩住。下节课先从慢速节奏和手位控制开始，不急着加组合。
```

The teacher should not need to fill every structured field manually before AI extraction. The raw text is the starting point.

### 3.2 AI Structured Draft

AI only extracts and drafts. It does not create final business truth.

AI may draft:

- student performance
- current blocker
- likely reason
- next-class focus
- parent cooperation suggestion
- parent-facing feedback wording
- teacher-only internal teaching suggestion

The output must remain a draft until teacher confirmation.

### 3.3 Teacher Confirmation

The teacher must be able to:

- review AI-extracted fields
- edit any field
- delete inappropriate internal judgment
- adjust parent-facing wording
- add next-class focus
- confirm the final content

Only confirmed content may enter the student growth record.

### 3.4 Parent Feedback And Internal Advice Card

After confirmation, the system can generate two separate outputs:

| Output | Audience | Purpose |
|---|---|---|
| Parent-facing feedback | Parent / WeChat | Warm, natural, encouraging after-class communication |
| Teacher internal advice card | Teacher only | Direct teaching memory: blocker, cause, next method, follow-up observation |

The two outputs must not be mixed.

## 4. Suggested Input Fields

The minimum field set should support both human editing and AI extraction:

| Field | Source | Purpose |
|---|---|---|
| Student | existing class/student context | Identify whose record this belongs to |
| Class | existing class context | Keep observation attached to the correct class |
| Lesson content | teacher input or existing TrainingRecord content | Record what was taught this lesson |
| Raw teacher observation text | teacher input | Source material for AI extraction |
| Student performance | AI draft, teacher confirmed | What the student did well or noticeably changed |
| Current blocker | AI draft, teacher confirmed | What currently blocks progress |
| Cause judgment | AI draft, teacher confirmed | Teacher-facing reason hypothesis, not parent-facing fact |
| Next-class focus | AI draft, teacher confirmed | What to prioritize next lesson |
| Parent cooperation suggestion | AI draft, teacher confirmed | What parents can gently support at home |

These fields should be treated as teacher-owned after confirmation.

## 5. Output Layering

### 5.1 Parent-Facing Version

The parent-facing output should be:

- warm
- natural
- short enough for WeChat
- specific but not harsh
- focused on progress, current focus, and simple home support

It must not expose teacher-only internal judgment such as:

- "reason judgment"
- "attention issue"
- "body control problem" stated too directly
- "teacher method adjustment"
- "suspected habit cause"
- any wording that sounds like a diagnosis or blame

The parent-facing version should read like a teacher's after-class message, not a formal AI report.

### 5.2 Teacher Internal Version

The teacher internal advice card can be more direct.

It should preserve:

- current blocker
- likely cause
- next-class teaching method
- reminder for correction
- follow-up observation point
- whether the same issue appeared before

This card is not for parents. It is the teacher's teaching memory and next-class preparation note.

### 5.3 Separation Rule

Parent-facing feedback must never automatically include teacher-only internal advice.

Teacher internal advice can inform the next class, but it should not be copied into WeChat-facing output without teacher rewriting and confirmation.

## 6. Teacher Confirmation Mechanism

AI cannot directly write final conclusions.

Minimum confirmation rules:

- AI output starts as `draft`.
- Draft fields are editable before saving.
- Teacher confirmation is required before the content becomes a student growth record.
- If the teacher leaves or cancels before confirmation, the draft must not change the current after-class feedback mainline.
- Confirmed content should record that it was teacher-confirmed, not AI-finalized.

Future implementation should visually distinguish:

| State | Meaning |
|---|---|
| Raw observation | Teacher original text |
| AI draft | Suggested extraction, not final |
| Teacher confirmed | Final content allowed into growth record |

The system should avoid wording that implies AI has authority over teaching judgment.

## 7. Relationship With Existing System

This plan attaches to the existing teacher classroom mainline:

```text
TeacherHomePage
-> TeacherClassDetails
-> TrainingRecord
-> after-class feedback
-> parent WeChat copy / growth image / five-dimension trend
```

The future text observation feature should live inside or adjacent to `TrainingRecord`, because that is already the teacher's after-class recording surface.

It should not replace:

- existing after-class evaluation flow
- existing student growth record flow
- existing parent WeChat copy flow
- existing growth image/report flow
- existing five-dimension trend flow

Instead, it should add one new source of teacher-owned observation:

```text
raw teacher text observation
-> confirmed structured teaching memory
```

The current AI parent message logic may later reuse confirmed parent-facing fields, but it must not read teacher-only internal advice directly.

## 8. Non-Goals

P1-C-B-97 does not plan implementation for:

- voice upload
- speech-to-text
- real AI API calls
- new database writes
- schema changes
- backend API changes
- production rollout
- parent portal
- attendance
- billing
- make-up lessons
- full teaching research system
- replacing the existing TrainingRecord flow

Voice input should be considered only after the text-based loop is proven useful in staging.

## 9. Suggested Follow-Up Split

### P1-C-B-98: Text Observation Input Minimum Implementation

Human meaning: add the smallest teacher text observation input entry.

Recommended boundary:

- add a text input area in the `TrainingRecord` path
- keep it optional
- do not call AI yet
- do not change existing feedback submission behavior unless explicitly approved
- verify on staging mobile

### P1-C-B-99: AI Extracts Structured Fields And Teacher Confirms

Human meaning: AI drafts structured fields, but teacher must confirm.

Recommended boundary:

- call AI only in staging first
- show extracted fields as editable draft
- require teacher confirmation before saving
- do not expose internal advice to parents

### P1-C-B-100: Teacher Internal Advice Card

Human meaning: generate the teacher-only internal advice card.

Recommended boundary:

- create a teacher-only card from confirmed fields
- show blocker, cause, next-class teaching method, and follow-up observation
- do not include this content in parent-facing WeChat copy by default

### Later: Voice Upload

Voice upload is explicitly postponed.

It should not be included in P1-C-B-97, P1-C-B-98, P1-C-B-99, or P1-C-B-100 unless a later task explicitly reopens that scope.

## 10. Staging Acceptance Rule

All future implementation from this plan must go through staging first.

| Environment | URL | Database | Purpose |
|---|---|---|---|
| production | `https://dance-2026.vip.cpolar.cn/` | `dance-school-system` | Stable old version, not for unaccepted new-feature testing |
| staging | `https://dance-2026-staging.vip.cpolar.cn/` | `dance-school-staging` | New-feature test and phone acceptance |

Required future flow:

```text
Codex development
-> local verification
-> staging startup
-> staging external URL acceptance
-> user phone acceptance
-> GPT Review
-> user explicitly says passed
-> accepted commit/tag
-> decide separately whether to publish to production
```

Production release is a separate decision. No implementation task should directly publish this feature to production.

## 11. Acceptance Criteria For This Plan

P1-C-B-97 is complete when:

- this docs-only plan exists
- it records the product positioning shift toward teaching memory and experience evolution
- it defines the minimum text observation loop
- it separates parent-facing feedback from teacher internal advice
- it requires teacher confirmation before final growth-record entry
- it keeps the existing `TrainingRecord` mainline intact
- it postpones voice upload
- it routes future implementation through staging

This plan does not claim any code, UI, API, database, or AI integration has been implemented.

## 12. Execution Boundaries For This Round

This round must not:

- modify business code
- modify frontend files
- modify backend files
- modify package files
- modify env files
- modify database data
- call a real AI API
- connect voice upload
- change existing after-class evaluation logic
- commit
- tag
- push
- add `PROJECT-BRAIN.md`
- enter P1-C-B-98 implementation

