export const GATEWAY_BASE = process.env.GLYPH_GATEWAY_URL ?? "http://gateway:8080";
export const GOVERNANCE_BASE = process.env.GLYPH_GOVERNANCE_URL ?? "http://governance:8080";
export const INDEXER_BASE = process.env.GLYPH_INDEXER_URL ?? "http://indexer:8080";

export type UpstreamResult = {
  ok: boolean;
  status: number;
  data: unknown;
};

type CacheEntry = { expiresAt: number; value: unknown };

const responseCache = new Map<string, CacheEntry>();

export function invalidateCache(key: string) {
  responseCache.delete(key);
}

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = responseCache.get(key);
  if (hit && hit.expiresAt > now) return hit.value as T;

  const value = await load();
  responseCache.set(key, { expiresAt: now + ttlMs, value });
  return value;
}

export async function upstream(
  base: string,
  path: string,
  init: RequestInit = {},
  timeoutMs = 6_000,
): Promise<UpstreamResult> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  try {
    const response = await fetch(`${base}${path}`, {
      ...init,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });

    const text = await response.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { message: text.slice(0, 400) };
      }
    }

    return { ok: response.ok, status: response.status, data };
  } catch (cause) {
    const detail =
      cause instanceof Error && cause.name === "TimeoutError"
        ? "upstream request timed out"
        : "upstream request failed";
    return { ok: false, status: 503, data: { error: "upstream_unavailable", detail } };
  }
}
