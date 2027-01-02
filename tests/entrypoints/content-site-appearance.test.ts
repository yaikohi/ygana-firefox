import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { APPEARANCE_KEY, APPEARANCE_VERSION } from "../../src/core/appearance";
import { SITE_STATE_MESSAGE } from "../../src/core/site-state";
import { SITE_APPEARANCES_KEY } from "../../src/core/site-appearance";
import type { Token } from "../../src/core/annotate";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";
import { FURIGANA_COLOR_VAR } from "../../src/dom/furigana-color";
import { HOVER_ONLY_CLASS } from "../../src/dom/hover-only";
import { REVEAL_ALL_CLASS } from "../../src/dom/reveal-all";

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

function fakeTokenizer(): JapaneseTokenizer {
  return {
    tokenize(text: string): readonly Token[] {
      if (text !== "漢字のテスト") throw new Error(`unexpected tokenize input: ${text}`);
      return [
        { surface_form: "漢字", reading: "カンジ" },
        { surface_form: "の", reading: "ノ" },
        { surface_form: "テスト", reading: "テスト" },
      ];
    },
  };
}

async function settle(): Promise<void> {
  for (let i = 0; i < 120; i++) await Promise.resolve();
}

function readings(): string[] {
  return [...document.querySelectorAll("ruby.ygana-ruby rt")].map(
    (reading) => reading.textContent ?? "",
  );
}

describe("content site appearance and reveal-all", () => {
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
    vi.restoreAllMocks();
  });

  it("applies a per-site appearance override and follows override changes live", async () => {
    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: {
        version: APPEARANCE_VERSION,
        lightColor: "#112233",
        readingScript: "hiragana",
        hoverOnly: true,
      },
      [SITE_APPEARANCES_KEY]: {
        localhost: {
          lightColor: "#445566",
          readingScript: "katakana",
          hoverOnly: false,
        },
        "example.com": { lightColor: "#778899" },
      },
    });
    document.body.innerHTML = "<p>漢字のテスト</p>";

    startContent();
    await settle();

    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(false);
    expect(document.documentElement.style.getPropertyValue(FURIGANA_COLOR_VAR)).toBe("#445566");
    expect(readings()).toEqual(["カンジ"]);

    await fakeBrowser.storage.local.set({ [SITE_APPEARANCES_KEY]: {} });
    await settle();

    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(true);
    expect(document.documentElement.style.getPropertyValue(FURIGANA_COLOR_VAR)).toBe("#112233");
    expect(readings()).toEqual(["かんじ"]);
  });

  it("reveals hidden readings while Shift is held without saving a preference", async () => {
    document.body.innerHTML = `
      <p>漢字のテスト</p>
      <input id="field" />
    `;

    startContent();
    await settle();
    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(true);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", bubbles: true }));
    expect(document.documentElement.classList.contains(REVEAL_ALL_CLASS)).toBe(true);

    document
      .getElementById("field")
      ?.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", bubbles: true }));
    expect(document.documentElement.classList.contains(REVEAL_ALL_CLASS)).toBe(true);

    window.dispatchEvent(new KeyboardEvent("keyup", { key: "Shift", bubbles: true }));
    expect(document.documentElement.classList.contains(REVEAL_ALL_CLASS)).toBe(false);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", bubbles: true }));
    window.dispatchEvent(new Event("blur"));
    expect(document.documentElement.classList.contains(REVEAL_ALL_CLASS)).toBe(false);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", bubbles: true }));
    await fakeBrowser.runtime.onMessage.trigger(
      { type: SITE_STATE_MESSAGE, hostname: "localhost", enabled: false },
      {},
      () => {},
    );
    await settle();
    expect(document.documentElement.classList.contains(REVEAL_ALL_CLASS)).toBe(false);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", bubbles: true }));
    expect(document.documentElement.classList.contains(REVEAL_ALL_CLASS)).toBe(false);
    expect(await fakeBrowser.storage.local.get(APPEARANCE_KEY)).toEqual({});
  });

  it("does not reveal when Shift is pressed inside a text field", async () => {
    document.body.innerHTML = `
      <p>漢字のテスト</p>
      <input id="field" />
    `;
    startContent();
    await settle();

    document
      .getElementById("field")
      ?.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", bubbles: true }));
    expect(document.documentElement.classList.contains(REVEAL_ALL_CLASS)).toBe(false);
  });
});
