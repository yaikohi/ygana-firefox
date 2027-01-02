import { describe, expect, it } from "vitest";
import {
  DICTIONARY_LOOKUP_MESSAGE,
  isDictionaryLookupRequest,
  isDictionaryLookupResponse,
  lookupDictionaries,
  type DictionaryLookupQuery,
} from "../../src/core/dictionary-lookup";
import type { KanjiDictionary, WordDictionary } from "../../src/core/dictionary";

const words: WordDictionary = {
  今日: { readings: ["きょう", "こんにち"], meanings: ["today"] },
  人気: { readings: ["にんき"], meanings: ["popularity"] },
};
const kanji: KanjiDictionary = {
  今: { on: ["コン"], kun: ["いま"], meanings: ["now"] },
  日: { on: ["ニチ"], kun: ["ひ"], meanings: ["day"] },
};

const query: DictionaryLookupQuery = {
  word: "今日",
  baseText: "今日",
  script: "hiragana",
  wantsKanji: true,
};

describe("dictionary lookup protocol guards", () => {
  it("accepts valid lookup requests and rejects malformed ones", () => {
    expect(isDictionaryLookupRequest({ type: DICTIONARY_LOOKUP_MESSAGE, ...query })).toBe(true);
    expect(
      isDictionaryLookupRequest({ type: DICTIONARY_LOOKUP_MESSAGE, ...query, script: "roman" }),
    ).toBe(false);
    expect(
      isDictionaryLookupRequest({ type: DICTIONARY_LOOKUP_MESSAGE, ...query, wantsKanji: "yes" }),
    ).toBe(false);
    expect(isDictionaryLookupRequest({ type: DICTIONARY_LOOKUP_MESSAGE, word: "今日" })).toBe(
      false,
    );
    expect(isDictionaryLookupRequest(null)).toBe(false);
  });

  it("accepts valid results and rejects malformed responses", () => {
    expect(isDictionaryLookupResponse({ ok: true, wordEntry: null, kanjiEntries: [] })).toBe(true);
    expect(isDictionaryLookupResponse({ ok: false })).toBe(true);
    expect(isDictionaryLookupResponse({ ok: true, wordEntry: null })).toBe(false);
    expect(isDictionaryLookupResponse({ ok: true, kanjiEntries: [] })).toBe(false);
    expect(isDictionaryLookupResponse({ ok: false, wordEntry: null })).toBe(true);
    expect(isDictionaryLookupResponse(null)).toBe(false);
  });
});

describe("lookupDictionaries", () => {
  it("looks up a word and kanji entries in the requested script", () => {
    expect(lookupDictionaries(query, words, kanji)).toEqual({
      wordEntry: { word: "今日", readings: ["きょう", "こんにち"], meanings: ["today"] },
      kanjiEntries: [
        { kanji: "今", on: ["こん"], kun: ["いま"], meanings: ["now"] },
        { kanji: "日", on: ["にち"], kun: ["ひ"], meanings: ["day"] },
      ],
    });
    expect(
      lookupDictionaries({ ...query, script: "katakana" }, words, kanji).kanjiEntries[0]?.on,
    ).toEqual(["コン"]);
  });

  it("falls back to the base text when the word differs", () => {
    expect(lookupDictionaries({ ...query, word: "今日は" }, words, kanji).wordEntry?.word).toBe(
      "今日",
    );
    expect(
      lookupDictionaries({ ...query, word: "", baseText: "今日" }, words).wordEntry?.word,
    ).toBe("今日");
  });

  it("omits kanji entries when not requested or unavailable", () => {
    expect(lookupDictionaries({ ...query, wantsKanji: false }, words, kanji).kanjiEntries).toEqual(
      [],
    );
    expect(lookupDictionaries(query, words, null).kanjiEntries).toEqual([]);
  });

  it("supports partial dictionaries and returns null word when unavailable", () => {
    expect(lookupDictionaries(query, null, kanji).wordEntry).toBeNull();
    expect(lookupDictionaries(query, null, kanji).kanjiEntries).toHaveLength(2);
    expect(lookupDictionaries({ ...query, wantsKanji: false }, null).wordEntry).toBeNull();
  });
});
