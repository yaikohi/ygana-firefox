# Change the furigana gap

Ygana separates furigana from base text with a configurable gap so readings do not feel cramped. The default **Balanced** gap is larger than earlier releases.

1. Open Ygana's controls from the toolbar:
   - Click the Ygana toolbar button and open **More appearance settings** (or the header **Options** link) to reach the full options page.
   - Alternatively, open Ygana's options from your browser's extension details (Firefox: **Preferences**/**Options** under `about:addons`; Chrome: **Details** → **Extension options** under `chrome://extensions`).
2. Under **Appearance on web pages**, choose **Tight**, **Balanced** (default), or **Airy** under **Furigana gap**.
3. The **Preview** updates immediately. Changes save automatically, and open tabs update their furigana gap without reloading.

| Gap      | Block-end clearance |
| -------- | ------------------- |
| Tight    | `0.4em`             |
| Balanced | `0.6em`             |
| Airy     | `0.85em`            |

The gap follows the page's writing direction: in horizontal text it applies below readings, while in vertical-writing (`vertical-rl` or `vertical-lr`) pages it applies along the block direction. In hover-only mode, hidden readings still reserve the gap so revealing one does not shift the page. The setting is stored locally as `readingGap` inside the `appearance` object and applies to all sites; per-site profiles control colors, reading script, and visibility only. See [Toolbar action and storage](../reference/toolbar-and-storage.md) for the storage schema and defaults.
