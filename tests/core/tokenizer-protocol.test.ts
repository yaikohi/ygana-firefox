import { describe, expect, it } from "vitest";
import {
  TOKENIZE_MESSAGE,
  isTokenizeRequest,
  isTokenizeResponse,
} from "../../src/core/tokenizer-protocol";

describe("tokenizer protocol guards", () => {
  it("accepts valid tokenize requests and rejects malformed ones", () => {
    expect(isTokenizeRequest({ type: TOKENIZE_MESSAGE, texts: ["今日", "天気"] })).toBe(true);
    expect(isTokenizeRequest({ type: TOKENIZE_MESSAGE, texts: [1] })).toBe(false);
    expect(isTokenizeRequest({ type: TOKENIZE_MESSAGE })).toBe(false);
    expect(isTokenizeRequest({ type: "other", texts: [] })).toBe(false);
    expect(isTokenizeRequest(null)).toBe(false);
  });

  it("accepts valid success and failure responses", () => {
    expect(
      isTokenizeResponse({
        ok: true,
        results: [[{ surface_form: "今日", reading: "キョウ" }], []],
      }),
    ).toBe(true);
    expect(isTokenizeResponse({ ok: false, error: "failed" })).toBe(true);
    expect(isTokenizeResponse({ ok: false })).toBe(true);
  });

  it("rejects malformed tokenize responses", () => {
    expect(isTokenizeResponse({ ok: true, results: [[{ reading: "キョウ" }]] })).toBe(false);
    expect(isTokenizeResponse({ ok: true })).toBe(false);
    expect(isTokenizeResponse({ ok: false, error: 42 })).toBe(false);
    expect(isTokenizeResponse({ ok: "yes" })).toBe(false);
    expect(isTokenizeResponse(null)).toBe(false);
  });
});
