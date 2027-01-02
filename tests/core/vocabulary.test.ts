import { describe, expect, it } from "vitest";
import {
  DEFAULT_VOCABULARY,
  MAX_HISTORY_ENTRIES,
  addWordToList,
  clearHistory,
  createCustomList,
  dayListId,
  dayLists,
  deleteCustomList,
  deleteSavedWord,
  emphasizeSentence,
  exportTsv,
  findSaved,
  formatLocalDate,
  formatTags,
  historyByDay,
  isSavedWord,
  listsForWord,
  parseVocabulary,
  recordLookup,
  removeWordFromList,
  renameCustomList,
  saveVocabularyWord,
  setHistoryPaused,
  updateSavedWord,
  vocabularyKey,
  type LookupSnapshot,
  type SaveWordInput,
  type VocabularyState,
} from "../../src/core/vocabulary";

const lookup: LookupSnapshot = {
  word: "情報",
  reading: "じょうほう",
  meanings: ["information", "news"],
  sentence: "情報を読む。",
  sourceTitle: "Example",
  sourceUrl: "https://example.com/article",
};

function at(year: number, month: number, day: number, hour = 12): number {
  return new Date(year, month - 1, day, hour, 0, 0, 0).getTime();
}

function input(overrides: Partial<SaveWordInput> = {}): SaveWordInput {
  return {
    ...lookup,
    hoveredAt: at(2026, 2, 5),
    savedAt: at(2026, 2, 6),
    ...overrides,
  };
}

function stateWithLookup(): VocabularyState {
  return recordLookup(DEFAULT_VOCABULARY, lookup, at(2026, 2, 5, 9));
}

describe("vocabulary history", () => {
  it("records lookups keyed by headword and reading and refreshes the latest context", () => {
    let state = recordLookup(DEFAULT_VOCABULARY, lookup, at(2026, 2, 5, 9));
    expect(state.history).toHaveLength(1);
    expect(state.history[0]).toMatchObject({
      word: "情報",
      reading: "じょうほう",
      meanings: ["information", "news"],
      sentence: "情報を読む。",
      sourceTitle: "Example",
      sourceUrl: "https://example.com/article",
      hoveredAt: at(2026, 2, 5, 9),
    });

    const otherReading = recordLookup(
      state,
      { ...lookup, reading: "じょうほう", sentence: "別の文。" },
      at(2026, 2, 5, 10),
    );
    expect(otherReading.history).toHaveLength(1);
    expect(otherReading.history[0]?.hoveredAt).toBe(at(2026, 2, 5, 10));
    expect(otherReading.history[0]?.sentence).toBe("別の文。");

    state = recordLookup(
      otherReading,
      { ...lookup, reading: "じょうほう", sentence: "もう一つ。" },
      at(2026, 2, 6, 8),
    );
    expect(state.history).toHaveLength(1);
    expect(state.history[0]?.sentence).toBe("もう一つ。");
    expect(state.history[0]?.hoveredAt).toBe(at(2026, 2, 6, 8));

    const different = recordLookup(state, { ...lookup, reading: "べつ" }, at(2026, 2, 6, 9));
    expect(different.history).toHaveLength(2);
    expect(different.history[0]?.reading).toBe("べつ");
    expect(different.history[1]?.reading).toBe("じょうほう");
  });

  it("skips history while paused and resumes without losing existing entries", () => {
    const initial = stateWithLookup();
    const paused = setHistoryPaused(initial, true);
    expect(paused.historyPaused).toBe(true);

    const whilePaused = recordLookup(
      paused,
      { ...lookup, word: "今日", reading: "きょう" },
      at(2026, 2, 7),
    );
    expect(whilePaused).toBe(paused);
    expect(whilePaused.history).toHaveLength(1);

    const resumed = setHistoryPaused(whilePaused, false);
    const recorded = recordLookup(
      resumed,
      { ...lookup, word: "今日", reading: "きょう" },
      at(2026, 2, 7),
    );
    expect(recorded.history.map((entry) => entry.word)).toEqual(["今日", "情報"]);
  });

  it("caps stored history at the newest maximum number of entries", () => {
    let state = DEFAULT_VOCABULARY;
    for (let i = 0; i <= MAX_HISTORY_ENTRIES; i++) {
      state = recordLookup(
        state,
        { ...lookup, word: `語${i}`, reading: `よみ${i}` },
        at(2026, 2, 5) + i,
      );
    }
    expect(state.history).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(state.history[0]?.word).toBe(`語${MAX_HISTORY_ENTRIES}`);
    expect(state.history.at(-1)?.word).toBe("語1");
  });

  it("clears history while keeping saved words and lists untouched", () => {
    const saved = saveVocabularyWord(stateWithLookup(), input()).state;
    const list = createCustomList(saved, "JLPT", "custom:jlpt");
    const cleared = clearHistory(list);
    expect(cleared.history).toEqual([]);
    expect(cleared.saved).toEqual(saved.saved);
    expect(cleared.lists).toEqual(list.lists);
  });

  it("ignores blank lookups and groups history by local day", () => {
    expect(recordLookup(DEFAULT_VOCABULARY, { ...lookup, word: "  " }, at(2026, 2, 5))).toBe(
      DEFAULT_VOCABULARY,
    );
    let state = recordLookup(DEFAULT_VOCABULARY, lookup, at(2026, 2, 5, 9));
    state = recordLookup(state, { ...lookup, word: "今日", reading: "きょう" }, at(2026, 2, 7, 9));
    state = recordLookup(
      state,
      { ...lookup, word: "日本語", reading: "にほんご" },
      at(2026, 2, 7, 10),
    );
    const grouped = historyByDay(state.history);
    expect(grouped.map((group) => group.date)).toEqual(["2026-02-07", "2026-02-05"]);
    expect(grouped[0]?.entries).toHaveLength(2);
  });

  it("formats local calendar dates as YYYY-MM-DD", () => {
    expect(formatLocalDate(at(2026, 3, 5, 23))).toBe("2026-03-05");
    expect(formatLocalDate(at(2025, 12, 31, 0))).toBe("2025-12-31");
  });
});

