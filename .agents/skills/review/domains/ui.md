---
id: ui
summary: Astro interface, responsive layouts and accessibility
---

# UI

## Ground truth

Read [Astro](../../../../.codex/instructions/frontend/astro.md) and [the frontend guide](../../../../apps/front-app/AGENTS.md). Use official WCAG 2.2, HTML and Tailwind references when needed.

## Scope

Inspect affected pages, layouts, components, styles, scripts, content and Worker responses.

## Probe

Use existing builds, test evidence and the run-app procedure. Report unavailable measurements explicitly. Never send real mail or deploy.

## Axes

- Inspect Astro class lists, Tailwind theme tokens, light and dark states and native controls.
- **Contrast and color**: text ≥ 4.5:1 (large text ≥ 3:1) and UI components and focus indicators ≥ 3:1, checked in **both** themes; no information by color alone.
- **Keyboard and focus**: every interactive element reachable and operable by keyboard, in DOM order; a visible focus indicator (no `outline: none` without a replacement) that is not hidden behind sticky headers or overlays (2.4.11); dialogs and drawers trap and restore focus; a skip link once there is repeated navigation.
- **Targets and input**: pointer targets at least 24×24 CSS px or spaced enough (2.5.8 AA; 44×44 is AAA, not a finding); any drag interaction has a single-pointer alternative (2.5.7); hover-only affordances have a touch and keyboard equivalent.
- **Semantics**: one `h1` per view and headings in order; landmarks (`header`, `nav`, `main`, `footer`); native elements over `div` + handlers; meaningful `alt`, empty `alt` for decoration; icon-only buttons labelled.
- **Forms**: every input has a programmatic label (not placeholder-only); errors next to the field and announced (`aria-live` / `role="alert"`); required fields marked; no re-entry of data already given in the same flow (3.3.7); authentication, once added, allows paste and password managers and has no cognitive-test-only step (3.3.8); help in a consistent place (3.2.6).
- **Responsive and layout**: mobile-first; no horizontal scroll at 320 CSS px (1.4.10); media reserve space.
- **Motion**: animate `transform` / `opacity` only; UI transitions under about 300 ms; every animation honors `prefers-reduced-motion` (`motion-reduce:`); no auto-playing large motion.
- Verify Turnstile loading, expiry, retry and network failure. Keep the entered message on failure.

## Critical when

A user cannot complete a core task with the keyboard, read content or recover from a form error.

## Overlaps

Keep one owner per finding. SEO owns indexability, UI owns accessibility, performance owns resource costs and security owns trust boundaries.

## Accepted

Static rendering with selective Worker routing and native browser interactions.
