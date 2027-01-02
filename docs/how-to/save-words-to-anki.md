# Manage vocabulary history, lists, and Anki export

Ygana records local lookup history and lets you save words into automatic day lists and custom lists, then export a UTF-8 TSV for Anki.

## Save a word from a page

1. Hover over a Ygana annotation or focus it with Tab to open the dictionary tooltip.
2. Click **Save** or press `S` while the annotation is focused or the tooltip is open. The button changes to **Saved**.
3. Saving an existing headword + reading opens a duplicate prompt showing both Existing and Incoming context. Choose **Keep existing**, **Replace**, or **Cancel**. Keep existing preserves the stored sentence/source and still adds the word to any newly selected custom lists; Replace updates the sentence/source and saved timestamp; Cancel makes no changes.
4. The word is added to the automatic day list for the local `YYYY-MM-DD` date of the encounter. Saving from history keeps that entry's original encounter day.

Saved words capture the dictionary word, reading, and meanings; those fields stay fixed. The context sentence and source title/URL come from the latest save and can be edited or removed in the full manager. No markers or highlights are added to web pages.

## Open the quick surface and full manager

- Click the Ygana toolbar button and open the **Vocabulary** tab for the quick surface. In order it shows the **Vocabulary** heading with **Open vocabulary manager**, the save status, an **Also add new saves to** custom-list selector only when custom lists exist, **Recent history** (up to five entries) with **Saved** indicators and **Save** or **Update saved word**, and the **Pause history**/**Resume history** control with its hint. Remember that **Update saved word** opens the same **Keep existing**/**Replace**/**Cancel** duplicate prompt as saving from the tooltip. The quick surface intentionally omits **Clear history**, lists summary, and Anki export.
- Click **Open vocabulary manager** to open the dedicated **Ygana Vocabulary** page in a new tab. It shows complete history grouped by local day, list management, saved-word editing/removal, duplicate prompts, pause/clear, and export.

Both surfaces share local data across all sites and update from storage changes.

## Pause or clear history

- **Pause history** stops new lookups from creating or updating history entries. Existing history stays visible and you can still save words manually. Select **Resume history** to record new lookups again. Pause and resume are available on both Vocabulary surfaces.
- **Clear history** is available only in the full **Ygana Vocabulary** manager, where its button uses danger styling. It opens a confirmation dialog (`role="dialog"`, `aria-modal="true"`) headed **Clear history?** with initial focus on **Cancel**. Escape cancels and focus returns to the **Clear history** button. The dialog explains that clearing removes history only while keeping saved words and lists. Canceling or pressing Escape leaves history, saved words, and lists unchanged; confirming calls clear once, announces **History cleared. Saved words and lists were kept.**, and leaves saved words and lists intact. If clearing fails, the existing error feedback appears and no data is lost.
- History keeps at most the 2,000 most recent lookups (new entries push the oldest out) and otherwise remains until you clear it. Lookups in private windows are not recorded, though saving a word there is still allowed.

## Manage saved words and lists

- Automatic **day lists** are named `YYYY-MM-DD` and cannot be renamed or deleted manually. They are removed automatically when their last word is removed.
- **Custom lists** can be created from **New list name** + **Create list**, renamed in place, and deleted even when empty. Deleting a custom list removes only membership.
- On a saved word card, toggle membership checkboxes for any list. Removing a word from one list leaves it in other lists.
- Edit **Sentence**, **Source title**, and **Source URL**, then select **Save context**. Save a context edit before toggling memberships or exporting if both changed.
- **Remove saved word** deletes the word from saved-word storage and every list, but leaves its history entry intact.

## Export and import into Anki

1. Choose a scope in the export selector: **All saved words** or one list.
2. Click **Export TSV**. The generated text appears in the preview area and downloads as `ygana-flashcards.tsv`.
3. Import the file into Anki desktop with Tab as the separator. The file has no header row and six columns in this order: `Word`, `Reading`, `Meaning`, `Sentence`, `Source`, `Tags`. Map them to your note fields, and enable HTML in fields so the `<b>…</b>` around the target word renders as bold in the Sentence field.

The export emits one row per unique saved word in scope. All note fields are HTML-escaped (including the Sentence target and Source); Tags stay plain text because Anki does not read tags as HTML, meanings are joined with `; `, raw tabs/newlines are normalized to spaces, and Tags deduplicates list names after replacing spaces inside each name with `_` and joins them with spaces. A single-list export includes only that list's words. The saved context sentence matches the hovered occurrence of the word. See [Toolbar action, options, and storage](../reference/toolbar-and-storage.md#tsv-export-for-anki) for the exact field formats and storage schema.
