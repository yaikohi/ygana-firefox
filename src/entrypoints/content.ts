import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import "../styles/content.css";
import { containsJapanese } from "../core/kanji";
import { lookupWordEntry } from "../core/dictionary";
import { loadTokenizer } from "../core/tokenizer";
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
import { loadKanjiDictionary, loadWordDictionary } from "../dom/dictionary-loader";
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
    let tokenizerPromise: ReturnType<typeof loadTokenizer> | null = null;
    let tokenizerFailed = false;

    const getTokenizer = () => {
      if (!tokenizerPromise) {
        const dictFile = browser.runtime.getURL("/dict/base.dat.gz");
        const load = loadTokenizer(dictFile.slice(0, dictFile.lastIndexOf("/") + 1));
        tokenizerPromise = load.then(
          (tokenizer) => {
            if (tokenizerFailed) {
              tokenizerFailed = false;
              const root = document.body ?? document.documentElement;
              if (root) {
                void annotator.processRoots([root]).catch((err) => console.warn("[ygana]", err));
              }
            }
            return tokenizer;
          },
          (err: unknown) => {
            tokenizerFailed = true;
            throw err;
          },
        );
      }
      return tokenizerPromise;
    };

    let dictionaryPromise: ReturnType<typeof loadKanjiDictionary> | null = null;
    const getDictionary = () => {
      if (!dictionaryPromise) {
        const load = loadKanjiDictionary(browser.runtime.getURL("/data/kanjidic2.json.gz"));
        dictionaryPromise = load.catch((err: unknown) => {
          dictionaryPromise = null;
          throw err;
        });
      }
      return dictionaryPromise;
    };
    let wordDictionaryPromise: ReturnType<typeof loadWordDictionary> | null = null;
    const getWordDictionary = () => {
      if (!wordDictionaryPromise) {
        const load = loadWordDictionary(browser.runtime.getURL("/data/jmdict.json.gz"));
        wordDictionaryPromise = load.catch((err: unknown) => {
          wordDictionaryPromise = null;
          throw err;
        });
      }
      return wordDictionaryPromise;
    };
    const annotator = createAnnotator(getTokenizer, {
      isActive: () => enabled,
      getReadingScript: () => appearance.readingScript,
      hasWordEntry: async (word) => {
        try {
          return lookupWordEntry(word, await getWordDictionary()) !== null;
        } catch (err) {
          console.warn("[ygana]", err);
          return false;
        }
      },
    });
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getShowIndividualKanji: () => appearance.showIndividualKanji,
      getTooltipPlacement: () => appearance.tooltipPlacement,
      getReadingScript: () => appearance.readingScript,
      getContextSentence: (ruby) => extractContextSentence(ruby, document),
      getSource: () => ({ title: document.title, url: location.href }),
      onLookup: (lookup, hoveredAt) => {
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
      if (tokenizerFailed) tokenizerPromise = null;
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
