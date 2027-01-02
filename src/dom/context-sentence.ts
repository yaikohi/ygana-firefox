const BLOCK_SELECTOR =
  "p, li, dd, dt, td, th, blockquote, figcaption, h1, h2, h3, h4, h5, h6, article, section, div";

const SKIP_TAGS = new Set(["rt", "rp", "script", "style", "noscript"]);

function visibleText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const element = node as Element;
  if (element.hasAttribute("data-ygana-tooltip")) return "";
  if (SKIP_TAGS.has(element.tagName.toLowerCase())) return "";
  let text = "";
  for (const child of element.childNodes) text += visibleText(child);
  return text;
}

function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function textBefore(target: Node, block: Node): string {
  let result = "";
  let found = false;
  const walk = (node: Node): void => {
    if (found) return;
    if (node === target) {
      found = true;
      return;
    }
    if (node.nodeType === Node.TEXT_NODE) {
      result += node.textContent ?? "";
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as Element;
    if (element.hasAttribute("data-ygana-tooltip")) return;
    if (SKIP_TAGS.has(element.tagName.toLowerCase())) return;
    for (const child of element.childNodes) walk(child);
  };
  walk(block);
  return found ? result : "";
}

function rubyBase(ruby: Element): string {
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

function trimAround(text: string, index: number, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const half = Math.floor((maxLength - 1) / 2);
  let start = Math.max(0, index - half);
  let end = Math.min(text.length, start + maxLength);
  start = Math.max(0, end - maxLength);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

export function extractContextSentence(ruby: HTMLElement, doc: Document): string {
  const block =
    ruby.closest(BLOCK_SELECTOR) ?? ruby.parentElement ?? doc.body ?? doc.documentElement;
  if (!block) return "";
  const text = normalize(visibleText(block));
  if (!text) return "";
  const surface = normalize(rubyBase(ruby));
  const word = normalize(ruby.getAttribute("data-ygana-word") ?? "");
  const prefix = normalize(`${textBefore(ruby, block)}${rubyBase(ruby)}`);
  let rubyIndex = surface ? prefix.length - surface.length : -1;
  if (rubyIndex < 0 || text.slice(rubyIndex, rubyIndex + surface.length) !== surface) {
    rubyIndex = surface ? text.indexOf(surface, Math.max(0, rubyIndex)) : -1;
  }
  const searchFrom = rubyIndex >= 0 ? rubyIndex : 0;
  const candidates = [surface, word].filter((value) => value.length > 0);
  let index = -1;
  for (const candidate of candidates) {
    const found = text.indexOf(candidate, searchFrom);
    if (found >= 0 && (index < 0 || found < index)) index = found;
  }
  if (index < 0 && rubyIndex >= 0) index = rubyIndex;
  if (index < 0) return trimAround(text, 0, 300);
  const delimiters = "。！？!?";
  let start = 0;
  for (let i = index - 1; i >= 0; i--) {
    const char = text[i];
    if (delimiters.includes(char ?? "")) {
      start = i + 1;
      break;
    }
  }
  let end = text.length;
  for (let i = index; i < text.length; i++) {
    const char = text[i];
    if (delimiters.includes(char ?? "")) {
      end = i + 1;
      break;
    }
  }
  const sentence = text.slice(start, end).trim();
  return trimAround(sentence, Math.max(0, index - start), 300);
}
