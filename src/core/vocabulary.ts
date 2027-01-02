export const VOCABULARY_KEY = "vocabulary";
export const VOCABULARY_VERSION = 1;
export const MAX_HISTORY_ENTRIES = 2000;

export type DuplicateDecision = "keep" | "replace" | "cancel";

export interface LookupSnapshot {
  word: string;
  reading: string;
  meanings: string[];
  sentence: string;
  sourceTitle: string;
  sourceUrl: string;
}

export interface HistoryEntry extends LookupSnapshot {
  hoveredAt: number;
}

export interface SavedWord extends LookupSnapshot {
  encounterDate: string;
  savedAt: number;
}

interface VocabularyList {
  id: string;
  name: string;
  kind: "day" | "custom";
  date?: string;
  keys: string[];
}

export interface VocabularyState {
  version: typeof VOCABULARY_VERSION;
  historyPaused: boolean;
  history: HistoryEntry[];
  saved: SavedWord[];
  lists: VocabularyList[];
}

export interface SaveWordInput extends LookupSnapshot {
  hoveredAt: number;
  savedAt?: number;
}

export interface SaveWordOptions {
  decision?: DuplicateDecision;
  listIds?: string[];
}

export interface SaveWordOutcome {
  status: "created" | "saved" | "duplicate" | "cancelled";
  state: VocabularyState;
  existing?: SavedWord;
  saved?: SavedWord;
}

export interface SavedWordPatch {
  sentence?: string;
  sourceTitle?: string;
  sourceUrl?: string;
}

export const DEFAULT_VOCABULARY: VocabularyState = {
  version: VOCABULARY_VERSION,
  historyPaused: false,
  history: [],
  saved: [],
  lists: [],
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_PREFIX = "day:";

export function vocabularyKey(word: string, reading: string): string {
  return `${word}\u0000${reading}`;
}

export function dayListId(date: string): string {
  return `${DAY_PREFIX}${date}`;
}

function cleanText(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function cleanMeanings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function isValidTimestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && DATE_PATTERN.test(value);
}

function parseHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: HistoryEntry[] = [];
  const seen = new Set<string>();
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    const word = cleanText(item.word).trim();
    if (!word) continue;
    const reading = cleanText(item.reading).trim();
    const key = vocabularyKey(word, reading);
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({
      word,
      reading,
      meanings: cleanMeanings(item.meanings),
      hoveredAt: isValidTimestamp(item.hoveredAt) ? item.hoveredAt : 0,
      sentence: cleanText(item.sentence),
      sourceTitle: cleanText(item.sourceTitle),
      sourceUrl: cleanText(item.sourceUrl),
    });
  }
  return entries.slice(0, MAX_HISTORY_ENTRIES);
}

function parseSaved(value: unknown): SavedWord[] {
  if (!Array.isArray(value)) return [];
  const entries: SavedWord[] = [];
  const seen = new Set<string>();
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    const word = cleanText(item.word).trim();
    if (!word) continue;
    const reading = cleanText(item.reading).trim();
    const key = vocabularyKey(word, reading);
    if (seen.has(key)) continue;
    seen.add(key);
    const encounterDate = isValidDate(item.encounterDate)
      ? item.encounterDate
      : formatLocalDate(isValidTimestamp(item.savedAt) ? item.savedAt : 0);
    entries.push({
      word,
      reading,
      meanings: cleanMeanings(item.meanings),
      sentence: cleanText(item.sentence),
      sourceTitle: cleanText(item.sourceTitle),
      sourceUrl: cleanText(item.sourceUrl),
      encounterDate,
      savedAt: isValidTimestamp(item.savedAt) ? item.savedAt : 0,
    });
  }
  return entries;
}

