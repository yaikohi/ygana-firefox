# Architecture and privacy

## Overview

Ygana is a Firefox and desktop Chrome (120+) MV3 extension built with WXT and TypeScript. WXT generates browser-appropriate manifests: Firefox uses background scripts with Gecko metadata, while Chrome uses a background service worker without Gecko fields.

The extension has five entrypoints:

- **Background** (`src/entrypoints/background.ts`): owns the toolbar badge and title, persists per-site toggles, serializes and broadcasts site-state changes to matching open tabs, and runs the lazy tokenizer and offline dictionary services requested by content scripts over runtime messages.
- **Popup** (`src/entrypoints/popup/`): the 360px Fogged Glass surface opened from the toolbar button. It has a persistent current-site row, a **Reading** tab with a live preview and style/hover controls, and a **Vocabulary** tab with recent history, saving, and pause/resume.
- **Content script** (`src/entrypoints/content.ts`): loads site and appearance state, requests tokenization and dictionary lookups from the background script, annotates page text in batches, observes DOM changes, and manages the tooltip, lookup history, and saved words.
- **Vocabulary manager** (`src/entrypoints/flashcards/`): the full-page **Ygana Vocabulary** surface opened in a new tab. It provides complete history, list management, saved-word editing, duplicate prompts, pause/clear, and TSV export.
- **Options page** (`src/entrypoints/options/`): global appearance controls plus an optional **This site** profile form when opened with a validated `?site=<hostname>` query.

Pure decision logic lives in `src/core/`. DOM and browser integration live in `src/dom/`, with browser APIs imported from `wxt/browser`. The tokenizer is injected into `createAnnotator`, so unit tests run without kuromoji or browser storage. Message handlers use `sendResponse` where a reply is required, keeping Firefox and Chrome behavior aligned.

## Annotation flow

1. When a site is enabled, the content script starts the observer and processes existing body content.
2. `collectGroups` walks the DOM and groups non-excluded inline text nodes within block boundaries, including punctuation, parentheses, Latin text, and whitespace. This preserves readings for words split by inline tags; groups break at block boundaries and excluded elements. Mutation roots are expanded to the nearest block boundary and deduplicated.
3. The content script sends grouped text to the background script for tokenization. The background lazily loads kuromoji from the bundled dictionary on the first request, batches the texts, and caches the tokenizer for the background session. Failed loads clear the cached promise so the next page change retries.
4. Large pages are annotated in batches. Groups beyond the viewport margin are deferred with an `IntersectionObserver` until they approach the viewport.
5. `planTextRun` maps tokens back onto the original text nodes. Kanji-bearing tokens with a reading different from their surface become `<ruby class="ygana-ruby">` elements. Kana-only content words (nouns, verbs, adjectives, and adverbs of at least two kana characters) that match a JMdict entry become focusable `<span class="ygana-kana" tabindex="0">` wrappers without furigana. Inflected kana words use their dictionary base form for lookup while the page text stays unchanged. Text nodes are replaced individually; `innerHTML` is never rewritten.
6. Ygana rubies stay in native ruby flow with layout properties protected from host CSS. Readings follow the page's writing direction, use the selected style and gap presets, and sit on an opaque theme-matched backing. Site-provided `<ruby>` elements are never modified.
7. A `WeakMap` records each text node's last processed value so in-place character-data updates are re-annotated once.
8. A debounced `MutationObserver` on `document.documentElement` stays connected across async work. Its 250 ms flush timer runs continuously while mutations arrive, ignoring Ygana-owned changes and queuing real mutations discovered during an in-flight flush.

## Offline dictionaries

- **JMdict** supplies the matching word entry, including kana-only lookups. **KANJIDIC2** supplies optional per-kanji entries. Payloads and notices are committed under `data/`; see [Dictionary data](../reference/dictionary-data.md).
- The background script fetches `data/jmdict.json.gz` on the first dictionary lookup and `data/kanjidic2.json.gz` only when a lookup requests individual kanji. Both are decompressed with `DecompressionStream`, validated in `src/core/dictionary.ts`, and cached for the background session.
- Content scripts never load dictionary files directly. They send structured lookup messages to the background script and render the returned word and kanji entries. Kana-only candidate checks are cached per word on the page.
- Failed dictionary loads log a safe warning, keep annotation working, preserve any already-loaded dictionary, and retry on the next lookup. Turning individual kanji entries off skips loading KANJIDIC2.

## Hover and focus tooltip

