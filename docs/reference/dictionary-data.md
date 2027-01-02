# Dictionary data

Ygana's hover/focus tooltip uses two offline EDRDG-derived dictionaries bundled with the extension: JMdict for the matching word entry, including kana-only words, and KANJIDIC2 for optional individual kanji entries.

## Sources and licenses

- Source: [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) from the Electronic Dictionary Research and Development Group (EDRDG), specifically `JMdict_e.gz` from `https://www.edrdg.org/pub/Nihongo/JMdict_e.gz`.
- License: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0), https://creativecommons.org/licenses/by-sa/4.0/
- Attribution and modification notice: [`data/JMDICT-NOTICE.md`](../../data/JMDICT-NOTICE.md), packaged with the extension as `data/JMDICT-NOTICE.md`.

- Source: [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) from EDRDG, specifically `kanjidic2.xml.gz` from `https://www.edrdg.org/kanjidic/kanjidic2.xml.gz`.
- License: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0), https://creativecommons.org/licenses/by-sa/4.0/
- Attribution and modification notice: [`data/KANJIDIC2-NOTICE.md`](../../data/KANJIDIC2-NOTICE.md), packaged with the extension as `data/KANJIDIC2-NOTICE.md`.

The derived payloads and notices are distributed under CC BY-SA 4.0. The extension source code remains under the MIT license in `LICENSE`.

The decisions to use KANJIDIC2 and JMdict are recorded in [ADR 001](../decisions/001-kanjidic2-hover-dictionary.md) and [ADR 002](../decisions/002-jmdict-word-tooltip.md).

## Payload format and size budget

### Word dictionary

`data/jmdict.json.gz` is gzipped JSON keyed by kanji-bearing surface form. Each entry contains only the fields the tooltip needs:

```json
{
  "今日": { "readings": ["きょう", "こんにち"], "meanings": ["today", "these days"] },
  "天気": { "readings": ["てんき"], "meanings": ["weather"] }
}
```

- `readings` holds up to four readings; the background lookup converts them to the configured hiragana or katakana reading script before returning the result.
- `meanings` holds up to four English meanings; part-of-speech tags, examples, cross-references, and non-English glosses are omitted.
- The payload is keyed by kanji-bearing surface forms and contains no kana-only keys. At lookup time a kana-only word is matched directly if present, otherwise through an entry whose `readings` include the requested kana form (compared in hiragana); the tooltip returns the requested kana word, its reading, and that entry's meanings. Inflected kana tokens request their kana basic form when it has an entry, while page text is unchanged. This reading fallback uses the existing payload and parsing schema without changing JMdict data.
- The committed payload covers 36,546 word entries and is 852,049 bytes compressed, within the 2 MiB compressed budget. `scripts/verify-artifact.mjs` enforces the 2 MiB limit and requires both the payload and notice in the packaged extension, including during `task package`.

`scripts/build-jmdict-data.mjs` regenerates the payload from a local `JMdict_e` XML or XML gzip file; the source XML itself is not committed and the normal build never downloads it. The WXT module `modules/kanjidic-data.ts` copies the committed payload and notice into the build output under `data/`. `modules/dictionary-assets.ts` lists all copied dictionary files and the smaller web-accessible payload subset used by the manifest `web_accessible_resources` in `wxt.config.ts`, so the background script can fetch the payload paths via `browser.runtime.getURL` while the notices are copied into the package but not exposed to pages.

### Kanji dictionary

`data/kanjidic2.json.gz` is gzipped JSON keyed by kanji literal. Each entry contains only the fields the tooltip needs:

```json
{
  "今": { "on": ["コン", "キン"], "kun": ["いま"], "meanings": ["now"] },
  "日": { "on": ["ニチ", "ジツ"], "kun": ["ひ", "-び", "-か"], "meanings": ["day", "sun", "Japan", "counter for days"] }
}
```

- `on` holds KANJIDIC2 `ja_on` readings; `kun` holds `ja_kun` readings. The background lookup converts them to the configured hiragana or katakana reading script before returning the result.
- `meanings` holds up to four English meanings; non-English meanings and other KANJIDIC2 fields are omitted.
- The committed payload covers 12,633 kanji entries and is 281,327 bytes compressed, within the 2 MiB compressed budget. It is checked alongside the word payload by `scripts/verify-artifact.mjs` and `task package`.

`scripts/build-kanjidic2-data.mjs` regenerates the payload from a local KANJIDIC2 XML or XML gzip file; the source XML itself is not committed and the normal build never downloads it. It is packaged by the same WXT module and exposed through the shared `modules/dictionary-assets.ts` web-accessible payload subset like the word payload; the notices are not web-accessible.

## Lazy loading and offline behavior

The dictionaries are not loaded at startup. The background script fetches the bundled `data/jmdict.json.gz` on the first dictionary lookup request from a content script (hover/focus on a Ygana annotation, or a kana-only candidate check during annotation); it fetches `data/kanjidic2.json.gz` only when a kanji annotation lookup asks for individual kanji entries with **Show individual kanji entries** enabled (the default). Kana-only wrappers never request or load KANJIDIC2 on their own. Both are fetched from the extension URLs, decompressed with the browser's `DecompressionStream`, and reused for the rest of the background session across pages. Turning individual kanji entries off skips loading KANJIDIC2. If loading or parsing fails, Ygana logs a safe warning, keeps any loaded entry available, returns partial results when only one dictionary fails, leaves annotation intact, and retries the failed dictionary on the next candidate or tooltip attempt.

All dictionary data is local to the extension package. No remote dictionary service, runtime network request, or build-time download is used after `npm install`; the derived payloads are committed so builds stay offline and deterministic.

## Tooltip display limits

The tooltip is clamped to the viewport and ignores pointer events so it never intercepts the pointer needed to leave an annotation. It is not scrollable or focusable; if a single annotation produces more entries than fit in the viewport, the excess content is clipped at the viewport height. The matching word entry is shown first, followed by the individual kanji entries when that option is enabled.
