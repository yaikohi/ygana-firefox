# 002 — JMdict word entry for the hover tooltip

Status: accepted

## Context

The hover tooltip originally showed only per-kanji KANJIDIC2 entries. The intended learning flow is to look up the annotated word first, then optionally inspect its individual kanji. That requires whole-word readings and English meanings, including inflected words whose base form is supplied by the tokenizer. The extension must still build offline, avoid remote fetches, and keep the packaged payload small.

## Options considered

- **JMdict (EDRDG)** — authoritative word-level Japanese-to-English dictionary under CC BY-SA 4.0. The full XML is large, so a compact derived payload keeps only the first priority-tagged entry per kanji-bearing surface with up to four readings and four English meanings.
- **Extend KANJIDIC2 only** — smaller and already bundled, but it has no whole-word entries and cannot explain inflected words as a unit.
- **Remote dictionary API** — richer, but violates the offline and privacy guarantees.

## Decision

Add a committed `data/jmdict.json.gz` derived from EDRDG's JMdict, with its CC BY-SA 4.0 attribution notice under `data/`, kept within the same 2 MiB compressed budget per payload. The content script loads it lazily from the extension package on the first tooltip and keeps KANJIDIC2 lazy behind the new **Show individual kanji entries** option (default on). The tooltip shows the matching word entry first, using the tokenizer's base form when available, then optional individual kanji entries. The option is stored in `browser.storage.local` under `appearance.showIndividualKanji` and refreshes a visible tooltip live.

## Implementation note

Dictionary loading now happens in the background script, which lazily fetches and caches both payloads and answers content-script lookup messages. The content script still performs kana-only candidate checks and caches those checks per word on the page. The payload format, size budget, license, tooltip behavior, and option key above are unchanged.

## Consequences

- Users see the word they hovered or focused, including inflected forms, before individual-character details.
- The package carries a second derived EDRDG payload; both notices and both 2 MiB checks must stay in the build and artifact verification.
- JMdict parsing and word lookup remain pure logic in `src/core/dictionary.ts`, with no new runtime dependency.
- The choice revises the word-level deferral in ADR 001 for the hover tooltip; ADR 001 remains the record for the kanji dictionary decision.
