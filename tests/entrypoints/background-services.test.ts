import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import {
  DICTIONARY_LOOKUP_MESSAGE,
  type DictionaryLookupResponse,
} from "../../src/core/dictionary-lookup";
import { TOKENIZE_MESSAGE, type TokenizeResponse } from "../../src/core/tokenizer-protocol";
import type { KanjiDictionary, WordDictionary } from "../../src/core/dictionary";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";
import { installBackgroundListeners } from "./background-test-helper";

const mocks = vi.hoisted(() => ({
  loadTokenizer: vi.fn(),
  loadWordDictionary: vi.fn(),
  loadKanjiDictionary: vi.fn(),
}));

vi.mock("../../src/core/tokenizer", () => ({
  installFetchXmlHttpRequest: () => {},
  loadTokenizer: (...args: unknown[]) => mocks.loadTokenizer(...args),
}));

vi.mock("../../src/dom/dictionary-loader", () => ({
  loadWordDictionary: (...args: unknown[]) => mocks.loadWordDictionary(...args),
  loadKanjiDictionary: (...args: unknown[]) => mocks.loadKanjiDictionary(...args),
}));

import background from "../../src/entrypoints/background";

const words: WordDictionary = {
  今日: { readings: ["きょう", "こんにち"], meanings: ["today"] },
};
const kanji: KanjiDictionary = {
  今: { on: ["コン"], kun: ["いま"], meanings: ["now"] },
};

function tokenizer(): JapaneseTokenizer {
  return {
    tokenize: async (text) => [{ surface_form: text, reading: "キョウ" }],
    tokenizeBatch: async (texts) =>
      texts.map((text) => [{ surface_form: text, reading: "キョウ" }]),
  };
}

describe("background tokenizer and dictionary services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fakeBrowser.reset();
    installBackgroundListeners();
    background.main();
  });

  it("loads and caches the tokenizer in the background", async () => {
    mocks.loadTokenizer.mockResolvedValue(tokenizer());
    const first = (await fakeBrowser.runtime.sendMessage({
      type: TOKENIZE_MESSAGE,
      texts: ["今日", "天気"],
    })) as TokenizeResponse;
    expect(first).toEqual({
      ok: true,
      results: [
        [{ surface_form: "今日", reading: "キョウ" }],
        [{ surface_form: "天気", reading: "キョウ" }],
      ],
    });
    expect(mocks.loadTokenizer).toHaveBeenCalledTimes(1);
    expect(mocks.loadTokenizer.mock.calls[0]?.[0]).toMatch(/\/dict\/$/);

    await fakeBrowser.runtime.sendMessage({ type: TOKENIZE_MESSAGE, texts: ["人気"] });
    expect(mocks.loadTokenizer).toHaveBeenCalledTimes(1);
  });

  it("retries after a tokenizer load failure and recovers", async () => {
    mocks.loadTokenizer
      .mockRejectedValueOnce(new Error("load failed"))
      .mockResolvedValue(tokenizer());
    const failed = (await fakeBrowser.runtime.sendMessage({
      type: TOKENIZE_MESSAGE,
      texts: ["今日"],
    })) as TokenizeResponse;
    expect(failed).toEqual({ ok: false, error: "load failed" });

    const recovered = (await fakeBrowser.runtime.sendMessage({
      type: TOKENIZE_MESSAGE,
      texts: ["今日"],
    })) as TokenizeResponse;
    expect(recovered.ok).toBe(true);
    expect(mocks.loadTokenizer).toHaveBeenCalledTimes(2);
  });

  it("caches dictionary payloads and serves word and kanji lookups", async () => {
    mocks.loadWordDictionary.mockResolvedValue(words);
    mocks.loadKanjiDictionary.mockResolvedValue(kanji);
    const response = (await fakeBrowser.runtime.sendMessage({
      type: DICTIONARY_LOOKUP_MESSAGE,
      word: "今日",
      baseText: "今日",
      script: "hiragana",
      wantsKanji: true,
    })) as DictionaryLookupResponse;
    expect(response).toEqual({
      ok: true,
      wordEntry: { word: "今日", readings: ["きょう", "こんにち"], meanings: ["today"] },
      kanjiEntries: [{ kanji: "今", on: ["こん"], kun: ["いま"], meanings: ["now"] }],
    });
    expect(mocks.loadWordDictionary.mock.calls[0]?.[0]).toMatch(/\/data\/jmdict\.json\.gz$/);
    expect(mocks.loadKanjiDictionary.mock.calls[0]?.[0]).toMatch(/\/data\/kanjidic2\.json\.gz$/);

    await fakeBrowser.runtime.sendMessage({
      type: DICTIONARY_LOOKUP_MESSAGE,
      word: "今日",
      baseText: "今日",
      script: "hiragana",
      wantsKanji: true,
    });
    expect(mocks.loadWordDictionary).toHaveBeenCalledTimes(1);
    expect(mocks.loadKanjiDictionary).toHaveBeenCalledTimes(1);
  });

  it("does not load kanji when individual kanji is disabled", async () => {
    mocks.loadWordDictionary.mockResolvedValue(words);
    const response = (await fakeBrowser.runtime.sendMessage({
      type: DICTIONARY_LOOKUP_MESSAGE,
      word: "今日",
      baseText: "今日",
      script: "hiragana",
      wantsKanji: false,
    })) as DictionaryLookupResponse;
    expect(response).toMatchObject({ ok: true, kanjiEntries: [] });
    expect(mocks.loadKanjiDictionary).not.toHaveBeenCalled();
  });

  it("returns partial results when one dictionary fails and retries it later", async () => {
    mocks.loadWordDictionary
      .mockRejectedValueOnce(new Error("word failed"))
      .mockResolvedValue(words);
    mocks.loadKanjiDictionary.mockResolvedValue(kanji);
    const request = {
      type: DICTIONARY_LOOKUP_MESSAGE,
      word: "今日",
      baseText: "今日",
      script: "hiragana",
      wantsKanji: true,
    };
    const partial = (await fakeBrowser.runtime.sendMessage(request)) as DictionaryLookupResponse;
    expect(partial).toMatchObject({ ok: true, wordEntry: null });
    expect(partial.ok && partial.kanjiEntries).toHaveLength(1);

    const recovered = (await fakeBrowser.runtime.sendMessage(request)) as DictionaryLookupResponse;
    expect(recovered).toMatchObject({ ok: true, wordEntry: { word: "今日" } });
    expect(mocks.loadWordDictionary).toHaveBeenCalledTimes(2);
    expect(mocks.loadKanjiDictionary).toHaveBeenCalledTimes(1);
  });

  it("reports failure when both dictionaries fail", async () => {
    mocks.loadWordDictionary.mockRejectedValue(new Error("word failed"));
    mocks.loadKanjiDictionary.mockRejectedValue(new Error("kanji failed"));
    const response = await fakeBrowser.runtime.sendMessage({
      type: DICTIONARY_LOOKUP_MESSAGE,
      word: "今日",
      baseText: "今日",
      script: "hiragana",
      wantsKanji: true,
    });
    expect(response).toEqual({ ok: false });
    expect(mocks.loadWordDictionary).toHaveBeenCalledTimes(1);
    expect(mocks.loadKanjiDictionary).toHaveBeenCalledTimes(1);
  });
});
