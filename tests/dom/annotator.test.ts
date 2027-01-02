import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Token } from "../../src/core/annotate";
import type { ReadingScript } from "../../src/core/appearance";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";
import { createAnnotator } from "../../src/dom/annotator";

let tokenizeInputs: string[] = [];

const dictionary: Record<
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
  今日は: [
    ["今日", "キョウ"],
    ["は", "ハ"],
  ],
  "天気ですね。": [
    ["天気", "テンキ"],
    ["です", "デス"],
    ["ね", "ネ"],
    ["。", "。"],
  ],
  "今日は、天気ですね。": [
    ["今日", "キョウ"],
    ["は", "ハ"],
    ["、", "、"],
    ["天気", "テンキ"],
    ["です", "デス"],
    ["ね", "ネ"],
    ["。", "。"],
  ],
  "今日はABC 天気ですね。": [
    ["今日", "キョウ"],
    ["は", "ハ"],
    ["ABC", "ABC"],
    [" ", " "],
    ["天気", "テンキ"],
    ["です", "デス"],
    ["ね", "ネ"],
    ["。", "。"],
  ],
  "今日は（天気）ですね。": [
    ["今日", "キョウ"],
    ["は", "ハ"],
    ["（", "（"],
    ["天気", "テンキ"],
    ["）", "）"],
    ["です", "デス"],
    ["ね", "ネ"],
    ["。", "。"],
  ],
  "今日は天気ですね。": [
    ["今日", "キョウ"],
    ["は", "ハ"],
    ["天気", "テンキ"],
    ["です", "デス"],
    ["ね", "ネ"],
    ["。", "。"],
  ],
  "これは漢字のテストです。": [
    ["これ", "コレ"],
    ["は", "ハ"],
    ["漢字", "カンジ"],
    ["の", "ノ"],
    ["テスト", "テスト"],
    ["です", "デス"],
    ["。", "。"],
  ],
  今日は人気のテスト: [
    ["今日", "キョウ"],
    ["は", "ハ"],
    ["人気", "ニンキ"],
    ["の", "ノ"],
    ["テスト", "テスト"],
  ],
  漢字のテスト: [
    ["漢字", "カンジ"],
    ["の", "ノ"],
    ["テスト", "テスト"],
  ],
  "この天気ですね。": [
    ["この", "コノ"],
    ["天気", "テンキ"],
    ["です", "デス"],
    ["ね", "ネ"],
    ["。", "。"],
  ],
  人気: [["人気", "ニンキ"]],
  人気のテスト: [
    ["人気", "ニンキ"],
    ["の", "ノ"],
    ["テスト", "テスト"],
  ],
  すれば: [
    ["すれ", "スレ", "動詞", "する"],
    ["ば", "バ", "助詞", undefined],
  ],
  きれいからありがとう: [
    ["きれい", "キレイ", "名詞", undefined],
    ["から", "カラ", "助詞", undefined],
    ["ありがとう", "アリガトウ", "感動詞", undefined],
  ],
  テスト: [["テスト", "テスト", "名詞", undefined]],
};

