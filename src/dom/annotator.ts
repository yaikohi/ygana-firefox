import { collectKanaCandidates, planTextRun, type Segment, type Token } from "../core/annotate";
import type { ReadingScript } from "../core/appearance";
import { containsJapanese, containsKanji, toHiragana, toKatakana } from "../core/kanji";
import type { JapaneseTokenizer } from "../core/tokenizer";
import { isExcluded } from "./excluded";

interface Annotator {
  processRoots(roots: Iterable<Node>): Promise<void>;
  removeAnnotations(root?: ParentNode): void;
  updateReadings(root?: ParentNode): void;
  isOwnedNode(node: Node): boolean;
}

interface AnnotatorOptions {
  isActive?: () => boolean;
  getReadingScript?: () => ReadingScript;
  hasWordEntry?: (word: string) => Promise<boolean>;
  deferOffscreen?: boolean;
}

interface PreparedGroup {
  group: Text[];
  snapshot: string[];
  joined: string;
}

function convertReading(text: string, script: ReadingScript): string {
  return script === "katakana" ? toKatakana(text) : toHiragana(text);
}

const BLOCK_TAGS = new Set([
  "address",
  "article",
  "aside",
  "audio",
  "blockquote",
  "body",
  "br",
  "button",
  "canvas",
  "dd",
  "details",
  "dialog",
  "div",
  "dl",
  "dt",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hgroup",
  "hr",
  "iframe",
  "img",
  "li",
  "main",
  "nav",
  "ol",
  "p",
  "pre",
  "section",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "tr",
  "ul",
  "video",
]);

function isBlockBoundary(element: Element): boolean {
  return BLOCK_TAGS.has(element.tagName.toLowerCase());
}

const BATCH_SIZE = 12;
const DEFER_THRESHOLD = 80;
const VIEWPORT_MARGIN = 300;

function isFlexOrGridContainer(element: Element | null): boolean {
  let current = element;
  while (current) {
    const view = current.ownerDocument.defaultView;
    if (!view) return false;
    const display = view.getComputedStyle(current).display;
    if (display === "contents") {
      current = current.parentElement;
      continue;
    }
    return (
      display === "flex" ||
      display === "inline-flex" ||
      display === "grid" ||
      display === "inline-grid"
    );
  }
  return false;
}

