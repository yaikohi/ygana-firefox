# 028 — Feedback fixes: furigana gap and UI polish

Status: done
Phase: 2 — Controls, options, and hover

## Problem / user story

As a Ygana reader, I want a clearer gap between furigana and base text, a concise options hierarchy, and unused space removed so the appearance controls are easier to scan.

## Acceptance criteria

- [x] Appearance settings include `readingGap` (`tight`, `balanced`, `airy`, default `balanced`) applied as the `--ygana-reading-clearance` block-end clearance (`0.4em`, `0.6em`, `0.85em`) independently of the reading style preset.
- [x] The default furigana gap is larger than the previous `0.32em` clearance; existing stored settings without `readingGap` receive `balanced`, and invalid values fall back to `balanced`.
- [x] The options page shows a **Furigana gap** segmented control with **Tight**, **Balanced**, and **Airy** options; changes save automatically, update the preview, and update open tabs live in horizontal and vertical writing.
- [x] Options legends are concise: **Colors**, **Style**, **Furigana gap**, **Script**, **Visibility**, **Tooltip**, **Position**, and **Profile** for the site section.
- [x] The options page collapses empty status space, removes the extra gap between **Reset to defaults** and **This site**, and groups disabled per-site controls with consistent spacing.
- [x] Docs, storage schema, tests, and the FigCraft mockups reflect the updated controls and larger default gap (`~/projects/figcraft/ygana/Ygana-options-mocks.figcraft`; PNG renders in `renders/`).
- [x] `task check` and `task e2e` pass.

## Out of scope

- Changing dictionary tooltip contents, annotation behavior, permissions, or storage keys outside `appearance`.
- Per-site furigana gap overrides.
- Redesigning the popup beyond shared preview behavior and wording.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: inspect options status spacing, legend labels, furigana gap preview, and page rendering with each gap.
- Manual Chrome: verify options layout and live gap updates in Chrome 120+ (or desktop Chromium 120+ per ADR 004) and record browser version and results.

Automated verification result: `task check` passed (typecheck, Oxlint, Oxfmt, 252 unit tests, Firefox build, web-ext lint with the expected kuromoji `DANGEROUS_EVAL` warning, Chrome package build/verification, fallow); `task e2e` passed. FigCraft mockups regenerated and rendered (311 nodes; Options Light/Dark and Popup previews). Manual visual check in desktop Firefox and Chrome 120+ was not performed in this session.