function fakeTokenizer(): JapaneseTokenizer {
  return {
    tokenize(text: string): readonly Token[] {
      tokenizeInputs.push(text);
      const entry = dictionary[text];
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

function setup() {
  return createAnnotator(async () => fakeTokenizer());
}

function baseText(element: Element): string {
  return [...element.childNodes]
    .map((node) =>
      node.nodeType === Node.TEXT_NODE ? node.textContent : node.firstChild?.textContent,
    )
    .join("");
}

function plainText(element: Element): string {
  const clone = element.cloneNode(true) as Element;
  clone.querySelectorAll("rt").forEach((rt) => rt.remove());
  return clone.textContent ?? "";
}

describe("annotator", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    tokenizeInputs = [];
  });

  it("annotates kanji text nodes with ruby", async () => {
    document.body.innerHTML = "<p id='target'>今日はいい天気ですね。</p>";
    await setup().processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日", "天気"]);
    expect(rubies.map((r) => r.querySelector("rt")?.textContent)).toEqual(["きょう", "てんき"]);
    expect(baseText(document.getElementById("target")!)).toBe("今日はいい天気ですね。");
  });

  it("wraps text runs in flex and grid containers", async () => {
    document.body.innerHTML = `
      <div style="display: flex"><span id="flex" style="display: inline-flex">今日はいい天気ですね。</span></div>
      <div style="display: grid"><span id="grid" style="display: grid">今日はいい天気ですね。</span></div>
    `;
    const annotator = setup();
    await annotator.processRoots([document.body]);

    for (const id of ["flex", "grid"]) {
      const parent = document.getElementById(id)!;
      const run = parent.querySelector("span.ygana-run");
      expect(run).not.toBeNull();
      expect(parent.children).toHaveLength(1);
      expect(parent.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);
      expect(baseText(run!)).toBe("今日はいい天気ですね。");
    }

    annotator.removeAnnotations(document.body);
    expect(document.querySelector("span.ygana-run")).toBeNull();
    expect(document.getElementById("flex")?.textContent).toBe("今日はいい天気ですね。");
    expect(document.getElementById("grid")?.textContent).toBe("今日はいい天気ですね。");
  });

  it("does not wrap text runs in normal block containers", async () => {
    document.body.innerHTML = "<p id='target'>今日はいい天気ですね。</p>";
    await setup().processRoots([document.body]);
    expect(document.querySelector("span.ygana-run")).toBeNull();
    expect(document.getElementById("target")?.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);
  });

  it("skips code ancestors, existing ruby, and editable regions", async () => {
    document.body.innerHTML = `
      <pre><code><span>今日はいい天気ですね。</span></code></pre>
      <ruby>漢字<rt>かんじ</rt></ruby>
      <div contenteditable="true">今日はいい天気ですね。</div>
      <p translate="no">今日はいい天気ですね。</p>
    `;
    await setup().processRoots([document.body]);

    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
  });

  it("does not annotate the same text twice", async () => {
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";
    const annotator = setup();
    await annotator.processRoots([document.body]);
    await annotator.processRoots([document.body]);
    expect(document.querySelectorAll("ruby")).toHaveLength(2);
  });

  it("re-annotates a text node after its value changes", async () => {
    document.body.innerHTML = "<p>これは</p>";
    const annotator = setup();
    await annotator.processRoots([document.body]);
    const text = document.querySelector("p")?.firstChild;
    if (!(text instanceof Text)) throw new Error("expected text node");

    text.data = "漢字のテスト";
    await annotator.processRoots([text]);

    const rubies = [...document.querySelectorAll("ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["漢字"]);
    expect(rubies[0]?.querySelector("rt")?.textContent).toBe("かんじ");
  });

  it("skips text without kanji", async () => {
    document.body.innerHTML = "<p>ひらがなとカタカナ</p>";
    await setup().processRoots([document.body]);
    expect(document.querySelectorAll("ruby")).toHaveLength(0);
  });

  it("uses inline context without producing wrong split readings", async () => {
    document.body.innerHTML = "<p>人<span>気</span></p>";
    await setup().processRoots([document.body]);
    expect(document.querySelectorAll("ruby")).toHaveLength(0);
    expect(baseText(document.querySelector("p")!)).toBe("人気");
  });

  it("annotates sibling inline text when tokens align with nodes", async () => {
    document.body.innerHTML = "<p>今日は<span>いい</span>天気ですね。</p>";
    await setup().processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日", "天気"]);
    expect(rubies.map((r) => r.querySelector("rt")?.textContent)).toEqual(["きょう", "てんき"]);
  });

  it("includes punctuation-only inline nodes in tokenization context", async () => {
    document.body.innerHTML = "<p id='target'>今日は<span>、</span>天気ですね。</p>";
    await setup().processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby.ygana-ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日", "天気"]);
    expect(rubies.map((r) => r.querySelector("rt")?.textContent)).toEqual(["きょう", "てんき"]);
    expect(baseText(document.getElementById("target")!)).toBe("今日は、天気ですね。");
    expect(document.querySelector("p span")?.textContent).toBe("、");
    expect(tokenizeInputs).toEqual(["今日は、天気ですね。"]);
  });

  it("includes parenthesis-only inline nodes in tokenization context", async () => {
    document.body.innerHTML =
      "<p id='target'>今日は<span>（</span><span>天気</span><span>）</span>ですね。</p>";
    await setup().processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby.ygana-ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日", "天気"]);
    expect(rubies.map((r) => r.querySelector("rt")?.textContent)).toEqual(["きょう", "てんき"]);
    const clone = document.getElementById("target")!.cloneNode(true) as Element;
    clone.querySelectorAll("rt").forEach((rt) => rt.remove());
    expect(clone.textContent).toBe("今日は（天気）ですね。");
    expect(tokenizeInputs).toEqual(["今日は（天気）ですね。"]);
  });

  it("includes Latin and whitespace inline nodes in tokenization context", async () => {
    document.body.innerHTML = "<p id='target'>今日は<span>ABC </span>天気ですね。</p>";
    await setup().processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby.ygana-ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日", "天気"]);
    expect(rubies.map((r) => r.querySelector("rt")?.textContent)).toEqual(["きょう", "てんき"]);
    expect(baseText(document.getElementById("target")!)).toBe("今日はABC 天気ですね。");
    expect(tokenizeInputs).toEqual(["今日はABC 天気ですね。"]);
  });

  it("annotates link text without crossing its inline boundary", async () => {
    document.body.innerHTML = "<p id='target'>今日は<a href='#'>天気</a>ですね。</p>";
    await setup().processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby.ygana-ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日", "天気"]);
    expect(document.querySelector("a")?.querySelector("ruby.ygana-ruby")?.textContent).toBe(
      "天気てんき",
    );
    const clone = document.getElementById("target")!.cloneNode(true) as Element;
    clone.querySelectorAll("rt").forEach((rt) => rt.remove());
    expect(clone.textContent).toBe("今日は天気ですね。");
  });

  it("does not split a cross-node token while annotating independent tokens", async () => {
    document.body.innerHTML = "<p id='target'>今日は<span>人</span><span>気</span>のテスト</p>";
    await setup().processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby.ygana-ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日"]);
    expect(baseText(document.getElementById("target")!)).toBe("今日は人気のテスト");
  });

  it("breaks groups at excluded elements", async () => {
    document.body.innerHTML = "<p>今日は<code>いい</code>天気ですね。</p>";
    await setup().processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日", "天気"]);
    expect(document.querySelector("code")?.textContent).toBe("いい");
  });

  it("removes generated ruby and restores original text", async () => {
    document.body.innerHTML = `
      <p id="target">今日はいい天気ですね。</p>
      <p id="existing"><ruby>漢字<rt>かんじ</rt></ruby></p>
    `;
    const annotator = setup();
    await annotator.processRoots([document.body]);
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);

    annotator.removeAnnotations(document.body);

    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
    expect(document.getElementById("target")?.textContent).toBe("今日はいい天気ですね。");
    expect(document.querySelector("#existing ruby")?.outerHTML).toBe(
      "<ruby>漢字<rt>かんじ</rt></ruby>",
    );
  });

  it("annotates again after generated ruby is removed", async () => {
    document.body.innerHTML = "<p id='target'>今日はいい天気ですね。</p>";
    const annotator = setup();
    await annotator.processRoots([document.body]);
    annotator.removeAnnotations(document.body);

    await annotator.processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby.ygana-ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日", "天気"]);
    expect(baseText(document.getElementById("target")!)).toBe("今日はいい天気ですね。");
  });

  it("re-annotates a paragraph starting with kana after generated ruby is removed", async () => {
    document.body.innerHTML = "<p id='target'>この天気ですね。</p>";
    const annotator = setup();
    await annotator.processRoots([document.body]);
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(1);

    annotator.removeAnnotations(document.body);
    await annotator.processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby.ygana-ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["天気"]);
    expect(baseText(document.getElementById("target")!)).toBe("この天気ですね。");
  });

  it("makes only Ygana ruby keyboard-focusable and leaves site ruby untouched", async () => {
    document.body.innerHTML = `
      <p id="target">今日はいい天気ですね。</p>
      <p id="existing"><ruby>漢字<rt>かんじ</rt></ruby></p>
    `;
    const annotator = setup();
    await annotator.processRoots([document.body]);

    const rubies = [...document.querySelectorAll<HTMLElement>("ruby.ygana-ruby")];
    expect(rubies).toHaveLength(2);
    expect(rubies.every((ruby) => ruby.getAttribute("tabindex") === "0")).toBe(true);
    expect(document.querySelector("#existing ruby")?.hasAttribute("tabindex")).toBe(false);

    const added = document.createElement("p");
    added.textContent = "漢字のテスト";
    document.body.append(added);
    await annotator.processRoots([added]);
    const addedRuby = added.querySelector<HTMLElement>("ruby.ygana-ruby");
    expect(addedRuby?.getAttribute("tabindex")).toBe("0");
  });

  it("renders katakana readings when configured and updates existing ruby live", async () => {
    let script: ReadingScript = "hiragana";
    const annotator = createAnnotator(async () => fakeTokenizer(), {
      getReadingScript: () => script,
    });
    document.body.innerHTML = `
      <p id="target">今日はいい天気ですね。</p>
      <p id="existing"><ruby>漢字<rt>かんじ</rt></ruby></p>
    `;
    await annotator.processRoots([document.body]);
    expect(
      [...document.querySelectorAll("ruby.ygana-ruby rt")].map((rt) => rt.textContent),
    ).toEqual(["きょう", "てんき"]);

    script = "katakana";
    annotator.updateReadings(document.body);
    expect(
      [...document.querySelectorAll("ruby.ygana-ruby rt")].map((rt) => rt.textContent),
    ).toEqual(["キョウ", "テンキ"]);
    expect(document.querySelector("#existing ruby")?.outerHTML).toBe(
      "<ruby>漢字<rt>かんじ</rt></ruby>",
    );
    expect(baseText(document.getElementById("target")!)).toBe("今日はいい天気ですね。");

    script = "hiragana";
    annotator.updateReadings(document.body);
    expect(
      [...document.querySelectorAll("ruby.ygana-ruby rt")].map((rt) => rt.textContent),
    ).toEqual(["きょう", "てんき"]);
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);

    script = "katakana";
    const added = document.createElement("p");
    added.textContent = "漢字のテスト";
    document.body.append(added);
    await annotator.processRoots([added]);
    expect(
      [...document.querySelectorAll("ruby.ygana-ruby rt")].map((rt) => rt.textContent),
    ).toEqual(["きょう", "てんき", "カンジ"]);
    expect(baseText(added)).toBe("漢字のテスト");
  });

  it("processes overlapping and duplicate roots once", async () => {
    document.body.innerHTML = "<p id='target'>今日は<span id='mid'>天気</span>ですね。</p>";
    const annotator = setup();
    const target = document.getElementById("target")!;
    const mid = document.getElementById("mid")!;
    const text = mid.firstChild;
    if (!(text instanceof Text)) throw new Error("expected text node");

    await annotator.processRoots([document.body, document.body, target, mid, text]);

    expect(tokenizeInputs).toEqual(["今日は天気ですね。"]);
    const rubies = [...document.querySelectorAll("ruby.ygana-ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日", "天気"]);
    expect(plainText(target)).toBe("今日は天気ですね。");
  });

  it("expands character-data roots to the block for inline context", async () => {
    document.body.innerHTML = "<p id='target'>これは<span id='mid'>ひらがな</span>です。</p>";
    const annotator = setup();
    await annotator.processRoots([document.body]);
    const mid = document.getElementById("mid")!;
    const text = mid.firstChild;
    if (!(text instanceof Text)) throw new Error("expected text node");

    text.data = "漢字のテスト";
    await annotator.processRoots([text]);

    expect(tokenizeInputs).toEqual(["これは漢字のテストです。"]);
    const ruby = document.querySelector("ruby.ygana-ruby");
    expect(ruby?.firstChild?.textContent).toBe("漢字");
    expect(ruby?.querySelector("rt")?.textContent).toBe("かんじ");
    expect(plainText(document.getElementById("target")!)).toBe("これは漢字のテストです。");
  });

  it("reports Ygana-owned nodes", async () => {
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";
    const annotator = setup();
    await annotator.processRoots([document.body]);

    const ruby = document.querySelector("ruby.ygana-ruby")!;
    const rt = ruby.querySelector("rt")!;
    expect(annotator.isOwnedNode(ruby)).toBe(true);
    expect(annotator.isOwnedNode(ruby.firstChild!)).toBe(true);
    expect(annotator.isOwnedNode(rt)).toBe(true);
    expect(annotator.isOwnedNode(rt.firstChild!)).toBe(true);
    expect(annotator.isOwnedNode(document.querySelector("p")!)).toBe(false);
  });

  it("does not load the tokenizer while inactive", async () => {
    const getTokenizer = vi.fn(async () => fakeTokenizer());
    const annotator = createAnnotator(getTokenizer, { isActive: () => false });
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";

    await annotator.processRoots([document.body]);

    expect(getTokenizer).not.toHaveBeenCalled();
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
  });

  it("does not annotate if deactivated while the tokenizer is loading", async () => {
    let active = true;
    let resolveTokenizer: (tokenizer: JapaneseTokenizer) => void = () => {};
    const tokenizerPromise = new Promise<JapaneseTokenizer>((resolve) => {
      resolveTokenizer = resolve;
    });
    const annotator = createAnnotator(() => tokenizerPromise, { isActive: () => active });
    document.body.innerHTML = "<p id='target'>今日は</p>";

    const processing = annotator.processRoots([document.body]);
    active = false;
    resolveTokenizer(fakeTokenizer());
    await processing;

    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);

    active = true;
    await annotator.processRoots([document.body]);
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(1);
  });

  it("wraps kana-only content tokens without ruby and resolves dictionary forms", async () => {
    document.body.innerHTML = "<p id='target'>すれば</p><code id='excluded'>すれば</code>";
    const annotator = createAnnotator(async () => fakeTokenizer(), {
      hasWordEntry: async (word) => word === "する",
    });
    await annotator.processRoots([document.body]);

    const kana = document.querySelector<HTMLElement>("#target span.ygana-kana");
    expect(kana).not.toBeNull();
    expect(kana?.textContent).toBe("すれ");
    expect(kana?.getAttribute("tabindex")).toBe("0");
    expect(kana?.getAttribute("data-ygana-word")).toBe("する");
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
    expect(document.getElementById("target")?.textContent).toBe("すれば");
    expect(document.querySelector("#excluded span.ygana-kana")).toBeNull();
    expect(annotator.isOwnedNode(kana!)).toBe(true);

    await annotator.processRoots([document.body]);
    expect(document.querySelectorAll("span.ygana-kana")).toHaveLength(1);

    annotator.removeAnnotations(document.body);
    expect(document.querySelector("span.ygana-kana")).toBeNull();
    expect(document.getElementById("target")?.textContent).toBe("すれば");
  });

  it("leaves non-content and missing-entry kana tokens untouched", async () => {
    document.body.innerHTML = "<p id='a'>きれいからありがとう</p><p id='b'>テスト</p>";
    const annotator = createAnnotator(async () => fakeTokenizer(), {
      hasWordEntry: async (word) => ["きれい", "から", "ありがとう"].includes(word),
    });
    await annotator.processRoots([document.body]);

    const wrapped = [...document.querySelectorAll("span.ygana-kana")];
    expect(wrapped.map((node) => node.textContent)).toEqual(["きれい"]);
    expect(document.getElementById("a")?.textContent).toBe("きれいからありがとう");
    expect(document.getElementById("b")?.textContent).toBe("テスト");
  });

  it("batches tokenization across prepared groups", async () => {
    document.body.innerHTML = "<p>今日は</p><p>天気ですね。</p><p>今日は</p>";
    const base = fakeTokenizer();
    const batch = vi.fn(async (texts: readonly string[]) => {
      const results: Array<readonly Token[]> = [];
      for (const text of texts) results.push(await base.tokenize(text));
      return results;
    });
    const annotator = createAnnotator(async () => ({ ...base, tokenizeBatch: batch }));
    await annotator.processRoots([document.body]);

    expect(batch).toHaveBeenCalledTimes(1);
    expect(batch).toHaveBeenCalledWith(["今日は", "天気ですね。", "今日は"]);
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(3);
  });

  it("waits for an asynchronous batch tokenizer before annotating", async () => {
    document.body.innerHTML = "<p>今日は</p><p>天気ですね。</p>";
    const base = fakeTokenizer();
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const annotator = createAnnotator(async () => ({
      ...base,
      tokenizeBatch: async (texts) => {
        await gate;
        const results: Array<readonly Token[]> = [];
        for (const text of texts) results.push(await base.tokenize(text));
        return results;
      },
    }));

    const processing = annotator.processRoots([document.body]);
    await Promise.resolve();
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
    release();
    await processing;
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);
  });

  it("defers offscreen groups until they approach the viewport", async () => {
    const paragraphs = Array.from(
      { length: 81 },
      (_, index) => `<p id="p${index}">今日は</p>`,
    ).join("");
    document.body.innerHTML = paragraphs;
    for (const paragraph of document.querySelectorAll("p")) {
      const visible = paragraph.id === "p0";
      paragraph.getBoundingClientRect = () =>
        (visible
          ? { top: 0, bottom: 20, left: 0, right: 100, width: 100, height: 20 }
          : { top: 2000, bottom: 2020, left: 0, right: 100, width: 100, height: 20 }) as DOMRect;
    }
    const observers: Array<{ callback: IntersectionObserverCallback; targets: Set<Element> }> = [];
    class FakeIntersectionObserver {
      constructor(callback: IntersectionObserverCallback) {
        this.targets = new Set();
        observers.push({ callback, targets: this.targets });
      }
      private targets: Set<Element>;
      observe(target: Element) {
        this.targets.add(target);
      }
      unobserve(target: Element) {
        this.targets.delete(target);
      }
      disconnect() {
        this.targets.clear();
      }
      takeRecords() {
        return [];
      }
      root = null;
      rootMargin = "0px";
      thresholds = [0];
    }
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
    try {
      const annotator = createAnnotator(async () => fakeTokenizer(), { deferOffscreen: true });
      await annotator.processRoots([document.body]);
      expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(1);
      expect(observers).toHaveLength(1);
      expect(observers[0]?.targets.size).toBe(80);

      const deferred = document.getElementById("p80")!;
      observers[0]?.callback(
        [{ isIntersecting: true, target: deferred } as unknown as IntersectionObserverEntry],
        observers[0] as unknown as IntersectionObserver,
      );
      for (let i = 0; i < 60; i++) await Promise.resolve();
      expect(deferred.querySelectorAll("ruby.ygana-ruby")).toHaveLength(1);
      expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(2);
      expect(observers[0]?.targets.has(deferred)).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
