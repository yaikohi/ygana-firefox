import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { SITE_STATE_MESSAGE } from "../../src/core/site-state";
import { APPEARANCE_KEY } from "../../src/core/appearance";
import type { Token } from "../../src/core/annotate";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";
import {
  FURIGANA_BACKGROUND_VAR,
  FURIGANA_COLOR_VAR,
  TOOLTIP_BACKGROUND_VAR,
  TOOLTIP_BORDER_VAR,
  TOOLTIP_MUTED_VAR,
  TOOLTIP_TEXT_VAR,
} from "../../src/dom/furigana-color";
import {
  READING_CLEARANCE_VAR,
  READING_PADDING_VAR,
  READING_RADIUS_VAR,
  READING_SIZE_VAR,
  READING_WEIGHT_VAR,
} from "../../src/dom/reading-style";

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

function styleVar(name: string): string {
  return document.documentElement.style.getPropertyValue(name);
}

function furiganaColor(): string {
  return styleVar(FURIGANA_COLOR_VAR);
}

function furiganaBackground(): string {
  return styleVar(FURIGANA_BACKGROUND_VAR);
}

describe("content furigana theme colors", () => {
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
    for (const name of [
      FURIGANA_COLOR_VAR,
      FURIGANA_BACKGROUND_VAR,
      TOOLTIP_BACKGROUND_VAR,
      TOOLTIP_TEXT_VAR,
      TOOLTIP_MUTED_VAR,
      TOOLTIP_BORDER_VAR,
      READING_SIZE_VAR,
      READING_WEIGHT_VAR,
      READING_PADDING_VAR,
      READING_RADIUS_VAR,
      READING_CLEARANCE_VAR,
    ]) {
      document.documentElement.style.removeProperty(name);
    }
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

  it("defaults to the light theme with #0052a3 furigana on #fff", async () => {
    document.body.innerHTML = "<p>漢字のテスト</p>";

    startContent();
    await settle();

    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(1);
    expect(furiganaColor()).toBe("#0052a3");
    expect(furiganaBackground()).toBe("#fff");
  });

  it("uses explicit light and dark themes without following system preference", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      () =>
        ({
          matches: true,
          media: "(prefers-color-scheme: dark)",
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    );
    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "light", lightColor: "#112233", darkColor: "#445566" },
    });
    document.body.innerHTML = "<p>漢字のテスト</p>";

    startContent();
    await settle();
    expect(furiganaColor()).toBe("#112233");
    expect(furiganaBackground()).toBe("#fff");
    expect(styleVar(TOOLTIP_BACKGROUND_VAR)).toBe("#f7fbfa");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "dark", lightColor: "#112233", darkColor: "#445566" },
    });
    await settle();
    expect(furiganaColor()).toBe("#445566");
    expect(furiganaBackground()).toBe("#000");
    expect(styleVar(TOOLTIP_BACKGROUND_VAR)).toBe("#10201e");
    expect(styleVar(TOOLTIP_TEXT_VAR)).toBe("#ecf6f3");
  });

  it("updates open pages immediately when appearance settings change in storage", async () => {
    document.body.innerHTML = "<p>漢字のテスト</p>";

    startContent();
    await settle();
    expect(furiganaColor()).toBe("#0052a3");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "dark", lightColor: "#111111", darkColor: "#222222" },
    });
    await settle();
    expect(furiganaColor()).toBe("#222222");
    expect(furiganaBackground()).toBe("#000");
    expect(styleVar(TOOLTIP_BORDER_VAR)).toBe("#6b8f88");
    expect(styleVar(TOOLTIP_MUTED_VAR)).toBe("#b2c8c2");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "light", lightColor: "#333333", darkColor: "#444444" },
    });
    await settle();
    expect(furiganaColor()).toBe("#333333");
    expect(furiganaBackground()).toBe("#fff");
    expect(styleVar(TOOLTIP_BACKGROUND_VAR)).toBe("#f7fbfa");
  });

  it("applies comfortable reading style by default and updates it live", async () => {
    document.body.innerHTML = "<p>漢字のテスト</p>";

    startContent();
    await settle();
    expect(styleVar(READING_SIZE_VAR)).toBe("0.62em");
    expect(styleVar(READING_WEIGHT_VAR)).toBe("600");
    expect(styleVar(READING_PADDING_VAR)).toBe("0.22em");
    expect(styleVar(READING_RADIUS_VAR)).toBe("3px");
    expect(styleVar(READING_CLEARANCE_VAR)).toBe("0.6em");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { readingStyle: "large", readingGap: "airy" },
    });
    await settle();
    expect(styleVar(READING_SIZE_VAR)).toBe("0.72em");
    expect(styleVar(READING_WEIGHT_VAR)).toBe("700");
    expect(styleVar(READING_PADDING_VAR)).toBe("0.30em");
    expect(styleVar(READING_RADIUS_VAR)).toBe("4px");
    expect(styleVar(READING_CLEARANCE_VAR)).toBe("0.85em");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { readingStyle: "compact", readingGap: "tight" },
    });
    await settle();
    expect(styleVar(READING_SIZE_VAR)).toBe("0.55em");
    expect(styleVar(READING_WEIGHT_VAR)).toBe("500");
    expect(styleVar(READING_PADDING_VAR)).toBe("0.14em");
    expect(styleVar(READING_RADIUS_VAR)).toBe("2px");
    expect(styleVar(READING_CLEARANCE_VAR)).toBe("0.4em");
  });

  it("loads saved settings on page start and migrates legacy auto to light", async () => {
    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "auto", lightColor: "#123456", darkColor: "#abcdef" },
    });
    document.body.innerHTML = "<p>漢字のテスト</p>";

    startContent();
    await settle();
    expect(furiganaColor()).toBe("#123456");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "invalid", lightColor: "bad", darkColor: 5 },
    });
    await settle();
    expect(furiganaColor()).toBe("#0052a3");
    expect(furiganaBackground()).toBe("#fff");
  });
});
