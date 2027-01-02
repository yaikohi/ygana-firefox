import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAnnotator } from "../../src/dom/annotator";
import { createPageObserver } from "../../src/dom/observer";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";

const dictionary: Record<string, [string, string | undefined][]> = {
  "これは漢字のテストです。": [
    ["これ", "コレ"],
    ["は", "ハ"],
    ["漢字", "カンジ"],
    ["の", "ノ"],
    ["テスト", "テスト"],
    ["です", "デス"],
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
    tokenize(text: string) {
      const entry = dictionary[text];
      if (!entry) throw new Error(`unexpected tokenize input: ${text}`);
      return entry.map(([surface_form, reading]) => ({ surface_form, reading }));
    },
  };
}

describe("page observer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("batches added nodes and calls processRoots after debounce", async () => {
    const processRoots = vi.fn(async (_roots: Node[]) => {});
    const observer = createPageObserver(processRoots);
    observer.start();

    const first = document.createElement("p");
    first.textContent = "one";
    const second = document.createElement("p");
    second.textContent = "two";
    document.body.append(first);
    document.body.append(second);

    await vi.advanceTimersByTimeAsync(249);
    expect(processRoots).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(processRoots).toHaveBeenCalledTimes(1);
    expect(processRoots.mock.calls[0]?.[0]).toEqual([first, second]);
    observer.stop();
  });

  it("re-annotates characterData changes in place", async () => {
    document.body.innerHTML = "<p id='target'>これは</p>";
    const annotator = createAnnotator(async () => fakeTokenizer());
    await annotator.processRoots([document.body]);
    const text = document.getElementById("target")?.firstChild;
    if (!(text instanceof Text)) throw new Error("expected text node");

    const observer = createPageObserver((roots) => annotator.processRoots(roots));
    observer.start();
    text.data = "漢字のテスト";
    await vi.advanceTimersByTimeAsync(250);

    const ruby = document.querySelector("ruby");
    expect(ruby?.firstChild?.textContent).toBe("漢字");
    expect(ruby?.querySelector("rt")?.textContent).toBe("かんじ");
    observer.stop();
  });

  it("uses full inline context for characterData changes inside inline elements", async () => {
    document.body.innerHTML = "<p id='target'>これは<span id='mid'>ひらがな</span>です。</p>";
    const annotator = createAnnotator(async () => fakeTokenizer());
    await annotator.processRoots([document.body]);
    const mid = document.getElementById("mid")!;
    const text = mid.firstChild;
    if (!(text instanceof Text)) throw new Error("expected text node");

    const observer = createPageObserver((roots) => annotator.processRoots(roots));
    observer.start();
    text.data = "漢字のテスト";
    await vi.advanceTimersByTimeAsync(250);

    const ruby = document.querySelector("ruby.ygana-ruby");
    expect(ruby?.firstChild?.textContent).toBe("漢字");
    expect(ruby?.querySelector("rt")?.textContent).toBe("かんじ");
    observer.stop();
  });

  it("keeps processing while the page changes continuously", async () => {
    const processRoots = vi.fn(async (_roots: Node[]) => {});
    const observer = createPageObserver(processRoots);
    observer.start();
    const target = document.createElement("p");
    target.textContent = "0";
    document.body.append(target);

    for (let i = 1; i <= 30; i++) {
      await vi.advanceTimersByTimeAsync(100);
      target.textContent = String(i);
    }
    await vi.advanceTimersByTimeAsync(250);

    expect(processRoots.mock.calls.length).toBeGreaterThanOrEqual(8);
    observer.stop();
  });

  it("ignores mutations made only by Ygana-owned nodes", async () => {
    document.body.innerHTML = "<p>漢字のテスト</p>";
    const annotator = createAnnotator(async () => fakeTokenizer());
    const processRoots = vi.fn((roots: Node[]) => annotator.processRoots(roots));
    const observer = createPageObserver(processRoots, {
      isOwnedNode: (node) => annotator.isOwnedNode(node),
    });
    observer.start();

    await annotator.processRoots([document.body]);
    expect(document.querySelector("ruby.ygana-ruby")).not.toBeNull();
    await vi.advanceTimersByTimeAsync(300);
    expect(processRoots).not.toHaveBeenCalled();

    const added = document.createElement("p");
    added.textContent = "漢字のテスト";
    document.body.append(added);
    await vi.advanceTimersByTimeAsync(250);
    expect(processRoots).toHaveBeenCalledTimes(1);
    expect(processRoots.mock.calls[0]?.[0]).toEqual([added]);
    observer.stop();
  });

  it("keeps page mutations received during a flush", async () => {
    let resolveFirst = () => {};
    const processRoots = vi.fn(
      (_roots: Node[]) =>
        new Promise<void>((resolve) => {
          resolveFirst = resolve;
        }),
    );
    const observer = createPageObserver(processRoots);
    observer.start();

    const first = document.createElement("p");
    first.textContent = "first";
    document.body.append(first);
    await vi.advanceTimersByTimeAsync(250);
    expect(processRoots).toHaveBeenCalledTimes(1);

    const second = document.createElement("p");
    second.textContent = "second";
    document.body.append(second);
    await vi.advanceTimersByTimeAsync(250);
    resolveFirst();
    await vi.advanceTimersByTimeAsync(250);

    expect(processRoots).toHaveBeenCalledTimes(2);
    expect(processRoots.mock.calls[1]?.[0]).toEqual([second]);
    observer.stop();
  });

  it("keeps annotating after document.body is replaced", async () => {
    document.body.innerHTML = "<p>empty</p>";
    const annotator = createAnnotator(async () => fakeTokenizer());
    await annotator.processRoots([document.body]);

    const observer = createPageObserver((roots) => annotator.processRoots(roots));
    observer.start();

    const replacement = document.createElement("body");
    replacement.innerHTML = "<p>漢字のテスト</p>";
    document.documentElement.replaceChild(replacement, document.body);
    await vi.advanceTimersByTimeAsync(250);

    expect(document.querySelector("ruby rt")?.textContent).toBe("かんじ");
    observer.stop();
  });

  it("stops processing after stop()", async () => {
    const processRoots = vi.fn(async (_roots: Node[]) => {});
    const observer = createPageObserver(processRoots);
    observer.start();
    observer.stop();

    document.body.append(document.createElement("p"));
    await vi.advanceTimersByTimeAsync(500);

    expect(processRoots).not.toHaveBeenCalled();
  });
});
