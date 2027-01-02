import { builder } from "kuromoji";
import type { Token } from "./annotate";

export interface JapaneseTokenizer {
  tokenize(text: string): readonly Token[] | Promise<readonly Token[]>;
  tokenizeBatch?(texts: readonly string[]): Promise<readonly (readonly Token[])[]>;
}

class FetchXmlHttpRequest {
  status = 0;
  statusText = "";
  responseType = "";
  response: ArrayBuffer | null = null;
  onload: (() => void) | null = null;
  onerror: ((error?: unknown) => void) | null = null;
  private url = "";

  open(_method: string, url: string): void {
    this.url = url;
  }

  send(): void {
    fetch(this.url).then(
      async (response) => {
        if (!response.ok) {
          this.status = response.status;
          this.statusText = response.statusText;
          this.onerror?.(new Error(response.statusText));
          return;
        }
        const buffer = await response.arrayBuffer();
        this.status = response.status;
        this.statusText = response.statusText;
        this.response = buffer;
        this.onload?.();
      },
      (error: unknown) => this.onerror?.(error),
    );
  }
}

export function installFetchXmlHttpRequest(): void {
  if (typeof globalThis.XMLHttpRequest !== "undefined") return;
  (globalThis as unknown as { XMLHttpRequest: unknown }).XMLHttpRequest = FetchXmlHttpRequest;
}

export function loadTokenizer(dicPath: string): Promise<JapaneseTokenizer> {
  return new Promise((resolve, reject) => {
    builder({ dicPath }).build((err, tokenizer) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({
        tokenize: (text) => tokenizer.tokenize(text),
        tokenizeBatch: (texts) => Promise.resolve(texts.map((text) => tokenizer.tokenize(text))),
      });
    });
  });
}
