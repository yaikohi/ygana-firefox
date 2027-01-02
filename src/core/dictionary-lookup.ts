import type { ReadingScript } from "./appearance";
import {
  lookupKanjiEntries,
  lookupWordEntry,
  type KanjiDictionary,
  type KanjiLookupEntry,
  type WordDictionary,
  type WordLookupEntry,
} from "./dictionary";

export const DICTIONARY_LOOKUP_MESSAGE = "ygana:dictionary-lookup";

export interface DictionaryLookupQuery {
  word: string;
  baseText: string;
  script: ReadingScript;
  wantsKanji: boolean;
}

export interface DictionaryLookupResult {
  wordEntry: WordLookupEntry | null;
  kanjiEntries: KanjiLookupEntry[];
}

interface DictionaryLookupRequest extends DictionaryLookupQuery {
  type: typeof DICTIONARY_LOOKUP_MESSAGE;
}

export type DictionaryLookupResponse = ({ ok: true } & DictionaryLookupResult) | { ok: false };

export function isDictionaryLookupRequest(value: unknown): value is DictionaryLookupRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Partial<DictionaryLookupRequest>;
  return (
    request.type === DICTIONARY_LOOKUP_MESSAGE &&
    typeof request.word === "string" &&
    typeof request.baseText === "string" &&
    (request.script === "hiragana" || request.script === "katakana") &&
    typeof request.wantsKanji === "boolean"
  );
}

export function isDictionaryLookupResponse(value: unknown): value is DictionaryLookupResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as { ok?: unknown; wordEntry?: unknown; kanjiEntries?: unknown };
  if (response.ok === false) return true;
  return (
    response.ok === true &&
    Array.isArray(response.kanjiEntries) &&
    (response.wordEntry === null || typeof response.wordEntry === "object")
  );
}

export function lookupDictionaries(
  query: DictionaryLookupQuery,
  wordDictionary: WordDictionary | null,
  kanjiDictionary?: KanjiDictionary | null,
): DictionaryLookupResult {
  const word = query.word.trim();
  const baseText = query.baseText;
  const wordEntry =
    wordDictionary === null
      ? null
      : (lookupWordEntry(word, wordDictionary, query.script) ??
        (word === baseText ? null : lookupWordEntry(baseText, wordDictionary, query.script)));
  const kanjiEntries =
    query.wantsKanji && kanjiDictionary
      ? lookupKanjiEntries(baseText, kanjiDictionary, query.script)
      : [];
  return { wordEntry, kanjiEntries };
}
