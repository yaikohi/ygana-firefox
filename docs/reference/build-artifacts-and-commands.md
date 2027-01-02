# Build artifacts and commands

This page is the reference for local tasks, CI workflows, release artifacts, and versioning rules.

## Taskfile commands

`Taskfile.yml` is the canonical local and CI command surface. Use `task <name>` from the repository root after `mise install`. The npm scripts remain available as implementation details.

| Task | Purpose |
| --- | --- |
| `task check` | Run typecheck, Oxlint code lint, Oxfmt format check, tests, Firefox build, `web-ext lint`, Chrome package build/verification, and fallow dead-code check; fast and browser-free. |
| `task e2e` | Build the extension, start the local fixture server, run headless Firefox smoke checks against the temporary add-on, and clean up. |
| `task build` | Build Firefox output into `.output/firefox-mv3/`. |
| `task build:chrome` | Build Chrome output into `.output/chrome-mv3/`. |
| `task package` | Run `wxt zip` and verify the Firefox archives, manifest, and checksums. Alias: `task zip`. |
| `task package:chrome` | Build, zip, and verify the Chrome archive without requiring a browser. |
| `task verify:artifact` | Verify existing Firefox artifacts and regenerate `.output/SHA256SUMS`. |
| `task sign` | Package, sign the Firefox extension with AMO unlisted, copy the signed `.xpi`, and verify checksums. |
| `task release:validate` | Validate `package.json` version, an optional tag, and the matching `CHANGELOG.md` section. |
| `task release:notes` | Extract the current version's changelog section to `.output/release-notes.md`. |
| `task dev` | Run WXT Firefox development mode with reload. |
| `task dev:chrome` | Run WXT Chrome development mode with reload. |
| `task install` | Build and install Ygana temporarily into your default Firefox profile (close Firefox first). |
| `task serve` | Serve `fixtures/test.html` at `/test.html` on port 8765. |
| `task test` | Run Vitest. |
| `task typecheck` | Run `wxt prepare` and TypeScript checking. |
| `task lint:code` | Run Oxlint over `src/`, `tests/`, `scripts/`, `modules/`, and the TypeScript config files. |
| `task format` | Format `src/`, `tests/`, `scripts/`, `modules/`, and the config files with Oxfmt in place. |
| `task format:check` | Check formatting with Oxfmt and fail on drift without changing files. |
| `task dead-code` | Run fallow dead-code over the repository, including `src/`, `tests/`, `scripts/`, and `modules/`. |
| `task lint` | Build and run Firefox-only `web-ext lint` on `.output/firefox-mv3/`. |

`task check` runs TypeScript typechecking, Oxlint code linting, Oxfmt format checking, Vitest, the Firefox build, `web-ext lint`, the Chrome package build and verification, and fallow dead-code checks. `web-ext lint` is Firefox-only and reports zero warnings because the build-time plugin in `modules/global-root-fallback.ts` replaces kuromoji's `Function("return this")()` fallback with `globalThis`; `scripts/verify-artifact.mjs` also scans every packaged script and fails if a `Function` constructor call or `eval` remains. The Chrome build is verified from its generated manifest and archive without needing a Chrome binary. `task verify:artifact` requires `unzip`. `task install` launches Firefox directly with your existing default profile and installs the unpacked build as a temporary add-on over Marionette; close Firefox before running it, or set `FIREFOX_PROFILE=/path/to/profile`. It requires local port 2828 to be free. The add-on is removed when Firefox exits, so rerun the task after closing the browser.

`task e2e` requires a headless-capable Firefox executable on `PATH`; set `FIREFOX=/path/to/firefox` to use another binary. It builds `.output/firefox-mv3/`, starts the local fixture server on a free port, installs the unpacked extension as a temporary add-on, and checks static/dynamic/SPA annotations through the background tokenizer service, hover/focus word and kanji dictionary tooltips through the background dictionary service with the bundled JMdict and KANJIDIC2 payloads, excluded regions and title, uncaught page/extension errors, and options persistence and live updates including hover-only mode and individual-kanji visibility. The fixture and its shared fixture data live in `fixtures/test.html`; the harness under `scripts/e2e/` separates browser/server lifecycle from scenario checks, and `scripts/e2e.mjs` is the CLI entry. It exits nonzero with a failure message when a check or error assertion fails, and cleans up Firefox, the server, and the temporary profile afterward. `task e2e` is Firefox-only and does not replace `task check`; Chrome compatibility is checked manually in Chrome 120+ for browser-related changes, and visual styling and layout remain manual browser checks.

### Formatting, linting, and dead code

Oxc configuration lives in `.oxlintrc.json` and `.oxfmtrc.json`; both ignore generated/vendored output (`.output/`, `.wxt/`, `node_modules/`, `data/`) and tracked skill tooling (`.agents/`, `.impeccable/`). `task lint:code` targets `src/`, `tests/`, `scripts/`, `modules/`, `wxt.config.ts`, and `vitest.config.ts`; `task format` and `task format:check` cover those plus `tsconfig.json`, `Taskfile.yml`, `package.json`, `.oxlintrc.json`, `.oxfmtrc.json`, and `.fallowrc.json`. Run `task format` after edits; `task format:check` fails when a file drifts, and `task format` changes should be reviewed separately from logic changes. The formatter uses Oxfmt defaults except keeping package key order and strict HTML whitespace so template text nodes stay unchanged.

