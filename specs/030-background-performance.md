# 030 — Background processing, long-page performance, and clean build

Status: complete
Phase: 3 — Performance pass; 6 — Package, document, and share builds

## Problem / user story

As a Ygana reader, I want pages with long Japanese text to annotate quickly without loading the tokenizer and dictionaries into every tab or scanning the whole page up front, and as a reviewer I want the packaged extension to contain no `Function` constructor fallback or `DANGEROUS_EVAL` warning.

## Acceptance criteria

- [x] The kuromoji tokenizer and both hover dictionaries load lazily in the extension background script instead of the content script; content scripts request tokenization and dictionary lookups through browser runtime messages and receive structured results, while the Firefox and Chrome MV3 background contexts both work without editing the kuromoji dependency.
- [x] Long pages batch tokenization instead of one message per block and defer offscreen text groups until they approach the viewport; ordinary short pages and the existing fixture annotate as before, and dynamic/SPA updates still re-annotate.
- [x] Before/after measurements on a long Japanese page show materials from the same 250-paragraph Wikipedia text fixture, with first-annotation and settled-annotation times recorded in the implementation commit body.
- [x] The bundled kuromoji `Function("return this")()` fallback is replaced at build time (not by editing `node_modules`), both Firefox and Chrome artifacts contain zero `Function` constructor usage, artifact verification rejects it, and `web-ext lint` reports no `DANGEROUS_EVAL` warning.
- [x] `task check` and `task e2e` pass; existing storage keys and vocabulary formats are unchanged; no new permissions, dependencies, remote calls, or network access are introduced.
- [x] Docs, PLAN, and release notes/changelog reflect the background architecture, build cleanup, and verification results.

## Out of scope

- Offloading tokenization to Web Workers or native WASM tokenizers.
- Changing the kuromoji dependency, dictionary file format, or dictionary payloads.
- New user-facing settings for batching, viewport margins, or background execution.
- Changing annotation output, tooltip design, or vocabulary storage.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Automated: artifact verification scans packaged Firefox and Chrome JavaScript for `Function` constructor usage.
- Automated Firefox: `task e2e` passed against the built extension in headless Firefox, covering fixture annotations, deferred long-page annotations, tooltip dictionary loading through background messages, dynamic/SPA updates, options, popup, and vocabulary behavior.
- Automated Chrome: loaded `.output/chrome-mv3/` in Chromium 159.0.8154.112 (headless, CDP, ADR 004 equivalent) and checked `fixtures/test.html` and the 250-paragraph long Japanese page. Fixture result: 69 ruby, 12 kana wrappers, tooltip showed 2 dictionary entries, no console errors. Long page result: 243 annotations in 8 paragraphs at first settle, 560 annotations in 16 paragraphs after scrolling, background service-worker tokenizer and dictionary requests working.
- Long-page benchmark (same 250-paragraph Wikipedia text fixture):
  - Before: first annotation 1072 ms, settled 2244 ms, 9869 annotations across 250 paragraphs.
  - After: first annotation 1151 ms, settled 1993 ms, 509 annotations across 14 paragraphs once the viewport settles (remaining groups deferred); scrolling annotates more groups on demand.
  - `task check` passed: Vitest 40 files / 284 tests, `web-ext lint` 0 errors / 0 warnings / 0 notices, Chrome package build and artifact verification passed, fallow dead-code clean.

## Docs impact

- Tutorial: none.
- How-to: update `docs/how-to/store-submission-checklist.md` with the clean evaluation warning result if needed.
- Reference: update `docs/reference/dictionary-data.md` and `docs/reference/build-artifacts-and-commands.md`.
- Explanation: update `docs/explanation/architecture-and-privacy.md` for background processing and build-time fallback replacement.