describe("saved words and lists", () => {
  it("saves to the encounter day list and selected custom lists", () => {
    const state = createCustomList(stateWithLookup(), "JLPT", "custom:jlpt");
    const outcome = saveVocabularyWord(state, input(), { listIds: ["custom:jlpt", "missing"] });
    expect(outcome.status).toBe("created");
    expect(outcome.saved).toMatchObject({
      ...lookup,
      encounterDate: "2026-02-05",
      savedAt: at(2026, 2, 6),
    });
    const day = outcome.state.lists.find((list) => list.id === dayListId("2026-02-05"));
    expect(day).toMatchObject({ name: "2026-02-05", kind: "day", date: "2026-02-05" });
    expect(day?.keys).toEqual([vocabularyKey("情報", "じょうほう")]);
    expect(listsForWord(outcome.state, "情報", "じょうほう").map((list) => list.id)).toEqual([
      "custom:jlpt",
      "day:2026-02-05",
    ]);
    expect(isSavedWord(outcome.state, "情報", "じょうほう")).toBe(true);
    expect(findSaved(outcome.state, "情報", "じょうほう")?.meanings).toEqual([
      "information",
      "news",
    ]);
  });

  it("preserves the older encounter day when saving an older history entry", () => {
    const state = stateWithLookup();
    const outcome = saveVocabularyWord(state, input({ hoveredAt: at(2026, 1, 17, 8) }));
    expect(outcome.saved?.encounterDate).toBe("2026-01-17");
    expect(dayLists(outcome.state).map((list) => list.date)).toEqual(["2026-01-17"]);
  });

  it("reports duplicates without changing state until a decision is made", () => {
    const state = saveVocabularyWord(stateWithLookup(), input()).state;
    const incoming = input({
      sentence: "新しい文。",
      sourceTitle: "Other",
      sourceUrl: "https://other.example/",
      hoveredAt: at(2026, 2, 8),
      savedAt: at(2026, 2, 9),
    });
    const duplicate = saveVocabularyWord(state, incoming, { listIds: ["custom:missing"] });
    expect(duplicate.status).toBe("duplicate");
    expect(duplicate.existing).toEqual(state.saved[0]);
    expect(duplicate.state).toBe(state);

    const cancelled = saveVocabularyWord(state, incoming, { decision: "cancel" });
    expect(cancelled.status).toBe("cancelled");
    expect(cancelled.state).toBe(state);
  });

  it("keeps existing context but still adds newly selected lists on Keep existing", () => {
    const withList = createCustomList(
      saveVocabularyWord(stateWithLookup(), input()).state,
      "Review",
      "custom:review",
    );
    const incoming = input({
      sentence: "新しい文。",
      sourceTitle: "Other",
      sourceUrl: "https://other.example/",
      hoveredAt: at(2026, 2, 8),
      savedAt: at(2026, 2, 9),
    });
    const outcome = saveVocabularyWord(withList, incoming, {
      decision: "keep",
      listIds: ["custom:review"],
    });
    expect(outcome.status).toBe("saved");
    expect(outcome.state.saved).toHaveLength(1);
    expect(outcome.state.saved[0]).toMatchObject({
      sentence: lookup.sentence,
      sourceTitle: lookup.sourceTitle,
      sourceUrl: lookup.sourceUrl,
      savedAt: at(2026, 2, 6),
      meanings: lookup.meanings,
    });
    expect(
      listsForWord(outcome.state, "情報", "じょうほう")
        .map((list) => list.id)
        .sort(),
    ).toEqual(["custom:review", "day:2026-02-05", "day:2026-02-08"].sort());
  });

  it("replaces only sentence and source on explicit Replace, keeping dictionary fields", () => {
    const state = saveVocabularyWord(stateWithLookup(), input()).state;
    const incoming = input({
      word: "情報",
      reading: "じょうほう",
      meanings: ["changed meaning"],
      sentence: "新しい文。",
      sourceTitle: "Other",
      sourceUrl: "https://other.example/",
      hoveredAt: at(2026, 2, 8),
      savedAt: at(2026, 2, 9),
    });
    const outcome = saveVocabularyWord(state, incoming, { decision: "replace" });
    expect(outcome.status).toBe("saved");
    expect(outcome.state.saved).toHaveLength(1);
    expect(outcome.state.saved[0]).toMatchObject({
      word: "情報",
      reading: "じょうほう",
      meanings: ["information", "news"],
      sentence: "新しい文。",
      sourceTitle: "Other",
      sourceUrl: "https://other.example/",
      encounterDate: "2026-02-05",
      savedAt: at(2026, 2, 9),
    });
  });

  it("edits and clears only the saved context fields", () => {
    const state = saveVocabularyWord(stateWithLookup(), input()).state;
    const updated = updateSavedWord(state, "情報", "じょうほう", {
      sentence: "編集した文。",
      sourceTitle: "",
      sourceUrl: "",
    });
    expect(findSaved(updated, "情報", "じょうほう")).toMatchObject({
      sentence: "編集した文。",
      sourceTitle: "",
      sourceUrl: "",
      meanings: lookup.meanings,
    });
    expect(
      updateSavedWord(updated, "情報", "じょうほう", {
        sentence: "編集した文。",
        sourceTitle: "",
        sourceUrl: "",
      }),
    ).toBe(updated);
  });

  it("removes membership from one list without affecting other lists", () => {
    let state = createCustomList(stateWithLookup(), "One", "custom:one");
    state = createCustomList(state, "Two", "custom:two");
    state = saveVocabularyWord(state, input(), { listIds: ["custom:one", "custom:two"] }).state;
    const key = vocabularyKey("情報", "じょうほう");

    const withoutOne = removeWordFromList(state, "custom:one", "情報", "じょうほう");
    expect(
      listsForWord(withoutOne, "情報", "じょうほう")
        .map((list) => list.id)
        .sort(),
    ).toEqual(["custom:two", "day:2026-02-05"].sort());
    expect(withoutOne.lists.find((list) => list.id === "custom:one")?.keys).toEqual([]);

    const withoutDay = removeWordFromList(withoutOne, "day:2026-02-05", "情報", "じょうほう");
    expect(withoutDay.lists.some((list) => list.id === "day:2026-02-05")).toBe(false);
    expect(withoutDay.saved[0]).toBeDefined();
    expect(withoutDay.lists.find((list) => list.id === "custom:two")?.keys).toEqual([key]);

    const readded = addWordToList(withoutDay, "custom:two", "情報", "じょうほう");
    expect(readded).toBe(withoutDay);
    expect(addWordToList(withoutDay, "custom:missing", "情報", "じょうほう")).toBe(withoutDay);
  });

  it("deletes a saved word from saved storage and all lists while keeping history", () => {
    let state = createCustomList(stateWithLookup(), "Keep", "custom:keep");
    state = saveVocabularyWord(state, input(), { listIds: ["custom:keep"] }).state;
    const without = deleteSavedWord(state, "情報", "じょうほう");
    expect(without.saved).toEqual([]);
    expect(without.lists.find((list) => list.id === "custom:keep")?.keys).toEqual([]);
    expect(without.lists.some((list) => list.kind === "day")).toBe(false);
    expect(without.history).toEqual(state.history);
  });

  it("persists empty custom lists and supports rename and delete", () => {
    let state = createCustomList(DEFAULT_VOCABULARY, "  JLPT  ", "custom:jlpt");
    expect(state.lists).toEqual([{ id: "custom:jlpt", name: "JLPT", kind: "custom", keys: [] }]);
    expect(createCustomList(state, "", "custom:blank")).toBe(state);
    expect(createCustomList(state, "Other", "custom:jlpt")).toBe(state);
    state = renameCustomList(state, "custom:jlpt", "N3");
    expect(state.lists[0]?.name).toBe("N3");
    expect(renameCustomList(state, "custom:jlpt", " ")).toBe(state);
    expect(deleteCustomList(state, "day:2026-02-05")).toBe(state);
    expect(deleteCustomList(state, "custom:jlpt").lists).toEqual([]);
  });

  it("parses stored data defensively and prunes invalid or empty day lists", () => {
    const key = vocabularyKey("情報", "じょうほう");
    const parsed = parseVocabulary({
      historyPaused: true,
      history: [
        { word: "情報", reading: "じょうほう", meanings: ["news"], hoveredAt: 123 },
        { word: "情報", reading: "じょうほう", meanings: ["duplicate"], hoveredAt: 456 },
        { word: "", reading: "x" },
      ],
      saved: [
        {
          word: "情報",
          reading: "じょうほう",
          meanings: ["news"],
          sentence: "",
          sourceTitle: "",
          sourceUrl: "",
          encounterDate: "2026-02-05",
          savedAt: 123,
        },
        { word: "   " },
      ],
      lists: [
        {
          id: "day:2026-02-05",
          name: "2026-02-05",
          kind: "day",
          date: "2026-02-05",
          keys: [key, "bogus"],
        },
        { id: "day:2026-02-06", name: "2026-02-06", kind: "day", date: "2026-02-06", keys: [] },
        { id: "custom:empty", name: "Empty", kind: "custom", keys: [] },
        { id: "bad", name: "Bad", kind: "other", keys: [] },
      ],
    });
    expect(parsed.historyPaused).toBe(true);
    expect(parsed.history).toHaveLength(1);
    expect(parsed.history[0]?.meanings).toEqual(["news"]);
    expect(parsed.saved).toHaveLength(1);
    expect(parsed.lists.map((list) => list.id)).toEqual(["day:2026-02-05", "custom:empty"]);
    expect(parsed.lists[0]?.keys).toEqual([key]);
    expect(parseVocabulary(null)).toEqual(DEFAULT_VOCABULARY);
  });
});

