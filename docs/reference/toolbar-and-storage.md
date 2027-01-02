# Toolbar action, options, and storage

## Toolbar action and popup

- Ygana adds one toolbar button that opens a 360px popup. The popup and options page share the Fogged Glass token set, keyboard-visible focus rings, and reduced-motion handling.
- The popup header shows the Ygana brand and an **Options** link to the full options page. On a supported `http`/`https` page, both the **Options** link and **More appearance settings** open the options page with that active tab's hostname (`options.html?site=<hostname>`), so its **This site** section is available immediately; an unsupported or unreadable tab opens the options page without a site query. Below the header, a persistent site row sits above the two tabs on every popup tab and shows **Current site**, the active tab's exact hostname, a switch labelled `Enable Ygana on this site`, status, and the hint **Applies to this hostname only. Changes update open tabs.** Long hostnames wrap without horizontal overflow.
- The site row works on both tabs. Unsupported non-`http`/`https` pages show an explanation instead of a switch, and the Reading and Vocabulary tabs remain usable. If the current tab or stored setting cannot be read, the row explains the problem and offers **Try again**; a failed save restores the switch and announces an error so the toggle can be retried. Toggling updates every open tab for that exact hostname immediately without reloading: page content, badge, title, and the popup's status all reflect the stored state. Broadcasts are serialized with store updates, so rapid toggles or changes from multiple tabs on the same hostname do not lose an update or leave pages inconsistent with storage.
- Exactly two tabs follow: **Reading** then **Vocabulary**. **Reading** is selected every time the popup opens; the selected tab is not persisted.
- **Reading** is a focused appearance surface with the appearance status, load-error state, live **Preview** of `情報`, the **Show readings only on hover or focus** checkbox, the **Reading style** segmented control (**Compact**, **Comfortable**, **Large**), and a **More appearance settings** button that opens the options page. Theme, furigana colors, furigana gap, reading script, individual-kanji entries, and appearance reset stay on the options page only. Changes save from the same local appearance store and update open pages live; a failed load keeps defaults visible with **Try again**, and a failed save rolls back and announces an error. Because the Reading form omits the options-only fields, saving a Reading change preserves those stored values, including an explicit Light/Dark theme reflected in the Reading preview. Empty status and error regions reserve no visible space; when a status appears it pushes content down.
- **Vocabulary** mounts the quick vocabulary surface in this order: a header row with the **Vocabulary** heading and **Open vocabulary manager** button, the save status, an **Also add new saves to** custom-list selector only when custom lists exist, **Recent history** showing up to five entries with a Saved indicator and **Save** for new words or **Update saved word** for already-saved words, and the **Pause history**/**Resume history** control with its hint. **Update saved word** opens the same **Keep existing**/**Replace**/**Cancel** duplicate prompt. Quick-surface history saving announces **Saved to Vocabulary.** The quick surface has no **Clear history**, lists summary, or Anki export.
- **Open vocabulary manager** opens the dedicated **Ygana Vocabulary** page (`flashcards.html`) in a new tab using the existing `tabs` permission. Both the quick surface and the full manager use the shared Fogged Glass theme, explicit Light/Dark appearance setting, visible focus, keyboard operation, and reduced-motion behavior; they listen for local storage changes so open Vocabulary surfaces stay current.
- The badge shows `ON` for enabled sites and `OFF` for disabled sites. The button title includes the hostname and current state, for example `Ygana is ON for github.com` or `Ygana is OFF for github.com`.

## Keyboard shortcuts

Ygana declares two browser-managed extension commands in both Firefox and Chrome without adding permissions, custom shortcut settings, or storage keys. Rebind or inspect them in Firefox at `about:addons` → **Manage Extension Shortcuts** and in Chrome at `chrome://extensions/shortcuts`.

| Command | Default shortcut | Manifest description | Behavior |
| --- | --- | --- | --- |
| `toggle-site` | `Alt+Shift+Y` | Toggle Ygana on the current site | Flips the current window's active `http`/`https` tab hostname using the same serialized queue, local `siteOverrides` storage, broadcast, badge, and title updates as the popup toggle. Every open tab on that hostname updates together. |
| `open-options` | `Alt+Shift+O` | Open Ygana options | Opens the Ygana options page through `browser.runtime.openOptionsPage()`. |

- `toggle-site` is a safe no-op on a tab without an `http`/`https` hostname, such as a new tab, `about:` page, extension page, or missing URL: it writes no storage and sends no tab message.
- Shortcut toggles serialize with popup site toggles, and command failures are caught and logged with `[ygana]` instead of becoming unhandled rejections.

## Full-page Vocabulary manager

The full-page **Ygana Vocabulary** manager (`flashcards.html`) provides the complete vocabulary workspace without adding controls to web pages or the options page:

- Complete lookup history grouped by local day, with pause/resume and a danger-styled **Clear history** control, and **Save** for new words or **Update saved word** for already-saved entries. History entries remain visible after saving and show a Saved indicator. Clearing history opens a confirmation dialog with `role="dialog"`, `aria-modal="true"`, a **Clear history?** heading, initial focus on **Cancel**, Escape to cancel, and focus returning to the **Clear history** trigger. It explains that clearing removes history only while keeping saved words and lists. Canceling or pressing Escape changes no data; confirming calls clear history once, announces **History cleared. Saved words and lists were kept.**, and keeps saved words and lists. A clear failure shows the existing error feedback and leaves data intact.
- List management: automatic day lists (named by local `YYYY-MM-DD` and not manually renamed or deleted) and custom lists that can be created, renamed, and deleted even while empty. Deleting a custom list removes only membership; deleting a saved word removes it from saved-word storage and all lists while leaving history intact. Removing a word from one list leaves it in other lists.
- Saved-word cards with membership checkboxes for every list, editable sentence, source title, and source URL, **Save context**, and **Remove saved word**. Word, reading, and meanings captured from the dictionary stay fixed.
- Duplicate prompts when saving an existing headword + reading: **Keep existing**, **Replace**, and **Cancel** with both existing and incoming context shown. Keep existing preserves the stored sentence/source while still allowing newly selected custom lists; Replace updates sentence/source and saved timestamp; Cancel makes no changes.
- Export for all saved words or a single selected list, with the generated TSV shown in a preview textarea and downloaded as `ygana-flashcards.tsv`.

## Saving from the page tooltip

- A successful dictionary lookup on an enabled page records or updates one local history entry keyed by headword + reading. It captures the primary word entry, falling back to the annotation's combined individual-kanji entries when no word entry exists; individual kanji are never separate history entries. Each history entry keeps word, reading, meanings, latest hovered timestamp, source page title, source URL, and latest context sentence. History is on by default, capped at the 2,000 most recent entries, and persists until cleared; private-window lookups are not recorded, while manual saves remain allowed.
- The dictionary tooltip includes a **Save** button and shows **Saved** once saved. Only the Save button and duplicate-prompt buttons accept pointer events; the rest of the tooltip remains click-through so it stays open while moving to the button, still hides on leave/blur/Escape, and is never annotated. Pressing `S` while an annotation is focused or its tooltip is open saves the same way. Tooltips opened from vertical text keep horizontal contents and the existing below-anchor/above-fallback placement, clamped to the viewport.
- Saving adds the word to the automatic day list for the local `YYYY-MM-DD` date of the encounter, so saving an older history entry preserves that encounter's day, and optionally to selected custom lists. Saved words keep the latest context sentence and source; dictionary word, reading, and meanings stay as captured, while sentence and source fields remain editable or removable.
- Pausing history stops new history entries while keeping existing history and still allowing manual saves. Clearing history removes history only; saved words, lists, and their data remain untouched. Saved state appears only in the tooltip and Ygana's Vocabulary surfaces, never as persistent page markings or highlights.

## Kana-only words

- Kana-only content tokens (nouns, verbs, adjectives, and adverbs) at least two kana characters long that match a JMdict entry are wrapped in a Ygana-owned focusable inline `<span class="ygana-kana" tabindex="0">` with no `<ruby>`, furigana, or rest-state visual mark. Hovering or focusing shows the same dotted underline as kanji annotations. Single-character kana, particles, auxiliaries and grammaticalized verb constructions (including subsidiary verbs, `する` after a `サ変接続` noun such as `勉強する`, `ようになる`, `かもしれない`, and standalone `ください`), conjunctions, interjections, and words with no entry stay untouched.
- Inflected kana words use their kana kuromoji basic form as the dictionary word when it has an entry (for example `すれば` looks up `する`) while the original page text remains unchanged. The tooltip shows the matching word entry and meanings with the existing placement, click-through, hide, and live-setting behavior; individual-kanji entries are not shown and KANJIDIC2 is not loaded for kana wrappers.
- Kana spotting is always on for enabled sites and respects the same exclusions, Ygana-owned node handling, MutationObserver updates, and site-provided `<ruby>` behavior as kanji annotations. Saving from the tooltip or with `S` uses the existing vocabulary history, saved words, duplicate prompt, context sentence, and TSV export with the matched dictionary word as the saved headword.

## Options page

Ygana has an options page reachable from the popup's **Options** link and **More appearance settings** button, or from Firefox's extension details (**Preferences**/`Options` in `about:addons`, or **Options** in `about:debugging`).

