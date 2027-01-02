# Toolbar action, options, and storage

## Toolbar action and popup

Ygana adds one toolbar button that opens a 360px Fogged Glass popup. The popup and options page share the Fogged Glass token set, keyboard-visible focus rings, reduced-motion handling, and an explicit Light/Dark theme.

- The header shows the Ygana brand and an **Options** link. On a supported `http`/`https` page, both **Options** and **More appearance settings** open `options.html?site=<hostname>`; unsupported or unreadable tabs open options without a site query.
- A persistent site row above the tabs shows **Current site**, the exact active hostname, a switch labelled `Enable Ygana on this site`, its status, and the hint **Applies to this hostname only. Changes update open tabs.** Unsupported non-`http`/`https` pages show an explanation instead of a switch. Unreadable state offers **Try again**, and a failed save rolls the switch back and announces an error. Toggling updates page content, badge, title, and popup status on every open tab for that hostname without reloading. Broadcasts are serialized with storage updates.
- **Reading** is selected every time the popup opens (the selected tab is not persisted). It shows appearance status and load errors, a live **Preview** of `情報`, the **Show readings only on hover or focus** checkbox, the **Reading style** control (**Compact**, **Comfortable**, **Large**), and **More appearance settings**. Saving the partial Reading form preserves options-only stored values, including an explicit Light/Dark theme reflected in the preview.
- **Vocabulary** is the quick surface: a **Vocabulary** heading with **Open vocabulary manager**, the save status, an **Also add new saves to** selector only when custom lists exist, **Recent history** (up to five entries with Saved indicators and **Save** or **Update saved word**), and **Pause history**/**Resume history** with its hint. **Update saved word** opens the same duplicate prompt as saving from the tooltip. The quick surface omits **Clear history**, lists summary, and Anki export.
- **Open vocabulary manager** opens the full-page **Ygana Vocabulary** manager (`flashcards.html`) in a new tab using the `tabs` permission. Both vocabulary surfaces share the same local store, theme, focus, keyboard, and reduced-motion behavior, and react to storage changes.
- The badge shows `ON` or `OFF`, and the button title includes the hostname and state, such as `Ygana is ON for github.com`.

## Keyboard shortcuts

Both browsers declare the same extension commands without adding permissions or custom storage keys. Inspect or rebind them at `about:addons` → **Manage Extension Shortcuts** in Firefox or `chrome://extensions/shortcuts` in Chrome.

| Command | Default | Behavior |
| --- | --- | --- |
| `toggle-site` | `Alt+Shift+Y` | Flips the active `http`/`https` tab hostname through the same serialized queue, storage, broadcast, badge, and title path as the popup toggle. No-op without an `http`/`https` hostname. |
| `open-options` | `Alt+Shift+O` | Opens the options page via `browser.runtime.openOptionsPage()`. |

Command failures are caught and logged with `[ygana]`.

## Options page

Open options from the popup or from your browser's extension details (**Preferences**/**Options** in `about:addons` or **Options** in `about:debugging`; **Details** → **Extension options** in Chrome). The page groups **Appearance on web pages** (Preview, Theme, Colors, Style, Furigana gap), **Readings** (Script, Visibility), and **Dictionary** (Tooltip, Position), with **Reset to defaults**. If theme initialization fails, content appears with defaults after a short fallback timeout.

| Section | Settings and defaults |
| --- | --- |
| Preview | Always shows readings, even in hover-only mode, using the same CSS variables as page readings. |
| Theme | **Light** (default) or **Dark**; applies to popup/options shell, page furigana, reading backing, and tooltip. Does not follow `prefers-color-scheme`. |
| Colors | Light and dark furigana colors with hex readouts; defaults `#0052a3` and `#9ccaff`. |
| Style | **Compact** (`0.55em`/`500`/`0.14em`/`2px`), **Comfortable** (default; `0.62em`/`600`/`0.22em`/`3px`), or **Large** (`0.72em`/`700`/`0.30em`/`4px`). |
| Furigana gap | **Tight** (`0.4em`), **Balanced** (default; `0.6em`), or **Airy** (`0.85em`) block-end clearance. |
| Script | **Hiragana** (default) or **Katakana**. |
| Visibility | **Show readings only on hover or focus** (default on). Hidden readings use `visibility: hidden` and keep their reserved space. Holding `Shift` outside editable fields temporarily reveals all readings without changing the saved preference. |
| This site / Profile | Shown only for a supported `?site=<hostname>` query. **Use a custom appearance on this site** saves a four-field snapshot of light/dark colors, reading script, and hover-only visibility; disabling removes the entry. Controls are disabled and show resolved global values while off. Applies only to that exact hostname; **Reset to defaults** does not clear profiles. |
| Tooltip | **Show individual kanji entries below the matching word** (default on). Turning it off shows only the word entry and skips loading KANJIDIC2. |
| Position | **Near word** (default), **Bottom left**, or **Bottom right**. Pinned tooltips use an 8px viewport margin, stay fixed on scroll, and reposition on resize or content-height changes. |
| Reset to defaults | Restores global appearance and reading settings; leaves site profiles intact. |

