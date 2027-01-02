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
- Manual Chrome: load `.output/chrome-mv3/` unpacked and the unpacked contents of `.output/ygana-<version>-chrome.zip` in Chrome 120+ (or desktop Chromium 120+ per ADR 004), repeat the kana tooltip checks, and record date, browser version, commands, load results, checked features, and console errors.

Automated verification result: `task check` passed (typecheck, Oxlint, Oxfmt, 264 unit tests, Firefox build, `web-ext lint` with the expected kuromoji `DANGEROUS_EVAL` warning, Chrome package build/verification, and fallow); `task e2e` passed (including kana wrapper spotting, focus/underline and tooltip without individual kanji, no-entry and code exclusion behavior, kana tooltip Save, noun + `する` and grammaticalized `ようになる`/`かもしれない`/`ください` exclusions, dynamic kana insertion, SPA kana annotation, and existing kanji checks). Kana `S`-key saving and the kana duplicate-prompt flow are covered by unit tests in `tests/dom/dictionary-tooltip.test.ts`, not by `task e2e`.

Manual Firefox verification result (2027-01-02): headless desktop Mozilla Firefox 162.0.2 (`/home/ykhi/.nix-profile/bin/firefox --version`) driven through Marionette. Commands: `npm run build` (built `.output/firefox-mv3/`) and `node /tmp/ygana-firefox-verify.mjs` — an ad-hoc verification script using the repository's `scripts/serve.mjs`, `scripts/marionette.mjs`, `scripts/e2e/browser.mjs`, and `scripts/e2e/page.mjs` to start the local fixture server, launch `firefox --headless --marionette`, temporarily install `.output/firefox-mv3/`, and drive/render the pages. Checked against `fixtures/test.html`: static kanji rubies remain unchanged; `#kana-static` wraps only `する` in `span.ygana-kana[tabindex="0"]` with no `<ruby>` and no rest-state underline; `#kana-suru-compound` (`日本語を勉強する。`) leaves auxiliary `する` untouched with zero kana wrappers and two kanji rubies; `#kana-no-entry` and `#kana-code` stay plain; focusing `する` opens the fixed click-through tooltip inside the viewport with word `する`, meanings, no individual-kanji entries, and Save; clicking Save reports Saved; Escape hides the tooltip while retaining kana focus; pressing `S` opens the duplicate prompt with Existing/Incoming plus Keep existing/Replace/Cancel, and Cancel closes it with Saved intact; dynamic insertion (`#add-kana`) and reload/navigation re-annotate. Real page check: `https://ja.wikipedia.org/wiki/日本語` annotated 23,423 kanji rubies and 2,062 kana wrappers; focusing the in-article `にっぽん` wrapper opened its tooltip (`にほん、にっぽん` / `Japan` / Save). No console errors were reported. Screenshots were captured and visually inspected: `/tmp/ygana-firefox-fixture-tooltip.png` (tooltip over `する` with readable word/readings/meaning/Save, focus affordance, no layout shift), `/tmp/ygana-firefox-fixture-duplicate.png` (duplicate prompt context and three actions), and `/tmp/ygana-firefox-wikipedia-tooltip.png` (real Wikipedia article with furigana above kanji and the kana tooltip over `にっぽん` without obscuring surrounding layout). Limitations: this was headless Firefox with focus/pointer events driven programmatically and visual inspection from captured PNGs, not an interactive physical-pointer desktop session; the temporary verification scripts and screenshots are not committed.

Manual Chrome verification result (2027-01-02): desktop Chromium 159.0.8154.112 (`/home/ykhi/.nix-profile/bin/chromium --version`; branded Google Chrome unavailable, accepted as equivalent per ADR 004). Commands: `task package:chrome` rebuilt and verified `.output/chrome-mv3/` and `.output/ygana-0.1.0-chrome.zip`; unpacked run `node /tmp/ygana-chrome-verify.mjs` launched `chromium --headless=new --no-sandbox --disable-gpu --no-first-run --disable-default-apps --disable-background-networking --window-size=1366,900 --user-data-dir=<temp-profile> --remote-debugging-port=<port> --disable-extensions-except=/home/ykhi/projects/ygana/.output/chrome-mv3 --load-extension=/home/ykhi/projects/ygana/.output/chrome-mv3 http://127.0.0.1:<fixture-port>/test.html`; packaged-zip run extracted the archive with `unzip -q /home/ykhi/projects/ygana/.output/ygana-0.1.0-chrome.zip -d /tmp/ygana-chrome-zip-extracted` and launched the same Chromium command line with both extension paths set to `/tmp/ygana-chrome-zip-extracted`, exercised through CDP. Load results: both the unpacked build and the extracted packaged zip loaded `ygana` 0.1.0 and injected the content script successfully. Checked identically in both loads: kana wrapper `する` has `tabindex="0"`, no `<ruby>`, and no rest-state underline; focus shows the dotted underline and the fixed click-through tooltip within the viewport with word `する`, meanings, zero individual-kanji entries, and Save; Save becomes Saved; Escape hides the tooltip with focus retained; `S` opens the duplicate prompt (Keep existing/Replace/Cancel) and Cancel closes it leaving Saved; the `日本語を勉強する。` paragraph leaves auxiliary `する` untouched and keeps two kanji rubies; `#kana-no-entry` and `#kana-code` stay untouched; dynamic insertion annotates; replacing the page body and calling `history.pushState` re-annotates kanji and kana and leaves `#spa-code` untouched. Console errors: no extension exceptions, console errors, or extension stderr errors in either load; the only browser log entry was the fixture server's 404 for the missing `/favicon.ico` (HTTP 404 for the same URL), identical in both loads. Chrome screenshots were captured and inspected (`/tmp/ygana-chrome-unpacked-tooltip.png` and `/tmp/ygana-chrome-packaged-zip-tooltip.png`), showing the tooltip and focus affordance rendered without visual breakage. Limitation: headless Chromium via CDP, not an interactive physical-pointer session.

## Docs impact

- Tutorial: none.
- How-to: update `docs/how-to/look-up-kanji.md` with kana-word lookup behavior.
- Reference: update `docs/reference/toolbar-and-storage.md` for kana-word behavior and `docs/reference/dictionary-data.md` if JMdict lookup behavior changes.
- Explanation: update `docs/explanation/architecture-and-privacy.md` with kana-word spotting, tooltip reuse, and vocabulary behavior.