The page uses the same Fogged Glass shell and is grouped into **Appearance on web pages** (Preview, Theme, Colors, Style, and Furigana gap), **Readings** (Script and Visibility), and **Dictionary** (Tooltip and Position), with a live **Preview** and a **Reset to defaults** button. If theme initialisation fails, the page reveals its content with defaults after a short fallback timeout instead of staying hidden. When opened from a supported site with a validated `?site=<hostname>` query, a **This site** section appears below the global settings; opening `options.html` directly or with an invalid query leaves that section hidden.

- **Preview**: always shows readings, even when hover-only is enabled, and updates with theme, colors, reading style, furigana gap, reading script, and visibility settings using the same CSS variables as on-page readings.
- **Theme**: explicit `Light` or `Dark` (default `Light`). The selected theme applies to the popup/options shell and on-page furigana and dictionary tooltip surfaces; it does not follow `prefers-color-scheme`.
- **Colors**: native color inputs for **Light theme** and **Dark theme**, with hex readouts beside them. Readings use an opaque backing matched to the selected light or dark theme. The on-page dictionary tooltip uses an opaque theme surface (`#f7fbfa` in light, `#10201e` in dark) with high-contrast text.
- **Style**: **Compact**, **Comfortable** (default), or **Large**, changing reading size, weight, inline padding, and radius. The three presets are `compact` (`0.55em` / `500` / `0.14em` / `2px`), `comfortable` (`0.62em` / `600` / `0.22em` / `3px`), and `large` (`0.72em` / `700` / `0.30em` / `4px`).
- **Furigana gap**: **Tight** (`0.4em`), **Balanced** (`0.6em`, default), or **Airy** (`0.85em`) block-end clearance between base text and readings; it follows the page writing direction in horizontal and vertical text.
- **Script**: `Hiragana` (default) or `Katakana` for furigana readings.
- **Visibility**: **Show readings only on hover or focus** (on by default). When enabled, Ygana `<rt>` readings are visually hidden with `visibility: hidden` until the annotated `<ruby>` is hovered or receives keyboard focus, so hidden readings keep their reserved line space and revealing one does not shift layout. Ygana's own `<ruby class="ygana-ruby">` elements are focusable with `tabindex="0"` so keyboard focus can reach them and show the hover dictionary tooltip; site-provided `<ruby>` elements are never modified. Moving the pointer or keyboard focus away hides the reading again without changing base text or duplicating annotations. Ygana annotations stay in native ruby flow so annotated line boxes reserve space for readings in either writing direction, including vertical text; blocks without Ygana annotations keep their existing line spacing. Hidden vertical readings keep their reserved column space so revealing them does not shift columns. Holding `Shift` outside editable fields on an enabled page temporarily reveals all Ygana readings on that page; releasing `Shift`, moving focus out of the window, hiding the tab, or disabling the site restores the hidden state without changing the saved preference or any per-site override.
- **This site** / **Profile** (only when opened from a supported site): shows the hostname and **Use a custom appearance on this site**. When the profile is off, the **Colors**, **Script**, and **Visibility** controls are disabled and display the global values resolved for that site. Enabling the profile saves a four-field snapshot of light and dark furigana colors, reading script, and hover-only visibility; turning it off removes the site's entry so it follows global settings again. Site saves are serialized, announce saving/saved status, roll back and announce an error on failure, and offer **Try again** if loading fails. Site profiles apply only to that exact hostname, update open tabs live, and do not include theme, reading style, furigana gap, or individual-kanji visibility. **Reset to defaults** resets global settings only and leaves site profiles intact.
- **Tooltip**: **Show individual kanji entries below the matching word** (on by default). The tooltip always shows the matching word entry first when data exists; turn this off to show only the word entry and skip loading KANJIDIC2.
- **Position**: a segmented control with **Near word** (default), **Bottom left**, and **Bottom right**; pinned modes place the tooltip at the bottom corner with an 8px viewport margin, clamped inside the viewport, fixed on scroll, and repositioned on resize and content-height changes.
- **Reset to defaults**: restores all global appearance and reading settings to their defaults without clearing site profiles.
- Changes save automatically to `browser.storage.local` and update open tabs immediately without reloading. The status line announces saving, saved, and reset states; a failed save rolls back to the last saved values and announces an error, while a failed load keeps defaults visible and offers **Try again**. Changing the reading script updates existing Ygana `<rt>` readings and later dynamic annotations; site-provided `<ruby>` elements are untouched. Hover-only mode applies to existing and later dynamic Ygana annotations and works together with color, reading-style, and reading-script changes. Toggling individual kanji entries or changing **Position** refreshes a visible dictionary tooltip live.

