import type { ReadingScript, TooltipPlacement } from "../core/appearance";
import {
  lookupKanjiEntries,
  lookupWordEntry,
  type KanjiDictionary,
  type KanjiLookupEntry,
  type WordDictionary,
  type WordLookupEntry,
} from "../core/dictionary";
import type { DictionaryLookupQuery, DictionaryLookupResult } from "../core/dictionary-lookup";
import type {
  DuplicateDecision,
  LookupSnapshot,
  SaveWordOutcome,
  SavedWord,
} from "../core/vocabulary";
import { positionTooltip } from "../core/tooltip-position";
import { containsKanji } from "../core/kanji";
import { isExcluded } from "./excluded";

const TOOLTIP_CLASS = "ygana-dictionary-tooltip";
const TOOLTIP_ATTRIBUTE = "data-ygana-tooltip";

interface DictionaryTooltipOptions {
  getDictionary?: () => Promise<KanjiDictionary>;
  getWordDictionary?: () => Promise<WordDictionary>;
  lookupDictionary?: (query: DictionaryLookupQuery) => Promise<DictionaryLookupResult>;
  getReadingScript: () => ReadingScript;
  getShowIndividualKanji: () => boolean;
  getTooltipPlacement?: () => TooltipPlacement;
  onLookup?: (lookup: LookupSnapshot, hoveredAt: number) => void;
  isSaved?: (word: string, reading: string) => Promise<boolean>;
  saveLookup?: (
    lookup: LookupSnapshot,
    hoveredAt: number,
    decision?: DuplicateDecision,
  ) => Promise<SaveWordOutcome>;
  getContextSentence?: (ruby: HTMLElement) => string;
  getSource?: () => { title: string; url: string };
  doc?: Document;
}

interface DictionaryTooltip {
  start(): void;
  stop(): void;
  hide(): void;
  refresh(): void;
  refreshSaved(): void;
}

function rubyBaseText(ruby: Element): string {
  let text = "";
  for (const child of ruby.childNodes) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      const tag = (child as Element).tagName.toLowerCase();
      if (tag === "rt" || tag === "rp") continue;
    }
    text += child.textContent ?? "";
  }
  return text;
}

function rubyReading(ruby: Element): string {
  const rt = ruby.querySelector("rt");
  return rt?.textContent?.trim() ?? "";
}

function rubyWordText(ruby: HTMLElement, baseText: string): string {
  const word = ruby.getAttribute("data-ygana-word")?.trim();
  if (word) return word;
  return baseText;
}

function yganaRubyFromEvent(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const ruby = target.closest("ruby.ygana-ruby, span.ygana-kana");
  if (!ruby) return null;
  if (isExcluded(ruby.parentElement ?? ruby)) return null;
  return ruby as HTMLElement;
}

function renderWordEntry(doc: Document, container: HTMLElement, entry: WordLookupEntry): void {
  const item = doc.createElement("div");
  item.className = "ygana-dictionary-word";
  item.setAttribute("data-word", entry.word);

  const head = doc.createElement("div");
  head.className = "ygana-dictionary-word-head";

  const word = doc.createElement("span");
  word.className = "ygana-dictionary-word-text";
  word.textContent = entry.word;
  head.append(word);

  if (entry.readings.length > 0) {
    const readings = doc.createElement("span");
    readings.className = "ygana-dictionary-word-readings";
    readings.textContent = entry.readings.join(", ");
    head.append(readings);
  }
  item.append(head);

  if (entry.meanings.length > 0) {
    const meanings = doc.createElement("div");
    meanings.className = "ygana-dictionary-meanings";
    meanings.textContent = entry.meanings.join("; ");
    item.append(meanings);
  }

  container.append(item);
}

