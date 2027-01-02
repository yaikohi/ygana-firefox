# 029 — Kana-only word tooltips

Status: done
Phase: 2 — Controls, options, and hover

## Problem / user story

As a Ygana reader, I want Ygana to spot kana-only words (hiragana and katakana) as well as kanji words and show their translation on hover or focus, so that I can look up Japanese words that have no kanji without leaving the page.

## Acceptance criteria

- [x] Kana-only tokens are spotted only when they contain only hiragana/katakana, are content-word tokens (nouns, verbs, adjectives, or adverbs), are at least two characters long, and have a matching JMdict entry; particles, auxiliaries, conjunctions, interjections, and single-character kana tokens are left untouched.
- [x] When a kana token's kuromoji basic form is kana-only and has a JMdict entry, lookup uses that dictionary form (for example `すれば` looks up `する`) while the original page text remains unchanged.
- [x] Spotted kana words are marked by a Ygana-owned focusable inline wrapper (`tabindex="0"`) without adding `<ruby>` or furigana. They have no persistent visual mark at rest; hovering or focusing shows the same underline affordance as kanji annotations.
- [x] Hovering or focusing a spotted kana word opens the existing dictionary tooltip with the matching word entry and meanings, using the current placement, hide/click-through, and live-setting behavior; individual-kanji entries are not shown for kana words.
- [x] Saving a kana word from the tooltip (or with `S`) uses the existing vocabulary history, saved words, duplicate prompt, source/context sentence, and TSV export without a separate storage format; the saved headword is the matched dictionary word.
- [x] Kana spotting is always on for enabled sites and respects existing exclusions, Ygana-owned nodes, MutationObserver updates, and site-provided ruby; words with no JMdict entry remain untouched, and kanji annotation, reading options, and tooltip behavior are unchanged.
- [x] `task check` and `task e2e` pass.

## Out of scope

- Adding furigana to kana-only text.
- A dedicated kana-word on/off appearance setting.
- Translating entire sentences or phrases, or adding a translation service.
- Changing the dictionary payloads, JMdict parsing schema, tooltip visual design, or vocabulary storage format.
- Adding new permissions or network requests.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: open `fixtures/test.html`, hover and keyboard-focus kana-only words, confirm the tooltip, Save, duplicate prompt, exclusion behavior, and that kanji furigana is unchanged; check a real Japanese page with kana-only words and confirm dynamic/SPA content works.
- Manual Chrome: load `.output/chrome-mv3/` unpacked in Chrome 120+ (or desktop Chromium 120+ per ADR 004), repeat the kana tooltip checks, and record browser version, commands, checked features, load result, and console errors.

Automated verification result: `task check` passed (typecheck, Oxlint, Oxfmt, 260 unit tests, Firefox build, `web-ext lint` with the expected kuromoji `DANGEROUS_EVAL` warning, Chrome package build/verification, and fallow); `task e2e` passed (including kana wrapper spotting, focus/underline and tooltip without individual kanji, no-entry and code exclusion behavior, Save, dynamic kana insertion, SPA kana annotation, and existing kanji checks).

Manual verification result: desktop Chromium 159.0.8154.112 (Google Chrome unavailable; accepted as equivalent per ADR 004) loaded `.output/chrome-mv3/` with `chromium --headless=new --load-extension=/home/ykhi/projects/ygana/.output/chrome-mv3 --disable-extensions-except=/home/ykhi/projects/ygana/.output/chrome-mv3` against the local fixture from `scripts/serve.mjs`, exercised through CDP. Checked: kana wrapper for `する` has `tabindex="0"`, no `<ruby>`, and no rest-state underline; focus shows the dotted underline and fixed click-through tooltip with word `する` and meanings, zero individual-kanji entries, and no KANJIDIC2 requirement; Save becomes Saved and a second save opens Keep existing/Replace/Cancel, with Cancel closing the prompt; `#kana-no-entry` and `#kana-code` stay untouched; dynamic insertion annotates; repeated page replacement with `history.pushState` re-annotates kana and kanji. Load result: extension loaded and content script ran with no extension errors; the only browser console message was a 404 for the fixture server's missing `/favicon.ico`. Manual visual check in desktop Firefox, including a real external Japanese page, was not performed in this session and remains pending.

## Docs impact

- Tutorial: none.
- How-to: update `docs/how-to/look-up-kanji.md` with kana-word lookup behavior.
- Reference: update `docs/reference/toolbar-and-storage.md` for kana-word behavior and `docs/reference/dictionary-data.md` if JMdict lookup behavior changes.
- Explanation: update `docs/explanation/architecture-and-privacy.md` with kana-word spotting, tooltip reuse, and vocabulary behavior.
