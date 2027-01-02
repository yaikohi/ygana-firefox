# Hide readings until hover or focus

Ygana keeps furigana out of the way until you need a reading. By default, readings are hidden until you hover an annotated word or reach it with the keyboard.

1. Open Ygana's controls from the toolbar:
   - Click the Ygana toolbar button and use the checkbox **Show readings only on hover or focus** in the **Reading** tab, or open the options page with **More appearance settings** (or the header **Options** link) and look under **Readings** → **Visibility**. When the options page is opened from a supported site, its **This site** section can override this setting for that exact hostname.
   - You can also open `about:addons`, select **Ygana**, and choose **Preferences** (or **Options**), or open `about:debugging#/runtime/this-firefox`, find Ygana, and choose **Options**.
2. Leave **Show readings only on hover or focus** checked (the default). Uncheck it to keep readings always visible. The **Preview** always shows readings even while they are hidden on web pages.
3. Changes save automatically. Readings in open tabs update immediately without reloading, including annotations added later.
4. Hover over an annotated word, or reach it with the Tab key, to reveal its reading and draw a dotted underline beneath the base word. Moving the pointer away or moving keyboard focus away hides the reading and removes the underline again.
5. To reveal every reading on the current page temporarily, hold `Shift` while the page is enabled. Release `Shift`, move focus out of the window, hide the tab, or disable the site to hide them again. Pressing `Shift` inside a text field or editable region does not trigger this. Temporary reveal-all never changes the saved hover-only preference, and the profile for a site can have its own hover-only setting.

Keyboard focus reaches only Ygana's own annotations: Ygana makes its `<ruby class="ygana-ruby">` elements focusable with `tabindex="0"` in both normal and hover-only modes, while site-provided `<ruby>` elements are never modified and the base page text is unchanged. In hover-only mode, focusing an annotation also shows its hover dictionary tooltip; pressing Escape hides the tooltip without hiding a focused reading. Color and reading-script options continue to work with the mode. Hidden readings keep their reserved line space, so revealing one on hover or focus does not shift the page.

The setting is stored locally as `hoverOnly` inside the `appearance` object and survives page reloads and Firefox restarts. It defaults to `true`; turning it off restores always-visible readings. Legacy saved settings without an appearance version receive the new default until they are next saved. Furigana is drawn over an opaque light or dark backing matched to the selected theme so readings remain legible over neighboring content, and the dictionary tooltip uses a matching opaque surface. See [Toolbar action and storage](../reference/toolbar-and-storage.md) for the storage schema and defaults.
