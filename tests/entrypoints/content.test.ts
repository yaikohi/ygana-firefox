import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { SITE_OVERRIDES_KEY, SITE_STATE_MESSAGE } from "../../src/core/site-state";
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

describe("content entrypoint", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    fakeBrowser.reset();
    installBackgroundListeners();
    background.main();
    loadTokenizer.mockReset();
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

  it("annotates when initially enabled and routes toggle messages by exact hostname", async () => {
    loadTokenizer.mockResolvedValue(fakeTokenizer());
    document.body.innerHTML = "<p id='target'>今日はいい天気ですね。</p>";

    startContent();
    await settle();

    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);
    expect(loadTokenizer).toHaveBeenCalledTimes(1);

    await fakeBrowser.runtime.onMessage.trigger(
      { type: SITE_STATE_MESSAGE, hostname: "127.0.0.1", enabled: false },
      {},
      () => {},
    );
    await settle();
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);

    await fakeBrowser.runtime.onMessage.trigger(
      { type: SITE_STATE_MESSAGE, hostname: "localhost", enabled: false },
      {},
      () => {},
    );
    await settle();
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
    expect(document.getElementById("target")?.textContent).toBe("今日はいい天気ですね。");

    await fakeBrowser.runtime.onMessage.trigger(
      { type: SITE_STATE_MESSAGE, hostname: "localhost", enabled: true },
      {},
      () => {},
    );
    await settle();
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);
    expect(loadTokenizer).toHaveBeenCalledTimes(1);
  });

  it("does not load or annotate when initially disabled, then annotates when enabled", async () => {
    loadTokenizer.mockResolvedValue(fakeTokenizer());
    await fakeBrowser.storage.local.set({ [SITE_OVERRIDES_KEY]: { localhost: false } });
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";

    startContent();
    await settle();

    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
    expect(loadTokenizer).not.toHaveBeenCalled();

    await fakeBrowser.runtime.onMessage.trigger(
      { type: SITE_STATE_MESSAGE, hostname: "localhost", enabled: true },
      {},
      () => {},
    );
    await settle();

    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);
    expect(loadTokenizer).toHaveBeenCalledTimes(1);
  });

  it("only starts one tokenizer load per failed pass across multiple text groups", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    loadTokenizer.mockRejectedValue(new Error("dictionary failed"));
    document.body.innerHTML = "<p>今日はいい天気ですね。</p><p>漢字のテスト</p>";

    startContent();
    await settle();

    expect(loadTokenizer).toHaveBeenCalledTimes(1);

    const added = document.createElement("p");
    added.textContent = "漢字のテスト";
    document.body.append(added);

    await vi.advanceTimersByTimeAsync(250);
    await settle();

    expect(loadTokenizer).toHaveBeenCalledTimes(2);
  });

  it("retries the tokenizer after a rejected load and recovers existing and new content", async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    loadTokenizer
      .mockRejectedValueOnce(new Error("dictionary failed"))
      .mockResolvedValue(fakeTokenizer());
    document.body.innerHTML = "<p id='old'>今日はいい天気ですね。</p>";

    startContent();
    await settle();

    expect(loadTokenizer).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
    expect(document.getElementById("old")?.textContent).toBe("今日はいい天気ですね。");

    const added = document.createElement("p");
    added.id = "new";
    added.textContent = "漢字のテスト";
    document.body.append(added);

    await vi.advanceTimersByTimeAsync(250);
    await settle();

    expect(loadTokenizer).toHaveBeenCalledTimes(2);
    expect(document.getElementById("old")?.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);
    expect(document.getElementById("new")?.querySelectorAll("ruby.ygana-ruby")).toHaveLength(1);
    expect(document.getElementById("new")?.querySelector("rt")?.textContent).toBe("かんじ");
    expect(warn).toHaveBeenCalled();
  });
});