Changes save automatically to `browser.storage.local` and update open tabs immediately without reloading. The status line announces saving, saved, and reset states. Failed saves roll back and announce an error; failed loads keep defaults visible with **Try again**. Changing the reading script converts existing Ygana `<rt>` readings; changing style or gap updates CSS variables live; toggling individual-kanji entries or position refreshes a visible tooltip.

## Vocabulary surfaces

### Quick surface and full manager

The full **Ygana Vocabulary** manager provides:

- Complete lookup history grouped by local day, with pause/resume and a danger-styled **Clear history** control, plus **Save** or **Update saved word** actions. Saved entries stay visible with a Saved indicator.
- **Clear history** opens a `role="dialog"` / `aria-modal="true"` confirmation headed **Clear history?** with initial focus on **Cancel**. Escape cancels and restores focus to the trigger. The dialog explains that only history is removed; confirming clears history once, announces **History cleared. Saved words and lists were kept.**, and keeps saved words and lists. Failures show error feedback without data loss.
- List management: automatic day lists (`YYYY-MM-DD`, not manually renamed or deleted, removed when emptied) and custom lists that can be created, renamed, and deleted even while empty. Deleting a list removes only membership.
- Saved-word cards with membership checkboxes for every list, editable **Sentence**, **Source title**, and **Source URL**, **Save context**, and **Remove saved word**. Dictionary word, reading, and meanings stay fixed; removing a saved word leaves its history entry intact.
- Duplicate prompts on saving an existing headword + reading: **Keep existing** preserves stored context/source while still adding newly selected custom lists; **Replace** updates context/source and saved timestamp; **Cancel** makes no changes.
- Export for all saved words or one list, with TSV shown in a preview and downloaded as `ygana-flashcards.tsv`.

### Saving and history from tooltips

A successful lookup on an enabled page records or updates one history entry keyed by headword + reading. It uses the primary word entry, falling back to combined kanji entries when no word entry exists; individual kanji are never separate history entries. Entries keep word, reading, meanings, latest hover timestamp, source page title, source URL, and the context sentence matching the hovered occurrence.

History is on by default, capped at the 2,000 most recent entries, and persists until cleared. Private-window lookups are not recorded, though manual saves remain allowed. Pausing stops new history entries while preserving existing history and manual saves. Clearing history removes history only.

The tooltip **Save** button and the `S` key save while an annotation is focused or the tooltip is open. Saving adds the word to the automatic day list for the local encounter date (preserving the original day when saving older history) and to any selected custom lists. Saved state appears only in the tooltip and Vocabulary surfaces, never as persistent page markings.

### Kana-only words

Kana-only content tokens (nouns, verbs, adjectives, and adverbs of at least two kana characters) that match JMdict get a focusable `<span class="ygana-kana" tabindex="0">` with no ruby, furigana, or rest-state mark. Hovering or focusing shows the same dotted underline as kanji annotations and opens the tooltip. Inflected kana words use their dictionary base form for lookup (for example `すれば` → `する`) without changing page text. Individual kanji entries are never shown and KANJIDIC2 is not loaded for kana wrappers. Kana spotting respects the same exclusions, observer handling, and site-provided ruby rules as kanji annotation.

## Storage

All data is stored locally in `browser.storage.local`.

### `appearance`

An object containing `theme`, `lightColor`, `darkColor`, `readingScript`, `readingStyle`, `readingGap`, `hoverOnly`, `showIndividualKanji`, `tooltipPlacement`, and `version`. Example:

```json
{
  "theme": "light",
  "lightColor": "#0052a3",
  "darkColor": "#9ccaff",
  "readingScript": "hiragana",
  "readingStyle": "comfortable",
  "readingGap": "balanced",
  "hoverOnly": true,
  "showIndividualKanji": true,
  "tooltipPlacement": "near-word",
  "version": 3
}
```

- `theme`: `light` or `dark` (default `light`); a legacy `auto` value migrates to `light`.
- `lightColor` / `darkColor`: native-input hex strings (`#rgb` or `#rrggbb`).
- `readingScript`: `hiragana` or `katakana`.
- `readingStyle`: `compact`, `comfortable`, or `large`.
- `readingGap`: `tight`, `balanced`, or `airy`, applied as `--ygana-reading-clearance` (`0.4em`, `0.6em`, `0.85em`).
- `hoverOnly`: boolean (default `true`). Legacy unversioned settings receive the hover-only default until next saved.
- `showIndividualKanji`: boolean (default `true`).
- `tooltipPlacement`: `near-word` (default), `bottom-left`, or `bottom-right`.
- Missing or invalid fields fall back individually. Saved settings include `version: 3`.
- On-page readings use native ruby flow with logical `margin-block`/`margin-inline` and `padding-block`/`padding-inline` properties, so vertical-writing pages keep readings on the over side without setting `writing-mode` on Ygana ruby or `rt`. Host physical margin/padding rules do not leak into the gap. Vertical layout applies to page readings only; options/popup/preview layout and special text-orientation handling remain out of scope.
- The theme controls the popup/options shell (`data-theme`) and sets on-page CSS custom properties for furigana color, backing, reading metrics, and tooltip colors. Light tooltip: `#f7fbfa` background, `#102522` text, `#5e817a` border. Dark tooltip: `#10201e` background, `#ecf6f3` text, `#6b8f88` border.

