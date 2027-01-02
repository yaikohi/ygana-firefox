# Store submission quality checklist

Release gate for submitting Ygana to Chrome Web Store (CWS) and Mozilla Add-ons (AMO). Audit against the candidate build before packaging and update the status checkboxes and notes with each submission.

Last audited: 2026-12-31 against version `0.1.0` (AMO unlisted version submitted, signed, and published on GitHub Releases; AMO Developer Hub metadata updated; Chrome Web Store not submitted; no listed AMO submission yet).

## 1. Code, bundling, and architecture

- [x] **No remote code execution:** no remote scripts, network fetches of code, or dynamic execution of externally fetched JavaScript/WebAssembly. The build replaces kuromoji's `Function("return this")()` global-root fallback with `globalThis`, `web-ext lint` reports zero warnings, and artifact verification rejects any packaged `Function` constructor or `eval` call.
- [x] **Manifest compatibility:**
  - [x] Chrome: Manifest V3 with `background.service_worker`.
  - [x] Firefox: Manifest V3 with `background.scripts`, `browser_specific_settings.gecko.id` (`ygana@ygana.local`), and `data_collection_permissions.required: ["none"]`.
- [x] **No obfuscation:** TypeScript source is readable; Vite emits minified but unobfuscated bundles.
- [x] **Reproducible source archive (Firefox / AMO):** `task package` produces `.output/ygana-<version>-sources.zip` containing `README.md`, `package-lock.json`, `Taskfile.yml`, `mise.toml`, `wxt.config.ts`, `src/`, `tests/`, `scripts/`, `modules/`, `docs/`, `specs/`, and `data/`; build instructions are in `README.md` and `docs/reference/build-artifacts-and-commands.md`. `task sign` uploads this archive with `--upload-source-code`.
- [x] **Unmodified third-party dependencies (Firefox):** `kuromoji` comes from npm unmodified; adaptations are the local `src/shims/path.ts` Vite alias and the build-time `modules/global-root-fallback.ts` plugin that replaces the `Function("return this")()` fallback with `globalThis`. KANJIDIC2 and JMdict data are committed with CC BY-SA 4.0 notices under `data/`.

## 2. Permissions and purpose

- [ ] **Least-privilege permissions:** `storage` and `tabs` only; no `host_permissions`. Content scripts match `<all_urls>` because annotation runs on arbitrary Japanese pages. `tabs` is used to read active-tab URLs for the popup, compute badge/title hostnames, broadcast toggles to every open tab on the same hostname, and open the Flashcards page. Justifications are written in `docs/explanation/architecture-and-privacy.md` and `docs/reference/toolbar-and-storage.md`. Re-check at each submission whether `tabs` can be narrowed without losing same-host broadcasts.
- [x] **Single purpose compliance (Chrome):** one cohesive function (furigana readings for Japanese pages) with related options, popup, and local vocabulary export.
- [ ] **Permission justifications prepared (Chrome):** repository docs contain the explanations; paste them into the Developer Dashboard at submission.

## 3. Privacy, security, and consent

- [x] **Privacy policy published:** not required while no data leaves the device; no analytics, telemetry, accounts, or remote requests. Publish a URL only if that changes.
- [ ] **Disclosure parity (Chrome):** complete the Developer Dashboard "User Data" disclosures as no data collected/transmitted, matching `README.md` and `docs/explanation/architecture-and-privacy.md`.
- [x] **Explicit in-product data consent (Firefox):** not applicable while no data leaves the browser; the manifest declares `data_collection_permissions.required: ["none"]`.

## 4. Store listing and assets

- [ ] **Developer accounts ready:**
  - [ ] Chrome Web Store account registered (one-time fee, dedicated publisher email/group).
  - [x] Mozilla Add-ons account registered and linked to the add-on for Gecko ID `ygana@ygana.local`.
- [ ] **Visual assets meet spec (Chrome):**
  - [x] Extension icons: edge-to-edge Wiped Glass `16/32/48/128` manifest `icons`, `action.default_icon`, and Firefox light/dark `theme_icons` pairs; the `128×128` store upload icon (96×96 artwork with 16px transparent padding) is exported at `.output/penpot-design/clean/store-icon-128.png`.
  - [ ] At least one `1280×800` screenshot.
  - [ ] `440×280` small promotional tile.
- [x] **Policy-compliant copy:** name `Ygana` avoids trademark impersonation; description is a single feature sentence without keyword stuffing.

## 5. Pre-release and packaging verification

- [ ] **Clean local smoke test:** run `task check`, `task e2e`, then load the final production zip unpacked in Firefox and Chrome 120+ (or desktop Chromium 120+ per [ADR 004](../decisions/004-chromium-equivalence-for-manual-chrome-checks.md)) with zero Ygana console errors, and record the browser versions and results. Prior manual results for 0.1.0 are recorded in `specs/019-chrome-mv3-support.md`; repeat for the submitted build.
- [x] **Version incremented:** `package.json` is the source of truth and WXT generates the manifest version. `0.1.0` is the first submission; bump the version for every later submission or resubmission.
- [x] **Signing accounted for (Firefox unlisted):** off-store Firefox builds go through `task sign` (`web-ext sign --channel unlisted --upload-source-code`) to produce a signed `.xpi`; the release workflow requires `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET`. `0.1.0` was signed through AMO unlisted and published on GitHub Releases.

## Related

- [Cut a release](cut-a-release.md)
- [Install in Chrome](install-in-chrome.md)
- [Install, update, or uninstall from a release](install-from-release.md)
- [Architecture and privacy](../explanation/architecture-and-privacy.md)
