# Ygana plan: build the extension, learn pi

Goal: ship a Firefox furigana extension I actually use, while deliberately practicing pi's workflow features. Each phase pairs one product change with one pi skill. Do phases in order; commit at the end of each.

## Ground rules

- One logical change per commit, Conventional Commits, body explains why.
- Verify before calling done: `task check`, plus a real Firefox check via `task serve` + `task dev`.
- Ask pi to plan before non-trivial DOM/tokenizer changes; keep plans short and in-repo.
- Update `AGENTS.md` whenever a convention or command changes, so future sessions start smarter.
- Turn a picked-up feature into a one-page `specs/NNN-slug.md` from `specs/000-template.md` (or `/feature <idea>`) before implementation, and link it from its phase.
- Start each session by reading `AGENTS.md`; use `/name` for sessions worth resuming.

## Phase 0 — Done

- [x] Scaffold MV3 extension, bundled kuromoji, text-node annotation, MutationObserver on `document.documentElement`
- [x] Test page and project `AGENTS.md`
- [x] Initial commit `feat: scaffold Firefox extension for kanji furigana`
- [x] Migrate to WXT + strict TypeScript, `src/` layout, explicit imports, Vitest + happy-dom, pure core tests, strict typecheck
- [x] `.output/` build, dictionary copied from `node_modules` at build time (no 18 MB vendor dir in git)

Pi practice learned: project `AGENTS.md`, small verified slice, commit hygiene, tooling migration with checks (`task check`).

## Phase 1 — Verify in Firefox and tune rendering

Product:
- [x] Run `task serve` + `task dev`; check `fixtures/test.html` against the invariants in `AGENTS.md`
- [x] Check a real GitHub Japanese README and an issue thread
- [x] Tune `<rt>` styling (size, color, spacing) so it stays readable on busy pages ([spec](specs/016-readable-furigana-styling.md))
- [x] Add natural line spacing so furigana readings do not overlap the line above ([spec](specs/012-line-spacing.md))
- [x] Keep furigana above base text on pages with ruby CSS overrides and draw a dotted underline beneath the hovered or focused annotated word ([spec](specs/013-furigana-placement-and-target-underline.md))
- [x] Add compact, comfortable, and large reading style presets backed by CSS variables ([spec](specs/017-reading-style-presets.md))
- [x] Support vertical-writing (`writing-mode: vertical-rl`) pages with readable ruby placement ([spec](specs/018-vertical-writing.md))
- [x] Improve inline boundary handling for punctuation, parentheses, links, and mixed kanji/kana text, with tests ([spec](specs/020-inline-boundary-handling.md))
- [x] Fix any double-annotation, page-lag, or missed-node cases found ([spec](specs/021-annotation-reliability.md))
- [x] Add a repeatable real-Firefox browser smoke test for the built extension ([spec](specs/006-browser-e2e-smoke.md))

Pi practice:
- [x] Report concrete observations ("this paragraph is slow/untouched") and let pi diagnose before patching
- [x] Use `/compact` on a long session instead of restarting
- [x] Practice resuming a session (`pi --resume` / session picker) after closing the terminal

Verify: `task check` + manual checklist; commit `fix:`/`style:` per change.

## Phase 2 — Controls, options, and hover

