const KANJI = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3005]/;
const KANJI_GLOBAL = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3005]/g;
const JAPANESE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3005]/;
const KANA_ONLY = /^[\u3040-\u309f\u30a0-\u30ff]+$/;

export function containsKanji(text: string): boolean {
  return KANJI.test(text);
}

export function isKanaOnly(text: string): boolean {
  return KANA_ONLY.test(text);
}

export function extractKanji(text: string): string[] {
  return text.match(KANJI_GLOBAL) ?? [];
}

export function containsJapanese(text: string): boolean {
  return JAPANESE.test(text);
}

export function toHiragana(text: string): string {
  return text.replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

export function toKatakana(text: string): string {
  return text.replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60));
}