function parseLists(value: unknown, savedKeys: Set<string>): VocabularyList[] {
  if (!Array.isArray(value)) return [];
  const lists: VocabularyList[] = [];
  const seen = new Set<string>();
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    const id = cleanText(item.id).trim();
    const name = cleanText(item.name).trim();
    const kind = item.kind;
    if (!id || !name || seen.has(id) || (kind !== "day" && kind !== "custom")) continue;
    const keys: string[] = [];
    const keySet = new Set<string>();
    if (Array.isArray(item.keys)) {
      for (const key of item.keys) {
        if (typeof key !== "string" || !savedKeys.has(key) || keySet.has(key)) continue;
        keySet.add(key);
        keys.push(key);
      }
    }
    if (kind === "day") {
      const date = isValidDate(item.date)
        ? item.date
        : id.startsWith(DAY_PREFIX)
          ? id.slice(4)
          : "";
      if (!isValidDate(date) || keys.length === 0) continue;
      seen.add(id);
      lists.push({ id, name, kind, date, keys });
    } else {
      seen.add(id);
      lists.push({ id, name, kind, keys });
    }
  }
  return lists;
}

export function parseVocabulary(value: unknown): VocabularyState {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {
      ...DEFAULT_VOCABULARY,
      history: [],
      saved: [],
      lists: [],
    };
  }
  const stored = value as Record<string, unknown>;
  const saved = parseSaved(stored.saved);
  const savedKeys = new Set(saved.map((entry) => vocabularyKey(entry.word, entry.reading)));
  return {
    version: VOCABULARY_VERSION,
    historyPaused: stored.historyPaused === true,
    history: parseHistory(stored.history),
    saved,
    lists: parseLists(stored.lists, savedKeys),
  };
}