function renderEntries(doc: Document, container: HTMLElement, entries: KanjiLookupEntry[]): void {
  for (const entry of entries) {
    const item = doc.createElement("div");
    item.className = "ygana-dictionary-entry";
    item.setAttribute("data-kanji", entry.kanji);

    const kanji = doc.createElement("div");
    kanji.className = "ygana-dictionary-kanji";
    kanji.textContent = entry.kanji;
    item.append(kanji);

    const readings = doc.createElement("div");
    readings.className = "ygana-dictionary-readings";
    if (entry.on.length > 0) {
      const on = doc.createElement("span");
      on.className = "ygana-dictionary-on";
      on.textContent = `On: ${entry.on.join(", ")}`;
      readings.append(on);
    }
    if (entry.kun.length > 0) {
      const kun = doc.createElement("span");
      kun.className = "ygana-dictionary-kun";
      kun.textContent = `Kun: ${entry.kun.join(", ")}`;
      readings.append(kun);
    }
    if (readings.childNodes.length > 0) item.append(readings);

    if (entry.meanings.length > 0) {
      const meanings = doc.createElement("div");
      meanings.className = "ygana-dictionary-meanings";
      meanings.textContent = entry.meanings.join("; ");
      item.append(meanings);
    }

    container.append(item);
  }
}

function renderAction(
  doc: Document,
  container: HTMLElement,
  saved: boolean,
  onSave: (() => void) | null,
): void {
  const actions = doc.createElement("div");
  actions.className = "ygana-dictionary-actions";
  const button = doc.createElement("button");
  button.type = "button";
  button.className = saved
    ? "ygana-dictionary-save ygana-dictionary-save-saved"
    : "ygana-dictionary-save";
  button.textContent = saved ? "Saved" : "Save";
  if (saved) button.setAttribute("aria-pressed", "true");
  if (onSave) button.addEventListener("click", onSave);
  actions.append(button);
  container.append(actions);
}

function renderDuplicatePrompt(
  doc: Document,
  container: HTMLElement,
  existing: SavedWord,
  incoming: LookupSnapshot,
  onDecision: (decision: DuplicateDecision) => void,
): void {
  const prompt = doc.createElement("div");
  prompt.className = "ygana-dictionary-duplicate";
  prompt.setAttribute("role", "dialog");
  prompt.setAttribute("aria-label", "Word already saved");

  const title = doc.createElement("p");
  title.className = "ygana-dictionary-duplicate-title";
  title.textContent = "Already saved";
  prompt.append(title);

  const makeContext = (label: string, sentence: string, source: string): HTMLElement => {
    const block = doc.createElement("div");
    block.className = "ygana-dictionary-duplicate-context";
    const heading = doc.createElement("span");
    heading.className = "ygana-dictionary-duplicate-label";
    heading.textContent = label;
    const sentenceText = doc.createElement("p");
    sentenceText.className = "ygana-dictionary-duplicate-sentence";
    sentenceText.textContent = sentence || "(no sentence)";
    const sourceText = doc.createElement("p");
    sourceText.className = "ygana-dictionary-duplicate-source";
    sourceText.textContent = source || "(no source)";
    block.append(heading, sentenceText, sourceText);
    return block;
  };
  const formatSource = (title: string, url: string): string =>
    title && url ? `${title} — ${url}` : title || url;
  prompt.append(
    makeContext(
      "Existing",
      existing.sentence,
      formatSource(existing.sourceTitle, existing.sourceUrl),
    ),
    makeContext(
      "Incoming",
      incoming.sentence,
      formatSource(incoming.sourceTitle, incoming.sourceUrl),
    ),
  );

  const buttons = doc.createElement("div");
  buttons.className = "ygana-dictionary-duplicate-buttons";
  const choices: [string, DuplicateDecision][] = [
    ["Keep existing", "keep"],
    ["Replace", "replace"],
    ["Cancel", "cancel"],
  ];
  for (const [label, decision] of choices) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "ygana-dictionary-duplicate-button";
    button.dataset.decision = decision;
    button.textContent = label;
    button.addEventListener("click", () => onDecision(decision));
    buttons.append(button);
  }
  prompt.append(buttons);
  container.append(prompt);
}

