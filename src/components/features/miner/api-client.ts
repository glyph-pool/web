"use client";

import { failure, readFailure } from "./failure";
import type { ApiResult } from "./types";

export function redirectToLogin(): void {
  const path = `${window.location.pathname}${window.location.search}`;
  window.location.replace(`/login?redirectTo=${encodeURIComponent(path)}`);
}

type MutationOptions<T> = {
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  idempotencyKey?: string;
  parse: (value: unknown) => T | null;
};

/**
 * Mutate through the same-origin `/api` proxy. The browser sends its Origin
 * and Sec-Fetch-Site metadata, which the proxy forwards so the pool applies
 * its CSRF boundary to the real caller.
 */
export async function poolMutation<T>(
  path: string,
  options: MutationOptions<T>,
): Promise<ApiResult<T>> {
  const headers = new Headers({ accept: "application/json" });
  if (options.body !== undefined) headers.set("content-type", "application/json");
  if (options.idempotencyKey) headers.set("idempotency-key", options.idempotencyKey);

  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    return failure(503, "pool_unreachable");
  }

  if (response.status === 401) {
    redirectToLogin();
    return { ok: false, failure: await readFailure(response) };
  }

  if (!response.ok) {
    return { ok: false, failure: await readFailure(response) };
  }

  const payload: unknown = response.status === 204 ? null : await response.json().catch(() => null);
  let data: T | null;
  try {
    data = options.parse(payload);
  } catch {
    data = null;
  }
  if (data === null) return failure(502, "invalid_response");
  return { ok: true, data };
}
