import type { Token } from "./annotate";

export const TOKENIZE_MESSAGE = "ygana:tokenize";

export interface TokenizeRequest {
  type: typeof TOKENIZE_MESSAGE;
  texts: string[];
}

export type TokenizeResponse = { ok: true; results: Token[][] } | { ok: false; error?: string };

function isToken(value: unknown): value is Token {
  if (!value || typeof value !== "object") return false;
  const token = value as Record<string, unknown>;
  return typeof token.surface_form === "string";
}

function isTokenList(value: unknown): value is Token[] {
  return Array.isArray(value) && value.every(isToken);
}

export function isTokenizeRequest(value: unknown): value is TokenizeRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Partial<TokenizeRequest>;
  return (
    request.type === TOKENIZE_MESSAGE &&
    Array.isArray(request.texts) &&
    request.texts.every((text) => typeof text === "string")
  );
}

export function isTokenizeResponse(value: unknown): value is TokenizeResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as { ok?: unknown; results?: unknown; error?: unknown };
  if (response.ok === false)
    return response.error === undefined || typeof response.error === "string";
  return (
    response.ok === true && Array.isArray(response.results) && response.results.every(isTokenList)
  );
}
