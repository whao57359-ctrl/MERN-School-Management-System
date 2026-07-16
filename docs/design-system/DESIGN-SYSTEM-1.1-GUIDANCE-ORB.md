# ORPHEUS Class Design System 1.1 — Guidance Orb

> Status: ACCEPTED · R1 REAL-DEVICE LAYOUT REPAIR
> Date: 2026-07-17
> Scope: authenticated teacher pages only

## 1. Decision

Design System 1.0 remains locked. This 1.1 addition introduces one functional use of the existing ORPHEUS ring mark on authenticated teacher pages: the persistent underlined `ORPHEUS Class` brand header stays at the leading edge, a compact tappable guidance ring sits immediately beside it, and a short contextual message expands to the right.

This deliberately supersedes the 1.0 rule that restricted the brand image to login and brand-information surfaces. It does not change the official asset, brand colors, business data, page routing, API behavior, or the 1.0 frozen files.

## 2. Component contract

- Component name: `orpheus-guidance-orb`.
- Asset: `/assets/orpheus/A2_brand-teal_64.png`; no generated or altered substitute.
- Public properties:
  - `message: String` — trusted dynamic guidance from the current page.
  - `fallbackMessage: String` — stable guidance with no inferred count or completion state.
  - `autoExpand: Boolean` — defaults to `true`.
- Resolved text is trimmed `message`, otherwise trimmed `fallbackMessage`.
- The component stores no local or remote state.

## 3. Interaction states

### Initial entry

- The underlined `ORPHEUS Class` header and Logo are always visible on authenticated teacher surfaces.
- When resolved text becomes available, a new component instance automatically expands once.
- If dynamic text arrives after fallback text, the visible copy may update, but it must not cause a second automatic expansion.

### Manual control

- Tapping the Logo toggles the message.
- Tapping the expanded message collapses it.
- After manual collapse, later property updates must preserve the collapsed state until the teacher taps the Logo again.
- A page/component reconstruction is a new entry and may auto-expand once again.

## 4. Visual specification

- Brand header: literal `ORPHEUS Class`, left aligned, using existing brand and typography tokens with a persistent brand-color underline.
- Visible Logo: `40rpx × 40rpx` within an `88rpx × 88rpx` minimum touch target, immediately beside the brand header.
- Logo does not rotate, pulse, scale, glow, bounce, or animate.
- The component owns a fixed block height in every state. Brand and Logo remain in normal flow; the message is absolutely anchored from the Logo toward the right and never participates in parent height calculation.
- Message: left aligned, minimum `24rpx`, normal body weight, multiline, no ellipsis.
- Surface: `var(--surface-tertiary)`; text: `var(--text-secondary)`; border: `var(--border)`.
- Radius: `var(--radius-md)`; shadow: `var(--shadow-card)`.
- Transition: only `opacity` and horizontal `transform` over `var(--motion-normal)` with `var(--motion-easing)`.
- `width`, `height`, `max-width`, `margin`, `padding`, border geometry, and component position must never animate. Expanded and collapsed states must leave the next page element at exactly the same vertical coordinate.
- `prefers-reduced-motion: reduce` sets transition duration to `var(--motion-reduced)`.
- No modal backdrop, pointer triangle, red dot, badge, alert icon, blocking dialog, or CSS-drawn decorative asset.

## 5. Accessibility

- Both collapsed and expanded controls keep an `88rpx` minimum target.
- The Logo uses a dynamic label: collapsed announces that guidance can be opened; expanded announces that it can be collapsed.
- The expanded message is a real button with the full message in its accessibility label.
- Meaning is conveyed by text and control state, never by color alone.
- Copy must remain readable at 320/375/430 widths without horizontal scrolling.
- Long copy may wrap inside the anchored surface, but it must not cover the page's trailing header action or move the page title and first content card.

## 6. Page copy

| Page | Stable fallback |
|---|---|
| Schedule | 先看清今天的课程节奏，再开始备课。 |
| Classes | 熟悉每个班的节奏，会让备课更从容。 |
| Growth | 每一条真实记录，都在帮助你更耐心地理解孩子。 |
| Profile | 稳定记录、持续回看，会让教学更有把握。 |
| Class detail | 先看清本班排课和本节上下文，再进入课堂记录。 |
| Student review list | 先看见孩子这一节课的努力，再记录需要引导的地方。 |
| Training record | 慢一点观察，多一点耐心；只记录本节课的真实表现。 |
| Private lessons | 先确认本人的排课，再从一节真实记录开始。 |
| Feedback | 把现场信息写清楚就很好；这里只整理文本，不会自动发送。 |

Existing `guidanceText` may replace these fallbacks only after the page has produced it from current trusted state. Loading, error, missing-data, and unauthenticated states must not invent counts, identity, progress, or successful completion.

## 7. Verification boundary

- Automated checks cover the component contract, official asset, touch target, left alignment, reduced motion, manual state transitions, and all nine authenticated-page integrations.
- WeChat Developer Tools compile and viewport inspection are required before handoff.
- Only the user's real-device confirmation can change the task from `WAITING_MANUAL_TEST` to `ACCEPTED`.
