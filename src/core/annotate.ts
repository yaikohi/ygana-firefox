import type { ReadingScript } from "./appearance";
import { containsKanji, isKanaOnly, toHiragana, toKatakana } from "./kanji";

export interface Token {
  surface_form: string;
  reading?: string | undefined;
  basic_form?: string | undefined;
  pos?: string | undefined;
  pos_detail_1?: string | undefined;
}

export type Segment =
  | { kind: "text"; text: string }
  | { kind: "ruby"; text: string; reading: string; word?: string }
  | { kind: "kana"; text: string; word: string };

const KANA_CONTENT_POS = new Set(["名詞", "動詞", "形容詞", "副詞"]);

function kanaBasicWord(token: Token): string | null {
  const basic = token.basic_form?.trim();
  if (!basic || basic === "*" || !isKanaOnly(basic)) return null;
  return basic;
}

function isAuxiliarySuru(token: Token, previous: Token | undefined): boolean {
  const basic = token.basic_form?.trim();
  if (token.surface_form !== "する" && basic !== "する") return false;
  return previous?.pos === "名詞" && previous.pos_detail_1 === "サ変接続";
}

function isKanaWordToken(token: Token, previous?: Token): boolean {
  const surface = token.surface_form;
  if (surface.length < 2 || !isKanaOnly(surface) || !KANA_CONTENT_POS.has(token.pos ?? ""))
    return false;
  if (token.pos_detail_1 === "非自立") return false;
  return !isAuxiliarySuru(token, previous);
}

function resolveKanaWord(
  token: Token,
  hasEntry: (word: string) => boolean,
  previous?: Token,
): string | null {
  if (!isKanaWordToken(token, previous)) return null;
  const basic = kanaBasicWord(token);
  if (basic && hasEntry(basic)) return basic;
  if (hasEntry(token.surface_form)) return token.surface_form;
  return null;
}

export function collectKanaCandidates(tokens: readonly Token[]): string[] {
  const words = new Set<string>();
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]!;
    if (!isKanaWordToken(token, tokens[index - 1])) continue;
    const basic = kanaBasicWord(token);
    if (basic) words.add(basic);
    words.add(token.surface_form);
  }
  return [...words];
}

export function planTextRun(
  texts: readonly string[],
  tokens: readonly Token[],
  readingScript: ReadingScript = "hiragana",
  hasKanaEntry?: (word: string) => boolean,
): (Segment[] | null)[] {
  const joined = texts.join("");
  if (tokens.map((token) => token.surface_form).join("") !== joined) {
    return texts.map(() => null);
  }

  const results = texts.map(() => ({ segments: [] as Segment[], annotatable: false }));
  const ranges: { start: number; end: number }[] = [];
  let offset = 0;
  for (const text of texts) {
    ranges.push({ start: offset, end: offset + text.length });
    offset += text.length;
  }

  let cursor = 0;
  let firstNode = 0;

  for (let tokenIndex = 0; tokenIndex < tokens.length; tokenIndex++) {
    const token = tokens[tokenIndex]!;
    const surface = token.surface_form;
    if (!surface) continue;
    const start = cursor;
    const end = start + surface.length;
    cursor = end;

    while (firstNode < ranges.length && ranges[firstNode]!.end <= start) firstNode++;

    for (let i = firstNode; i < ranges.length; i++) {
      const range = ranges[i]!;
      if (range.start >= end) break;
      if (start >= range.start && end <= range.end) {
        const reading = token.reading
          ? readingScript === "katakana"
            ? toKatakana(token.reading)
            : toHiragana(token.reading)
          : "";
        const kanaWord = hasKanaEntry
          ? resolveKanaWord(token, hasKanaEntry, tokens[tokenIndex - 1])
          : null;
        if (kanaWord) {
          results[i]!.segments.push({ kind: "kana", text: surface, word: kanaWord });
          results[i]!.annotatable = true;
        } else if (containsKanji(surface) && reading && reading !== surface) {
          const word =
            token.basic_form &&
            token.basic_form !== "*" &&
            token.basic_form !== surface &&
            token.basic_form !== reading
              ? token.basic_form
              : undefined;
          results[i]!.segments.push(
            word
              ? { kind: "ruby", text: surface, reading, word }
              : { kind: "ruby", text: surface, reading },
          );
          results[i]!.annotatable = true;
        } else {
          results[i]!.segments.push({ kind: "text", text: surface });
        }
      } else {
        const overlapStart = Math.max(start, range.start);
        const overlapEnd = Math.min(end, range.end);
        results[i]!.segments.push({
          kind: "text",
          text: surface.slice(overlapStart - start, overlapEnd - start),
        });
      }
    }
  }

  return results.map((result) => (result.annotatable ? result.segments : null));
}
