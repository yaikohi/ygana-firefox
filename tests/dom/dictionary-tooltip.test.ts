import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { KanjiDictionary, WordDictionary } from "../../src/core/dictionary";
import type { DuplicateDecision, SaveWordOutcome } from "../../src/core/vocabulary";
import { createDictionaryTooltip } from "../../src/dom/dictionary-tooltip";
import { isExcluded } from "../../src/dom/excluded";

const words: WordDictionary = {
  今日: { readings: ["きょう", "こんにち"], meanings: ["today", "these days"] },
  食べる: { readings: ["たべる"], meanings: ["to eat"] },
};

const dictionary: KanjiDictionary = {
  今: { on: ["コン", "キン"], kun: ["いま"], meanings: ["now"] },
  日: {
    on: ["ニチ", "ジツ"],
    kun: ["ひ", "-び", "-か"],
    meanings: ["day", "sun", "Japan", "counter for days"],
  },
  語: { on: ["ゴ"], kun: ["かた.る"], meanings: ["word", "speech", "language"] },
};

async function settle(): Promise<void> {
  for (let i = 0; i < 12; i++) await Promise.resolve();
}

function makeRuby(base: string, className = "ygana-ruby"): HTMLElement {
  const ruby = document.createElement("ruby");
  ruby.className = className;
  ruby.setAttribute("tabindex", "0");
  ruby.append(document.createTextNode(base));
  const rt = document.createElement("rt");
  rt.textContent = "よみ";
  ruby.append(rt);
  document.body.append(ruby);
  return ruby;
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

describe("dictionary tooltip", () => {
  let script: "hiragana" | "katakana";
  let getDictionary: ReturnType<typeof vi.fn<() => Promise<KanjiDictionary>>>;
  let getWordDictionary: ReturnType<typeof vi.fn<() => Promise<WordDictionary>>>;
  let showIndividualKanji: boolean;

  beforeEach(() => {
    document.body.innerHTML = "";
    script = "hiragana";
    getDictionary = vi.fn(async () => dictionary);
    getWordDictionary = vi.fn(async () => ({}));
    showIndividualKanji = true;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("shows entries for unique kanji on pointerover and hides on pointerout", async () => {
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("今日今");

    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();

    const element = tooltipElement();
    expect(element).not.toBeNull();
    expect(element?.hidden).toBe(false);
    expect(
      [...document.querySelectorAll(".ygana-dictionary-entry")].map((entry) =>
        entry.getAttribute("data-kanji"),
      ),
    ).toEqual(["今", "日"]);
    expect(element?.textContent).toContain("今");
    expect(element?.textContent).toContain("こん");
    expect(element?.textContent).toContain("いま");
    expect(element?.textContent).toContain("day");
    expect(element?.textContent).not.toContain("extra");
    expect(isExcluded(element!)).toBe(true);

    ruby.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
    expect(element?.hidden).toBe(true);
    tooltip.stop();
  });

  it("supports keyboard focus, blur, and Escape dismissal", async () => {
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("日本語");

    ruby.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    const element = tooltipElement();
    expect(element?.hidden).toBe(false);
    expect(element?.textContent).toContain("かた.る");

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(element?.hidden).toBe(true);

    ruby.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(element?.hidden).toBe(false);
    ruby.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(element?.hidden).toBe(true);
    tooltip.stop();
  });

  it("keeps the tooltip open while the pointer crosses toward the Save button and hides after leaving", async () => {
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.classList.contains("ygana-dictionary-tooltip")) {
        return {
          left: 100,
          top: 100,
          right: 300,
          bottom: 200,
          width: 200,
          height: 100,
          x: 100,
          y: 100,
          toJSON() {},
        } as DOMRect;
      }
      if (this.classList.contains("ygana-ruby")) {
        return {
          left: 120,
          top: 40,
          right: 180,
          bottom: 60,
          width: 60,
          height: 20,
          x: 120,
          y: 40,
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
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("今日今");
    ruby.dispatchEvent(
      new PointerEvent("pointerover", { bubbles: true, clientX: 150, clientY: 50 }),
    );
    await settle();
    const element = tooltipElement();
    expect(element?.hidden).toBe(false);

    ruby.dispatchEvent(
      new PointerEvent("pointerout", { bubbles: true, clientX: 150, clientY: 60 }),
    );
    vi.advanceTimersByTime(250);
    expect(element?.hidden).toBe(false);

    document.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, clientX: 150, clientY: 120 }),
    );
    vi.advanceTimersByTime(1000);
    expect(element?.hidden).toBe(false);

    document.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, clientX: 500, clientY: 500 }),
    );
    expect(element?.hidden).toBe(true);
    tooltip.stop();
  });

  it("ignores unrelated pointerout events while shown by keyboard focus", async () => {
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("今");
    const unrelated = document.createElement("p");
    unrelated.textContent = "unrelated";
    document.body.append(unrelated);

    ruby.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    const element = tooltipElement();
    expect(element?.hidden).toBe(false);

    unrelated.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
    expect(element?.hidden).toBe(false);

    ruby.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
    expect(element?.hidden).toBe(true);
    tooltip.stop();
  });

  it("ignores unrelated focusout events while shown by pointer hover", async () => {
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("今");
    const unrelated = document.createElement("button");
    unrelated.textContent = "unrelated";
    document.body.append(unrelated);

    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    const element = tooltipElement();
    expect(element?.hidden).toBe(false);

    unrelated.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(element?.hidden).toBe(false);

    ruby.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(element?.hidden).toBe(true);
    tooltip.stop();
  });

  it("skips missing kanji and shows nothing when no entry exists", async () => {
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const mixed = makeRuby("今漢");
    mixed.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(
      [...document.querySelectorAll(".ygana-dictionary-entry")].map((entry) =>
        entry.getAttribute("data-kanji"),
      ),
    ).toEqual(["今"]);

    tooltip.hide();
    const missing = makeRuby("漢字");
    missing.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(tooltipElement()?.hidden ?? true).toBe(true);
    expect(document.querySelectorAll(".ygana-dictionary-entry")).toHaveLength(1);
    tooltip.stop();
  });

  it("never triggers for site-provided ruby or excluded regions", async () => {
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const siteRuby = makeRuby("今日", "site-ruby");
    const excluded = document.createElement("div");
    excluded.setAttribute("translate", "no");
    const hiddenRuby = document.createElement("ruby");
    hiddenRuby.className = "ygana-ruby";
    hiddenRuby.textContent = "今日";
    excluded.append(hiddenRuby);
    document.body.append(excluded);

    siteRuby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    hiddenRuby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();

    expect(tooltipElement()).toBeNull();
    expect(getDictionary).not.toHaveBeenCalled();
    tooltip.stop();
  });

  it("refreshes readings when the reading script changes and clamps within the viewport", async () => {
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

    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("日");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();

    const element = tooltipElement();
    expect(element?.style.left).toBe("792px");
    expect(element?.style.top).toBe("592px");
    expect(element?.textContent).toContain("にち");
    expect(element?.textContent).toContain("ひ");

    script = "katakana";
    tooltip.refresh();
    await settle();
    expect(element?.textContent).toContain("ニチ");
    expect(element?.textContent).toContain("ヒ");
    tooltip.stop();
  });

  it("pins the tooltip to bottom corners and repositions on resize and content changes", async () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1000 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    let placement: "near-word" | "bottom-left" | "bottom-right" = "bottom-left";
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.classList.contains("ygana-dictionary-tooltip")) {
        const height = this.querySelector(".ygana-dictionary-duplicate") ? 200 : 100;
        return {
          left: 0,
          top: 0,
          right: 200,
          bottom: height,
          width: 200,
          height,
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
    getWordDictionary.mockResolvedValue(words);
    const saveLookup = vi.fn(async (): Promise<SaveWordOutcome> => ({
      status: "duplicate",
      state: { version: 1, historyPaused: false, history: [], saved: [], lists: [] },
      existing: {
        word: "今日",
        reading: "きょう",
        meanings: ["today", "these days"],
        sentence: "今日は晴れ。",
        sourceTitle: "Test",
        sourceUrl: "https://example.com/",
        savedAt: 2,
        encounterDate: "2026-02-05",
      },
    }));
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
      getTooltipPlacement: () => placement,
      saveLookup,
    });
    tooltip.start();
    const ruby = makeRuby("今日");
    ruby.setAttribute("data-ygana-word", "今日");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();

    const element = tooltipElement();
    expect(element?.style.left).toBe("8px");
    expect(element?.style.top).toBe("692px");

    placement = "bottom-right";
    tooltip.refresh();
    await settle();
    expect(element?.style.left).toBe("792px");
    expect(element?.style.top).toBe("692px");

    Object.defineProperty(window, "innerWidth", { configurable: true, value: 900 });
    window.dispatchEvent(new Event("resize"));
    expect(element?.style.left).toBe("692px");

    const saveButton = document.querySelector<HTMLButtonElement>(".ygana-dictionary-save");
    if (!saveButton) throw new Error("missing save button");
    saveButton.click();
    await settle();
    expect(element?.querySelector(".ygana-dictionary-duplicate")).not.toBeNull();
    expect(element?.style.left).toBe("692px");
    expect(element?.style.top).toBe("592px");
    tooltip.stop();
  });

  it("pins bottom-right inside the layout viewport excluding scrollbars", async () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1000 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    Object.defineProperty(document.documentElement, "clientWidth", {
      configurable: true,
      value: 985,
    });
    Object.defineProperty(document.documentElement, "clientHeight", {
      configurable: true,
      value: 785,
    });
    try {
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
      const tooltip = createDictionaryTooltip({
        getDictionary,
        getWordDictionary,
        getReadingScript: () => script,
        getShowIndividualKanji: () => showIndividualKanji,
        getTooltipPlacement: () => "bottom-right",
      });
      tooltip.start();
      const ruby = makeRuby("今日");
      ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
      await settle();

      const element = tooltipElement();
      expect(element?.style.left).toBe("777px");
      expect(element?.style.top).toBe("677px");
      tooltip.stop();
    } finally {
      Object.defineProperty(document.documentElement, "clientWidth", {
        configurable: true,
        value: 0,
      });
      Object.defineProperty(document.documentElement, "clientHeight", {
        configurable: true,
        value: 0,
      });
    }
  });

  it("removes the tooltip and listeners on stop", async () => {
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("今");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(tooltipElement()).not.toBeNull();

    tooltip.stop();
    expect(tooltipElement()).toBeNull();

    const other = makeRuby("日");
    other.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(tooltipElement()).toBeNull();
    expect(getDictionary).toHaveBeenCalledTimes(1);
  });

  it("recreates the tooltip after page content is replaced", async () => {
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const first = makeRuby("今");
    first.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(tooltipElement()).not.toBeNull();

    const replacement = document.createElement("p");
    replacement.textContent = "replacement";
    document.body.replaceChildren(replacement);
    const second = makeRuby("日");
    second.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();

    expect(tooltipElement()?.isConnected).toBe(true);
    expect(tooltipElement()?.hidden).toBe(false);
    expect(entryKanji()).toEqual(["日"]);
    tooltip.stop();
  });

  it("shows the matching word before individual kanji entries", async () => {
    getWordDictionary.mockResolvedValue(words);
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("今日");
    ruby.setAttribute("data-ygana-word", "今日");

    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();

    const element = tooltipElement();
    expect(entryWord()).toBe("今日");
    expect(entryKanji()).toEqual(["今", "日"]);
    const children = [...(element?.children ?? [])];
    expect(children[0]?.classList.contains("ygana-dictionary-word")).toBe(true);
    expect(element?.textContent).toContain("きょう");
    expect(element?.textContent).toContain("こんにち");
    expect(element?.textContent).toContain("today");
    tooltip.stop();
  });

  it("uses the basic word for inflected ruby and falls back to the surface", async () => {
    getWordDictionary.mockResolvedValue(words);
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("食べ");
    ruby.setAttribute("data-ygana-word", "食べる");

    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(entryWord()).toBe("食べる");
    expect(tooltipElement()?.textContent).toContain("to eat");

    tooltip.hide();
    ruby.removeAttribute("data-ygana-word");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(tooltipElement()?.hidden ?? true).toBe(true);
    tooltip.stop();
  });

  it("hides individual kanji entries but keeps the word entry when the option is off", async () => {
    getWordDictionary.mockResolvedValue(words);
    showIndividualKanji = false;
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("今日");

    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(entryWord()).toBe("今日");
    expect(entryKanji()).toEqual([]);
    expect(getDictionary).not.toHaveBeenCalled();

    showIndividualKanji = true;
    tooltip.refresh();
    await settle();
    expect(entryWord()).toBe("今日");
    expect(entryKanji()).toEqual(["今", "日"]);
    tooltip.stop();
  });

  it("hides the tooltip when only word data exists but the word is missing", async () => {
    getWordDictionary.mockResolvedValue(words);
    showIndividualKanji = false;
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("漢字");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(tooltipElement()?.hidden ?? true).toBe(true);
    tooltip.stop();
  });

  it("reports load failures safely and shows nothing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    getDictionary.mockRejectedValue(new Error("dictionary failed"));
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
    });
    tooltip.start();
    const ruby = makeRuby("今");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(warn).toHaveBeenCalled();
    expect(tooltipElement()?.hidden ?? true).toBe(true);
    tooltip.stop();
  });
});

