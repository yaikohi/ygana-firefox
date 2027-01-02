# Look up a word or kanji

Ygana shows an offline dictionary tooltip for its own annotations, so you can check word and kanji readings and English meanings without leaving the page.

1. Open a page where Ygana is enabled.
2. Hover over an annotated word, or press Tab until keyboard focus reaches a Ygana `<ruby class="ygana-ruby">` annotation. The base word has a dotted underline while hovered or focused.
3. By default the tooltip follows the hovered or focused word. To keep it out of nearby text, open Ygana's options and choose **Bottom left** or **Bottom right** under **Dictionary** → **Position**; **Near word** restores the default placement. Pinned tooltips sit in the bottom corner of the page with an 8px margin, stay fixed while you scroll, and update live in open tabs when you change the setting.
4. The first tooltip entry is the matching word from JMdict, with its readings in your configured reading script and up to four English meanings. Inflected words use the tokenizer's base form when available.
5. Below the word entry, the tooltip lists each unique kanji in the annotation in order, with its KANJIDIC2 on and kun readings in your configured reading script and up to four English meanings. Turn off **Show individual kanji entries below the matching word** under **Dictionary** → **Tooltip** in Ygana's options to show only the word entry.
6. Click **Save** in the tooltip, or press `S` while an annotation is focused or its tooltip is open, to save the word. The button changes to **Saved**. Saving an already saved headword + reading opens **Keep existing**, **Replace**, and **Cancel** with the existing and incoming sentence/source context. Restarting from a fresh lookup shows **Saved** when the word already exists.
7. Move the pointer away, move focus away, or press Escape to hide the tooltip.

The tooltip stays within the viewport, ignores pointer events so it does not interfere with leaving the annotation, and is not itself annotated. Only its **Save** button and duplicate-prompt buttons accept pointer events so you can move the pointer onto them without closing the tooltip. Missing word or kanji entries are skipped. Keyboard focus reaches Ygana's own annotations only; site-provided `<ruby>` elements and excluded regions are never modified and never show the tooltip. Disabling the site or turning annotations off removes the tooltip.

Each successful lookup is also recorded in local vocabulary history on enabled pages unless history is paused. See [Manage vocabulary history, lists, and Anki export](save-words-to-anki.md) for pause/clear, lists, saved-word edits, and TSV export.

Both dictionaries are bundled with the extension and loaded lazily on the first tooltip, with no network request. The kanji entries are only loaded when individual kanji entries are turned on. See [Dictionary data](../reference/dictionary-data.md) for the sources, licenses, payload formats, and offline build behavior.
