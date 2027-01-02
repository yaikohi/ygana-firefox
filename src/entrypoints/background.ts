import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import {
  SITE_STATE_MESSAGE,
  actionTitleFor,
  badgeTextFor,
  hostnameFromUrl,
  isSiteSetMessage,
  type SiteStateMessage,
} from "../core/site-state";
import { createSiteStore } from "../dom/site-store";
import { loadKanjiDictionary, loadWordDictionary } from "../dom/dictionary-loader";
import {
  lookupDictionaries,
  isDictionaryLookupRequest,
  type DictionaryLookupResponse,
} from "../core/dictionary-lookup";
import type { KanjiDictionary, WordDictionary } from "../core/dictionary";
import { isTokenizeRequest, type TokenizeResponse } from "../core/tokenizer-protocol";
import {
  installFetchXmlHttpRequest,
  loadTokenizer,
  type JapaneseTokenizer,
} from "../core/tokenizer";

export default defineBackground(() => {
  installFetchXmlHttpRequest();
  const store = createSiteStore(browser.storage.local);

  let tokenizerPromise: Promise<JapaneseTokenizer> | null = null;
  function getTokenizer(): Promise<JapaneseTokenizer> {
    if (!tokenizerPromise) {
      const dictFile = browser.runtime.getURL("/dict/base.dat.gz");
      const dictRoot = dictFile.slice(0, dictFile.lastIndexOf("/") + 1);
      tokenizerPromise = loadTokenizer(dictRoot).catch((err: unknown) => {
        tokenizerPromise = null;
        throw err;
      });
    }
    return tokenizerPromise;
  }

  async function tokenize(texts: string[]): Promise<TokenizeResponse> {
    try {
      const tokenizer = await getTokenizer();
      const results = tokenizer.tokenizeBatch
        ? await tokenizer.tokenizeBatch(texts)
        : await Promise.all(texts.map((text) => Promise.resolve(tokenizer.tokenize(text))));
      return { ok: true, results: results.map((tokens) => [...tokens]) };
    } catch (err) {
      console.warn("[ygana]", err);
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  let wordDictionaryPromise: Promise<WordDictionary> | null = null;
  function getWordDictionary(): Promise<WordDictionary> {
    if (!wordDictionaryPromise) {
      wordDictionaryPromise = loadWordDictionary(
        browser.runtime.getURL("/data/jmdict.json.gz"),
      ).catch((err: unknown) => {
        wordDictionaryPromise = null;
        throw err;
      });
    }
    return wordDictionaryPromise;
  }

  let kanjiDictionaryPromise: Promise<KanjiDictionary> | null = null;
  function getKanjiDictionary(): Promise<KanjiDictionary> {
    if (!kanjiDictionaryPromise) {
      kanjiDictionaryPromise = loadKanjiDictionary(
        browser.runtime.getURL("/data/kanjidic2.json.gz"),
      ).catch((err: unknown) => {
        kanjiDictionaryPromise = null;
        throw err;
      });
    }
    return kanjiDictionaryPromise;
  }

  async function lookupDictionary(
    message: Parameters<typeof lookupDictionaries>[0],
  ): Promise<DictionaryLookupResponse> {
    const [wordResult, kanjiResult] = await Promise.allSettled([
      getWordDictionary(),
      message.wantsKanji ? getKanjiDictionary() : Promise.resolve(null),
    ]);
    if (wordResult.status === "rejected") console.warn("[ygana]", wordResult.reason);
    if (kanjiResult.status === "rejected") console.warn("[ygana]", kanjiResult.reason);
    const wordDictionary = wordResult.status === "fulfilled" ? wordResult.value : null;
    const kanjiDictionary = kanjiResult.status === "fulfilled" ? kanjiResult.value : null;
    if (wordDictionary === null && kanjiDictionary === null) return { ok: false };
    return { ok: true, ...lookupDictionaries(message, wordDictionary, kanjiDictionary) };
  }

  async function updateAction(tabId: number, hostname: string, enabled: boolean): Promise<void> {
    await browser.action.setBadgeText({ tabId, text: badgeTextFor(enabled) });
    await browser.action.setTitle({ tabId, title: actionTitleFor(hostname, enabled) });
  }

  async function refreshTab(tabId: number, url: string | undefined): Promise<void> {
    const hostname = hostnameFromUrl(url);
    if (!hostname) {
      await browser.action.setBadgeText({ tabId, text: "" });
      await browser.action.setTitle({ tabId, title: "Ygana" });
      return;
    }
    const enabled = await store.isEnabled(hostname);
    await updateAction(tabId, hostname, enabled);
  }

  async function refreshActiveTab(): Promise<void> {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id !== undefined) await refreshTab(tab.id, tab.url);
  }

  let toggleQueue: Promise<void> = Promise.resolve();

  function enqueueToggle(task: () => Promise<void>): Promise<void> {
    const run = toggleQueue.then(task, task);
    toggleQueue = run.catch(() => undefined);
    return run;
  }

  async function broadcastSiteState(
    hostname: string,
    enabled: boolean,
    extraTabId?: number,
  ): Promise<void> {
    const message: SiteStateMessage = {
      type: SITE_STATE_MESSAGE,
      hostname,
      enabled,
    };

    const tabs = await browser.tabs.query({});
    const targetIds = new Set<number>();
    if (extraTabId !== undefined) targetIds.add(extraTabId);
    for (const openTab of tabs) {
      if (openTab.id !== undefined && hostnameFromUrl(openTab.url) === hostname) {
        targetIds.add(openTab.id);
      }
    }

    await Promise.all(
      [...targetIds].map(async (tabId) => {
        await updateAction(tabId, hostname, enabled);
        try {
          await browser.tabs.sendMessage(tabId, message);
        } catch {
          return;
        }
      }),
    );
  }

  async function setSiteEnabled(hostname: string, enabled: boolean): Promise<void> {
    await store.setEnabled(hostname, enabled);
    await broadcastSiteState(hostname, enabled);
  }

  async function toggleActiveSite(): Promise<void> {
    await enqueueToggle(async () => {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      const hostname = hostnameFromUrl(tab?.url);
      if (!hostname) return;
      const enabled = await store.toggle(hostname);
      await broadcastSiteState(hostname, enabled);
    });
  }

  async function handleCommand(command: string): Promise<void> {
    if (command === "toggle-site") {
      await toggleActiveSite();
    } else if (command === "open-options") {
      await browser.runtime.openOptionsPage();
    }
  }

  browser.runtime.onInstalled.addListener(() =>
    refreshActiveTab().catch((err) => console.warn("[ygana]", err)),
  );
  browser.runtime.onStartup.addListener(() =>
    refreshActiveTab().catch((err) => console.warn("[ygana]", err)),
  );
  browser.tabs.onActivated.addListener(({ tabId }) =>
    browser.tabs
      .get(tabId)
      .then((tab) => refreshTab(tabId, tab.url))
      .catch((err) => console.warn("[ygana]", err)),
  );
  browser.windows.onFocusChanged.addListener(() =>
    refreshActiveTab().catch((err) => console.warn("[ygana]", err)),
  );
  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.url !== undefined || changeInfo.status === "complete") {
      return refreshTab(tabId, tab.url).catch((err) => console.warn("[ygana]", err));
    }
    return undefined;
  });

  browser.commands.onCommand.addListener((command) =>
    handleCommand(command).catch((err) => console.warn("[ygana]", err)),
  );

  browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (isTokenizeRequest(message)) {
      void tokenize(message.texts).then((response) => sendResponse(response));
      return true;
    }
    if (isDictionaryLookupRequest(message)) {
      void lookupDictionary(message).then((response) => sendResponse(response));
      return true;
    }
    if (!isSiteSetMessage(message)) return undefined;
    void enqueueToggle(() => setSiteEnabled(message.hostname, message.enabled)).then(
      () => sendResponse({ enabled: message.enabled }),
      () => sendResponse({ error: true }),
    );
    return true;
  });

  void refreshActiveTab().catch((err) => console.warn("[ygana]", err));
});
