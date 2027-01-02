import { beforeEach, describe, expect, it } from "vitest";
import { extractContextSentence } from "../../src/dom/context-sentence";

function makeRuby(id: string, base: string, word?: string): HTMLElement {
  const ruby = document.createElement("ruby");
  ruby.id = id;
  ruby.className = "ygana-ruby";
  if (word) ruby.setAttribute("data-ygana-word", word);
  ruby.append(document.createTextNode(base));
  const rt = document.createElement("rt");
  rt.textContent = "きょう";
  ruby.append(rt);
  return ruby;
}

describe("context sentence extraction", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("uses the sentence containing the hovered ruby, not the first matching word", () => {
    const paragraph = document.createElement("p");
    const first = makeRuby("first", "今日");
    paragraph.append(first, document.createTextNode("は雨。"));
    const hovered = makeRuby("hovered", "今日");
    paragraph.append(hovered, document.createTextNode("は晴れ。"));
    document.body.append(paragraph);

    expect(extractContextSentence(first, document)).toBe("今日は雨。");
    expect(extractContextSentence(hovered, document)).toBe("今日は晴れ。");
  });

  it("finds a later hovered occurrence when the same word appears earlier", () => {
    const paragraph = document.createElement("p");
    paragraph.append(document.createTextNode("今日は雨。"));
    const hovered = makeRuby("hovered", "今日", "今日");
    paragraph.append(hovered, document.createTextNode("は晴れ。"));
    document.body.append(paragraph);

    expect(extractContextSentence(hovered, document)).toBe("今日は晴れ。");
  });
});
