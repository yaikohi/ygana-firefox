import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { SITE_STATE_MESSAGE } from "../../src/core/site-state";
import { APPEARANCE_KEY } from "../../src/core/appearance";
import type { Token } from "../../src/core/annotate";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";
import type { KanjiDictionary, WordDictionary } from "../../src/core/dictionary";
import { DICTIONARY_LOOKUP_MESSAGE } from "../../src/core/dictionary-lookup";

const loadTokenizer = vi.fn();
const loadKanjiDictionary = vi.fn();
const loadWordDictionary = vi.fn();

vi.mock("../../src/core/tokenizer", () => ({
  installFetchXmlHttpRequest: () => {},
  loadTokenizer: (...args: unknown[]) => loadTokenizer(...args),
}));

vi.mock("../../src/dom/dictionary-loader", () => ({
  loadKanjiDictionary: (...args: unknown[]) => loadKanjiDictionary(...args),
  loadWordDictionary: (...args: unknown[]) => loadWordDictionary(...args),
}));

import background from "../../src/entrypoints/background";
import { installBackgroundListeners } from "./background-test-helper";
import content from "../../src/entrypoints/content";

const startContent = () => (content as unknown as { main: () => void }).main();
const happyDom = (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM;

const tokenizerDictionary: Record<
  string,
  [string, string | undefined, pos?: string | undefined, basic_form?: string | undefined][]
> = {
  "今日はいい天気ですね。": [
    ["今日", "キョウ"],
    ["は", "ハ"],
    ["いい", "イイ"],
    ["天気", "テンキ"],
    ["です", "デス"],
    ["ね", "ネ"],
    ["。", "。"],
  ],
  "今日はする天気ですね。": [
    ["今日", "キョウ", "名詞", "今日"],
    ["は", "ハ", "助詞", "は"],
    ["する", "スル", "動詞", "する"],
    ["天気", "テンキ", "名詞", "天気"],
    ["です", "デス", "助動詞", "です"],
    ["ね", "ネ", "助詞", "ね"],
    ["。", "。", "記号", "。"],
  ],
};

const kanjiDictionary: KanjiDictionary = {
  今: { on: ["コン", "キン"], kun: ["いま"], meanings: ["now"] },
  日: { on: ["ニチ", "ジツ"], kun: ["ひ"], meanings: ["day", "sun"] },
  天: { on: ["テン"], kun: ["てん"], meanings: ["heavens", "sky"] },
  気: { on: ["キ", "ケ"], kun: [], meanings: ["spirit", "mind"] },
};

const wordDictionary: WordDictionary = {
  今日: { readings: ["きょう", "こんにち"], meanings: ["today", "these days"] },
  天気: { readings: ["てんき"], meanings: ["weather"] },
  為る: { readings: ["する"], meanings: ["to do", "to make"] },
};

function fakeTokenizer(): JapaneseTokenizer {
  return {
    tokenize(text: string): readonly Token[] {
      const entry = tokenizerDictionary[text];
      if (!entry) throw new Error(`unexpected tokenize input: ${text}`);
      return entry.map(([surface_form, reading, pos, basic_form]) => ({
        surface_form,
        reading,
        pos,
        basic_form,
      }));
    },
  };
}

async function settle(): Promise<void> {
  for (let i = 0; i < 120; i++) await Promise.resolve();
}

function tooltipElement(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".ygana-dictionary-tooltip");
}

function entryKanji(): (string | null)[] {
  return [...document.querySelectorAll(".ygana-dictionary-entry")].map((entry) =>
    entry.getAttribute("data-kanji"),
  );
}

function entryWord(): string | null {
  return document.querySelector(".ygana-dictionary-word")?.getAttribute("data-word") ?? null;
}

