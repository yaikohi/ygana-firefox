# Change the reading script

Ygana shows furigana readings in hiragana by default, or in katakana if you prefer. A per-site profile can override the reading script for one exact hostname; see [Override appearance for one site](override-appearance-for-one-site.md).

1. Open Ygana's options page from Firefox:
   - Open `about:addons`, select **Ygana**, and choose **Preferences** (or **Options**), or
   - Open `about:debugging#/runtime/this-firefox`, find Ygana, and choose **Options**.
2. Under **Readings** → **Script**, choose **Hiragana** or **Katakana**.
3. Changes save automatically. Open tabs update existing Ygana `<rt>` readings immediately without reloading, and kanji added later use the new script.

Existing site-provided `<ruby>` elements are never modified, and switching scripts does not duplicate annotations or change the underlying page text. The setting is stored locally as `readingScript` inside the `appearance` object and survives page reloads and Firefox restarts. See [Toolbar action and storage](../reference/toolbar-and-storage.md) for the storage schema and defaults.