Product:
- [x] Toolbar action to toggle furigana on the current site ([spec](specs/001-site-toggle.md))
- [x] Audit fixes: exclusion safety, toggle consistency, tests, docs ([spec](specs/002-audit-fixes.md))
- [x] Long-term use audit fixes: live-page observer cadence, kana-start toggle restoration, bounded history and private-window lookups, removal of web-accessible dictionary fingerprinting, Anki tag/escaping/context fixes, kana lookup cache, single tooltip lookup path, and flex-detection cache ([spec](specs/032-audit-fixes.md))
- [x] Persist per-site state in `browser.storage` ([spec](specs/001-site-toggle.md))
- [x] Reading display option: hiragana vs katakana ([spec](specs/004-reading-display.md))
- [x] Furigana color option per light/dark theme (explicit Light/Dark selection) ([spec](specs/003-furigana-theme-colors.md))
- [x] Optional hover-only mode: hide `<rt>` until the kanji is hovered or focused ([spec](specs/005-hover-only-readings.md))
- [x] Hover dictionary entry: show the matching word entry first (JMdict) followed by optional individual kanji readings/meanings (KANJIDIC2), with an options toggle and offline data respecting licensing, bundle size, and the Nix offline-build constraint ([spec 007](specs/007-hover-dictionary.md), [spec 008](specs/008-word-tooltip-and-kanji-toggle.md), [ADR 001](docs/decisions/001-kanjidic2-hover-dictionary.md), [ADR 002](docs/decisions/002-jmdict-word-tooltip.md))
- [x] Configurable dictionary tooltip placement: keep the current near-word hover/focus behavior or pin the tooltip to the bottom-left or bottom-right of the viewport, selectable by the user ([spec](specs/027-configurable-tooltip-placement.md))
- [x] Fogged Glass popup and options UI opened from the toolbar button: 360px popup with On/Off, Visual, and planned-state Flashcards tabs, shared theme/reading/dictionary controls, live preview, and a link to the full options page, with smooth reduced-motion-aware animations ([spec](specs/011-fogged-glass-ui.md))
- [x] Local vocabulary lookup history, saved words with automatic day lists and custom lists, duplicate handling, tooltip Save and `S` shortcut, popup quick Flashcards surface, full-page Flashcards manager, and Anki-compatible TSV export ([spec 014](specs/014-vocabulary-history-and-anki-export.md), [ADR 003](docs/decisions/003-local-vocabulary-and-anki-export.md))
- [x] Add keyboard shortcuts to toggle Ygana on the current site and open options ([spec](specs/022-keyboard-shortcuts.md))
- [x] Prioritize popup controls with a persistent site row above Reading and Vocabulary tabs, Options-owned full appearance settings, Vocabulary naming/quick-surface order, and confirmed clear history in the Ygana Vocabulary manager ([spec](specs/023-popup-menu-priority.md))
- [x] Add temporary reveal-all mode (hold a shortcut or click a badge) that leaves the saved preference unchanged ([spec](specs/024-temporary-reveal-all.md))
- [x] Support per-site appearance profiles (reading colors, reading script, hover-only) overriding a global default ([spec](specs/025-per-site-appearance-profiles.md))
- [x] Feedback fixes: configurable furigana gap with a larger default, concise options labels, and tighter status/section spacing ([spec](specs/028-feedback-fixes.md))
- [x] Spot kana-only words (hiragana and katakana) on Japanese pages and show their translation on hover or focus, reusing the dictionary tooltip and vocabulary saving without adding furigana above kana text ([spec](specs/029-kana-word-tooltips.md))

Pi practice:
- [ ] Use a prompt template (`~/.pi/agent/prompts/`) for repeated requests, e.g. `/review-check` that runs lint and diffs against `AGENTS.md` invariants
- [ ] Ask pi to write an implementation plan first; compare its plan to yours before letting it edit

Verify: `task check`; toggle off/on on two sites; restart Firefox and confirm state persists.

## Phase 3 — Performance pass

Product:
- [x] Move tokenizer + dictionary load into a background page/worker; content script sends text, receives tokens ([spec](specs/030-background-performance.md))
- [x] Only scan visible/needed nodes; batch processing on long pages ([spec](specs/030-background-performance.md))
- [x] Measure before/after on a long Japanese Wikipedia article or GitHub issue thread ([spec](specs/030-background-performance.md))

Pi practice:
- [ ] Define the measurement with pi before changing code ("what proves it's faster?")
- [ ] Use `git bisect`/a checkpoint commit deliberately to learn safe recovery from a bad agent change

Verify: numbers before/after recorded in the commit body; `task check`; manual check.

## Phase 4 — Capture conventions as a pi skill

Product/docs:
- [x] Write `~/.pi/agent/skills/ygana-ext/SKILL.md` describing the architecture, DOM invariants, tokenizer usage, and verification steps ([spec](specs/031-ygana-ext-skill.md))
- [x] Trim duplicated detail out of `AGENTS.md` and point at the skill ([spec](specs/031-ygana-ext-skill.md))

Pi practice:
- [x] Learn skill structure: frontmatter with a routing-focused `description` ("Use when changing Ygana's DOM annotation/...")
- [x] Test it cold: new session, ask a small change, confirm pi loads the skill and follows it ([spec](specs/031-ygana-ext-skill.md))
- [x] Use `/skill:ygana-ext ...` to force-load when the model misses it
- [ ] `/reload` after editing the skill in-session