describe("dictionary tooltip vocabulary saving", () => {
  let script: "hiragana" | "katakana";
  let getDictionary: ReturnType<typeof vi.fn<() => Promise<KanjiDictionary>>>;
  let getWordDictionary: ReturnType<typeof vi.fn<() => Promise<WordDictionary>>>;
  let showIndividualKanji: boolean;

  beforeEach(() => {
    document.body.innerHTML = "";
    script = "hiragana";
    getDictionary = vi.fn(async () => dictionary);
    getWordDictionary = vi.fn(async () => ({}));
    showIndividualKanji = true;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("saves with S when an annotation is focused after the tooltip was hidden", async () => {
    getWordDictionary.mockResolvedValue(words);
    const saveLookup = vi.fn(async (): Promise<SaveWordOutcome> => ({
      status: "saved",
      state: {
        version: 1,
        historyPaused: false,
        history: [],
        saved: [
          {
            word: "今日",
            reading: "きょう",
            meanings: ["today", "these days"],
            sentence: "今日は晴れ。",
            sourceTitle: "Test",
            sourceUrl: "https://example.com/",
            savedAt: 2,
            encounterDate: "2026-02-05",
          },
        ],
        lists: [],
      },
      existing: {
        word: "今日",
        reading: "きょう",
        meanings: ["today", "these days"],
        sentence: "今日は晴れ。",
        sourceTitle: "Test",
        sourceUrl: "https://example.com/",
        savedAt: 2,
        encounterDate: "2026-02-05",
      },
    }));
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
      saveLookup,
      getContextSentence: () => "今日は晴れ。",
      getSource: () => ({ title: "Test", url: "https://example.com/" }),
    });
    tooltip.start();
    const ruby = makeRuby("今日");
    ruby.setAttribute("data-ygana-word", "今日");
    ruby.focus();
    ruby.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    const element = tooltipElement();
    expect(element?.hidden).toBe(false);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(element?.hidden).toBe(true);
    expect(document.activeElement).toBe(ruby);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
    await settle();
    expect(saveLookup).toHaveBeenCalledTimes(1);
    expect(element?.hidden).toBe(false);
    expect(document.querySelector(".ygana-dictionary-save")?.textContent).toBe("Saved");
    tooltip.stop();
  });

  it("saves from the tooltip button and S key, prompts duplicates, and records lookups with context", async () => {
    getWordDictionary.mockResolvedValue(words);
    const onLookup = vi.fn();
    const saveLookup = vi.fn(
      async (
        _lookup: unknown,
        _hoveredAt: number,
        decision?: DuplicateDecision,
      ): Promise<SaveWordOutcome> => {
        if (decision === "keep" || decision === "replace" || decision === "cancel") {
          return {
            status: decision === "cancel" ? "cancelled" : "saved",
            state: {
              version: 1,
              historyPaused: false,
              history: [],
              saved: [
                {
                  word: "今日",
                  reading: "きょう",
                  meanings: ["today", "these days"],
                  sentence: decision === "replace" ? "新しい文。" : "今日は晴れ。",
                  sourceTitle: "Test",
                  sourceUrl: "https://example.com/",
                  savedAt: 2,
                  encounterDate: "2026-02-05",
                },
              ],
              lists: [],
            },
            existing:
              decision === "keep" || decision === "replace" || decision === "cancel"
                ? {
                    word: "今日",
                    reading: "きょう",
                    meanings: ["today", "these days"],
                    sentence: "今日は晴れ。",
                    sourceTitle: "Test",
                    sourceUrl: "https://example.com/",
                    savedAt: 2,
                    encounterDate: "2026-02-05",
                  }
                : undefined,
          };
        }
        return {
          status: "duplicate",
          state: { version: 1, historyPaused: false, history: [], saved: [], lists: [] },
          existing: {
            word: "今日",
            reading: "きょう",
            meanings: ["today", "these days"],
            sentence: "今日は晴れ。",
            sourceTitle: "Test",
            sourceUrl: "https://example.com/",
            savedAt: 2,
            encounterDate: "2026-02-05",
          },
        };
      },
    );
    vi.spyOn(Date, "now").mockReturnValue(123456);
    let saved = false;
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
      onLookup,
      isSaved: async () => saved,
      saveLookup,
      getContextSentence: () => "今日は晴れ。",
      getSource: () => ({ title: "Test", url: "https://example.com/" }),
    });
    tooltip.start();
    const ruby = makeRuby("今日");
    ruby.setAttribute("data-ygana-word", "今日");

    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(onLookup).toHaveBeenCalledWith(
      {
        word: "今日",
        reading: "きょう",
        meanings: ["today", "these days"],
        sentence: "今日は晴れ。",
        sourceTitle: "Test",
        sourceUrl: "https://example.com/",
      },
      123456,
    );
    const saveButton = document.querySelector<HTMLButtonElement>(".ygana-dictionary-save");
    expect(saveButton?.textContent).toBe("Save");
    saveButton?.click();
    await settle();
    expect(saveLookup).toHaveBeenCalledWith(
      expect.objectContaining({ word: "今日" }),
      123456,
      undefined,
    );
    expect(document.querySelector(".ygana-dictionary-duplicate")).not.toBeNull();
    expect(document.querySelector(".ygana-dictionary-duplicate")?.textContent).toContain(
      "Existing",
    );
    expect(document.querySelector(".ygana-dictionary-duplicate")?.textContent).toContain(
      "Incoming",
    );

    document.querySelector<HTMLButtonElement>('[data-decision="replace"]')?.click();
    await settle();
    expect(saveLookup).toHaveBeenLastCalledWith(
      expect.objectContaining({ word: "今日" }),
      123456,
      "replace",
    );
    expect(document.querySelector(".ygana-dictionary-save")?.textContent).toBe("Saved");

    ruby.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    ruby.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "S", bubbles: true }));
    await settle();
    expect(saveLookup).toHaveBeenCalledTimes(3);
    expect(document.querySelector(".ygana-dictionary-duplicate")).not.toBeNull();
    document.querySelector<HTMLButtonElement>('[data-decision="cancel"]')?.click();
    await settle();
    expect(document.querySelector(".ygana-dictionary-save")?.textContent).toBe("Saved");
    tooltip.stop();
  });

  it("shows Saved when a lookup is already saved and refreshes saved state", async () => {
    getWordDictionary.mockResolvedValue(words);
    let saved = true;
    const isSaved = vi.fn(async () => saved);
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
      isSaved,
      saveLookup: async () => {
        throw new Error("should not save");
      },
    });
    tooltip.start();
    const ruby = makeRuby("今日");
    ruby.setAttribute("data-ygana-word", "今日");
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect(isSaved).toHaveBeenCalledWith("今日", "きょう");
    expect(document.querySelector(".ygana-dictionary-save")?.textContent).toBe("Saved");

    saved = false;
    tooltip.refreshSaved();
    await settle();
    expect(document.querySelector(".ygana-dictionary-save")?.textContent).toBe("Save");
    tooltip.stop();
  });

  it("shows word and meanings for a kana wrapper without loading or showing kanji entries", async () => {
    getWordDictionary.mockResolvedValue({
      為る: { readings: ["する"], meanings: ["to do", "to make"] },
    });
    const onLookup = vi.fn();
    const saveLookup = vi.fn(async (): Promise<SaveWordOutcome> => ({
      status: "saved",
      state: { version: 1, historyPaused: false, history: [], saved: [], lists: [] },
    }));
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
      getContextSentence: () => "今日はすればいい。",
      getSource: () => ({ title: "Test", url: "https://example.com/" }),
      onLookup,
      saveLookup,
    });
    tooltip.start();
    const kana = document.createElement("span");
    kana.className = "ygana-kana";
    kana.setAttribute("tabindex", "0");
    kana.setAttribute("data-ygana-word", "する");
    kana.textContent = "すれば";
    document.body.append(kana);

    kana.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();

    expect(entryWord()).toBe("する");
    expect(tooltipElement()?.textContent).toContain("to do");
    expect(entryKanji()).toEqual([]);
    expect(getDictionary).not.toHaveBeenCalled();
    expect(onLookup).toHaveBeenCalledWith(
      {
        word: "する",
        reading: "する",
        meanings: ["to do", "to make"],
        sentence: "今日はすればいい。",
        sourceTitle: "Test",
        sourceUrl: "https://example.com/",
      },
      expect.any(Number),
    );

    document.querySelector<HTMLButtonElement>(".ygana-dictionary-save")?.click();
    await settle();
    expect(saveLookup).toHaveBeenCalledWith(
      expect.objectContaining({ word: "する" }),
      expect.any(Number),
      undefined,
    );
    expect(document.querySelector(".ygana-dictionary-save")?.textContent).toBe("Saved");

    kana.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
    kana.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(tooltipElement()?.hidden).toBe(false);
    expect(entryWord()).toBe("する");
    expect(getDictionary).not.toHaveBeenCalled();
    tooltip.stop();
  });

  it("saves a kana wrapper with S when focused after the tooltip was hidden", async () => {
    getWordDictionary.mockResolvedValue({
      為る: { readings: ["する"], meanings: ["to do"] },
    });
    const makeOutcome = (): SaveWordOutcome => ({
      status: "saved",
      state: {
        version: 1,
        historyPaused: false,
        history: [],
        saved: [
          {
            word: "する",
            reading: "する",
            meanings: ["to do"],
            sentence: "今日はすればいい。",
            sourceTitle: "Test",
            sourceUrl: "https://example.com/",
            savedAt: 2,
            encounterDate: "2026-02-05",
          },
        ],
        lists: [],
      },
    });
    const saveLookup = vi.fn(async (): Promise<SaveWordOutcome> => makeOutcome());
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
      getContextSentence: () => "今日はすればいい。",
      getSource: () => ({ title: "Test", url: "https://example.com/" }),
      saveLookup,
    });
    tooltip.start();
    const kana = document.createElement("span");
    kana.className = "ygana-kana";
    kana.setAttribute("tabindex", "0");
    kana.setAttribute("data-ygana-word", "する");
    kana.textContent = "すれば";
    document.body.append(kana);
    kana.focus();
    kana.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(tooltipElement()?.hidden).toBe(false);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(tooltipElement()?.hidden).toBe(true);
    expect(document.activeElement).toBe(kana);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
    await settle();
    expect(saveLookup).toHaveBeenCalledWith(
      expect.objectContaining({ word: "する", reading: "する" }),
      expect.any(Number),
      undefined,
    );
    expect(tooltipElement()?.hidden).toBe(false);
    expect(document.querySelector(".ygana-dictionary-save")?.textContent).toBe("Saved");
    tooltip.stop();
  });

  it("prompts for a duplicate kana save and keeps the existing entry on Cancel", async () => {
    getWordDictionary.mockResolvedValue({
      為る: { readings: ["する"], meanings: ["to do"] },
    });
    const existing = {
      word: "する",
      reading: "する",
      meanings: ["to do"],
      sentence: "古い文。",
      sourceTitle: "Old",
      sourceUrl: "https://example.com/old",
      savedAt: 1,
      encounterDate: "2026-02-04",
    };
    const saveLookup = vi.fn(
      async (
        _lookup: unknown,
        _hoveredAt: number,
        decision?: DuplicateDecision,
      ): Promise<SaveWordOutcome> => {
        if (decision === "cancel") {
          return {
            status: "cancelled",
            state: { version: 1, historyPaused: false, history: [], saved: [existing], lists: [] },
            existing,
          };
        }
        return {
          status: "duplicate",
          state: { version: 1, historyPaused: false, history: [], saved: [existing], lists: [] },
          existing,
        };
      },
    );
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getReadingScript: () => script,
      getShowIndividualKanji: () => showIndividualKanji,
      getContextSentence: () => "新しい文。",
      getSource: () => ({ title: "New", url: "https://example.com/new" }),
      saveLookup,
    });
    tooltip.start();
    const kana = document.createElement("span");
    kana.className = "ygana-kana";
    kana.setAttribute("tabindex", "0");
    kana.setAttribute("data-ygana-word", "する");
    kana.textContent = "すれば";
    document.body.append(kana);
    kana.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();

    document.querySelector<HTMLButtonElement>(".ygana-dictionary-save")?.click();
    await settle();
    const prompt = document.querySelector(".ygana-dictionary-duplicate");
    expect(saveLookup).toHaveBeenCalledWith(
      expect.objectContaining({ word: "する" }),
      expect.any(Number),
      undefined,
    );
    expect(prompt?.textContent).toContain("Existing");
    expect(prompt?.textContent).toContain("Incoming");
    expect(prompt?.textContent).toContain("古い文。");
    expect(prompt?.textContent).toContain("新しい文。");

    document.querySelector<HTMLButtonElement>('[data-decision="cancel"]')?.click();
    await settle();
    expect(saveLookup).toHaveBeenLastCalledWith(
      expect.objectContaining({ word: "する" }),
      expect.any(Number),
      "cancel",
    );
    expect(document.querySelector(".ygana-dictionary-duplicate")).toBeNull();
    expect(document.querySelector(".ygana-dictionary-save")?.textContent).toBe("Saved");
    tooltip.stop();
  });
});