## Storage

### Appearance

Appearance settings are stored in `browser.storage.local` under the key `appearance`.

- Value: an object with `theme`, `lightColor`, `darkColor`, `readingScript`, `readingStyle`, `readingGap`, `hoverOnly`, `showIndividualKanji`, `tooltipPlacement`, and `version`, for example `{ "theme": "light", "lightColor": "#0052a3", "darkColor": "#9ccaff", "readingScript": "hiragana", "readingStyle": "comfortable", "readingGap": "balanced", "hoverOnly": true, "showIndividualKanji": true, "tooltipPlacement": "near-word", "version": 3 }`.
- `theme` is `light` or `dark` (default `light`). A legacy stored value of `auto` is migrated to `light` on load.
- Colors are hex strings accepted by native color inputs (`#rgb` or `#rrggbb`).
- `readingScript` is `hiragana` or `katakana`.
- `readingStyle` is `compact`, `comfortable`, or `large` (default `comfortable`).
- `readingGap` is `tight`, `balanced`, or `airy` (default `balanced`), applied as `--ygana-reading-clearance` (`0.4em`, `0.6em`, or `0.85em`).
- `hoverOnly` is a boolean: `true` (default) hides `<rt>` until hover or keyboard focus; `false` keeps readings always visible. Saved settings include `version: 3`; legacy settings before version 2 ignore their old `hoverOnly` value and receive the hover-only default on load until the next save.
- `showIndividualKanji` is a boolean: `true` shows optional per-kanji entries below the word entry, `false` shows only the matching word entry.
- `tooltipPlacement` is `near-word` (default), `bottom-left`, or `bottom-right`. `near-word` keeps the centered-below anchor placement with above-flip; corner modes pin the tooltip 8px from the matching bottom corner, clamped inside the viewport, fixed on scroll, and repositioned on viewport resize or tooltip content-height changes such as the Save/duplicate prompt.
- Defaults when nothing is stored: `theme: "light"`, `lightColor: "#0052a3"`, `darkColor: "#9ccaff"`, `readingScript: "hiragana"`, `readingStyle: "comfortable"`, `readingGap: "balanced"`, `hoverOnly: true`, `showIndividualKanji: true`, `tooltipPlacement: "near-word"`.
- On-page readings use native ruby flow with the selected preset values; `src/styles/content.css` reads `--ygana-reading-size`, `--ygana-reading-weight`, `--ygana-reading-padding-inline`, `--ygana-reading-radius`, and `--ygana-reading-clearance` with the Comfortable and Balanced values as fallbacks, using logical `margin-block`/`margin-inline` and `padding-block`/`padding-inline` properties so vertical-writing pages keep readings on the over side without setting `writing-mode` on Ygana ruby or `rt`. Horizontal maps these to bottom clearance and left/right padding, while vertical maps them to block-axis clearance and inline-axis padding; host physical `margin`/`padding` rules on Ygana ruby or `rt` do not leak into the gap. The opaque light/dark backing follows the selected theme. Vertical layout applies only to on-page readings: options/popup/preview layout, dictionary tooltip contents, `sideways-rl`/`sideways-lr`, text-orientation/tate-chu-yoko handling, host line-height or column-spacing adjustments, and per-site or arbitrary vertical-layout overrides remain out of scope.
- Missing or invalid fields fall back to their defaults individually, including invalid `readingStyle`, invalid `readingGap`, non-boolean `hoverOnly`, non-boolean `showIndividualKanji`, and invalid `tooltipPlacement`.
- The selected theme is explicit: Ygana does not follow `prefers-color-scheme`. It controls the popup/options shell (`data-theme`) and sets the on-page furigana color, opaque theme-matched reading backing, reading-style custom properties (`--ygana-reading-*`), and dictionary tooltip CSS custom properties (`--ygana-furigana-*`, `--ygana-tooltip-*`) without a reload. The light tooltip uses `#f7fbfa` background, `#102522` text, and `#5e817a` border; the dark tooltip uses `#10201e` background, `#ecf6f3` text, and `#6b8f88` border.
- Open tabs update immediately when appearance settings change and keep the stored values across reloads and Firefox restarts. Changing `readingScript` updates existing Ygana `<rt>` readings without reloading and does not affect existing site-provided `<ruby>` elements. Changing `readingStyle` or `readingGap` updates the `--ygana-reading-*` variables live on open tabs without re-annotation and does not affect existing site-provided `<ruby>` elements. Changing `hoverOnly` updates open tabs immediately, including existing and later dynamic annotations; disabling it restores always-visible readings. Changing `showIndividualKanji` refreshes a visible dictionary tooltip and skips KANJIDIC2 loading when disabled. Changing `tooltipPlacement` live-updates any visible dictionary tooltip without reloading. Ygana rubies remain focusable in either mode so keyboard users can open the hover dictionary tooltip.