Fallow configuration lives in `.fallowrc.json`. It treats the WXT build modules (`modules/*.ts`) and manual CLI scripts invoked from the Taskfile as support entries, and treats the Marionette client's `execute`, `navigate`, and `setContext` methods as used by the e2e and install scripts. When `task dead-code` reports unused files, exports, types, or dependencies, remove them; add narrow entry-point configuration only for real entry points or public boundaries, never blanket repository or directory ignores. `task check` runs Oxlint, `task format:check`, and `task dead-code`, so CI fails on new lint, formatting, or dead-code findings.

## Artifacts

All artifacts are written under `.output/`. This table is the canonical list of release files and their meanings:

| Artifact | Producer | Meaning |
| --- | --- | --- |
| `.output/firefox-mv3/` | WXT build tasks | Unpacked Firefox MV3 extension with the bundled kuromoji dictionary, KANJIDIC2 and JMdict payloads, and dictionary notices. |
| `.output/chrome-mv3/` | `task build:chrome` / `task package:chrome` | Unpacked Chrome MV3 extension with no Gecko-only manifest fields and the same dictionaries, notices, permissions, and no web-accessible resources as Firefox. |
| `.output/ygana-<version>-firefox.zip` | `wxt zip` / `task package` | Unsigned Firefox build archive uploaded by CI. |
| `.output/ygana-<version>-chrome.zip` | `task package:chrome` | Verified unsigned Chrome build archive uploaded by CI; not a signed GitHub Release file yet. |
| `.output/ygana-<version>-sources.zip` | `wxt zip` / `task package` | Source archive for AMO source review. |
| `.output/ygana-<version>-firefox.xpi` | `task sign` / Release workflow | AMO-unlisted-signed extension for permanent installation. |
| `.output/SHA256SUMS` | `task verify:artifact` | SHA-256 checksums for the Firefox zip, sources zip, and signed `.xpi` when present. |
| `.output/release-notes.md` | `task release:notes` | Changelog section for the current version. |

`v0.1.0` was tagged before the artifact-name change landed, so its GitHub Release assets retain the former `ygana-firefox-0.1.0-firefox.xpi`, `ygana-firefox-0.1.0-firefox.zip`, and `ygana-firefox-0.1.0-sources.zip` names. Releases from the next tag onward use the `ygana-<version>-*` names above.

`SHA256SUMS` lines use the standard `sha256sum` format, so verify downloaded release files with `sha256sum -c SHA256SUMS` from the directory containing the artifacts. `task package:chrome` validates the Chrome manifest and archive contents without writing `SHA256SUMS`; Firefox release checksums and artifacts are unchanged.

## Versioning and release tags

- `package.json` `version` is the source of truth; WXT generates the manifest version from it.
- `CHANGELOG.md` carries a `## <version> - YYYY-MM-DD` section for every release.
- Release tags are annotated `v<version>` tags that match `package.json` exactly.
- `task release:validate` accepts a tag as its first argument, via `TAG`, or from `GITHUB_REF_NAME` when `GITHUB_REF_TYPE` is `tag`.
- `.releaserc.yml` configures the installed `release-skills` skill for `package.json`, `CHANGELOG.md`, release commits, `v` tags, and a `prepare_artifact` hook that runs `task package`.

## CI workflows

### `check.yml`

Runs on pull requests and pushes to `main`:

1. Checkout and install the pinned Node and Task toolchain with `mise`.
2. Install dependencies with `npm ci`.
3. Run `task check` (typecheck, Oxlint, Oxfmt format check, tests, Firefox build, `web-ext lint`, Chrome package build/verification, and fallow dead code).
4. Run `task e2e` in the required `check` job on `ubuntu-latest` (which provides Firefox), failing the job if the smoke test fails.
5. Run `task package`.
6. Upload the Firefox zip, Chrome zip, sources zip, and `SHA256SUMS` as a workflow artifact.

### `release.yml`

Runs on `v*` tag pushes with `contents: write` permissions and publishes Firefox release artifacts only:

1. Validate the tag and `CHANGELOG.md` with `TAG="${GITHUB_REF_NAME}" task release:validate`.
2. Run `task check`, `task e2e`, `task package`, and `task release:notes`.
3. Run `task sign` with `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` repository secrets.
4. Create or update the GitHub Release for the tag and upload the Firefox zip, signed `.xpi`, sources zip, and `SHA256SUMS`.

Signing is unlisted (`--channel unlisted`); the workflow uploads the source archive for AMO review. The release workflow and AMO signing remain Firefox-only; the Chrome zip is built and verified by checks and CI but is not signed or uploaded as a GitHub Release asset. No release is published if validation, checks, packaging, or signing fails.
