# Ygana

Firefox and desktop Chrome (120+) MV3 WebExtension that adds `<ruby>` furigana above Japanese kanji on web pages. Built with WXT + TypeScript; Firefox remains the primary release target.

## Layout

- `src/entrypoints/background.ts` — MV3 background entry; lazily hosts the tokenizer and hover dictionaries, handles runtime messages, toolbar state, commands, and site broadcasts
- `src/entrypoints/content.ts` — content script entry; wires the annotator, page observer, appearance color, hover-only class, dictionary tooltip, local vocabulary lookup history, and tooltip saving
- `src/entrypoints/options/` — options page with the shared Fogged Glass shell and appearance form for explicit Light/Dark theme, light/dark furigana colors, reading script, hover-only readings, and dictionary individual-kanji entries
- `src/entrypoints/popup/` — 360px Fogged Glass toolbar popup with On/Off, Visual (shared appearance form), and Flashcards quick vocabulary surface tabs plus an All options link
- `src/entrypoints/flashcards/` — dedicated Fogged Glass full-page vocabulary manager opened in a new tab; complete history grouped by day, list management, saved-word editing/membership/removal, duplicate prompts, pause/clear, and TSV export
- `src/core/` — pure, unit-tested logic: annotation planning, tokenizer wrapper, site/appearance state, dictionary lookup, vocabulary history/saved words/lists/TSV formatting, and tooltip positioning
- `src/dom/` — DOM/browser logic: exclusions, annotation, page observer, site/appearance stores and form, furigana color, hover-only class, lazy dictionary loading/tooltip, context sentence extraction, vocabulary store, Flashcards UI, and download helper
- `src/shims/path.ts` — minimal `path.join` shim aliased in Vite for kuromoji's browser loader
- `modules/` — WXT build modules: kuromoji dictionary copy, KANJIDIC2/JMdict asset copy, and the build-time `global-root-fallback` transform
- `data/` — committed KANJIDIC2/JMdict gzipped payloads and attribution notices
- `fixtures/test.html` — fixture page and shared fixture data used by manual checks and `task e2e`; static, dynamic, excluded-node, dynamic excluded/title, and existing-ruby cases
- `scripts/` — local test server (`serve.mjs`), headless Firefox e2e entry (`e2e.mjs`) and harness (`e2e/` lifecycle, page helpers, scenarios), temporary profile installer, Chrome packaging (`package-chrome.mjs`), dictionary data builders, and artifact/release verification and signing scripts
- `tests/` — Vitest tests mirroring `src/` (unit + happy-dom DOM tests)
- `docs/` — user and contributor documentation; index at `docs/README.md`
- `specs/` — one-page feature specs; template at `specs/000-template.md`; older completed specs are historical snapshots, not current setup guides
- `wxt.config.ts` — WXT config and generated manifest metadata (do not add a static `manifest.json`)
- `Taskfile.yml` and `mise.toml` — canonical local/CI task surface and pinned Node and Task versions
- `.oxlintrc.json`, `.oxfmtrc.json`, `.fallowrc.json` — Oxlint rules, Oxfmt formatting, and fallow dead-code configuration; fallow entry points cover the WXT build modules and manual CLI scripts
- `.github/workflows/` — GitHub Actions check, Firefox and Chrome artifact upload, tag validation, AMO unlisted signing, and GitHub Release publication
- `README.md`, `PLAN.md`, `CHANGELOG.md`, `LICENSE`, `AGENTS.md` — overview, roadmap, release history, license, and contributor rules
- `~/projects/pi-workflows/` — shared prompt templates (`/feature`, `/implement-feature`, `/team-feature`), subagent roles, and the developer → auditor → merge-gate → integrator workflow; linked into `~/.pi/agent/` by duskfig
- `~/.pi/agent/skills/ygana-ext/SKILL.md` — `ygana-ext` skill with detailed Ygana architecture, DOM/storage invariants, and browser verification rules

## Commands

- `mise install` — install pinned Node and Task
- `task check` — typecheck, Oxlint code lint, Oxfmt format check, tests, Firefox build, `web-ext lint`, Chrome package build/verification, and fallow dead-code check; fast check without a browser, used in CI and before commits
- `task e2e` — build Firefox and run the headless Firefox smoke test; requires Firefox (or `FIREFOX=/path/to/firefox`)
- `task dev` / `task dev:chrome` — WXT dev mode for Firefox or Chrome with reload-on-change
- `task install` — build and install Ygana temporarily into your default Firefox profile; close Firefox first (or set `FIREFOX_PROFILE`)
- `task build` / `task build:chrome` — production build to `.output/firefox-mv3/` or `.output/chrome-mv3/`
- `task package` — build, package, verify Firefox archives/manifest, and write `SHA256SUMS` (alias `task zip`)
- `task package:chrome` — build, package, and verify `.output/ygana-<version>-chrome.zip` without a browser
- `task verify:artifact` — re-verify packaged artifacts and regenerate checksums; requires `unzip`
- `task sign` — package and sign with AMO unlisted; requires `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET`
- `task release:validate` — validate package version, optional `TAG`, and `CHANGELOG.md` entry
- `task release:notes` — write the current changelog section to `.output/release-notes.md`
- `task lint:code` — run Oxlint over `src/`, `tests/`, `scripts/`, `modules/`, and the TypeScript config files
- `task format` / `task format:check` — format with Oxfmt in place or verify formatting without changes
- `task dead-code` — run fallow dead-code over the repository, including `src/`, `tests/`, `scripts/`, and `modules/`
- `task typecheck` / `task test` / `task lint` / `task serve` — individual development tasks
- npm scripts remain available as implementation details; use Taskfile tasks in docs and CI

