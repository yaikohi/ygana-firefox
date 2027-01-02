# 027 — Configurable dictionary tooltip placement

Status: done
Phase: 2 — Controls, options, and hover

## Problem / user story

As a Ygana reader, I want the dictionary tooltip to appear either near the hovered or focused word or pinned to the bottom-left or bottom-right corner of the page, so that the tooltip does not cover nearby text while I read and I can choose the position that suits my screen and reading style.

## Acceptance criteria

- [x] Global appearance settings include `tooltipPlacement` with values `near-word`, `bottom-left`, and `bottom-right`; `near-word` is the default and preserves the current centered-below/anchor-flipping placement behavior.
- [x] Existing stored appearance settings without `tooltipPlacement` resolve to `near-word`; invalid stored values also fall back to `near-word` without changing other appearance fields.
- [x] The shared appearance form shows a **Tooltip position** segmented control with **Near word**, **Bottom left**, and **Bottom right** options, and the selected value round-trips through appearance storage and live form synchronization.
- [x] In `bottom-left` and `bottom-right` modes, the tooltip is pinned with a `8px` viewport margin at the corresponding bottom corner, clamped within the viewport, and remains fixed while the page scrolls; it repositions on viewport resize and when its content height changes (for example when the Save/duplicate prompt appears).
- [x] Changing the setting updates a visible tooltip immediately in open tabs when the setting changes, without requiring a reload, and keeps the tooltip click-through except for its Save and duplicate-prompt buttons.
- [x] Tooltip hide behavior, focus/keyboard support, `S` saving, dictionary content, exclusion rules, layout stability, permissions, and dependencies are unchanged.
- [x] `task check` and `task e2e` pass.

## Out of scope

- Per-site tooltip placement overrides.
- Arbitrary drag-to-position coordinates, top corners, or RTL-specific mirroring.
- Changing tooltip contents, styling, fonts, or dictionary loading.
- Moving or redesigning the popup or Options page layout.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: open the fixture page, confirm the **Tooltip position** control is visible and persisted; check **Near word** behavior is unchanged; select **Bottom left** and **Bottom right** and confirm the tooltip pins to the matching corner, stays click-through, repositions after scrolling/resizing and after the Save/duplicate prompt changes height, and updates live when the setting changes.
- Manual Chrome: load `.output/chrome-mv3/` unpacked in Chrome 120+ (or desktop Chromium 120+ per ADR 004), repeat the tooltip placement checks, and record browser version, commands, checked features, load result, and console errors.

Automated verification result (2027-01-02): `task check` passed (typecheck, Oxlint, Oxfmt, 250 tests, Firefox build, `web-ext lint` with the single expected `DANGEROUS_EVAL` warning, Chrome package build/verification, fallow), and `task e2e` passed with real-Firefox checks for the **Tooltip position** options control, persistence of `bottom-left`, pinned corner geometry, and content-height repositioning when the duplicate prompt appears. Manual visual Firefox and Chrome checks remain pending.

## Docs impact

- Tutorial: none.
- How-to: document choosing the tooltip position in `docs/how-to/look-up-kanji.md`.
- Reference: document the **Tooltip position** control, `tooltipPlacement` appearance field and defaults in `docs/reference/toolbar-and-storage.md`.
- Explanation: describe near-word and pinned-corner placement, viewport clamping, and live updates in `docs/explanation/architecture-and-privacy.md`.