- Ygana's own `<ruby class="ygana-ruby">` and `<span class="ygana-kana">` elements are focusable with `tabindex="0"` in either visibility mode. Hovering or focusing shows a dotted underline without changing layout.
- Delegated listeners handle `pointerover`, `pointerout`, `focusin`, and `focusout`, skipping site-provided rubies and excluded regions. The tooltip shows the JMdict word entry first, then optional KANJIDIC2 entries for unique kanji in order. Kana wrappers never request or show kanji entries.
- The tooltip is a single fixed element marked `data-ygana-tooltip`, with `pointer-events: none` except its Save and duplicate-prompt buttons. It stays inside the viewport, hides on pointer leave, blur, or Escape, and can follow the word or pin to the bottom-left/bottom-right corner.
- **Save** and the `S` key save the active lookup. A duplicate headword + reading opens **Keep existing**, **Replace**, and **Cancel** with existing and incoming context. The tooltip hides if neither word nor allowed kanji entries exist, and is removed when annotations or the site are disabled.

## Site toggles and toolbars

- Clicking the toolbar action opens the popup. Its site row sends a set-site message for the exact hostname; unsupported pages show an explanation instead of a switch, and failed loads/saves keep either Vocabulary tab usable.
- Background toggle handling is serialized. After a change, the background script updates the badge (`ON`/`OFF`) and title for every matching open tab and sends a site-state message to each one. Tabs on other hostnames are unaffected, and `github.com` is independent of `gist.github.com`.
- Per-site overrides live in `browser.storage.local` under `siteOverrides`. Missing entries mean enabled by default.
- Two keyboard commands are declared without extra permissions: `toggle-site` (`Alt+Shift+Y`) and `open-options` (`Alt+Shift+O`).

## Local vocabulary data

Vocabulary data lives in `browser.storage.local` under `vocabulary` (`version: 1`) and is shared across sites. History is on by default, keyed by headword + reading, and keeps the latest word, reading, meanings, hover timestamp, source title/URL, and context sentence. It keeps at most the 2,000 most recent entries; private-window lookups are not recorded, though manual saves remain allowed.

Pausing stops new history entries while preserving existing history and manual saves. Clearing history removes only history; saved words and lists remain. Saved words are unique per headword + reading and belong to an automatic `day:YYYY-MM-DD` list plus any selected custom lists. Duplicate saves require an explicit Keep existing, Replace, or Cancel decision. The popup quick surface and full manager synchronize through `browser.storage.onChanged`.

## Appearance and per-site profiles

Appearance settings live under `appearance` with defaults `light`, `#0052a3`, `#9ccaff`, `hiragana`, `comfortable`, `balanced`, `hoverOnly: true`, `showIndividualKanji: true`, and `tooltipPlacement: "near-word"`. Legacy `auto` themes migrate to `light`; missing or invalid fields fall back individually.

Per-site profiles live under `siteAppearances`, mapping exact hostnames to `lightColor`, `darkColor`, `readingScript`, and `hoverOnly`. Fields resolve over global appearance and update open tabs live. Theme, reading style, furigana gap, and individual-kanji visibility remain global. Hover-only mode hides readings with `visibility: hidden` so reserved space does not shift; holding `Shift` outside editable fields temporarily reveals all readings without changing stored preferences. The selected theme is explicit and does not follow `prefers-color-scheme`.

## Exclusions

Ygana never annotates these subtrees or tags, including in-place mutations inside them:

- Metadata and non-content elements: `head`, `title`, `script`, `style`, `noscript`
- Code and sample elements: `code`, `pre`, `kbd`, `samp`
- Form fields: `input`, `textarea`, `select`, `option`
- Existing ruby and embedded content: `ruby`, `rt`, `rp`, `svg`, `math`
- Ygana's tooltip container: `[data-ygana-tooltip]`
- Editable and untranslated regions: `contenteditable` subtrees and `translate="no"`

The check is ancestor-aware. Japanese `document.title` updates therefore remain plain text.

## Permissions and privacy

- `storage` persists site overrides, appearance settings, site profiles, and local vocabulary data.
- `tabs` reads tab URLs for the popup and badge/title, broadcasts toggle updates to matching open tabs, opens the full-page vocabulary manager, and opens the options page with the active site's hostname.
- Content scripts match `<all_urls>`; no additional host permissions are requested.
- No analytics, telemetry, accounts, or remote network requests are used. Page text is processed locally and vocabulary data is never transmitted.
- Kuromoji's dictionary is copied from `node_modules/kuromoji/dict` during the build. The KANJIDIC2 and JMdict payloads and their notices are committed under `data/`. All dictionary files are packaged with the extension, loaded only by the background script, and not declared in `web_accessible_resources`, so web pages cannot fetch or fingerprint them.
- The Firefox manifest declares `browser_specific_settings.gecko` with the fixed add-on ID and `data_collection_permissions.required: ["none"]`. The Chrome manifest omits Gecko metadata and uses a service worker.
- The build plugin `modules/global-root-fallback.ts` replaces kuromoji's lodash `Function("return this")()` fallback with `globalThis`; artifact verification rejects packaged `Function` constructor and `eval` calls.
