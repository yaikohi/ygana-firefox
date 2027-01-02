import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { SITE_STATE_MESSAGE } from "../../src/core/site-state";
import { APPEARANCE_KEY } from "../../src/core/appearance";
import type { Token } from "../../src/core/annotate";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";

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

function yganaReadings(): (string | null)[] {
  return [...document.querySelectorAll("ruby.ygana-ruby rt")].map((rt) => rt.textContent);
}

function baseText(element: Element): string {
  return [...element.childNodes]
    .map((node) =>
      node.nodeType === Node.TEXT_NODE ? node.textContent : node.firstChild?.textContent,
    )
    .join("");
}

describe("content reading script", () => {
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

  it("defaults to hiragana when no reading script is stored", async () => {
    document.body.innerHTML =
      "<p id='target'>今日はいい天気ですね。</p><p id='existing'><ruby>漢字<rt>かんじ</rt></ruby></p>";

    startContent();
    await settle();

    expect(yganaReadings()).toEqual(["きょう", "てんき"]);
    expect(document.querySelector("#existing ruby")?.outerHTML).toBe(
      "<ruby>漢字<rt>かんじ</rt></ruby>",
    );
  });

  it("loads saved katakana and falls back to hiragana for invalid values", async () => {
    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { readingScript: "katakana" },
    });
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";

    startContent();
    await settle();
    expect(yganaReadings()).toEqual(["キョウ", "テンキ"]);

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { readingScript: "romaji" },
    });
    await settle();
    expect(yganaReadings()).toEqual(["きょう", "てんき"]);
  });

  it("updates existing and dynamic annotations live without duplicating ruby or changing base text", async () => {
    vi.useFakeTimers();
    document.body.innerHTML = `
      <p id="target">今日はいい天気ですね。</p>
      <p id="existing"><ruby>漢字<rt>かんじ</rt></ruby></p>
    `;

    startContent();
    await settle();
    expect(yganaReadings()).toEqual(["きょう", "てんき"]);

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { readingScript: "katakana" },
    });
    await settle();
    expect(yganaReadings()).toEqual(["キョウ", "テンキ"]);
    expect(baseText(document.getElementById("target")!)).toBe("今日はいい天気ですね。");
    expect(document.querySelector("#existing ruby")?.outerHTML).toBe(
      "<ruby>漢字<rt>かんじ</rt></ruby>",
    );

    const added = document.createElement("p");
    added.id = "dynamic";
    added.textContent = "漢字のテスト";
    document.body.append(added);
    await vi.advanceTimersByTimeAsync(250);
    await settle();
    expect(yganaReadings()).toEqual(["キョウ", "テンキ", "カンジ"]);

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { readingScript: "hiragana" },
    });
    await settle();
    expect(yganaReadings()).toEqual(["きょう", "てんき", "かんじ"]);
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(3);
    expect(baseText(document.getElementById("target")!)).toBe("今日はいい天気ですね。");
    expect(baseText(document.getElementById("dynamic")!)).toBe("漢字のテスト");
    expect(document.querySelector("#existing ruby")?.outerHTML).toBe(
      "<ruby>漢字<rt>かんじ</rt></ruby>",
    );
  });
});
