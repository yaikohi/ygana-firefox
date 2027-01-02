# 032 — Audit fixes: live pages, storage growth, privacy, and Anki export safety

Status: complete
Phase: 2 — Controls, options, and hover

## Problem / user story

As a reader who keeps many tabs open for months on Firefox and Chrome, I need live pages to keep getting readings, site toggles to restore text correctly, local vocabulary data to stay bounded and private, and Anki exports to be safe and well-formed, so the extension remains reliable over long-term use.

## Acceptance criteria

- [x] A continuously changing page still flushes annotation work: the observer's 250 ms timer starts only when none is running, clears before flushing, and is cleared on stop; no work queue grows unbounded while updates continue.
- [x] Turning a site off and on again re-annotates paragraphs that originally started with kana, because `removeAnnotations` clears ownership for normalized child nodes after `parent.normalize()`.
- [x] Vocabulary history keeps at most the 2,000 most recent entries (`MAX_HISTORY_ENTRIES`) both when recording and parsing stored history, and each hover does not grow the object without limit.
- [x] Private-window lookups are not written to automatic history when `browser.extension.inIncognitoContext` is true; explicit manual saves still work.
- [x] No `web_accessible_resources` entry is declared or verified: dictionary payloads are loaded only by the background script through extension URLs, so pages cannot fetch them by extension ID; `modules/dictionary-assets.ts` no longer exports a web-accessible subset and the manifest verifier rejects any `web_accessible_resources` block.
- [x] Anki TSV `Tags` replaces whitespace inside each list name with `_` and joins unique list names with single spaces, so names like `JLPT N3` import as one Anki tag.
- [x] Every TSV field is HTML-escaped, including word, reading, meanings, sentence, and source title/URL, while Tags stay plain text because Anki imports tags without HTML; the target word remains wrapped in `<b>…</b>` in the sentence field.
- [x] The saved context sentence corresponds to the hovered occurrence of a word, not merely the first match in the paragraph.
- [x] Kana-only dictionary checks are cached per page in the content script (`Map<string, Promise<boolean>>`), with failed lookups deleted so the next attempt can retry.
- [x] The tooltip has a single dictionary lookup path: `lookupDictionary` (built from `lookupDictionaries` in tests) is required, and the test-only `getDictionary`/`getWordDictionary` in-page fallback is removed.
- [x] The annotator caches flex/grid parent detection within one batch (`WeakMap<Element, boolean>`) to avoid repeated forced style recalculations for sibling text nodes.

## Out of scope

- Changing storage schema version, permissions (`storage`, `tabs`), dependencies, or remote/network behavior.
- Adding cross-tab storage write coordination beyond the existing serialized per-tab store writes.
- Auditing release and signing scripts or CSS/forms not covered by this audit.

## Verification

- Automated: `task check` passed — typecheck, Oxlint, Oxfmt check, 41 test files / 292 tests, Firefox build, `web-ext lint` 0 errors/0 warnings, Chrome package build and artifact verification (dictionary payload sizes within budget, no `web_accessible_resources`), fallow 0 findings.
- Firefox manual/e2e: `task e2e` passed ("Firefox e2e smoke test passed").
- Chrome manual check: Chromium 159.0.8154.112, unpacked `.output/chrome-mv3/` via CDP on the fixture server. Manifest reported name `Ygana`, version `0.1.0`, permissions `["storage","tabs"]`, no `web_accessible_resources`; fixture annotated (28 rubies, 8 kana), pointerover opened the tooltip with the 今日 word entry and kanji entries; no extension/page console errors (only fixture `/favicon.ico` 404 ignored).

## Docs impact

- Tutorial: `docs/tutorial/save-words-to-anki.md` clarifies history retention/private-window behavior and matching occurrence context.
- How-to: `docs/how-to/save-words-to-anki.md` documents the 2,000-entry history cap, private-window lookups, all-field escaping, and underscore Tags format.
- Reference: `docs/reference/dictionary-data.md`, `docs/reference/toolbar-and-storage.md`, `docs/reference/build-artifacts-and-commands.md` updated for no web-accessible resources, background-only dictionary loading, history cap/private behavior, and TSV format.
- Explanation: `docs/explanation/architecture-and-privacy.md`, `docs/decisions/003-local-vocabulary-and-anki-export.md`, and `README.md` updated for storage/privacy and export rules.
