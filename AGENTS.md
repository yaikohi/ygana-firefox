# Ygana

Firefox and desktop Chrome (120+) MV3 WebExtension that adds `<ruby>` furigana above Japanese kanji on web pages. Built with WXT + TypeScript; Firefox remains the primary release target.

## Layout

- `src/entrypoints/content.ts` — content script entry; wires lazy tokenizer, annotator, page observer, appearance color, hover-only class, lazy dictionary tooltip, local vocabulary lookup history, and tooltip saving
- `src/entrypoints/options/` — options page with the shared Fogged Glass shell and appearance form for explicit Light/Dark theme, light/dark furigana colors, reading script, hover-only readings, and dictionary individual-kanji entries
- `src/entrypoints/popup/` — 360px Fogged Glass toolbar popup with On/Off, Visual (shared appearance form), and Flashcards quick vocabulary surface tabs plus an All options link
- `src/entrypoints/flashcards/` — dedicated Fogged Glass full-page vocabulary manager opened in a new tab; complete history grouped by day, list management, saved-word editing/membership/removal, duplicate prompts, pause/clear, and TSV export
- `src/core/` — pure, unit-tested logic: annotation planning, tokenizer wrapper, site/appearance state, dictionary lookup, vocabulary history/saved words/lists/TSV formatting, and tooltip positioning
- `src/dom/` — DOM/browser logic: exclusions, annotation, page observer, site/appearance stores and form, furigana color, hover-only class, lazy dictionary loading/tooltip, context sentence extraction, vocabulary store, Flashcards UI, and download helper
- `src/shims/path.ts` — minimal `path.join` shim aliased in Vite for kuromoji's browser loader
- `modules/` — WXT build modules: kuromoji dictionary copy and KANJIDIC2/JMdict asset copy; `modules/dictionary-assets.ts` distinguishes all copied dictionary files from the web-accessible payload subset used by the data module and manifest web-accessible resources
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
- `task e2e` passes for browser-dependent changes (DOM/rendering, options, manifest, storage, dictionary); visual styling and layout still need a manual Firefox check. Chrome compatibility requires a manual Chrome 120+ check (desktop Chromium 120+ is accepted as equivalent when Google Chrome is unavailable, per `docs/decisions/004-chromium-equivalence-for-manual-chrome-checks.md`) recorded in the spec.
- Behaviour has tests where practical; DOM/rendering changes are checked in real Firefox, and Chrome-affecting changes are checked manually in Chrome 120+ (or equivalent desktop Chromium 120+).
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

When DOM/rendering, options, manifest, storage, or dictionary behavior changes, also run `task e2e`. It requires a headless-capable Firefox executable on `PATH`, or set `FIREFOX=/path/to/firefox`. It builds `.output/firefox-mv3/`, starts the local fixture server, installs the built extension as a temporary add-on in headless Firefox, runs the smoke checks (static/dynamic/SPA annotations with the real bundled kuromoji dictionary, hover/focus word and kanji dictionary tooltip loading the bundled payloads, tooltip Save/S-key/saved state and duplicate prompt, local vocabulary history/list/clear/export behavior, full-page Flashcards manager opening, exclusions and title, uncaught page/extension errors, options persistence and live updates including hover-only mode and individual-kanji visibility, and popup tabs/controls and the real popup site toggle across same-host tabs), and cleans up Firefox, the server, and the temporary profile.

`task e2e` does not assert visual styling or layout. When changing appearance, CSS, toolbar/site-state behavior, hover-only visuals, or tooltip placement/readability, still check `fixtures/test.html` manually in Firefox (`task serve` + `task dev`), including toggling one of two tabs on the same hostname updating both pages and badges immediately, and real-site SPA navigation (e.g. GitHub repo navigation). For Chrome-affecting changes, verify in Chrome 120+ (or desktop Chromium 120+ when Google Chrome is unavailable, per ADR 004) by loading `.output/chrome-mv3/` unpacked (or unpacking `.output/ygana-<version>-chrome.zip`) and record the browser name and version, commands, checked features, load result, and console errors in the spec.

## Rules and invariants

- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnused*`). Auto-imports are disabled (`imports: false`); use explicit imports.
- Keep pure decision logic in `src/core/` and DOM work in `src/dom/`; inject the tokenizer into `createAnnotator` so tests never need kuromoji or `browser`.
- Vocabulary history, saved words, automatic day lists, and custom lists live locally in `browser.storage.local` under `vocabulary` (version 1), shared across sites, on by default until cleared. History is deduplicated by headword + reading and keeps latest word/reading/meanings, hovered timestamp, source title/URL, and context sentence; pausing stops new entries but keeps history and manual saves, and clearing removes history only. Saving adds a unique word to the automatic local-encounter-day list plus selected custom lists; duplicate saves require Keep existing/Replace/Cancel; list membership is stored only in list keys, day lists prune when empty, custom lists persist empty, and deleting a saved word leaves history. Export UTF-8 TSV with no header and fixed `Word`, `Reading`, `Meaning`, `Sentence`, `Source`, `Tags` columns, one row per unique saved word in scope, `; ` joined meanings, HTML-escaped sentence with the target wrapped in `<b>…</b>`, merged unique list names in Tags, normalized tabs/newlines, and no trailing newline. Do not add page markers, SRS, `.apkg`, sync, network calls, dependencies, or new permissions.
- Tokenizer: `kuromoji` npm package; dictionary is NOT committed — it is copied at build time from `node_modules/kuromoji/dict` by the WXT module. The manifest version comes from `package.json`; MV3 is pinned in `wxt.config.ts`.
- Hover dictionary: KANJIDIC2- and JMdict-derived gzipped JSON payloads and CC BY-SA 4.0 notices are committed under `data/`; `modules/kanjidic-data.ts` copies them at build time and `modules/dictionary-assets.ts` exposes only the two payloads as manifest web-accessible resources (the notices are copied into the package but not exposed to pages); the content script loads the word dictionary lazily from `browser.runtime.getURL` on first tooltip or first kana-only candidate check, and KANJIDIC2 only on first kanji tooltip, caching each and retrying the failed one on the next hover or candidate. The tooltip shows the matching word entry first (using `data-ygana-word` base form when available), then optional per-kanji entries controlled by `appearance.showIndividualKanji` (default on); when off, or for kana-only wrappers, KANJIDIC2 is not loaded. Keep each compressed payload at or below 2 MiB; regenerate only from local KANJIDIC2/JMdict XML files, never in a build hook or from the network. Attribution must name KANJIDIC2 or JMdict, EDRDG, the source URL, CC BY-SA 4.0, and modifications; record source/license decisions in `docs/decisions/` and `docs/reference/dictionary-data.md`.
- Annotate kanji-bearing tokens with `<ruby>`/`<rt>` and dictionary-matched kana-only content tokens (two or more kana) with focusable `<span class="ygana-kana">` wrappers without furigana; `<rt>` shows the configured reading script (hiragana by default, or katakana). Never rewrite `innerHTML`; only replace individual text nodes. Group all non-excluded inline text nodes within a block—including punctuation, parentheses, Latin, and whitespace nodes—before tokenizing so tokenization sees the exact inline text and words split by inline tags keep correct readings; never split a token spanning text nodes into wrong per-node rubies, and track each text node's last value in a `WeakMap` so in-place updates are re-annotated.
- Never modify `head`, `title`, `script`, `style`, `code`, `pre`, form fields, `ruby/rt`, `contenteditable`/`translate="no"` subtrees, or the tooltip container (ancestor-aware exclusion), including in-place character-data mutations inside those ancestors. Ygana-owned `ruby.ygana-ruby` and `span.ygana-kana` elements are focusable with `tabindex="0"` in either hover-only mode; site-provided `<ruby>` elements must stay untouched and never trigger the tooltip. The tooltip itself uses `data-ygana-tooltip`, ignores pointer events except its Save and duplicate-prompt buttons, stays in the viewport without layout shift, hides on leave/blur/Escape, supports S-key saving when an annotation is focused or the tooltip is open, and is removed when annotations/site are disabled.
- Keep the `MutationObserver` connected (no disconnect during async tokenizer loads), ignore Ygana-owned mutation targets/added nodes, and debounce dynamic changes; dedupe overlapping roots and expand character-data/inline roots to the nearest block group.
- Firefox and Chrome (120+) MV3 targets; no remote scripts or remote fetches. Build must stay offline after `npm install` (Nix flake requirement): no network calls in build hooks or runtime config. `wxt.config.ts` generates a shared manifest with only `storage` and `tabs` permissions, the same popup/options/content scripts and web-accessible resources, Gecko fields only for Firefox, and `background.service_worker` for Chrome instead of `background.scripts`. Browser APIs use `browser` from `wxt/browser`; message handlers must use `sendResponse` where a reply is needed so Chrome and Firefox both work. Keep Chrome output in `.output/chrome-mv3/` and the verified Chrome zip named `ygana-<version>-chrome.zip`.
- Do not add dependencies unless needed; package installs are recorded in `package.json`.
- `package.json` `version` is the source of truth; WXT generates the manifest version. Never edit a generated manifest. Releases require a matching `v<version>` tag and `## <version>` section in `CHANGELOG.md`.
- Release artifacts live under `.output/`: unsigned Firefox zip, sources zip, optional AMO-signed `.xpi`, and `SHA256SUMS`. The verified Chrome zip (`ygana-<version>-chrome.zip`) is a local/CI artifact, not a signed GitHub Release file. Do not commit artifacts or AMO secrets.
- `Taskfile.yml` is the canonical command surface; keep docs and CI aligned with it. Release signing runs through `task sign` and the tag-triggered GitHub Actions workflow.
- Oxc (`oxlint`, `oxfmt`) and fallow are dev-only tooling wired into `task check` and CI; keep the build offline and do not add runtime dependencies, remote calls, or new permissions for them.

## Known future work

- Global master toggle (per-site toggle is done in the toolbar popup).
- Move tokenizer into a background page/messaging to avoid loading the 18 MB dictionary per tab.
- Nix flake + home-manager module packaging (see `PLAN.md`).