export function createAnnotator(
  getTokenizer: () => Promise<JapaneseTokenizer>,
  options: AnnotatorOptions = {},
): Annotator {
  const seen = new WeakMap<Text, string>();
  const owned = new WeakSet<Node>();
  const isActive = options.isActive ?? (() => true);
  const getReadingScript = options.getReadingScript ?? (() => "hiragana");
  const pendingGroups = new Map<Element, Text[][]>();
  let visibilityObserver: IntersectionObserver | null = null;

  function nearViewport(element: Element | null): boolean {
    if (!element) return true;
    const view = element.ownerDocument.defaultView;
    if (!view) return true;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0 && rect.top === 0 && rect.bottom === 0) return true;
    return rect.bottom >= -VIEWPORT_MARGIN && rect.top <= view.innerHeight + VIEWPORT_MARGIN;
  }

  function observeDeferred(group: Text[]): void {
    const element = group[0]?.parentElement;
    if (!element) return;
    const existing = pendingGroups.get(element);
    if (existing) {
      existing.push(group);
      return;
    }
    if (typeof IntersectionObserver === "undefined") {
      void processGroupList([group]);
      return;
    }
    pendingGroups.set(element, [group]);
    if (!visibilityObserver) {
      visibilityObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const groups = pendingGroups.get(entry.target) ?? [];
            pendingGroups.delete(entry.target);
            visibilityObserver?.unobserve(entry.target);
            if (groups.length > 0) void processGroupList(groups);
          }
        },
        { rootMargin: `${VIEWPORT_MARGIN}px 0px` },
      );
    }
    visibilityObserver.observe(element);
  }

  function makeRuby(surface: string, reading: string, word?: string): HTMLElement {
    const ruby = document.createElement("ruby");
    ruby.className = "ygana-ruby";
    ruby.setAttribute("tabindex", "0");
    if (word) ruby.setAttribute("data-ygana-word", word);
    const surfaceText = document.createTextNode(surface);
    const rt = document.createElement("rt");
    const readingText = document.createTextNode(reading);
    owned.add(ruby);
    owned.add(surfaceText);
    owned.add(rt);
    owned.add(readingText);
    ruby.append(surfaceText);
    rt.append(readingText);
    ruby.append(rt);
    return ruby;
  }

  function makeKana(text: string, word: string): HTMLElement {
    const kana = document.createElement("span");
    kana.className = "ygana-kana";
    kana.setAttribute("tabindex", "0");
    if (word !== text) kana.setAttribute("data-ygana-word", word);
    const textNode = document.createTextNode(text);
    owned.add(kana);
    owned.add(textNode);
    kana.append(textNode);
    return kana;
  }

  function collectGroups(root: Node): Text[][] {
    const groups: Text[][] = [];
    let current: Text[] | null = null;

    const flush = () => {
      if (current && current.length > 0) groups.push(current);
      current = null;
    };

    const walk = (node: Node): void => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node as Text;
        if (isExcluded(text) || owned.has(text)) {
          flush();
          return;
        }
        current ??= [];
        current.push(text);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE)
        return;
      if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as Element;
        if (isExcluded(element) || owned.has(element)) {
          flush();
          return;
        }
        if (isBlockBoundary(element)) {
          flush();
          for (const child of element.childNodes) walk(child);
          flush();
          return;
        }
      }
      for (const child of node.childNodes) walk(child);
    };

    walk(root);
    flush();
    return groups;
  }

  function replaceWithSegments(
    node: Text,
    segments: readonly Segment[],
    flexCache: WeakMap<Element, boolean>,
  ): void {
    const fragment = document.createDocumentFragment();
    const parent = node.parentElement;
    let wrap = parent ? flexCache.get(parent) : undefined;
    if (wrap === undefined) {
      wrap = isFlexOrGridContainer(parent);
      if (parent) flexCache.set(parent, wrap);
    }
    const wrapper = wrap ? document.createElement("span") : null;
    const container: ParentNode = wrapper ?? fragment;
    if (wrapper) {
      wrapper.className = "ygana-run";
      owned.add(wrapper);
    }
    for (const segment of segments) {
      if (segment.kind === "ruby") {
        container.append(makeRuby(segment.text, segment.reading, segment.word));
      } else if (segment.kind === "kana") {
        container.append(makeKana(segment.text, segment.word));
      } else {
        const textNode = document.createTextNode(segment.text);
        seen.set(textNode, segment.text);
        owned.add(textNode);
        container.append(textNode);
      }
    }
    if (wrapper) fragment.append(wrapper);
    node.parentNode?.replaceChild(fragment, node);
  }

  function forgetGroup(group: Text[], snapshot: string[]): void {
    for (let i = 0; i < group.length; i++) {
      const node = group[i]!;
      if (seen.get(node) === snapshot[i]) seen.delete(node);
    }
  }

  function hasAnnotatableText(text: string): boolean {
    return containsKanji(text) || (options.hasWordEntry !== undefined && containsJapanese(text));
  }

  function prepareGroup(group: Text[]): PreparedGroup | null {
    if (!isActive()) return null;
    const snapshot = group.map((node) => node.nodeValue ?? "");
    if (group.every((node, index) => seen.get(node) === snapshot[index])) return null;
    const joined = snapshot.join("");
    if (!hasAnnotatableText(joined)) return null;
    for (let i = 0; i < group.length; i++) seen.set(group[i]!, snapshot[i]!);
    return { group, snapshot, joined };
  }

  async function applyPrepared(
    prepared: PreparedGroup,
    tokens: readonly Token[],
    flexCache: WeakMap<Element, boolean>,
  ): Promise<void> {
    const { group, snapshot } = prepared;
    try {
      let hasKanaEntry: ((word: string) => boolean) | undefined;
      if (options.hasWordEntry) {
        const candidates = collectKanaCandidates(tokens);
        if (candidates.length > 0) {
          const resolved = new Map<string, boolean>();
          await Promise.all(
            candidates.map(async (candidate) => {
              let exists = false;
              try {
                exists = await options.hasWordEntry!(candidate);
              } catch {
                exists = false;
              }
              resolved.set(candidate, exists);
            }),
          );
          if (!isActive()) {
            forgetGroup(group, snapshot);
            return;
          }
          hasKanaEntry = (word) => resolved.get(word) === true;
        }
      }
      const plans = planTextRun(snapshot, tokens, getReadingScript(), hasKanaEntry);
      for (let i = 0; i < group.length; i++) {
        if (!isActive()) {
          forgetGroup(group, snapshot);
          return;
        }
        const node = group[i]!;
        const plan = plans[i];
        if (!plan || node.nodeValue !== snapshot[i]) continue;
        replaceWithSegments(node, plan, flexCache);
      }
    } catch (err) {
      forgetGroup(group, snapshot);
      throw err;
    }
  }

  async function processGroupList(groups: Text[][]): Promise<void> {
    for (let start = 0; start < groups.length; start += BATCH_SIZE) {
      const chunk = groups.slice(start, start + BATCH_SIZE);
      const prepared: PreparedGroup[] = [];
      for (const group of chunk) {
        const item = prepareGroup(group);
        if (item) prepared.push(item);
      }
      if (prepared.length === 0) continue;
      try {
        const tokenizer = await getTokenizer();
        if (!isActive()) {
          for (const item of prepared) forgetGroup(item.group, item.snapshot);
          return;
        }
        let tokenLists: readonly (readonly Token[])[];
        if (tokenizer.tokenizeBatch && prepared.length > 1) {
          tokenLists = await tokenizer.tokenizeBatch(prepared.map((item) => item.joined));
        } else {
          tokenLists = await Promise.all(
            prepared.map((item) => Promise.resolve(tokenizer.tokenize(item.joined))),
          );
        }
        if (!isActive()) {
          for (const item of prepared) forgetGroup(item.group, item.snapshot);
          return;
        }
        const flexCache = new WeakMap<Element, boolean>();
        for (let index = 0; index < prepared.length; index++) {
          try {
            await applyPrepared(prepared[index]!, tokenLists[index] ?? [], flexCache);
          } catch (err) {
            console.warn("[ygana]", err);
          }
        }
      } catch (err) {
        for (const item of prepared) forgetGroup(item.group, item.snapshot);
        console.warn("[ygana]", err);
      }
    }
  }

  function expandRoot(root: Node): Node {
    const isBlockRoot = (node: Node): node is Element =>
      node.nodeType === Node.ELEMENT_NODE && isBlockBoundary(node as Element);
    if (root.nodeType === Node.TEXT_NODE) {
      let element = root.parentElement;
      while (element && !isBlockBoundary(element) && element.parentElement) {
        element = element.parentElement;
      }
      return element ?? root;
    }
    if (root.nodeType === Node.ELEMENT_NODE) {
      if (isBlockRoot(root)) return root;
      let ancestor = root.parentElement;
      while (ancestor && !isBlockBoundary(ancestor) && ancestor.parentElement) {
        ancestor = ancestor.parentElement;
      }
      return ancestor ?? root;
    }
    return root;
  }

  function normalizeRoots(roots: Iterable<Node>): Node[] {
    const expanded: Node[] = [];
    const unique = new Set<Node>();
    for (const root of roots) {
      if (isExcluded(root)) continue;
      const candidate = expandRoot(root);
      if (unique.has(candidate)) continue;
      unique.add(candidate);
      expanded.push(candidate);
    }
    return expanded.filter(
      (root) => !expanded.some((other) => other !== root && other.contains(root)),
    );
  }

  async function processRoots(roots: Iterable<Node>): Promise<void> {
    const groups: Text[][] = [];
    const scheduled = new Set<Text>();
    for (const root of normalizeRoots(roots)) {
      for (const group of collectGroups(root)) {
        if (group.some((node) => scheduled.has(node))) continue;
        const joined = group.map((node) => node.nodeValue ?? "").join("");
        if (!hasAnnotatableText(joined)) continue;
        for (const node of group) scheduled.add(node);
        groups.push(group);
      }
    }
    const ready: Text[][] = [];
    const defer = options.deferOffscreen && groups.length > DEFER_THRESHOLD;
    for (const group of groups) {
      if (defer && !nearViewport(group[0]?.parentElement ?? null)) {
        observeDeferred(group);
      } else {
        ready.push(group);
      }
    }
    if (ready.length > 0) await processGroupList(ready);
  }

  function removeAnnotations(root: ParentNode = document): void {
    visibilityObserver?.disconnect();
    visibilityObserver = null;
    pendingGroups.clear();
    const parents = new Set<Node>();
    for (const ruby of root.querySelectorAll("ruby.ygana-ruby")) {
      let surface = "";
      for (const child of ruby.childNodes) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          const tag = (child as Element).tagName.toLowerCase();
          if (tag === "rt" || tag === "rp") continue;
        }
        surface += child.textContent ?? "";
      }
      const parent = ruby.parentNode;
      if (!parent) continue;
      parent.replaceChild(document.createTextNode(surface), ruby);
      parents.add(parent);
    }
    for (const kana of root.querySelectorAll("span.ygana-kana")) {
      const parent = kana.parentNode;
      if (!parent) continue;
      parent.replaceChild(document.createTextNode(kana.textContent ?? ""), kana);
      parents.add(parent);
    }
    for (const run of root.querySelectorAll("span.ygana-run")) {
      const parent = run.parentNode;
      if (!parent) continue;
      while (run.firstChild) parent.insertBefore(run.firstChild, run);
      parent.removeChild(run);
      parents.add(parent);
    }
    for (const parent of parents) {
      parent.normalize();
      for (const child of parent.childNodes) owned.delete(child);
    }
  }

  function updateReadings(root: ParentNode = document): void {
    const script = getReadingScript();
    for (const rt of root.querySelectorAll("ruby.ygana-ruby rt")) {
      rt.textContent = convertReading(rt.textContent ?? "", script);
    }
  }

  return {
    processRoots,
    removeAnnotations,
    updateReadings,
    isOwnedNode: (node) => owned.has(node),
  };
}