Verify: the cold-session test works without re-explaining conventions ([spec](specs/031-ygana-ext-skill.md)).

## Phase 5 — Write a small pi extension

Product/tooling (pick one):
- [ ] A `pi.registerTool` tool that runs `task lint` and returns a short summary, or
- [ ] A `pi.on("tool_call")` guard that blocks edits to WXT manifest metadata in `wxt.config.ts` without a `package.json` version bump

Pi practice:
- [ ] Reference examples in `~/.../pi-monorepo/examples/extensions/` (`hello.ts`, `permission-gate.ts`)
- [ ] Test with `pi -e ./path.ts`, then install under `~/.pi/agent/extensions/` for `/reload`
- [ ] Clean up resources in `session_shutdown`; never start timers in the factory

Verify: tool/guard behaves in a fresh pi session; no breakage when extension is disabled; `task check` still passes.

## Phase 6 — Package, document, and share builds

Product:
- [x] Decide the build distribution path before implementing publish: GitHub Releases is canonical; AMO unlisted signing for permanent installs; GitHub-hosted CI first; Zot deferred
- [x] Documentation pass to make it clear how people (including me) install and use the extension: `README.md`, `docs/how-to/install-from-release.md`, `docs/how-to/cut-a-release.md`, and `docs/reference/build-artifacts-and-commands.md`
- [x] Repository structure cleanup: fixture under `fixtures/`, canonical docs links, shared dictionary asset list, split e2e harness, and historical spec notes ([spec](specs/009-repository-structure-cleanup.md))
- [x] Fix configuration, README, and docs audit findings ([spec](specs/010-configuration-and-docs-fixes.md))
- [x] Update `Taskfile.yml` as the canonical local/CI command surface for check, Firefox build, zip/package, artifact verification (version, manifest, checksum), and release validation; npm scripts remain implementation details
- [x] Update CI for builds: `task` tasks are job entry points, pull requests upload packaged artifacts, and a tag/release workflow validates and publishes GitHub Release artifacts with AMO unlisted signing
- [x] Improve code linting and formatting: add an automated formatter and code linter wired into `task check` and CI, document the style rules, and keep the build offline with no new network access ([spec](specs/015-linting-formatting-and-fallow.md))
- [x] Add fallow for dead-code reduction: wire it into `task check`/CI, remove or justify unused files, exports, and dependencies, and document the baseline and policy ([spec](specs/015-linting-formatting-and-fallow.md))
- [ ] Package the skill + pi extension as a Pi package (`pi install ./local-package`)
- [x] Publish Firefox add-on build (`task build` with `web-ext build`), maybe AMO (AMO unlisted signed release `v0.1.0`)
- [x] Add Wiped Glass extension icons (edge-to-edge 16/32/48/128 manifest `icons`, `action.default_icon`, and Firefox light/dark `theme_icons`, and the 128×128 store upload icon with 16px padding) following `docs/how-to/store-submission-checklist.md`
- [ ] Create 1280×800 store-listing screenshots and a 440×280 promotional tile, and add screenshots to README
- [ ] Improve the toolbar icon's on/off state indicator: replace the overlapping red ON badge with a clearer ON/OFF design that stays legible at 16/32px and matches the Wiped Glass icon
- [ ] Re-audit manifest permissions for least privilege (`storage`, `tabs`, `<all_urls>` content scripts), confirm `tabs` cannot be narrowed without losing same-host broadcasts, and keep permission justifications and Chrome User Data disclosures aligned with the store checklists
- [x] Remove the bundled `Function("return this")()` fallback (via build-time replacement, not dependency edits) so the package has zero `Function` constructor usage and `web-ext lint` reports no `DANGEROUS_EVAL` warning ([spec](specs/030-background-performance.md))
- [ ] Register/verify store accounts (Chrome Web Store publisher and AMO account linked to `ygana@ygana.local`), submit Firefox and Chrome listings, and record a clean-install smoke test of the submitted artifacts in Firefox and Chrome 120+ in `docs/how-to/store-submission-checklist.md`

Pi practice:
- [ ] Learn `pi install`/`pi list`/`pi remove`, package manifests, dependency rules (`peerDependencies` for pi packages)
- [ ] Try SDK or RPC mode for a tiny script (e.g. batch-annotate a file) to see pi outside the TUI

Verify: fresh machine-style install from git/npm source works; lint/build succeeds; release artifact is reproducible, versioned, checksummed, and downloadable by the chosen distribution path.