function isEditableElement(element: Element | null): boolean {
  if (!element) return false;
  const tag = element.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (element.closest("[contenteditable]")) return true;
  return element instanceof HTMLElement && element.isContentEditable;
}

export function createDictionaryTooltip(options: DictionaryTooltipOptions): DictionaryTooltip {
  const doc = options.doc ?? document;
  let started = false;
  let tooltip: HTMLElement | null = null;
  let activeRuby: HTMLElement | null = null;
  let activeLookup: LookupSnapshot | null = null;
  let activeHoveredAt = 0;
  let savedVisible = false;
  let duplicatePrompt: { existing: SavedWord; incoming: LookupSnapshot } | null = null;
  let visible = false;
  let showToken = 0;
  let savedToken = 0;
  let pointerTracking = false;
  let hideTimer: ReturnType<typeof setTimeout> | null = null;
  let lastPointerX = 0;
  let lastPointerY = 0;

  const inTooltip = (node: EventTarget | null): boolean => {
    if (!tooltip || node === null) return false;
    return node instanceof Node && (node === tooltip || tooltip.contains(node));
  };

  const inActiveRuby = (node: EventTarget | null): boolean => {
    if (!activeRuby || node === null) return false;
    return node instanceof Node && (node === activeRuby || activeRuby.contains(node));
  };

  const getTooltip = (): HTMLElement => {
    if (!tooltip || !tooltip.isConnected) {
      tooltip = doc.createElement("div");
      tooltip.className = TOOLTIP_CLASS;
      tooltip.setAttribute(TOOLTIP_ATTRIBUTE, "");
      tooltip.setAttribute("role", "tooltip");
      tooltip.hidden = true;
      (doc.body ?? doc.documentElement).append(tooltip);
    }
    return tooltip;
  };

  const clearHideTimer = (): void => {
    if (hideTimer === null) return;
    clearTimeout(hideTimer);
    hideTimer = null;
  };

  const cancelPointerHide = (): void => {
    clearHideTimer();
    pointerTracking = false;
  };

  const pointInRect = (rect: DOMRect, x: number, y: number, margin: number): boolean =>
    x >= rect.left - margin &&
    x <= rect.right + margin &&
    y >= rect.top - margin &&
    y <= rect.bottom + margin;

  const pointInPointerZone = (x: number, y: number): boolean => {
    if (!tooltip || !activeRuby) return false;
    const tooltipRect = tooltip.getBoundingClientRect();
    if (tooltipRect.width === 0 && tooltipRect.height === 0) return false;
    return (
      pointInRect(tooltipRect, x, y, 16) || pointInRect(activeRuby.getBoundingClientRect(), x, y, 4)
    );
  };

  const schedulePointerHide = (): void => {
    clearHideTimer();
    pointerTracking = true;
    hideTimer = setTimeout(() => {
      hideTimer = null;
      if (
        (lastPointerX !== 0 || lastPointerY !== 0) &&
        pointInPointerZone(lastPointerX, lastPointerY)
      ) {
        return;
      }
      pointerTracking = false;
      hide();
    }, 300);
  };

  const hide = (): void => {
    cancelPointerHide();
    lastPointerX = 0;
    lastPointerY = 0;
    showToken++;
    savedToken++;
    activeRuby = null;
    activeLookup = null;
    activeHoveredAt = 0;
    savedVisible = false;
    duplicatePrompt = null;
    visible = false;
    if (tooltip) tooltip.hidden = true;
  };

  const renderActionArea = (element: HTMLElement): void => {
    element.querySelector(".ygana-dictionary-actions")?.remove();
    element.querySelector(".ygana-dictionary-duplicate")?.remove();
    if (duplicatePrompt) {
      renderDuplicatePrompt(
        doc,
        element,
        duplicatePrompt.existing,
        duplicatePrompt.incoming,
        (decision) => {
          void handleSave(decision);
        },
      );
      reposition();
      return;
    }
    renderAction(
      doc,
      element,
      savedVisible,
      options.saveLookup
        ? () => {
            void handleSave();
          }
        : null,
    );
    reposition();
  };

  const handleSave = async (decision?: DuplicateDecision): Promise<void> => {
    if (!options.saveLookup || !activeLookup || !activeRuby) return;
    const lookup = activeLookup;
    const hoveredAt = activeHoveredAt;
    const ruby = activeRuby;
    try {
      const outcome = await options.saveLookup(lookup, hoveredAt, decision);
      if (activeRuby !== ruby || activeLookup !== lookup) return;
      if (outcome.status === "duplicate" && outcome.existing) {
        duplicatePrompt = { existing: outcome.existing, incoming: lookup };
        savedVisible = false;
      } else if (outcome.status === "created" || outcome.status === "saved") {
        savedVisible = true;
        duplicatePrompt = null;
      } else if (outcome.status === "cancelled" || decision === "cancel") {
        duplicatePrompt = null;
        savedVisible = true;
      }
      if (visible && tooltip) renderActionArea(tooltip);
    } catch (err: unknown) {
      console.warn("[ygana]", err);
    }
  };

  const refreshSavedState = async (): Promise<void> => {
    if (!visible || !activeLookup || !activeRuby || !options.isSaved) return;
    const token = ++savedToken;
    const lookup = activeLookup;
    try {
      const saved = await options.isSaved(lookup.word, lookup.reading);
      if (token !== savedToken || activeLookup !== lookup || !visible) return;
      savedVisible = saved;
      if (saved && !duplicatePrompt && tooltip) renderActionArea(tooltip);
      if (!saved && tooltip) renderActionArea(tooltip);
    } catch (err: unknown) {
      console.warn("[ygana]", err);
    }
  };

  function position(ruby: HTMLElement, element: HTMLElement): void {
    const wasHidden = element.hidden;
    element.hidden = false;
    element.style.visibility = "hidden";
    const anchorRect = ruby.getBoundingClientRect();
    const tooltipRect = element.getBoundingClientRect();
    const view = doc.defaultView;
    const root = doc.documentElement;
    const viewport = {
      width: root.clientWidth || view?.innerWidth || 0,
      height: root.clientHeight || view?.innerHeight || 0,
    };
    const anchorWidth = anchorRect.width || anchorRect.right - anchorRect.left;
    const tooltipWidth = tooltipRect.width || element.offsetWidth;
    const tooltipHeight = tooltipRect.height || element.offsetHeight;
    const placement = options.getTooltipPlacement?.() ?? "near-word";
    const position = positionTooltip(
      placement,
      { left: anchorRect.left, top: anchorRect.top, bottom: anchorRect.bottom, width: anchorWidth },
      { width: tooltipWidth, height: tooltipHeight },
      viewport,
    );
    element.style.left = `${position.left}px`;
    element.style.top = `${position.top}px`;
    element.style.visibility = "";
    if (wasHidden) element.hidden = false;
  }

  function reposition(): void {
    if (!visible || !activeRuby || !tooltip) return;
    position(activeRuby, tooltip);
  }

  function onViewportResize(): void {
    reposition();
  }

  const showFor = async (ruby: HTMLElement, force = false, record = true): Promise<void> => {
    cancelPointerHide();
    if (!force && activeRuby === ruby && visible && tooltip?.isConnected) return;
    if (activeRuby && activeRuby !== ruby && tooltip) {
      tooltip.hidden = true;
      visible = false;
    }
    const token = ++showToken;
    activeRuby = ruby;
    const script = options.getReadingScript();
    const baseText = rubyBaseText(ruby);
    const wantsKanji = options.getShowIndividualKanji() && containsKanji(baseText);
    let wordEntry: WordLookupEntry | null = null;
    let kanjiEntries: KanjiLookupEntry[] = [];
    if (options.lookupDictionary) {
      try {
        const result = await options.lookupDictionary({
          word: rubyWordText(ruby, baseText),
          baseText,
          script,
          wantsKanji,
        });
        if (token !== showToken) return;
        if (!ruby.isConnected) {
          activeRuby = null;
          return;
        }
        wordEntry = result.wordEntry;
        kanjiEntries = result.kanjiEntries;
      } catch (err: unknown) {
        if (token !== showToken) return;
        console.warn("[ygana]", err);
        hide();
        return;
      }
    } else {
      const [wordResult, kanjiResult] = await Promise.allSettled([
        options.getWordDictionary ? options.getWordDictionary() : Promise.resolve(null),
        wantsKanji && options.getDictionary ? options.getDictionary() : Promise.resolve(null),
      ]);
      if (token !== showToken) return;
      if (!ruby.isConnected) {
        activeRuby = null;
        return;
      }
      if (wordResult.status === "rejected") console.warn("[ygana]", wordResult.reason);
      if (kanjiResult.status === "rejected") console.warn("[ygana]", kanjiResult.reason);
      const wordDictionary = wordResult.status === "fulfilled" ? wordResult.value : null;
      const kanjiDictionary = kanjiResult.status === "fulfilled" ? kanjiResult.value : null;
      const word =
        wordDictionary === null
          ? null
          : (lookupWordEntry(rubyWordText(ruby, baseText), wordDictionary, script) ??
            (rubyWordText(ruby, baseText) === baseText
              ? null
              : lookupWordEntry(baseText, wordDictionary, script)));
      wordEntry = word;
      kanjiEntries =
        wantsKanji && kanjiDictionary !== null
          ? lookupKanjiEntries(baseText, kanjiDictionary, script)
          : [];
    }
    if (!wordEntry && kanjiEntries.length === 0) {
      hide();
      return;
    }
    const element = getTooltip();
    element.replaceChildren();
    if (wordEntry) renderWordEntry(doc, element, wordEntry);
    renderEntries(doc, element, kanjiEntries);
    const reading =
      wordEntry?.readings[0] ||
      rubyReading(ruby) ||
      kanjiEntries[0]?.on[0] ||
      kanjiEntries[0]?.kun[0] ||
      "";
    const lookup: LookupSnapshot = wordEntry
      ? {
          word: wordEntry.word,
          reading: wordEntry.readings[0] || rubyReading(ruby) || "",
          meanings: [...wordEntry.meanings],
          sentence: options.getContextSentence?.(ruby) ?? "",
          sourceTitle: options.getSource?.().title ?? "",
          sourceUrl: options.getSource?.().url ?? "",
        }
      : {
          word: baseText,
          reading: reading || "",
          meanings: kanjiEntries.flatMap((entry) => entry.meanings),
          sentence: options.getContextSentence?.(ruby) ?? "",
          sourceTitle: options.getSource?.().title ?? "",
          sourceUrl: options.getSource?.().url ?? "",
        };
    activeLookup = lookup;
    activeHoveredAt = Date.now();
    savedVisible = false;
    duplicatePrompt = null;
    renderActionArea(element);
    position(ruby, element);
    visible = true;
    if (record) options.onLookup?.(lookup, activeHoveredAt);
    void refreshSavedState();
  };

  const onPointerOver = (event: Event): void => {
    if (!(event instanceof PointerEvent)) return;
    const hasPointerCoordinates = event.clientX !== 0 || event.clientY !== 0;
    if (hasPointerCoordinates) {
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
    }
    if (inActiveRuby(event.target) || inTooltip(event.target)) cancelPointerHide();
    if (
      visible &&
      tooltip &&
      hasPointerCoordinates &&
      pointInPointerZone(event.clientX, event.clientY)
    ) {
      clearHideTimer();
      return;
    }
    const ruby = yganaRubyFromEvent(event.target);
    if (ruby) {
      void showFor(ruby);
      return;
    }
    if (pointerTracking && hasPointerCoordinates) {
      cancelPointerHide();
      hide();
    }
  };

  const onPointerMove = (event: Event): void => {
    if (!pointerTracking || !visible || !(event instanceof PointerEvent)) return;
    if (event.clientX === 0 && event.clientY === 0) return;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    if (pointInPointerZone(event.clientX, event.clientY)) {
      clearHideTimer();
      return;
    }
    cancelPointerHide();
    hide();
  };

  const onPointerOut = (event: Event): void => {
    if (!activeRuby) return;
    const target = event.target;
    if (!inActiveRuby(target) && !inTooltip(target)) return;
    const related = event instanceof PointerEvent ? event.relatedTarget : null;
    if (inActiveRuby(related) || inTooltip(related)) {
      cancelPointerHide();
      return;
    }
    if (event instanceof PointerEvent && (event.clientX !== 0 || event.clientY !== 0)) {
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      schedulePointerHide();
      return;
    }
    cancelPointerHide();
    hide();
  };

  const onFocusIn = (event: Event): void => {
    if (inTooltip(event.target)) return;
    const ruby = yganaRubyFromEvent(event.target);
    if (ruby) void showFor(ruby);
  };

  const onFocusOut = (event: Event): void => {
    if (!activeRuby) return;
    const target = event.target;
    if (!inActiveRuby(target) && !inTooltip(target)) return;
    const related = event instanceof FocusEvent ? event.relatedTarget : null;
    if (inActiveRuby(related) || inTooltip(related)) return;
    hide();
  };

  const onKeyDown = (event: Event): void => {
    if (!(event instanceof KeyboardEvent)) return;
    if (event.key === "Escape" && visible) {
      hide();
      return;
    }
    if (
      event.key.toLowerCase() === "s" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.repeat &&
      options.saveLookup
    ) {
      const active = doc.activeElement;
      if (isEditableElement(active)) return;
      const focusedRuby = yganaRubyFromEvent(active);
      const tooltipOpen = visible && activeLookup !== null;
      if (!focusedRuby && !tooltipOpen) return;
      event.preventDefault();
      if (tooltipOpen) {
        void handleSave();
        return;
      }
      if (focusedRuby) {
        void (async () => {
          await showFor(focusedRuby, true, false);
          if (activeRuby === focusedRuby && activeLookup) await handleSave();
        })();
      }
    }
  };

  return {
    start() {
      if (started) return;
      started = true;
      doc.addEventListener("pointerover", onPointerOver);
      doc.addEventListener("pointermove", onPointerMove);
      doc.addEventListener("pointerout", onPointerOut);
      doc.addEventListener("focusin", onFocusIn);
      doc.addEventListener("focusout", onFocusOut);
      doc.addEventListener("keydown", onKeyDown);
      doc.defaultView?.addEventListener("resize", onViewportResize);
    },
    stop() {
      if (started) {
        doc.removeEventListener("pointerover", onPointerOver);
        doc.removeEventListener("pointermove", onPointerMove);
        doc.removeEventListener("pointerout", onPointerOut);
        doc.removeEventListener("focusin", onFocusIn);
        doc.removeEventListener("focusout", onFocusOut);
        doc.removeEventListener("keydown", onKeyDown);
        doc.defaultView?.removeEventListener("resize", onViewportResize);
        started = false;
      }
      hide();
      if (tooltip) {
        tooltip.remove();
        tooltip = null;
      }
    },
    hide,
    refresh() {
      if (!visible || !activeRuby) return;
      if (!activeRuby.isConnected) {
        hide();
        return;
      }
      void showFor(activeRuby, true, false);
    },
    refreshSaved() {
      if (!visible || !activeLookup) return;
      if (!activeRuby?.isConnected) {
        hide();
        return;
      }
      void refreshSavedState();
    },
  };
}
