import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { SITE_STATE_MESSAGE } from "../../src/core/site-state";
import { APPEARANCE_KEY, APPEARANCE_VERSION } from "../../src/core/appearance";
import type { Token } from "../../src/core/annotate";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";
import { FURIGANA_COLOR_VAR } from "../../src/dom/furigana-color";
import { HOVER_ONLY_CLASS } from "../../src/dom/hover-only";

const loadTokenizer = vi.fn();

vi.mock("../../src/core/tokenizer", () => ({
  installFetchXmlHttpRequest: () => {},
  loadTokenizer: (...args: unknown[]) => loadTokenizer(...args),
}));

import background from "../../src/entrypoints/background";
import { installBackgroundListeners } from "./background-test-helper";
import content from "../../src/entrypoints/content";

const startContent = () => (content as unknown as { main: () => void }).main();
const happyDom = (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM;

const dictionary: Record<string, [string, string | undefined][]> = {
  "今日はいい天気ですね。": [
    ["今日", "キョウ"],
    ["は", "ハ"],
    ["いい", "イイ"],
    ["天気", "テンキ"],
    ["です", "デス"],
    ["ね", "ネ"],
    ["。", "。"],
  ],
  漢字のテスト: [
    ["漢字", "カンジ"],
    ["の", "ノ"],
    ["テスト", "テスト"],
  ],
};

function fakeTokenizer(): JapaneseTokenizer {
  return {
    tokenize(text: string): readonly Token[] {
      const entry = dictionary[text];
      if (!entry) throw new Error(`unexpected tokenize input: ${text}`);
      return entry.map(([surface_form, reading]) => ({ surface_form, reading }));
    },
  };
}

async function settle(): Promise<void> {
  for (let i = 0; i < 120; i++) await Promise.resolve();
}

function yganaRubies(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("ruby.ygana-ruby")];
}

function siteRubyHtml(): string | undefined {
  return document.querySelector("#existing ruby")?.outerHTML;
}

function baseText(element: Element): string {
  return [...element.childNodes]
    .map((node) =>
      node.nodeType === Node.TEXT_NODE ? node.textContent : node.firstChild?.textContent,
    )
    .join("");
}

describe("content hover-only readings", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    fakeBrowser.reset();
    installBackgroundListeners();
    background.main();
    loadTokenizer.mockReset();
    loadTokenizer.mockResolvedValue(fakeTokenizer());
    happyDom.setURL("http://localhost:8765/test.html");
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    document.documentElement.className = "";
    document.documentElement.style.removeProperty(FURIGANA_COLOR_VAR);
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

  it("defaults to hover-only readings while keeping Ygana ruby focusable", async () => {
    document.body.innerHTML = `
      <p>今日はいい天気ですね。</p>
      <p id="existing"><ruby>漢字<rt>かんじ</rt></ruby></p>
    `;

    startContent();
    await settle();

    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(true);
    expect(yganaRubies()).toHaveLength(2);
    expect(yganaRubies().every((ruby) => ruby.getAttribute("tabindex") === "0")).toBe(true);
    expect(siteRubyHtml()).toBe("<ruby>漢字<rt>かんじ</rt></ruby>");
  });

  it("migrates legacy hover-only settings and honors versioned saved values", async () => {
    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { hoverOnly: false },
    });
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";

    startContent();
    await settle();
    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(true);
    expect(yganaRubies().every((ruby) => ruby.getAttribute("tabindex") === "0")).toBe(true);

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { version: APPEARANCE_VERSION, hoverOnly: false },
    });
    await settle();
    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(false);
    expect(yganaRubies().every((ruby) => ruby.getAttribute("tabindex") === "0")).toBe(true);

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { hoverOnly: "yes" },
    });
    await settle();
    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(true);
    expect(yganaRubies().every((ruby) => ruby.getAttribute("tabindex") === "0")).toBe(true);
  });

  it("updates existing and dynamic annotations live without changing site ruby, color, or script", async () => {
    vi.useFakeTimers();
    document.body.innerHTML = `
      <p id="target">今日はいい天気ですね。</p>
      <p id="existing"><ruby>漢字<rt>かんじ</rt></ruby></p>
    `;

    startContent();
    await settle();
    expect(yganaRubies()).toHaveLength(2);

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: {
        theme: "light",
        lightColor: "#112233",
        readingScript: "katakana",
        hoverOnly: true,
        showIndividualKanji: true,
      },
    });
    await settle();
    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(true);
    expect(document.documentElement.style.getPropertyValue(FURIGANA_COLOR_VAR)).toBe("#112233");
    expect(yganaRubies().map((ruby) => ruby.querySelector("rt")?.textContent)).toEqual([
      "キョウ",
      "テンキ",
    ]);
    expect(yganaRubies().every((ruby) => ruby.getAttribute("tabindex") === "0")).toBe(true);
    expect(siteRubyHtml()).toBe("<ruby>漢字<rt>かんじ</rt></ruby>");

    const added = document.createElement("p");
    added.id = "dynamic";
    added.textContent = "漢字のテスト";
    document.body.append(added);
    await vi.advanceTimersByTimeAsync(250);
    await settle();
    expect(yganaRubies()).toHaveLength(3);
    expect(yganaRubies().every((ruby) => ruby.getAttribute("tabindex") === "0")).toBe(true);
    expect(document.getElementById("dynamic")?.querySelector("rt")?.textContent).toBe("カンジ");
    expect(baseText(document.getElementById("target")!)).toBe("今日はいい天気ですね。");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: {
        version: APPEARANCE_VERSION,
        theme: "light",
        lightColor: "#445566",
        readingScript: "hiragana",
        hoverOnly: false,
        showIndividualKanji: true,
      },
    });
    await settle();
    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(false);
    expect(document.documentElement.style.getPropertyValue(FURIGANA_COLOR_VAR)).toBe("#445566");
    expect(yganaRubies().map((ruby) => ruby.querySelector("rt")?.textContent)).toEqual([
      "きょう",
      "てんき",
      "かんじ",
    ]);
    expect(yganaRubies().every((ruby) => ruby.getAttribute("tabindex") === "0")).toBe(true);
    expect(siteRubyHtml()).toBe("<ruby>漢字<rt>かんじ</rt></ruby>");
  });
});