## Feature workflow

Read this file, then the relevant spec in `specs/` and phase in `PLAN.md`.

1. Clarify an idea into `specs/NNN-slug.md` with `/feature <idea>`; do not write code before the spec is approved.
2. Implement from the spec with `/implement-feature specs/NNN-slug.md`; write failing tests first where practical.
3. Verify using the Definition of Done below.
4. Review against both the spec's acceptance criteria and these invariants (`/parallel-review` or `/review-loop`). For a full role-separated pass, run `/team-feature` with no argument to pick the first unchecked `Product` item in `PLAN.md`, or pass an idea/spec path: it creates a spec from the idea when needed, then loops developer → auditor → merge-gate (up to three rounds) on `feat/NNN-slug`. A developer implements and commits, a read-only auditor checks the branch and runs `task check`, and a read-only merge gate returns `VERDICT: MERGE` or `VERDICT: BLOCK`. On a block, the next round continues on the same branch. On `VERDICT: MERGE`, an integration role pushes the branch, opens or reuses a pull request, waits for the required CI `check`, and merges to `main` only if CI passes. The roles open as visible Herdr tabs when launched inside Herdr.
5. Update the spec status, link it from `PLAN.md`, and commit one logical change. Ask before committing directly on `main`; the feature loop merges through a pull request only after the merge gate and required CI check pass.

## Definition of Done

- `task check` passes with zero `web-ext lint` errors or warnings. `task check` also builds and verifies the Chrome package without a browser.
- `task e2e` passes for browser-dependent changes; follow the `ygana-ext` skill for browser verification and manual Firefox/Chrome checks.
- Behaviour has tests where practical; DOM/rendering changes are checked in real Firefox.
- Invariants below are respected; no unnecessary dependencies; smallest coherent change.
- Relevant docs are updated in the correct Diataxis location, or the spec states docs impact is `none`.
- Feature spec status and `PLAN.md` are updated.
- Reviewed against the acceptance criteria and these standards before commit.

## Docs map

- `docs/how-to/` — task recipes.
- `docs/reference/` — settings, storage keys, exclusions, commands.
- `docs/explanation/` — architecture, design rationale, privacy model.
- `docs/decisions/` — short ADRs for durable choices.

Create a page only when there is content, and keep each page in one quadrant.

## Verification

Run `task check`. It runs TypeScript typechecking, Oxlint, Oxfmt format checking, Vitest, the Firefox build, `web-ext lint`, Chrome package build/verification, and fallow dead-code checks. Kuromoji's `Function("return this")()` fallback is replaced at build time by the WXT build plugin rather than editing dependency code, and artifact verification rejects `Function` constructor and `eval` usage; `web-ext lint` reports zero errors or warnings. `task check` stays browser-free.

Formatting is enforced by Oxfmt: run `task format` after edits, and `task format:check` fails on drift. Keep formatter changes separate from logic changes. Fallow is enforced by `task dead-code`; when it reports unused files, exports, types, or dependencies, remove them. Add a narrow documented entry to `.fallowrc.json` only for real entry points or public boundaries (currently the WXT build modules, manual CLI scripts, and Marionette helper methods used through scripts); do not add blanket repository or directory ignores.

For browser-dependent changes and manual Firefox/Chrome verification, follow the `ygana-ext` skill.

## Rules

Load the `ygana-ext` skill (`~/.pi/agent/skills/ygana-ext/SKILL.md`) before changing annotation/DOM code, background tokenizer or dictionary messaging, hover dictionaries/tooltips, vocabulary storage, or extension UI/build verification. It owns the detailed DOM, tokenizer, dictionary, storage, UI, and artifact invariants.

- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnused*`). Auto-imports are disabled (`imports: false`); use explicit imports.
- Keep pure decision logic in `src/core/` and DOM/browser work in `src/dom/`; inject the tokenizer into `createAnnotator` so tests never need kuromoji or `browser`.
- Tokenizer and hover dictionaries load lazily in the background script; message handlers use `sendResponse` where a reply is needed so Chrome and Firefox both work. Build stays offline after `npm install`; no remote scripts, remote fetches, or new dependencies/permissions.
- Firefox and Chrome (120+) MV3 targets. `wxt.config.ts` generates the shared manifest with only `storage` and `tabs` permissions, Gecko fields only for Firefox, and `background.service_worker` for Chrome instead of `background.scripts`. Never edit generated manifests.
- Do not edit `node_modules`; kuromoji's `Function("return this")()` fallback is replaced by the build plugin `modules/global-root-fallback.ts`, and artifact verification rejects `Function` constructor/eval usage; `web-ext lint` must stay clean.
- `package.json` `version` is the source of truth; releases require a matching `v<version>` tag and `## <version>` section in `CHANGELOG.md`.
- `Taskfile.yml` is the canonical command surface; keep docs and CI aligned with it. Release artifacts live under `.output/`; never commit artifacts or AMO secrets.
- Oxc (`oxlint`, `oxfmt`) and fallow are dev-only tooling wired into `task check` and CI.

## Known future work

- Global master toggle (per-site toggle is done in the toolbar popup).
- Nix flake + home-manager module packaging (see `PLAN.md`).