describe("Anki TSV export", () => {
  function exportState(): VocabularyState {
    let state = createCustomList(stateWithLookup(), "Day 1\tJLPT", "custom:jlpt");
    state = createCustomList(state, "Core", "custom:core");
    state = saveVocabularyWord(
      state,
      input({
        word: "情報",
        reading: "じょうほう",
        meanings: ["information", "news"],
        sentence: "情報は\t大切\nです。<script>",
        sourceTitle: "Example\tPage",
        sourceUrl: "https://example.com/a?x=1&y=2",
      }),
      { listIds: ["custom:jlpt", "custom:core"] },
    ).state;
    state = saveVocabularyWord(
      state,
      input({
        word: "今日",
        reading: "きょう",
        meanings: ["today", "these days"],
        sentence: "今日は良い日です。",
        sourceTitle: "",
        sourceUrl: "https://example.com/today",
        hoveredAt: at(2026, 2, 6),
      }),
    ).state;
    return state;
  }

  it("exports no-header six-column TSV with HTML emphasis and normalized fields", () => {
    const text = exportTsv(exportState(), "all");
    const rows = text.split("\n");
    expect(rows).toHaveLength(2);
    expect(rows[0]).not.toContain("Word\tReading");
    const columns = rows[0]?.split("\t") ?? [];
    expect(columns).toHaveLength(6);
    expect(columns[0]).toBe("情報");
    expect(columns[1]).toBe("じょうほう");
    expect(columns[2]).toBe("information; news");
    expect(columns[3]).toBe("<b>情報</b>は 大切 です。&lt;script&gt;");
    expect(columns[4]).toBe("Example Page — https://example.com/a?x=1&amp;y=2");
    expect(columns[5]).toBe("Day_1_JLPT Core 2026-02-05");
    expect(rows[1]).toBe(
      "今日\tきょう\ttoday; these days\t<b>今日</b>は良い日です。\thttps://example.com/today\t2026-02-06",
    );
  });

  it("exports a single list with only its words and one row per unique word", () => {
    let state = exportState();
    const key = vocabularyKey("情報", "じょうほう");
    state = {
      ...state,
      lists: state.lists.map((list) =>
        list.id === "custom:core" ? { ...list, keys: [...list.keys, key] } : list,
      ),
    };
    const core = exportTsv(state, "custom:core");
    expect(core.split("\n")).toHaveLength(1);
    expect(core.split("\t")[0]).toBe("情報");
    const day = exportTsv(state, dayListId("2026-02-06"));
    expect(day.split("\n")).toHaveLength(1);
    expect(day.split("\t")[0]).toBe("今日");
    expect(exportTsv(state, "missing")).toBe("");
    expect(exportTsv(DEFAULT_VOCABULARY, "all")).toBe("");
  });

  it("escapes every field and joins Anki tags with spaces", () => {
    let state = createCustomList(DEFAULT_VOCABULARY, "JLPT <N3>", "custom:jlpt");
    state = createCustomList(state, "Tag Name", "custom:tags");
    state = saveVocabularyWord(
      state,
      input({
        word: "A<B>",
        reading: "r&d",
        meanings: ["<script>alert(1)</script>", "x & y"],
        sentence: "A<B> です。",
        sourceTitle: "<img src=x onerror=1>",
        sourceUrl: "https://example.com/?a=1&b=2",
      }),
      { listIds: ["custom:jlpt", "custom:tags"] },
    ).state;
    const columns = exportTsv(state, "all").split("\t");
    expect(columns[0]).toBe("A&lt;B&gt;");
    expect(columns[1]).toBe("r&amp;d");
    expect(columns[2]).toBe("&lt;script&gt;alert(1)&lt;/script&gt;; x &amp; y");
    expect(columns[3]).toBe("<b>A&lt;B&gt;</b> です。");
    expect(columns[4]).toBe("&lt;img src=x onerror=1&gt; — https://example.com/?a=1&amp;b=2");
    expect(columns[5]).toBe("JLPT_&lt;N3&gt; Tag_Name 2026-02-05");
  });

  it("deduplicates adjacent list tags and keeps the target target-only bold", () => {
    const state = saveVocabularyWord(
      recordLookup(DEFAULT_VOCABULARY, lookup, at(2026, 2, 5)),
      input({ sentence: "これは情報です。" }),
    ).state;
    expect(emphasizeSentence("今日は今日。", "今日")).toBe("<b>今日</b>は<b>今日</b>。");
    expect(formatTags(state, "情報", "じょうほう")).toBe("2026-02-05");
    const spaced = addWordToList(
      createCustomList(state, "JLPT N3", "custom:spaced"),
      "custom:spaced",
      "情報",
      "じょうほう",
    );
    expect(formatTags(spaced, "情報", "じょうほう")).toBe("2026-02-05 JLPT_N3");
    expect(emphasizeSentence("A & B", "A & B")).toBe("<b>A &amp; B</b>");
    expect(emphasizeSentence("No match", "")).toBe("No match");
  });
});