### `siteAppearances`

An object mapping exact hostnames to `{ lightColor, darkColor, readingScript, hoverOnly }`. Each profile is a full four-field snapshot; disabling the profile removes the hostname. Invalid fields are ignored, empty entries dropped, and missing data falls back to global values. Hostnames compare exactly with no subdomain, path, or port inheritance. Theme, reading style, furigana gap, and individual-kanji visibility always come from global settings.

### `vocabulary`

Shared across all sites. When absent, history is enabled and all collections are empty:

```json
{ "version": 1, "historyPaused": false, "history": [], "saved": [], "lists": [] }
```

- `HistoryEntry`: `{ word, reading, meanings, sentence, sourceTitle, sourceUrl, hoveredAt }`. One entry per headword + reading; a later lookup updates metadata and moves it to the front. `hoveredAt` is epoch milliseconds.
- `SavedWord`: `word`, `reading`, `meanings`, `sentence`, `sourceTitle`, `sourceUrl`, `savedAt`, and `encounterDate` (local `YYYY-MM-DD`). Word, reading, and meanings are immutable; context and source fields are editable or clearable. Unique per headword + reading.
- `VocabularyList`: `{ id, name, kind: "day" | "custom", date?, keys }`. `keys` contains `word + "\0" + reading` membership keys. Day lists use id `day:YYYY-MM-DD`, `kind: "day"`, and are pruned when empty. Custom lists use id `custom:…`, persist while empty, and can be renamed or deleted.
- History keeps the latest hover data per key, at most 2,000 entries, and persists until cleared. It is not recorded in private windows. Pausing stops new entries while preserving history and saves. Clearing history empties only `history`. Deleting a saved word removes its key from `saved` and all lists and prunes empty day lists, while leaving history intact.
- On load, malformed data is normalized: duplicate or invalid entries are dropped, non-custom empty lists are removed, and memberships are filtered to existing saved keys.

### TSV export for Anki

UTF-8, no header row, fixed column order:

| Column | Value |
| --- | --- |
| `Word` | Saved headword |
| `Reading` | Captured reading in the reading script at capture time |
| `Meaning` | Captured meanings joined with `; ` |
| `Sentence` | Context sentence containing the hovered occurrence, HTML-escaped, with every target occurrence wrapped in `<b>…</b>` |
| `Source` | `title — URL` (or the non-empty one), HTML-escaped |
| `Tags` | Names of all lists containing the word, spaces inside each name replaced by `_`, deduplicated, joined with single spaces (plain text) |

- One row per unique saved word in scope, with no duplicate rows from multiple memberships. Scope is all saved words or one selected list.
- Note fields other than Tags are HTML-escaped; raw tabs, carriage returns, and newlines are normalized to spaces so every row has six tab-separated columns. Rows are joined with `\n` with no trailing newline.
- For Anki desktop, import with Tab as separator and enable HTML in fields so `<b>…</b>` renders bold in Sentence. Ygana does not generate `.apkg` files, note templates, media, SRS scheduling, or sync.

### `siteOverrides`

An object mapping exact hostnames to booleans, for example `{ "github.com": false, "gist.github.com": true }`. Missing entries mean enabled by default. Hostnames compare exactly with no subdomain, path, or port inheritance. Stored state survives reloads and restarts.

## Behaviour while disabled

- Existing Ygana-generated `<ruby class="ygana-ruby">` elements and `<span class="ygana-kana">` wrappers are unwrapped to plain text.
- Annotation, the observer, and tokenizer/dictionary loading remain inactive until the site is re-enabled.

## Exclusions and recovery

- Ygana never annotates `script`, `style`, `noscript`, `head`, `title`, `code`, `pre`, `kbd`, `samp`, `textarea`, `input`, `select`, `option`, `ruby`, `rt`, `rp`, `svg`, `math`, `contenteditable`, or `translate="no"` subtrees, including character-data mutations inside them. Japanese `document.title` updates stay plain text.
- If the tokenizer fails to load, Ygana retries when more page content appears and recovers previously failed content without a reload.
- Existing `<ruby>` elements are never modified or removed, and kana spotting follows the same exclusions and owned-node rules.

## Permissions

- `storage` persists site overrides, appearance settings, site appearance profiles, and local vocabulary data.
- `tabs` reads tab URLs for the popup, toolbar badge/title, broadcasts toggle updates to matching open tabs, opens the full-page vocabulary manager, and opens the options page with the active site's hostname.
