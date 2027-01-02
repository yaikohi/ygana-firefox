# Change the reading style

Ygana offers three reading styles so furigana can stay discreet on dense pages or be easier to scan.

1. Open Ygana's controls from the toolbar:
   - Click the Ygana toolbar button and use **Reading style** in the **Reading** tab, or open the full options page with **More appearance settings** (or the header **Options** link).
   - Alternatively, open Ygana's options from your browser's extension details (Firefox: **Preferences**/**Options** under `about:addons`; Chrome: **Details** → **Extension options** under `chrome://extensions`).
2. Under **Style**, choose **Compact**, **Comfortable** (default), or **Large**.
3. The **Preview** updates immediately. Changes save automatically in either surface, and open tabs update their reading size without reloading. To adjust the gap between readings and base text, use the separate **Furigana gap** control in options; see [Change the furigana gap](change-furigana-gap.md).

| Style       | Font size | Weight | Inline padding | Radius |
| ----------- | --------- | ------ | -------------- | ------ |
| Compact     | `0.55em`  | `500`  | `0.14em`       | `2px`  |
| Comfortable | `0.62em`  | `600`  | `0.22em`       | `3px`  |
| Large       | `0.72em`  | `700`  | `0.30em`       | `4px`  |

Spacing follows the page's writing direction: in horizontal text padding applies left/right and the gap applies at the block end, while in vertical-writing (`vertical-rl` or `vertical-lr`) pages padding applies top/bottom and the gap follows the block direction, with readings sitting on the over side of the base text.

In hover-only mode, hidden readings still reserve layout space at every preset, so revealing one does not shift the page. Use **Reset to defaults** in the options page to restore Comfortable (the popup Reading tab intentionally has no reset control). The setting is stored locally as `readingStyle` inside the `appearance` object and survives page reloads and browser restarts; on-page readings read it through the `--ygana-reading-size`, `--ygana-reading-weight`, `--ygana-reading-padding-inline`, and `--ygana-reading-radius` CSS custom properties; the separate `readingGap` setting supplies `--ygana-reading-clearance`. See [Toolbar action and storage](../reference/toolbar-and-storage.md) for the storage schema and defaults.
