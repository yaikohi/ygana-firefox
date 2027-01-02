import type { ReadingScript } from "./appearance";
import { extractKanji, isKanaOnly, toHiragana, toKatakana } from "./kanji";

interface KanjiEntry {
  on: readonly string[];
  kun: readonly string[];
  meanings: readonly string[];
}

export type KanjiDictionary = Readonly<Record<string, KanjiEntry>>;

export interface KanjiLookupEntry {
  kanji: string;
  on: string[];
  kun: string[];
  meanings: string[];
}

interface WordEntry {
  readings: readonly string[];
  meanings: readonly string[];
}

export type WordDictionary = Readonly<Record<string, WordEntry>>;

export interface WordLookupEntry {
  word: string;
  readings: string[];
  meanings: string[];
}

function normalizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (trimmed) result.push(trimmed);
  }
  return result;
}

export function parseKanjiDictionary(value: unknown): KanjiDictionary {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid kanji dictionary payload");
  }
  const dictionary: Record<string, KanjiEntry> = {};
  for (const [kanji, rawEntry] of Object.entries(value)) {
    if (!kanji || !rawEntry || typeof rawEntry !== "object" || Array.isArray(rawEntry)) continue;
    const entry = rawEntry as Record<string, unknown>;
    const on = normalizeStringList(entry.on);
    const kun = normalizeStringList(entry.kun);
    const meanings = normalizeStringList(entry.meanings).slice(0, 4);
    if (on.length === 0 && kun.length === 0 && meanings.length === 0) continue;
    dictionary[kanji] = { on, kun, meanings };
  }
  return dictionary;
}

export function parseWordDictionary(value: unknown): WordDictionary {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid word dictionary payload");
  }
  const dictionary: Record<string, WordEntry> = {};
  for (const [word, rawEntry] of Object.entries(value)) {
    if (!word || !rawEntry || typeof rawEntry !== "object" || Array.isArray(rawEntry)) continue;
    const entry = rawEntry as Record<string, unknown>;
    const readings = normalizeStringList(entry.readings).slice(0, 4);
    const meanings = normalizeStringList(entry.meanings).slice(0, 4);
    if (readings.length === 0 && meanings.length === 0) continue;
    dictionary[word] = { readings, meanings };
  }
  return dictionary;
}

function convertReading(reading: string, script: ReadingScript): string {
  return script === "katakana" ? toKatakana(reading) : toHiragana(reading);
}

const readingIndexCache = new WeakMap<WordDictionary, Map<string, string>>();

function readingIndex(dictionary: WordDictionary): Map<string, string> {
  const cached = readingIndexCache.get(dictionary);
  if (cached) return cached;
  const index = new Map<string, string>();
  for (const [word, entry] of Object.entries(dictionary)) {
    for (const reading of entry.readings) {
      const normalized = toHiragana(reading.trim());
      if (normalized && !index.has(normalized)) index.set(normalized, word);
    }
  }
  readingIndexCache.set(dictionary, index);
  return index;
}

export function lookupWordEntry(
  word: string,
  dictionary: WordDictionary,
  script: ReadingScript = "hiragana",
): WordLookupEntry | null {
  let entry = dictionary[word];
  if (!entry && isKanaOnly(word)) {
    const matched = readingIndex(dictionary).get(toHiragana(word));
    if (matched) entry = dictionary[matched];
  }
  if (!entry) return null;
  const readings = entry.readings.map((reading) => convertReading(reading, script));
  const meanings = entry.meanings.slice(0, 4);
  if (readings.length === 0 && meanings.length === 0) return null;
  return { word, readings, meanings };
}

export function lookupKanjiEntries(
  text: string,
  dictionary: KanjiDictionary,
  script: ReadingScript = "hiragana",
): KanjiLookupEntry[] {
  const entries: KanjiLookupEntry[] = [];
  const seen = new Set<string>();
  for (const kanji of extractKanji(text)) {
    if (seen.has(kanji)) continue;
    seen.add(kanji);
    const entry = dictionary[kanji];
    if (!entry) continue;
    const on = entry.on.map((reading) => convertReading(reading, script));
    const kun = entry.kun.map((reading) => convertReading(reading, script));
    const meanings = entry.meanings.slice(0, 4);
    if (on.length === 0 && kun.length === 0 && meanings.length === 0) continue;
    entries.push({ kanji, on, kun, meanings });
  }
  return entries;
}
