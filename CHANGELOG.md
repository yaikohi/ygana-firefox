# Changelog

## Unreleased

### Changed

- Move kuromoji tokenization and JMdict/KANJIDIC2 dictionary loading into the background script; content scripts request results through batched runtime messages, and large pages defer offscreen groups until they approach the viewport.
- Replace kuromoji's `Function("return this")()` global-root fallback at build time so packaged scripts have no `Function` constructor or `eval` usage and `web-ext lint` reports zero warnings.

## 0.1.0 - 2026-12-31

### Features

- Add ruby furigana readings above kanji-bearing Japanese words on web pages, with locally bundled kuromoji tokenization, excluded-content protection, dynamic-page/SPA handling, inline boundary handling, vertical-writing support, and readable reading-style presets.
- Add the Fogged Glass toolbar popup with a persistent exact-hostname site switch, badge and title state, Reading and Vocabulary tabs, live preview, and options handoff.
- Add options for explicit Light/Dark theme, light/dark furigana colors, hiragana or katakana readings, hover-only readings, dictionary individual-kanji entries, reset defaults, and per-site appearance profiles overriding global settings.
- Add hold-Shift temporary reveal-all for hover-only readings, focusable annotations, and a dotted underline for hovered or focused words.
- Add the offline hover dictionary with matching JMdict word entries and optional KANJIDIC2 individual-kanji entries.
- Add local vocabulary history, saved words, automatic day lists, custom lists, duplicate handling, pause/clear controls, a dedicated full-page vocabulary manager, and Anki-compatible UTF-8 TSV export.
- Add keyboard shortcuts to toggle Ygana on the current site and open options.
- Add Firefox and desktop Chrome 120+ MV3 builds with Wiped Glass icons and verified packaging.

### Fixes

- Harden annotation reliability for inline mutations, mixed inline content, flex/grid containers, and sites with existing ruby styling.
- Keep the hover tooltip readable within the viewport, preserve Save reachability, and support saving from focused annotations with the `S` key.
- Improve popup site-state loading, duplicate-prompt focus/Escape handling, and dictionary loading retry behavior.

### Maintenance

- Add strict TypeScript checks, Vitest/happy-dom tests, Oxlint/Oxfmt, fallow dead-code checks, headless Firefox e2e coverage, artifact verification, reproducible release packaging, Chrome zip verification, and AMO unlisted signing automation.
