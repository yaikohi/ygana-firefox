import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import "../styles/content.css";
import { containsJapanese } from "../core/kanji";
import {
  DICTIONARY_LOOKUP_MESSAGE,
  isDictionaryLookupResponse,
  type DictionaryLookupQuery,
  type DictionaryLookupResult,
} from "../core/dictionary-lookup";
import {
  TOKENIZE_MESSAGE,
  isTokenizeResponse,
  type TokenizeRequest,
} from "../core/tokenizer-protocol";
import type { JapaneseTokenizer } from "../core/tokenizer";
import { isSiteStateMessage } from "../core/site-state";
import { APPEARANCE_KEY, DEFAULT_APPEARANCE, parseAppearance } from "../core/appearance";
import {
  SITE_APPEARANCES_KEY,
  parseSiteAppearances,
  resolveSiteAppearance,
  type SiteAppearanceOverrides,
} from "../core/site-appearance";
import { VOCABULARY_KEY } from "../core/vocabulary";
import { createAnnotator } from "../dom/annotator";
import { createPageObserver } from "../dom/observer";
import { createSiteStore } from "../dom/site-store";
import { createAppearanceStore } from "../dom/appearance-store";
import { createSiteAppearanceStore } from "../dom/site-appearance-store";
import { applyFuriganaColor } from "../dom/furigana-color";
import { applyReadingStyle } from "../dom/reading-style";
import { applyHoverOnly } from "../dom/hover-only";
import { applyRevealAll, isEditableTarget } from "../dom/reveal-all";
import { createDictionaryTooltip } from "../dom/dictionary-tooltip";
import { createVocabularyStore } from "../dom/vocabulary-store";
import { extractContextSentence } from "../dom/context-sentence";

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_idle",
  main() {
    const hostname = location.hostname;
    if (!hostname) return;

    const store = createSiteStore(browser.storage.local);
    const appearanceStore = createAppearanceStore(browser.storage.local);
    const siteAppearanceStore = createSiteAppearanceStore(browser.storage.local);
    const vocabularyStore = createVocabularyStore(browser.storage.local);
    let enabled = false;
    let globalAppearance = { ...DEFAULT_APPEARANCE };
    let siteOverrides: SiteAppearanceOverrides = {};
    let appearance = resolveSiteAppearance(globalAppearance, siteOverrides);
    let revealAll = false;
    const setRevealAll = (next: boolean) => {
      if (next === revealAll) return;
      revealAll = next;
      applyRevealAll(document, revealAll);
    };
    const applyAppearance = () => {
      appearance = resolveSiteAppearance(globalAppearance, siteOverrides);
      applyFuriganaColor(document, appearance);
      applyReadingStyle(document, appearance.readingStyle, appearance.readingGap);
      applyHoverOnly(document, appearance.hoverOnly);
    };
    applyAppearance();

    const onRevealKeyDown = (event: KeyboardEvent) => {
      if (!enabled || event.key !== "Shift" || isEditableTarget(event.target)) return;
      setRevealAll(true);
    };
    const onRevealKeyUp = (event: KeyboardEvent) => {
      if (event.key === "Shift") setRevealAll(false);
    };
    const clearRevealAll = () => setRevealAll(false);
    window.addEventListener("keydown", onRevealKeyDown, true);
    window.addEventListener("keyup", onRevealKeyUp, true);
    window.addEventListener("blur", clearRevealAll);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearRevealAll();
    });
    let tokenizerFailed = false;
    async function tokenizeRemote(texts: string[]) {
      try {
        const request: TokenizeRequest = { type: TOKENIZE_MESSAGE, texts };
        const response: unknown = await browser.runtime.sendMessage(request);
        if (!isTokenizeResponse(response)) throw new Error("Tokenizer request failed");
        if (!response.ok) throw new Error(response.error ?? "Tokenizer request failed");
        return response.results;
      } catch (err) {
        tokenizerFailed = true;
        throw err;
      }
    }

    const remoteTokenizer: JapaneseTokenizer = {
      tokenize: async (text) => (await tokenizeRemote([text]))[0] ?? [],
      tokenizeBatch: (texts) => tokenizeRemote([...texts]),
    };
    const getTokenizer = () => Promise.resolve(remoteTokenizer);

    async function lookupDictionaryRemote(
      query: DictionaryLookupQuery,
    ): Promise<DictionaryLookupResult> {
      const response: unknown = await browser.runtime.sendMessage({
        type: DICTIONARY_LOOKUP_MESSAGE,
        ...query,
      });
      if (!isDictionaryLookupResponse(response) || !response.ok) {
        throw new Error("Dictionary lookup failed");
      }
      return { wordEntry: response.wordEntry, kanjiEntries: response.kanjiEntries };
    }

    const wordEntryCache = new Map<string, Promise<boolean>>();
    const annotator = createAnnotator(getTokenizer, {
      isActive: () => enabled,
      getReadingScript: () => appearance.readingScript,
      deferOffscreen: true,
      hasWordEntry: (word) => {
        const cached = wordEntryCache.get(word);
        if (cached) return cached;
        const lookup = (async () => {
          try {
            const result = await lookupDictionaryRemote({
              word,
              baseText: word,
              script: appearance.readingScript,
              wantsKanji: false,
            });
            return result.wordEntry !== null;
          } catch (err) {
            wordEntryCache.delete(word);
            console.warn("[ygana]", err);
            return false;
          }
        })();
        wordEntryCache.set(word, lookup);
        return lookup;
      },
    });
    const tooltip = createDictionaryTooltip({
      lookupDictionary: lookupDictionaryRemote,
      getShowIndividualKanji: () => appearance.showIndividualKanji,
      getTooltipPlacement: () => appearance.tooltipPlacement,
      getReadingScript: () => appearance.readingScript,
      getContextSentence: (ruby) => extractContextSentence(ruby, document),
      getSource: () => ({ title: document.title, url: location.href }),
      onLookup: browser.extension.inIncognitoContext
        ? undefined
        : (lookup, hoveredAt) => {
            void vocabularyStore.recordLookup(lookup, hoveredAt).catch((err: unknown) => {
              console.warn("[ygana]", err);
            });
          },
      isSaved: (word, reading) => vocabularyStore.isSaved(word, reading),
      saveLookup: (lookup, hoveredAt, decision) =>
        vocabularyStore.saveWord(
          { ...lookup, hoveredAt, savedAt: Date.now() },
          decision ? { decision } : {},
        ),
    });
    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;
      if (VOCABULARY_KEY in changes) tooltip.refreshSaved();
      let appearanceChanged = false;
      if (APPEARANCE_KEY in changes) {
        globalAppearance = parseAppearance(changes[APPEARANCE_KEY]?.newValue);
        appearanceChanged = true;
      }
      if (SITE_APPEARANCES_KEY in changes) {
        siteOverrides =
          parseSiteAppearances(changes[SITE_APPEARANCES_KEY]?.newValue)[hostname] ?? {};
        appearanceChanged = true;
      }
      if (!appearanceChanged) return;
      const previousScript = appearance.readingScript;
      applyAppearance();
      if (appearance.readingScript !== previousScript) {
        annotator.updateReadings(document.body ?? document);
      }
      tooltip.refresh();
    });
    const observer = createPageObserver((roots) => processRoots(roots), {
      isOwnedNode: (node) => annotator.isOwnedNode(node),
    });

    const processRoots = (roots: Iterable<Node>) => {
      if (tokenizerFailed) {
        tokenizerFailed = false;
        const root = document.body ?? document.documentElement;
        if (root) return annotator.processRoots([root]);
      }
      return annotator.processRoots(roots);
    };

    const applyEnabled = (nextEnabled: boolean) => {
      if (nextEnabled === enabled) return;
      enabled = nextEnabled;
      if (enabled) {
        observer.start();
        tooltip.start();
        if (document.body && containsJapanese(document.body.textContent ?? "")) {
          void processRoots([document.body]).catch((err) => console.warn("[ygana]", err));
        }
      } else {
        setRevealAll(false);
        tooltip.stop();
        observer.stop();
        annotator.removeAnnotations(document.body ?? document);
      }
    };

    const enabledReady = store.isEnabled(hostname).catch(() => true);
    const appearanceReady = appearanceStore.get().then(
      (loaded) => {
        globalAppearance = loaded;
        applyAppearance();
      },
      () => applyAppearance(),
    );
    const siteAppearanceReady = siteAppearanceStore.get(hostname).then(
      (loaded) => {
        siteOverrides = loaded;
        applyAppearance();
      },
      () => applyAppearance(),
    );
    const ready = Promise.all([enabledReady, appearanceReady, siteAppearanceReady]).then(
      ([initialEnabled]) => applyEnabled(initialEnabled),
    );

    browser.runtime.onMessage.addListener((message) => {
      if (!isSiteStateMessage(message) || message.hostname !== hostname) return;
      void ready.then(() => applyEnabled(message.enabled));
    });
  },
});