describe("content dictionary tooltip", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    fakeBrowser.reset();
    installBackgroundListeners();
    background.main();
    loadTokenizer.mockReset();
    loadTokenizer.mockResolvedValue(fakeTokenizer());
    loadKanjiDictionary.mockReset();
    loadKanjiDictionary.mockResolvedValue(kanjiDictionary);
    loadWordDictionary.mockReset();
    loadWordDictionary.mockResolvedValue(wordDictionary);
    happyDom.setURL("http://localhost:8765/test.html");
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    document.documentElement.className = "";
  });

  afterEach(async () => {
    await fakeBrowser.runtime.onMessage.trigger(
      { type: SITE_STATE_MESSAGE, hostname: "localhost", enabled: false },
      {},
      () => {},
    );
    await settle();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("lazily loads the dictionaries once and reuses them for later tooltips", async () => {
    document.body.innerHTML = "<p id='target'>今日はいい天気ですね。</p>";
    startContent();
    await settle();
    expect(loadKanjiDictionary).not.toHaveBeenCalled();
    expect(loadWordDictionary).not.toHaveBeenCalled();

    const rubies = [...document.querySelectorAll<HTMLElement>("ruby.ygana-ruby")];
    expect(rubies).toHaveLength(2);
    expect(rubies.every((ruby) => ruby.getAttribute("tabindex") === "0")).toBe(true);

    rubies[0]!.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();

    expect(loadWordDictionary).toHaveBeenCalledTimes(1);
    expect(loadWordDictionary.mock.calls[0]?.[0]).toEqual(
      expect.stringContaining("/data/jmdict.json.gz"),
    );
    expect(loadKanjiDictionary).toHaveBeenCalledTimes(1);
    expect(loadKanjiDictionary.mock.calls[0]?.[0]).toEqual(
      expect.stringContaining("/data/kanjidic2.json.gz"),
    );
    expect(entryWord()).toBe("今日");
    expect(entryKanji()).toEqual(["今", "日"]);
    expect(tooltipElement()?.hidden).toBe(false);
    expect(
      [...(tooltipElement()?.children ?? [])][0]?.classList.contains("ygana-dictionary-word"),
    ).toBe(true);

    rubies[0]!.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
    expect(tooltipElement()?.hidden).toBe(true);

    rubies[1]!.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(loadWordDictionary).toHaveBeenCalledTimes(1);
    expect(loadKanjiDictionary).toHaveBeenCalledTimes(1);
    expect(entryWord()).toBe("天気");
    expect(entryKanji()).toEqual(["天", "気"]);
    expect(tooltipElement()?.hidden).toBe(false);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(tooltipElement()?.hidden).toBe(true);
  });

  it("refreshes a visible tooltip when the reading script changes", async () => {
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";
    startContent();
    await settle();

    const ruby = document.querySelector<HTMLElement>("ruby.ygana-ruby");
    if (!ruby) throw new Error("missing ruby");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(tooltipElement()?.textContent).toContain("きょう");
    expect(tooltipElement()?.textContent).toContain("こん");
    expect(tooltipElement()?.textContent).toContain("いま");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { readingScript: "katakana" },
    });
    await settle();
    expect(tooltipElement()?.textContent).toContain("キョウ");
    expect(tooltipElement()?.textContent).toContain("コン");
    expect(tooltipElement()?.textContent).toContain("イマ");
  });

  it("updates a visible tooltip placement live when the appearance changes", async () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1000 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.classList.contains("ygana-dictionary-tooltip")) {
        return {
          left: 0,
          top: 0,
          right: 200,
          bottom: 100,
          width: 200,
          height: 100,
          x: 0,
          y: 0,
          toJSON() {},
        } as DOMRect;
      }
      if (this.classList.contains("ygana-ruby")) {
        return {
          left: 900,
          top: 700,
          right: 920,
          bottom: 720,
          width: 20,
          height: 20,
          x: 900,
          y: 700,
          toJSON() {},
        } as DOMRect;
      }
      return {
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        width: 0,
        height: 0,
        x: 0,
        y: 0,
        toJSON() {},
      } as DOMRect;
    });
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";
    startContent();
    await settle();

    const ruby = document.querySelector<HTMLElement>("ruby.ygana-ruby");
    if (!ruby) throw new Error("missing ruby");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    const element = tooltipElement();
    expect(element?.style.left).toBe("792px");
    expect(element?.style.top).toBe("592px");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { tooltipPlacement: "bottom-left" },
    });
    await settle();
    expect(element?.style.left).toBe("8px");
    expect(element?.style.top).toBe("692px");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { tooltipPlacement: "bottom-right", theme: "dark" },
    });
    await settle();
    expect(element?.style.left).toBe("792px");
    expect(element?.style.top).toBe("692px");
  });

  it("honors the individual kanji option and refreshes a visible tooltip when toggled", async () => {
    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { showIndividualKanji: false },
    });
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";
    startContent();
    await settle();

    const ruby = document.querySelector<HTMLElement>("ruby.ygana-ruby");
    if (!ruby) throw new Error("missing ruby");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(entryWord()).toBe("今日");
    expect(entryKanji()).toEqual([]);
    expect(tooltipElement()?.hidden).toBe(false);
    expect(loadKanjiDictionary).not.toHaveBeenCalled();

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { showIndividualKanji: true },
    });
    await settle();
    expect(entryWord()).toBe("今日");
    expect(entryKanji()).toEqual(["今", "日"]);
    expect(loadKanjiDictionary).toHaveBeenCalledTimes(1);

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { showIndividualKanji: false },
    });
    await settle();
    expect(entryWord()).toBe("今日");
    expect(entryKanji()).toEqual([]);
  });

  it("reports load failures safely, retries, and does not break annotations", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    loadKanjiDictionary
      .mockRejectedValueOnce(new Error("dictionary failed"))
      .mockResolvedValue(kanjiDictionary);
    document.body.innerHTML = "<p id='target'>今日はいい天気ですね。</p>";
    startContent();
    await settle();
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);

    const ruby = document.querySelector<HTMLElement>("ruby.ygana-ruby");
    if (!ruby) throw new Error("missing ruby");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(warn).toHaveBeenCalled();
    expect(entryWord()).toBe("今日");
    expect(entryKanji()).toEqual([]);
    expect(tooltipElement()?.hidden).toBe(false);
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);

    ruby.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(loadKanjiDictionary).toHaveBeenCalledTimes(2);
    expect(entryWord()).toBe("今日");
    expect(entryKanji()).toEqual(["今", "日"]);
    expect(tooltipElement()?.hidden).toBe(false);
  });

  it("retries a failed word dictionary load and shows the word with kanji entries", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    loadWordDictionary
      .mockRejectedValueOnce(new Error("word dictionary failed"))
      .mockResolvedValue(wordDictionary);
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";
    startContent();
    await settle();

    const ruby = document.querySelector<HTMLElement>("ruby.ygana-ruby");
    if (!ruby) throw new Error("missing ruby");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(warn).toHaveBeenCalled();
    expect(entryWord()).toBeNull();
    expect(entryKanji()).toEqual(["今", "日"]);
    expect(tooltipElement()?.hidden).toBe(false);

    ruby.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(loadWordDictionary).toHaveBeenCalledTimes(2);
    expect(entryWord()).toBe("今日");
    expect(entryKanji()).toEqual(["今", "日"]);
  });

  it("removes the tooltip and listeners when the site toggles off", async () => {
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";
    startContent();
    await settle();

    const ruby = document.querySelector<HTMLElement>("ruby.ygana-ruby");
    if (!ruby) throw new Error("missing ruby");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(tooltipElement()).not.toBeNull();

    await fakeBrowser.runtime.onMessage.trigger(
      { type: SITE_STATE_MESSAGE, hostname: "localhost", enabled: false },
      {},
      () => {},
    );
    await settle();
    expect(tooltipElement()).toBeNull();
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);

    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(tooltipElement()).toBeNull();
  });

  it("spots kana words, shows their translation without kanji entries, and saves the matched headword", async () => {
    document.title = "Kana page";
    document.body.innerHTML = "<p id='target'>今日はする天気ですね。</p>";
    startContent();
    await settle();

    expect(loadWordDictionary).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);
    const kana = document.querySelector<HTMLElement>("span.ygana-kana");
    expect(kana?.textContent).toBe("する");
    expect(kana?.getAttribute("tabindex")).toBe("0");
    expect(kana?.getAttribute("data-ygana-word")).toBeNull();
    expect(document.querySelectorAll("span.ygana-kana")).toHaveLength(1);

    kana!.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(entryWord()).toBe("する");
    expect(tooltipElement()?.textContent).toContain("to do");
    expect(entryKanji()).toEqual([]);
    expect(loadKanjiDictionary).not.toHaveBeenCalled();
    expect(loadWordDictionary).toHaveBeenCalledTimes(1);

    tooltipElement()?.querySelector<HTMLButtonElement>(".ygana-dictionary-save")?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await settle();
    expect(tooltipElement()?.querySelector(".ygana-dictionary-save")?.textContent).toBe("Saved");
    const stored = await fakeBrowser.storage.local.get("vocabulary");
    expect(stored.vocabulary).toMatchObject({
      history: [
        expect.objectContaining({
          word: "する",
          reading: "する",
          meanings: ["to do", "to make"],
        }),
      ],
      saved: [
        expect.objectContaining({
          word: "する",
          reading: "する",
          meanings: ["to do", "to make"],
          sentence: "今日はする天気ですね。",
        }),
      ],
    });
  });

  it("records lookups in local history and saves words from the tooltip", async () => {
    document.title = "Test page";
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";
    startContent();
    await settle();

    const ruby = document.querySelector<HTMLElement>("ruby.ygana-ruby");
    if (!ruby) throw new Error("missing ruby");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();

    const stored = await fakeBrowser.storage.local.get("vocabulary");
    expect(stored.vocabulary).toMatchObject({
      history: [
        expect.objectContaining({
          word: "今日",
          reading: "きょう",
          meanings: ["today", "these days"],
          sentence: "今日はいい天気ですね。",
          sourceTitle: "Test page",
          sourceUrl: "http://localhost:8765/test.html",
        }),
      ],
    });

    const save = tooltipElement()?.querySelector<HTMLButtonElement>(".ygana-dictionary-save");
    expect(save?.textContent).toBe("Save");
    save?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await settle();
    expect(tooltipElement()?.querySelector(".ygana-dictionary-save")?.textContent).toBe("Saved");
    const afterSave = await fakeBrowser.storage.local.get("vocabulary");
    expect(afterSave.vocabulary).toMatchObject({
      saved: [
        expect.objectContaining({
          word: "今日",
          reading: "きょう",
          sentence: "今日はいい天気ですね。",
        }),
      ],
    });
  });

  it("caches kana word dictionary answers within the page", async () => {
    const send = vi.spyOn(fakeBrowser.runtime, "sendMessage");
    document.body.innerHTML =
      "<p>今日はする天気ですね。</p><p>今日はする天気ですね。</p><p>今日はする天気ですね。</p>";
    startContent();
    await settle();

    expect(document.querySelectorAll("span.ygana-kana")).toHaveLength(3);
    const kanaLookups = send.mock.calls.filter((call) => {
      const message = call[0] as {
        type?: string;
        word?: string;
        wantsKanji?: boolean;
      } | null;
      return (
        message?.type === DICTIONARY_LOOKUP_MESSAGE &&
        message.word === "する" &&
        message.wantsKanji === false
      );
    });
    expect(kanaLookups).toHaveLength(1);
  });

  it("skips automatic history in private windows but still allows manual saves", async () => {
    Object.defineProperty(fakeBrowser.extension, "inIncognitoContext", {
      configurable: true,
      value: true,
    });
    try {
      document.title = "Private page";
      document.body.innerHTML = "<p>今日はいい天気ですね。</p>";
      startContent();
      await settle();

      const ruby = document.querySelector<HTMLElement>("ruby.ygana-ruby");
      if (!ruby) throw new Error("missing ruby");
      ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
      await settle();

      expect((await fakeBrowser.storage.local.get("vocabulary")).vocabulary).toBeUndefined();

      tooltipElement()?.querySelector<HTMLButtonElement>(".ygana-dictionary-save")?.click();
      await new Promise((resolve) => setTimeout(resolve, 0));
      await settle();

      const stored = await fakeBrowser.storage.local.get("vocabulary");
      expect(stored.vocabulary).toMatchObject({
        history: [],
        saved: [expect.objectContaining({ word: "今日", reading: "きょう" })],
      });
    } finally {
      Object.defineProperty(fakeBrowser.extension, "inIncognitoContext", {
        configurable: true,
        value: false,
      });
    }
  });
});
