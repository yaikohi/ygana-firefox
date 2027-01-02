# 001 — KANJIDIC2 as the offline kanji dictionary source

Status: accepted

## Context

Ygana needs to show readings and English meanings for annotated kanji on hover or keyboard focus. The extension must remain offline-first: no remote fetches at runtime, and the build must stay deterministic and offline for the future Nix flake. The feature therefore needs a bundled dictionary source whose license is compatible with redistribution and whose payload stays small enough for a browser extension.

## Options considered

- **KANJIDIC2 (EDRDG)** — 13,108 kanji entries with on/kun readings, English meanings, grade, frequency, and stroke data. The official XML is about 1.4 MiB gzipped. It targets kanji, which matches the hovered-kanji use case, and EDRDG distributes it under Creative Commons Attribution-ShareAlike 4.0.
- **JMdict (EDRDG)** — word-level Japanese-to-English dictionary with roughly 10 MiB gzipped XML. Richer for whole-word glosses, but much larger than needed for single-kanji hover entries and adds a more complex lookup/indexing surface.
- **Third-party npm wrappers** — convenient but less authoritative, with unclear update cadence and license metadata; avoiding an extra runtime package also keeps the dependency graph small.

## Decision

Use **KANJIDIC2** from EDRDG as the dictionary source for hover entries.

Derive a compact gzipped JSON payload keyed by kanji character, containing only the fields needed by the tooltip: `ja_on` readings, `ja_kun` readings, and English meanings. Commit the derived payload and its attribution/license notice under `data/`, and keep the generated payload at or below 2 MiB compressed. A build-time WXT copy step packages the committed file as an extension asset, like the kuromoji dictionary; normal builds must not download the source XML or any other data. The content script loads the payload lazily from the extension URL on first use and sends no data off the device.

Attribution must identify KANJIDIC2, EDRDG, the source URL, the CC BY-SA 4.0 license, and that the data was modified for this extension. The notice applies to the dictionary data and its derivative payload; the extension source code remains under `LICENSE`.

## Implementation note

The dictionary loader now runs in the background script: content scripts request lookups over runtime messaging, and the background script lazily fetches and caches the bundled payloads from extension URLs. The payloads remain outside `web_accessible_resources`. The source, license, size budget, and offline guarantees above are unchanged.

## Consequences

- Hover lookup is fast and fully offline, with a small packaged footprint and no new runtime dependency.
- The repository carries a small generated data asset and must keep its license notice whenever the payload is regenerated.
- The data is English-only and kanji-level; word-level definitions, other languages, audio, and stroke-order rendering are deferred.
- `docs/explanation/architecture-and-privacy.md` and the dictionary reference documentation must describe the data source, lazy loading, license, and offline guarantees.
