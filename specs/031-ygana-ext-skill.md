# 031 — Ygana conventions skill

Status: complete
Phase: 4 — Capture conventions as a pi skill

## Problem / user story

As a Ygana contributor using pi, I want Ygana's detailed architecture, DOM/storage invariants, and verification rules available as a discoverable skill, so fresh sessions load the right conventions without duplicating a large always-on `AGENTS.md`.

## Acceptance criteria

- [x] `~/.pi/agent/skills/ygana-ext/SKILL.md` exists with routing-focused frontmatter and covers current background architecture, DOM annotation invariants, tokenizer/background usage, dictionaries/tooltips, vocabulary storage, build cleanup, and verification commands.
- [x] `AGENTS.md` points to the `ygana-ext` skill for detailed invariants, trims the duplicated rules, and reflects the current background tokenizer/dictionary architecture.
- [x] A fresh pi session discovers the skill and can apply it without re-explaining the Ygana conventions.
- [x] `task check` passes; PLAN and spec links are updated; no product behavior, dependencies, permissions, or storage formats change.

## Out of scope

- Packaging the skill and pi extension as a Pi package (Phase 6).
- Changing extension behavior, manifest permissions, or dependencies.
- Moving workflows or prompts into a new shared location.

## Verification

- Automated: `task check` passed (typecheck, lint, format, 40 test files / 284 tests, Firefox build, zero-warning `web-ext lint`, Chrome package verification, fallow clean).
- Fresh-session skill check: `pi -p --no-session "Using only the automatically loaded skills..."` discovered `ygana-ext` and answered that the tokenizer and hover dictionaries run lazily in the MV3 background script and that `innerHTML` must never be rewritten.
- Forced skill check: `pi -p --no-session "/skill:ygana-ext Reply with exactly: SKILL_LOADED"` returned `SKILL_LOADED`.
- Manual review: `AGENTS.md` retains workflow, commands, and release policy, points at `ygana-ext` for detailed invariants, and reflects the background architecture; `task format:check` passes.
- Interactive `/reload` was not exercised from non-interactive print mode; it remains a manual TUI practice item in `PLAN.md`.

## Docs impact

- Tutorial: none.
- How-to: none.
- Reference: `AGENTS.md` updated with the skill pointer and trimmed duplicated detail.
- Explanation: `~/.pi/agent/skills/ygana-ext/SKILL.md` documents current background architecture and invariants.
