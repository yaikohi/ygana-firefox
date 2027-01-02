# 003 — Local vocabulary history and Anki-compatible TSV export

Status: accepted

## Context

Ygana already provides offline hover dictionary entries from JMdict and KANJIDIC2, but readers need a way to collect looked-up words and move them into Anki without leaving Firefox or introducing network features. The feature must preserve the extension's local-only privacy model, avoid new dependencies and permissions, stay offline-buildable for Nix, and keep web pages free of persistent markers. The popup is already crowded, so the feature also needs a separation between a quick surface and a full manager.

## Options considered

- **Remote sync or an Anki API** — would require accounts, network requests, host permissions, and a server, contradicting Ygana's local-only design and Firefox data-collection declaration.
- **Full SRS in the extension** — duplicates Anki's review scheduling and is outside the product's reading-first scope; it would add significant UI and data complexity without helping in-page reading.
- **Local vocabulary state plus TSV export** — keeps all data in `browser.storage.local`, uses existing `storage` and `tabs` permissions, creates an importable text format for Anki, and leaves scheduling to the user's existing Anki collection.
- **Persistent page markers for saved words** — would require tracking page DOM changes and add visual noise while reading; saving state only in the tooltip and Ygana's own surfaces avoids page interference.

## Decision

Store lookup history, saved words, automatic day lists, and custom lists in one local `vocabulary` object in `browser.storage.local`, keyed within the app by `headword + reading`. History is on by default, deduplicated, capped at the 2,000 most recent entries, and kept until cleared; pause and clear controls separate history from manual saves. Private-window lookups are not recorded in automatic history, while manually saving a word remains allowed. The content script records successful lookups and adds a tooltip Save button plus an `S` shortcut where only the button/duplicate prompt accepts pointer events. Saving adds an automatic local-date day list and optional custom-list memberships, with Keep existing / Replace / Cancel duplicate protection.

Split the UI into a quick popup Flashcards surface and a dedicated full-page manager opened in a new tab with the existing `tabs` permission. Export UTF-8 TSV with no header and fixed columns `Word`, `Reading`, `Meaning`, `Sentence`, `Source`, `Tags`, one row per unique saved word in scope, all note fields except Tags HTML-escaped, the target wrapped in `<b>…</b>` in Sentence, and normalized tabs/newlines. In Tags, spaces inside each list name become `_` and names are joined with spaces so Anki splits them into separate tags correctly. Do not add `.apkg` generation, SRS scheduling, sync, remote requests, new dependencies, or page markers.

Privacy documentation, `PRODUCT.md`, storage/TSV references, and user guides must state that lookup history and source page titles/URLs are stored locally on by default, capped at the 2,000 most recent entries, skipped in private windows, and kept until cleared. The TSV reference must document that all note fields except Tags are HTML-escaped and Tags uses `_` for spaces inside list names, and the context sentence must match the hovered occurrence. The decision changes the earlier claim that Ygana stores no browsing history: source titles/URLs are now part of local vocabulary history, though they are never transmitted.

## Consequences

- Users can build a local vocabulary collection from reading and export it directly into Anki without network access.
- `browser.storage.local` now contains page titles, URLs, and context sentences from reading; this is disclosed and reversible via pause/clear and saved-word/list deletion, with no telemetry or remote collection.
- The full-page manager adds a fifth WXT entrypoint (`flashcards.html`) and shared Fogged Glass styling while the options page remains focused on appearance and dictionary settings.
- TSV is the stable interchange contract; future SRS, `.apkg`, or sync features remain separate decisions outside this scope.