### Per-site appearance profiles

Per-site appearance profiles are stored in `browser.storage.local` under the key `siteAppearances`.

- Value: an object mapping exact hostnames to objects with `lightColor`, `darkColor`, `readingScript`, and `hoverOnly`, for example `{ "github.com": { "lightColor": "#b42318", "darkColor": "#ffb4a8", "readingScript": "katakana", "hoverOnly": false } }`.
- Each profile is a full four-field snapshot saved when **Use a custom appearance on this site** is enabled or edited; disabling the profile deletes the hostname entry. Invalid fields are ignored, empty entries are dropped, and missing or malformed stored data falls back to global settings.
- The content script resolves a profile field-by-field over the global `appearance` settings (and applies the site's `siteOverrides` enabled state separately). Theme, reading style, furigana gap, and individual-kanji visibility always come from global settings. Site profiles update open tabs live and survive reloads and Firefox restarts.
- Hostnames are compared exactly; there is no subdomain, path, or port-specific inheritance.
- **Reset to defaults** resets global appearance settings only; it does not clear site profiles.

### Vocabulary

Vocabulary data is stored in `browser.storage.local` under the key `vocabulary`; it is shared across all sites. When nothing is stored, history is enabled (`historyPaused: false`) and history, saved words, and lists are empty.

- Value shape: `{ "version": 1, "historyPaused": boolean, "history": HistoryEntry[], "saved": SavedWord[], "lists": VocabularyList[] }`.
- `HistoryEntry`: `{ "word": string, "reading": string, "meanings": string[], "sentence": string, "sourceTitle": string, "sourceUrl": string, "hoveredAt": number }`. One entry exists per `headword + reading`; a later lookup updates metadata and moves that entry to the front rather than duplicating it. `hoveredAt` is an epoch-millisecond timestamp.
- `SavedWord`: the same captured `word`, `reading`, `meanings`, `sentence`, `sourceTitle`, `sourceUrl` fields plus `savedAt` and `encounterDate` (local `YYYY-MM-DD` of the encounter being saved). Word, reading, and meanings are immutable after saving; sentence, source title, and source URL can be edited or cleared. Saved words are unique per `headword + reading`; repeat saves require an explicit Keep/Replace/Cancel decision.
- `VocabularyList`: `{ "id": string, "name": string, "kind": "day" | "custom", "date"?: string, "keys": string[] }`. `keys` contains `word + "\0" + reading` membership keys. Automatic day lists use id `day:YYYY-MM-DD`, `kind: "day"`, and `date: "YYYY-MM-DD"`; they are created for days with saved words and disappear when emptied. Custom lists use id `custom:…`, `kind: "custom"`, persist even while empty, and can be renamed or deleted; deleting one removes only membership. Membership is many-to-many and global across sites.
- History deduplicates and keeps only the latest hover timestamp/source/context per key. It keeps at most the 2,000 most recent entries (oldest entries are dropped as new lookups arrive), persists locally until the user clears it, and is not recorded in private windows (manual saves still work there). Pausing stops new lookups from creating or updating entries while preserving existing history and manual saves. Clearing history empties only `history`, leaving `saved` and `lists` intact. Deleting a saved word removes its key from `saved` and all lists and prunes any day list that becomes empty, while leaving `history` intact.
- Malformed stored data is normalized on load: duplicate or invalid entries are dropped, non-custom empty lists are removed, and list memberships are filtered to existing saved keys.

### TSV export for Anki

Ygana exports UTF-8 tab-separated values with **no header row** and the fixed column order:

| Column | Value |
| --- | --- |
| `Word` | Saved headword |
| `Reading` | Captured reading in the reading script at capture time |
| `Meaning` | Captured meanings joined with `; ` |
| `Sentence` | The sentence containing the hovered occurrence, HTML-escaped with every occurrence of the target word wrapped in `<b>…</b>` |
| `Source` | `title — URL` (or the non-empty one of the two), HTML-escaped |
| `Tags` | Names of all lists containing the word, with spaces inside each name replaced by `_`, deduplicated, joined with single spaces (plain text, not HTML-escaped) |

- One row is emitted per unique saved word in scope, with no duplicate rows from adjacent lists or duplicate memberships. Export scope is all saved words or one selected list (which contains only that list's words).
- Every field is HTML-escaped, and raw tabs, carriage returns, and newlines are normalized to spaces so each row keeps exactly six tab-separated columns. Rows are joined with `\n` and the output has no trailing newline.
- To import into Anki desktop, use File → Import with the downloaded `ygana-flashcards.tsv`, choose Tab as the field separator, expect no header row (so map the six fields directly to your note fields), and enable HTML in fields so `<b>…</b>` renders as bold text in the Sentence field. Ygana does not generate `.apkg` files, note templates, audio/images, SRS scheduling, or sync.

### Per-site overrides

Per-site overrides are stored in `browser.storage.local` under the key `siteOverrides`.

- Value: an object mapping exact hostnames to booleans, for example `{ "github.com": false, "gist.github.com": true }`.
- A missing hostname entry means the site is enabled by default.
- Hostnames are compared exactly; there is no subdomain inheritance, path rule, or port-specific rule.
- The stored state survives page reloads and Firefox restarts.

## Behaviour while disabled

- Existing Ygana-generated `<ruby class="ygana-ruby">` elements and kana-only `<span class="ygana-kana">` wrappers are unwrapped back to plain text.
- No annotation runs, the tokenizer and dictionaries are not loaded, and no page observer runs until the site is enabled again.

## Exclusions and recovery

- Ygana never annotates `script`, `style`, `noscript`, `head`, `title`, `code`, `pre`, `kbd`, `samp`, `textarea`, `input`, `select`, `option`, `ruby`, `rt`, `rp`, `svg`, `math`, `contenteditable`, or `translate="no"` subtrees, including character-data mutations inside them. Japanese `document.title` updates stay plain text.
- If the tokenizer fails to load once, Ygana retries when more page content appears and recovers annotation (including previously failed content) without a page reload.
- Existing `<ruby>` elements are never modified or removed, and kana-only spotting follows the same exclusion and owned-node rules.

## Permissions

- `storage` persists per-site overrides, appearance settings, site appearance profiles, and the local `vocabulary` history/saved-word/list data.
- `tabs` reads tab URLs for the active tab in the popup, the toolbar badge and title, broadcasts toggle updates to every open tab matching the exact hostname, opens the full-page **Ygana Vocabulary** manager in a new tab, and opens the options page with the active site's hostname.
