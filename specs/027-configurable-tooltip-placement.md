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

Automated verification result (2027-01-02): `task check` passed (typecheck, Oxlint, Oxfmt, 251 tests across 36 files, Firefox build, `web-ext lint` with the single expected `DANGEROUS_EVAL` warning, Chrome package build/verification, fallow), and `task e2e` passed with real-Firefox checks for the **Tooltip position** options control, persistence of `bottom-left`, pinned corner geometry, and content-height repositioning when the duplicate prompt appears.

Manual Firefox result (2027-01-02): completed in Mozilla Firefox 162.0.2 (Linux, headless, temporary add-on from `.output/firefox-mv3/` installed in a fresh profile through the repository's Marionette harness) with `task build`, `task serve` (`http://localhost:8765/test.html`), and a scripted interactive pass. Verified the **Tooltip position** segmented control is visible with **Near word** default; selecting **Bottom left** and **Bottom right** saves and persists across options reload; **Near word** remains fixed near the focused word with `pointer-events: none` and click-through; switching to **Bottom left** updates an open tooltip live to a left/bottom 8px gap (1366x682 viewport); scrolling 900px and resizing to 920x606 keeps the 8px gaps; the Save/duplicate prompt grows the tooltip from 268.2px to 426.05px while keeping left/bottom 8px gaps and staying in the viewport, with **Cancel** restoring **Saved**; **Bottom right** pins with right/bottom 8px gaps (1280x814 viewport). The popup showed **On for this site** for `localhost`; toggling it off and on updated two same-host fixture tabs immediately (rubies removed then restored; both badges and titles `OFF` then `ON`). Real-site SPA navigation on GitHub (`yaikohi/ygana` -> Issues) kept the same document and annotated newly appended Japanese text. Screenshots reviewed for the options control, near-word and both pinned corners, scrolled/resized views, duplicate prompt, popup, and GitHub SPA view. Console/extension errors: none; Firefox stderr contained only the headless-mode notice.

Verification note (2027-01-02): per [ADR 004](../docs/decisions/004-chromium-equivalence-for-manual-chrome-checks.md), desktop Chromium 120+ is accepted as equivalent to desktop Google Chrome 120+ for manual Chrome checks when branded Google Chrome is unavailable. This environment provided Chromium 159.0.8154.112 and no Google Chrome binary.

Manual Chrome/Chromium result (2027-01-02): checked Chromium 159.0.8154.112 in headless mode with a fresh profile. Commands: `task package:chrome` (which builds `.output/chrome-mv3/` and `.output/ygana-0.1.0-chrome.zip`), `task serve` for the fixture, and a CDP-driven interactive pass loading first `.output/chrome-mv3/` unpacked and then the extracted `.output/ygana-0.1.0-chrome.zip` in a separate fresh profile. Both load paths succeeded: the Ygana service worker started, options and fixture pages loaded, and the extension manifest was Ygana 0.1.0 with `storage`/`tabs` permissions. Repeated tooltip placement checks passed in both modes: **Tooltip position** appeared with labels **Near word**, **Bottom left**, **Bottom right** and default `near-word`; **Near word** stayed near the focused word, `position: fixed`, `pointer-events: none`; selecting **Bottom left** updated an open tooltip live to left/bottom 8px gaps and saved/persisted; scrolling 900px and resizing to 920x606 kept the 8px gaps; `S` saved `今日` and a second `S` opened the duplicate prompt (height 268.1px -> 425.8px) still pinned with left/bottom 8px gaps and top in viewport, with **Cancel** restoring **Saved**; selecting **Bottom right** updated live with right/bottom 8px gaps inside the layout viewport excluding the 15px scrollbar (clientWidth 1265, tooltip right 1257) and persisted across options reload; click-through with real mouse input passed in **Near word**, **Bottom left**, and **Bottom right** modes; selecting **Near word** restored non-pinned placement live. The Chromium pass caught a scrollbar-width viewport bug in the new bottom-right placement; `src/dom/dictionary-tooltip.ts` now uses the layout viewport (`documentElement.clientWidth`/`clientHeight`, with window fallback), covered by a new unit test, and both Chromium load paths were re-run after rebuilding. Console errors: no Ygana/extension errors or exceptions; the local fixture server logged only its missing `/favicon.ico` (404). Screenshots reviewed for options default, near-word, bottom-left, duplicate prompt, bottom-right, persisted bottom-right options, and near-word restored views in both unpacked and packaged runs.

## Docs impact

- Tutorial: none.
- How-to: document choosing the tooltip position in `docs/how-to/look-up-kanji.md`.
- Reference: document the **Tooltip position** control, `tooltipPlacement` appearance field and defaults in `docs/reference/toolbar-and-storage.md`.
- Explanation: describe near-word and pinned-corner placement, viewport clamping, and live updates in `docs/explanation/architecture-and-privacy.md`.
