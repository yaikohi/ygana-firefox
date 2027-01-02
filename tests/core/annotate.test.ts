import { describe, expect, it } from "vitest";
import { planTextRun, type Token } from "../../src/core/annotate";

function tokens(...pairs: [string, string | undefined][]): Token[] {
  return pairs.map(([surface_form, reading]) => ({ surface_form, reading }));
}

describe("planTextRun", () => {
  it("builds ruby segments for kanji tokens with readings", () => {
    expect(
      planTextRun(
        ["今日はいい天気ですね。"],
        tokens(
          ["今日", "キョウ"],
          ["は", "ハ"],
          ["いい", "イイ"],
          ["天気", "テンキ"],
          ["です", "デス"],
          ["ね", "ネ"],
          ["。", "。"],
        ),
      ),
    ).toEqual([
      [
        { kind: "ruby", text: "今日", reading: "きょう" },
        { kind: "text", text: "は" },
        { kind: "text", text: "いい" },
        { kind: "ruby", text: "天気", reading: "てんき" },
        { kind: "text", text: "です" },
        { kind: "text", text: "ね" },
        { kind: "text", text: "。" },
      ],
    ]);
  });

  it("returns null for runs with nothing to annotate", () => {
    expect(planTextRun(["ひらがな"], tokens(["ひらがな", "ヒラガナ"]))).toEqual([null]);
    expect(planTextRun(["漢字"], tokens(["漢字", "漢字"]))).toEqual([null]);
    expect(planTextRun(["漢字"], tokens(["漢字", undefined]))).toEqual([null]);
  });

  it("keeps non-kanji tokens as text", () => {
    expect(planTextRun(["ABC漢字"], tokens(["ABC", undefined], ["漢字", "カンジ"]))).toEqual([
      [
        { kind: "text", text: "ABC" },
        { kind: "ruby", text: "漢字", reading: "かんじ" },
      ],
    ]);
  });

  it("maps tokens contained in one node when nodes are split inline", () => {
    expect(
      planTextRun(
        ["今日は", "いい", "天気ですね。"],
        tokens(
          ["今日", "キョウ"],
          ["は", "ハ"],
          ["いい", "イイ"],
          ["天気", "テンキ"],
          ["です", "デス"],
          ["ね", "ネ"],
          ["。", "。"],
        ),
      ),
    ).toEqual([
      [
        { kind: "ruby", text: "今日", reading: "きょう" },
        { kind: "text", text: "は" },
      ],
      null,
      [
        { kind: "ruby", text: "天気", reading: "てんき" },
        { kind: "text", text: "です" },
        { kind: "text", text: "ね" },
        { kind: "text", text: "。" },
      ],
    ]);
  });

  it("keeps punctuation-only and mixed inline nodes in the run", () => {
    expect(
      planTextRun(
        ["今日は", "、", "ABC ", "天気ですね。"],
        tokens(
          ["今日", "キョウ"],
          ["は", "ハ"],
          ["、", "、"],
          ["ABC", "ABC"],
          [" ", " "],
          ["天気", "テンキ"],
          ["です", "デス"],
          ["ね", "ネ"],
          ["。", "。"],
        ),
      ),
    ).toEqual([
      [
        { kind: "ruby", text: "今日", reading: "きょう" },
        { kind: "text", text: "は" },
      ],
      null,
      null,
      [
        { kind: "ruby", text: "天気", reading: "てんき" },
        { kind: "text", text: "です" },
        { kind: "text", text: "ね" },
        { kind: "text", text: "。" },
      ],
    ]);
  });

  it("does not split a token across text nodes into wrong rubies", () => {
    expect(planTextRun(["人", "気"], tokens(["人気", "ニンキ"]))).toEqual([null, null]);
  });

  it("uses katakana readings when requested", () => {
    expect(
      planTextRun(
        ["今日はいい天気ですね。"],
        tokens(
          ["今日", "キョウ"],
          ["は", "ハ"],
          ["いい", "イイ"],
          ["天気", "テンキ"],
          ["です", "デス"],
          ["ね", "ネ"],
          ["。", "。"],
        ),
        "katakana",
      ),
    ).toEqual([
      [
        { kind: "ruby", text: "今日", reading: "キョウ" },
        { kind: "text", text: "は" },
        { kind: "text", text: "いい" },
        { kind: "ruby", text: "天気", reading: "テンキ" },
        { kind: "text", text: "です" },
        { kind: "text", text: "ね" },
        { kind: "text", text: "。" },
      ],
    ]);
  });

  it("marks kana-only content tokens with entries and uses the kana basic form", () => {
    const hasEntry = (word: string) => ["する", "きれい", "テスト"].includes(word);
    expect(
      planTextRun(
        ["すれば"],
        [
          { surface_form: "すれ", reading: "スレ", basic_form: "する", pos: "動詞" },
          { surface_form: "ば", reading: "バ", basic_form: "ば", pos: "助詞" },
        ],
        "hiragana",
        hasEntry,
      ),
    ).toEqual([
      [
        { kind: "kana", text: "すれ", word: "する" },
        { kind: "text", text: "ば" },
      ],
    ]);

    expect(
      planTextRun(
        ["テストきれい"],
        [
          { surface_form: "テスト", reading: "テスト", basic_form: "テスト", pos: "名詞" },
          { surface_form: "きれい", reading: "キレイ", basic_form: "きれい", pos: "名詞" },
        ],
        "hiragana",
        hasEntry,
      ),
    ).toEqual([
      [
        { kind: "kana", text: "テスト", word: "テスト" },
        { kind: "kana", text: "きれい", word: "きれい" },
      ],
    ]);
  });

  it("leaves auxiliary and subsidiary suru untouched in noun + suru compounds", () => {
    const hasEntry = (word: string) => ["する", "なる", "勉強"].includes(word);
    expect(
      planTextRun(
        ["日本語を勉強する。"],
        [
          { surface_form: "日本語", reading: "ニホンゴ", pos: "名詞" },
          { surface_form: "を", reading: "ヲ", pos: "助詞" },
          {
            surface_form: "勉強",
            reading: "ベンキョウ",
            basic_form: "勉強",
            pos: "名詞",
            pos_detail_1: "サ変接続",
          },
          {
            surface_form: "する",
            reading: "スル",
            basic_form: "する",
            pos: "動詞",
            pos_detail_1: "自立",
          },
          { surface_form: "。", reading: "。", pos: "記号" },
        ],
        "hiragana",
        hasEntry,
      ),
    ).toEqual([
      [
        { kind: "ruby", text: "日本語", reading: "にほんご" },
        { kind: "text", text: "を" },
        { kind: "ruby", text: "勉強", reading: "べんきょう" },
        { kind: "text", text: "する" },
        { kind: "text", text: "。" },
      ],
    ]);

    expect(
      planTextRun(
        ["ようになる"],
        [
          { surface_form: "よう", reading: "ヨウ", pos: "名詞" },
          { surface_form: "に", reading: "ニ", pos: "助詞" },
          {
            surface_form: "なる",
            reading: "ナル",
            basic_form: "なる",
            pos: "動詞",
            pos_detail_1: "非自立",
          },
        ],
        "hiragana",
        hasEntry,
      ),
    ).toEqual([null]);
  });

  it("ignores kana tokens that are not content words, too short, or not in JMdict", () => {
    const allEntries = () => true;
    const cases: Token[][] = [
      [{ surface_form: "から", reading: "カラ", pos: "助詞" }],
      [{ surface_form: "です", reading: "デス", pos: "助動詞" }],
      [{ surface_form: "けど", reading: "ケド", pos: "接続詞" }],
      [{ surface_form: "ありがとう", reading: "アリガトウ", pos: "感動詞" }],
      [{ surface_form: "あ", reading: "ア", pos: "名詞" }],
      [
        {
          surface_form: "なら",
          reading: "ナラ",
          basic_form: "なる",
          pos: "動詞",
          pos_detail_1: "非自立",
        },
      ],
    ];
    for (const tokens of cases) {
      const text = tokens.map((token) => token.surface_form).join("");
      expect(planTextRun([text], tokens, "hiragana", allEntries)).toEqual([null]);
    }
    expect(
      planTextRun(
        ["いい"],
        [{ surface_form: "いい", reading: "イイ", pos: "形容詞" }],
        "hiragana",
        () => false,
      ),
    ).toEqual([null]);
  });

  it("keeps kanji ruby unchanged when kana spotting is enabled", () => {
    expect(
      planTextRun(
        ["今日はする"],
        [
          { surface_form: "今日", reading: "キョウ", pos: "名詞" },
          { surface_form: "は", reading: "ハ", pos: "助詞" },
          { surface_form: "する", reading: "スル", basic_form: "する", pos: "動詞" },
        ],
        "hiragana",
        () => true,
      ),
    ).toEqual([
      [
        { kind: "ruby", text: "今日", reading: "きょう" },
        { kind: "text", text: "は" },
        { kind: "kana", text: "する", word: "する" },
      ],
    ]);
  });

  it("returns null when tokens do not cover the run", () => {
    expect(planTextRun(["今日は"], tokens(["今日", "キョウ"]))).toEqual([null]);
  });
});
