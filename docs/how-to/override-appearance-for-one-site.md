# Override appearance for one site

Ygana uses global appearance settings by default. A per-site profile can override furigana colors, reading script, and hover-only visibility for one exact hostname while everything else stays global.

1. Open the page you want to customize in a supported `http` or `https` tab.
2. Open Ygana's controls from the toolbar and choose **More appearance settings** or the header **Options** link. The options page opens with a **This site** section showing that tab's hostname.
3. Under **This site** → **Profile**, check **Use a custom appearance on this site**.
4. Under **Colors**, **Script**, and **Visibility**, choose the light and dark furigana colors, reading script, and hover-only visibility for this hostname. The controls are disabled while the profile is off and display the global values resolved for the site.
5. Changes save automatically. Open tabs for that exact hostname update immediately without reloading. Unchecking **Use a custom appearance on this site** removes the profile so the site follows global settings again.

The profile applies only to that exact hostname (no subdomain or port inheritance). Theme, reading style, furigana gap, and individual-kanji visibility always follow global options. **Reset to defaults** resets global settings only and keeps site profiles. Opening `options.html` directly does not show the **This site** section. Profiles are stored locally under `siteAppearances`; see [Toolbar action and storage](../reference/toolbar-and-storage.md) for the schema and defaults.