export function formatLocalDate(timestamp: number): string {
  const date = new Date(timestamp);
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function recordLookup(
  state: VocabularyState,
  lookup: LookupSnapshot,
  hoveredAt: number,
): VocabularyState {
  if (state.historyPaused) return state;
  const word = lookup.word.trim();
  if (!word) return state;
  const reading = lookup.reading.trim();
  const entry: HistoryEntry = {
    word,
    reading,
    meanings: [...lookup.meanings],
    sentence: lookup.sentence,
    sourceTitle: lookup.sourceTitle,
    sourceUrl: lookup.sourceUrl,
    hoveredAt,
  };
  const key = vocabularyKey(word, reading);
  const history = [
    entry,
    ...state.history.filter((item) => vocabularyKey(item.word, item.reading) !== key),
  ].slice(0, MAX_HISTORY_ENTRIES);
  return { ...state, history };
}

export function setHistoryPaused(state: VocabularyState, paused: boolean): VocabularyState {
  if (state.historyPaused === paused) return state;
  return { ...state, historyPaused: paused };
}

export function clearHistory(state: VocabularyState): VocabularyState {
  if (state.history.length === 0) return state;
  return { ...state, history: [] };
}

export function findSaved(
  state: VocabularyState,
  word: string,
  reading: string,
): SavedWord | undefined {
  const key = vocabularyKey(word.trim(), reading.trim());
  return state.saved.find((entry) => vocabularyKey(entry.word, entry.reading) === key);
}

export function isSavedWord(state: VocabularyState, word: string, reading: string): boolean {
  return findSaved(state, word, reading) !== undefined;
}

function ensureDayList(lists: VocabularyList[], date: string): VocabularyList[] {
  const id = dayListId(date);
  if (lists.some((list) => list.id === id)) return lists;
  return [...lists, { id, name: date, kind: "day", date, keys: [] }];
}

function withMembership(
  lists: VocabularyList[],
  selectedListIds: Iterable<string>,
  key: string,
): VocabularyList[] {
  let next = lists;
  for (const listId of selectedListIds) {
    const target = next.find((list) => list.id === listId && list.kind === "custom");
    if (!target) continue;
    if (target.keys.includes(key)) continue;
    next = next.map((list) => (list.id === listId ? { ...list, keys: [...list.keys, key] } : list));
  }
  return next;
}

function pruneEmptyDayLists(lists: VocabularyList[]): VocabularyList[] {
  return lists.filter((list) => list.kind === "custom" || list.keys.length > 0);
}

export function saveVocabularyWord(
  state: VocabularyState,
  input: SaveWordInput,
  options: SaveWordOptions = {},
): SaveWordOutcome {
  const word = input.word.trim();
  if (!word) return { status: "cancelled", state };
  const reading = input.reading.trim();
  const key = vocabularyKey(word, reading);
  const existing = state.saved.find((entry) => vocabularyKey(entry.word, entry.reading) === key);
  const selected = new Set(options.listIds ?? []);
  if (existing) {
    if (!options.decision) {
      return { status: "duplicate", state, existing };
    }
    if (options.decision === "cancel") {
      return { status: "cancelled", state, existing };
    }
    const encounterDate = formatLocalDate(input.hoveredAt);
    let savedWord = existing;
    if (options.decision === "replace") {
      savedWord = {
        ...existing,
        sentence: input.sentence,
        sourceTitle: input.sourceTitle,
        sourceUrl: input.sourceUrl,
        savedAt: input.savedAt ?? input.hoveredAt,
      };
    }
    let lists = ensureDayList(state.lists, encounterDate);
    lists = addListKey(lists, dayListId(encounterDate), key);
    lists = withMembership(lists, selected, key);
    const saved = state.saved.map((entry) => (entry === existing ? savedWord : entry));
    return {
      status: "saved",
      state: { ...state, saved, lists },
      existing,
      saved: savedWord,
    };
  }
  const encounterDate = formatLocalDate(input.hoveredAt);
  const savedWord: SavedWord = {
    word,
    reading,
    meanings: [...input.meanings],
    sentence: input.sentence,
    sourceTitle: input.sourceTitle,
    sourceUrl: input.sourceUrl,
    encounterDate,
    savedAt: input.savedAt ?? input.hoveredAt,
  };
  let lists = ensureDayList(state.lists, encounterDate);
  lists = addListKey(lists, dayListId(encounterDate), key);
  lists = withMembership(lists, selected, key);
  return {
    status: "created",
    state: { ...state, saved: [...state.saved, savedWord], lists },
    saved: savedWord,
  };
}

function addListKey(lists: VocabularyList[], listId: string, key: string): VocabularyList[] {
  const target = lists.find((list) => list.id === listId);
  if (!target || target.keys.includes(key)) return lists;
  return lists.map((list) => (list.id === listId ? { ...list, keys: [...list.keys, key] } : list));
}

export function addWordToList(
  state: VocabularyState,
  listId: string,
  word: string,
  reading: string,
): VocabularyState {
  const key = vocabularyKey(word.trim(), reading.trim());
  if (!state.saved.some((entry) => vocabularyKey(entry.word, entry.reading) === key)) {
    return state;
  }
  const lists = addListKey(state.lists, listId, key);
  if (lists === state.lists) return state;
  return { ...state, lists };
}

export function removeWordFromList(
  state: VocabularyState,
  listId: string,
  word: string,
  reading: string,
): VocabularyState {
  const key = vocabularyKey(word.trim(), reading.trim());
  const target = state.lists.find((list) => list.id === listId);
  if (!target || !target.keys.includes(key)) return state;
  const lists = pruneEmptyDayLists(
    state.lists.map((list) =>
      list.id === listId ? { ...list, keys: list.keys.filter((item) => item !== key) } : list,
    ),
  );
  return { ...state, lists };
}

export function deleteSavedWord(
  state: VocabularyState,
  word: string,
  reading: string,
): VocabularyState {
  const key = vocabularyKey(word.trim(), reading.trim());
  const saved = state.saved.filter((entry) => vocabularyKey(entry.word, entry.reading) !== key);
  if (saved.length === state.saved.length) return state;
  const lists = pruneEmptyDayLists(
    state.lists.map((list) => ({
      ...list,
      keys: list.keys.filter((item) => item !== key),
    })),
  );
  return { ...state, saved, lists };
}

export function updateSavedWord(
  state: VocabularyState,
  word: string,
  reading: string,
  patch: SavedWordPatch,
): VocabularyState {
  const key = vocabularyKey(word.trim(), reading.trim());
  let changed = false;
  const saved = state.saved.map((entry) => {
    if (vocabularyKey(entry.word, entry.reading) !== key) return entry;
    const next: SavedWord = {
      ...entry,
      sentence: patch.sentence ?? entry.sentence,
      sourceTitle: patch.sourceTitle ?? entry.sourceTitle,
      sourceUrl: patch.sourceUrl ?? entry.sourceUrl,
    };
    if (
      next.sentence !== entry.sentence ||
      next.sourceTitle !== entry.sourceTitle ||
      next.sourceUrl !== entry.sourceUrl
    ) {
      changed = true;
    }
    return next;
  });
  if (!changed) return state;
  return { ...state, saved };
}

export function createCustomList(
  state: VocabularyState,
  name: string,
  id: string,
): VocabularyState {
  const trimmed = name.trim();
  if (!trimmed || !id || state.lists.some((list) => list.id === id)) return state;
  return {
    ...state,
    lists: [...state.lists, { id, name: trimmed, kind: "custom", keys: [] }],
  };
}

export function renameCustomList(
  state: VocabularyState,
  id: string,
  name: string,
): VocabularyState {
  const trimmed = name.trim();
  const target = state.lists.find((list) => list.id === id && list.kind === "custom");
  if (!target || !trimmed || target.name === trimmed) return state;
  return {
    ...state,
    lists: state.lists.map((list) => (list.id === id ? { ...list, name: trimmed } : list)),
  };
}

export function deleteCustomList(state: VocabularyState, id: string): VocabularyState {
  if (!state.lists.some((list) => list.id === id && list.kind === "custom")) return state;
  return { ...state, lists: state.lists.filter((list) => list.id !== id) };
}

export function listsForWord(
  state: VocabularyState,
  word: string,
  reading: string,
): VocabularyList[] {
  const key = vocabularyKey(word, reading);
  return state.lists.filter((list) => list.keys.includes(key));
}

export function customLists(state: VocabularyState): VocabularyList[] {
  return state.lists.filter((list) => list.kind === "custom");
}

export function dayLists(state: VocabularyState): VocabularyList[] {
  return state.lists
    .filter((list) => list.kind === "day")
    .slice()
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
}

export function historyByDay(history: HistoryEntry[]): { date: string; entries: HistoryEntry[] }[] {
  const groups = new Map<string, HistoryEntry[]>();
  for (const entry of history) {
    const date = formatLocalDate(entry.hoveredAt);
    const group = groups.get(date);
    if (group) group.push(entry);
    else groups.set(date, [entry]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, entries]) => ({ date, entries }));
}

