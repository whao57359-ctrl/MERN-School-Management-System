# Phase 2 Miniapp Plan

## 1. Phase 2 Objective

Phase 2 aims to plan a WeChat mini program frontend while keeping the existing backend as the service layer. The Phase 1 Web frontend should remain unchanged during this planning stage.

This phase is for product scope, client boundary, and API reuse planning. It does not introduce mini program source code or change backend behavior.

## 2. Frozen Baseline

The Phase 1 baseline is frozen and must not be rewritten:

- Branch: phase-1-bootstrap-from-ref
- Tag: v0.1-phase1-smoke-passed
- Commit: 2556f520dc4c5dc218a4cf2123ad25bf3f407013

Future work must continue after this baseline. Do not use reset, rebase, force push, overwritten tags, or other history-changing operations that would alter the frozen checkpoint.

## 3. Recommended Direction

Recommended direction: keep the existing backend and create an independent WeChat mini program frontend.

Reasons:

- The backend already provides Express JSON APIs.
- The project already has business data foundations for students, parents, progress, dance actions, skill categories, and dance classes.
- The existing frontend is a React CRA + MUI + Redux Web project and is not suitable for direct migration to a WeChat mini program.
- The mini program should be an independent client that connects to the backend APIs.

## 4. Miniapp MVP Scope

The mini program MVP should focus on a small parent-facing and progress-facing loop before expanding into broader school operations.

### 4.1 Parent Side

- Parent login.
- Parent binding or access to their own students.
- View a child's training progress.
- View teacher feedback and progress reports.

### 4.2 Student Progress

- Student basic information display.
- Skill category progress.
- Dance action completion status.
- Recent training records.

### 4.3 Dance Content

- Dance class browsing.
- Skill category browsing.
- Dance action browsing.
- Action descriptions and basic status display.

## 5. Page List Draft

- Login Page: Handles parent login and stores the client session state needed by the mini program.
- Parent Home Page: Shows the parent entry point, linked students, and key progress shortcuts.
- Student Selector Page: Lets a parent choose which linked student to view when multiple students are available.
- Student Progress Overview Page: Summarizes a student's progress, recent records, and teacher feedback highlights.
- Progress Detail Page: Shows detailed progress entries, skill category status, and related teacher notes.
- Dance Class List Page: Lists available dance classes that are relevant to the school or student context.
- Dance Action List Page: Lists actions under a selected class or skill category.
- Dance Action Detail Page: Shows action description, status, and progress context for a selected action.
- Profile / Settings Page: Shows parent account information and basic settings such as logout.

## 6. API Reuse Candidate List

Candidate backend API areas for reuse:

- auth / login
- parent
- student
- progress
- progress report
- dance class
- skill category
- dance action

This document only lists API directions. It does not require or make API changes.

## 7. Boundaries

Do not touch these areas during Phase 2 planning:

- Do not modify the Phase 1 frozen branch, tag, or commit.
- Do not perform a large-scale refactor of the Web frontend.
- Do not change backend schemas.
- Do not change the core authentication mechanism.
- Do not delete historical APIs.
- Do not add mini program source code.
- Do not add dependencies.

## 8. Risks

- The mini program login mechanism and the existing JWT login mechanism may need adaptation.
- Parents must only access their own children's data, so permission boundaries need verification.
- Current API names and response structures may be Web-oriented and need an API inventory before implementation.
- The mini program cannot directly reuse MUI or React DOM components.
- The mobile experience needs a redesigned page hierarchy instead of a direct Web screen copy.

## 9. Next Small Task

The next smallest task is to create a read-only backend API inventory and document it in `PHASE2_API_INVENTORY.md`, without changing application code.
