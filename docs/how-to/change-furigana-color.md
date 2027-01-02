# Change the furigana color

Ygana uses a global furigana color for light and dark themes. A per-site profile can override the light and dark colors for one exact hostname while leaving other sites global; see [Override appearance for one site](override-appearance-for-one-site.md).

1. Open Ygana's controls from the toolbar:
   - Click the Ygana toolbar button and open **More appearance settings** (or the header **Options** link) to reach the full options page. The popup **Reading** tab shows only the live preview, hover-only checkbox, Reading style control, and **More appearance settings**; theme and furigana color controls live only in options. Its preview still reflects an explicit saved Light/Dark theme.
   - Alternatively, open Ygana's options from your browser's extension details (Firefox: **Preferences**/**Options** under `about:addons`; Chrome: **Details** → **Extension options** under `chrome://extensions`).
2. Choose **Light** or **Dark** under **Theme**. The selected theme applies to the popup/options surfaces and to furigana and dictionary tooltips on web pages; it does not follow your system preference.
3. Under **Colors**, pick the **Light theme** and **Dark theme** colors with the color inputs; the hex value appears beside each input and the **Preview** updates as you choose.
4. Changes save automatically on the options page. Open tabs update their furigana color and dictionary tooltip theme immediately without reloading. Saving a Reading change in the popup preserves the stored theme, colors, reading script, furigana gap, and individual-kanji setting. Use **Reset to defaults** in options to restore all appearance and reading settings; the popup Reading tab has no reset control.

The defaults are `#0052a3` for light and `#9ccaff` for dark. Settings are stored locally and survive page reloads and browser restarts. See [Toolbar action and storage](../reference/toolbar-and-storage.md) for the storage schema and defaults.