function normalizeField(value: string): string {
  return value
    .replace(/[\t\r\n\u2028\u2029]+/g, " ")
    .replace(/[ \f\v]+/g, " ")
    .trim();
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function emphasizeSentence(sentence: string, word: string): string {
  const normalized = normalizeField(sentence);
  const target = normalizeField(word);
  const escaped = escapeHtml(normalized);
  const escapedTarget = escapeHtml(target);
  if (!escapedTarget) return escaped;
  return escaped.split(escapedTarget).join(`<b>${escapedTarget}</b>`);
}

function formatSource(sourceTitle: string, sourceUrl: string): string {
  const title = normalizeField(sourceTitle);
  const url = normalizeField(sourceUrl);
  if (title && url) return `${escapeHtml(title)} — ${escapeHtml(url)}`;
  return escapeHtml(title || url);
}

export function formatTags(state: VocabularyState, word: string, reading: string): string {
  const names = listsForWord(state, word, reading).map((list) =>
    normalizeField(list.name).replace(/\s+/g, "_"),
  );
  const unique: string[] = [];
  for (const name of names) {
    if (name && !unique.includes(name)) unique.push(name);
  }
  return unique.join(" ");
}

export function exportTsv(state: VocabularyState, scope: "all" | string): string {
  const scopedKeys =
    scope === "all" ? null : new Set(state.lists.find((list) => list.id === scope)?.keys ?? []);
  const seen = new Set<string>();
  const rows: string[] = [];
  for (const saved of state.saved) {
    const key = vocabularyKey(saved.word, saved.reading);
    if (seen.has(key)) continue;
    if (scopedKeys && !scopedKeys.has(key)) continue;
    seen.add(key);
    const fields = [
      escapeHtml(normalizeField(saved.word)),
      escapeHtml(normalizeField(saved.reading)),
      escapeHtml(normalizeField(saved.meanings.join("; "))),
      emphasizeSentence(saved.sentence, saved.word),
      formatSource(saved.sourceTitle, saved.sourceUrl),
      escapeHtml(formatTags(state, saved.word, saved.reading)),
    ];
    rows.push(fields.join("\t"));
  }
  return rows.join("\n");
}