## Phase 7 — Nix flake and home-manager packaging (end goal)

Ship the extension as a Nix flake so NixOS/home-manager users can install it declaratively. Decide exact module shape in this phase; keep the constraints below in mind from now on.

Constraints that affect earlier phases:
- **Offline, deterministic build**: after `node_modules` is populated (Nix `fetchNpmDeps`/`buildNpmPackage`), `wxt build -b firefox` must not touch the network. No build hook may fetch anything; dictionary copying from `node_modules` (already done) is the right pattern.
- **Version from `package.json`** drives the generated manifest version; bump it in `package.json`, never a generated manifest.
- **No postinstall-dependent state**: `wxt prepare` must be runnable explicitly in the build; do not rely on interactive setup.
- **Fixed gecko id** (`ygana@ygana.local`) in `wxt.config.ts` so Firefox/AMO/policy references are stable.
- **Output artifact**: the `.output/firefox-mv3/` directory (and a zipped `.xpi`) is the package payload; keep `task build` and `task package` behavior predictable.
- **Licensing/metadata** in `package.json` and manifest must be accurate for redistribution.

Product/packaging:
- [ ] Add `flake.nix` with `packages.<system>.ygana` (or similar) building the Firefox MV3 extension offline with pinned npm deps
- [ ] Produce an installable artifact (zip/xpi) and verify `web-ext lint` and the manifest inside the Nix build
- [ ] Add `homeManagerModules.default` (or a plain module) wiring the extension into `programs.firefox.profiles.<name>.extensions` or Firefox `ExtensionSettings` policy
- [ ] Decide whether/how to support non-flake NixOS and direct `.xpi` install docs
- [ ] Document install/update in `README.md` (needed anyway)

Pi practice:
- [ ] Practice `nix build --dry-run` / `nix build` verification before claiming flake changes work
- [ ] Ask pi to explain the flake module interface and keep it minimal (no invented options)
- [ ] Add a Nix check (`checks.<system>`) if it stays cheap

Verify: `nix build .#ygana` succeeds offline; artifact loads in Firefox; home-manager module evaluates via a minimal test config; `task check` still passes.

## After 1.0.0

- [ ] Multilingual word lookup: add offline language packs for Dutch and Persian with English glosses, language selection, tokenization/normalisation (including Persian RTL and ZWNJ handling), and reuse of the dictionary tooltip and vocabulary saving; create a spec when picked up

## Later / backlog

- [x] Chrome build (WXT multi-browser), then package/distribute ([spec](specs/019-chrome-mv3-support.md))
- [ ] User dictionary for names / domain terms
- [ ] JLPT/frequency-based annotation filter and fade modes: bundle a local JLPT/kanji-frequency list, show readings only for less-familiar kanji or with lower opacity for familiar ones, and keep the data/Nix build offline
- [ ] Personal known-kanji deck: mark kanji as known, skip or fade their readings, and support local import/export without adding remote sync
- [ ] Reading quiz mode: hide readings on a page, reveal them on click or hover, and record `got it` / `review` marks in optional local progress
- [ ] Keep a short CHANGELOG or session notes in Obsidian; link commits to lessons learned

## Pi quick reference

- Project context: `AGENTS.md` in repo root; global rules in `~/.pi/agent/AGENTS.md`
- Test extension without installing: `pi -e ./path.ts`
- Hot reload auto-discovered extensions/skills: `/reload`
- Force a skill: `/skill:name args`
- Prompt template: `~/.pi/agent/prompts/name.md` → `/name`; shared project-agnostic templates live in `~/projects/pi-workflows/prompts/` and are linked into `~/.pi/agent/prompts/` by duskfig
- Feature loop: `/feature <idea>` → `specs/NNN-slug.md`, then `/implement-feature specs/NNN-slug.md`
- Team loop: `/team-feature` picks the next unchecked Product item in `PLAN.md`; `/team-feature <idea or spec path>` overrides it → create spec when needed, then developer → auditor → merge-gate → integrator loop on a feature branch; integration pushes a PR, waits for CI, and merges after a passing check
- Session ops: `/name`, `/resume`, `/compact`, `pi -c` (continue), `pi -r` (resume)
- Docs: `docs/extensions.md`, `docs/skills.md`, `docs/packages.md`, `docs/sdk.md` in the pi install
