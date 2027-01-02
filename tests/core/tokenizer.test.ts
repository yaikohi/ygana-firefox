// @vitest-environment node
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadTokenizer } from "../../src/core/tokenizer";

describe("loadTokenizer", () => {
  it("loads the real kuromoji dictionary and tokenizes kanji", async () => {
    const dictPath = fileURLToPath(new URL("../../node_modules/kuromoji/dict/", import.meta.url));
    const tokenizer = await loadTokenizer(dictPath);
    const tokens = await tokenizer.tokenize("今日はいい天気ですね。");
    const readings = tokens
      .filter((token) => token.reading)
      .map((token) => `${token.surface_form}:${token.reading}`);
    expect(readings).toContain("今日:キョウ");
    expect(readings).toContain("天気:テンキ");
  });
});
