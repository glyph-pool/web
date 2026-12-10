import { cookies } from "next/headers";

import { upstreamCookie } from "@/lib/upstream-cookie";

import { failure, readFailure } from "./failure";
import type { ApiResult } from "./types";

const API_ORIGIN = process.env.API_ORIGIN?.replace(/\/+$/, "");
const REQUEST_TIMEOUT_MS = 8_000;

type GetOptions = {
  /** Statuses whose body is still a valid response, such as 409 integrity. */
  acceptStatus?: number[];
};

/**
 * Read from the pool as the signed-in browser. Runs only on the server, in a
 * dynamic request scope, and always forwards the session cookie.
 */
export async function poolGet<T>(
  path: string,
  parse: (value: unknown) => T | null,
  options: GetOptions = {},
): Promise<ApiResult<T>> {
  if (!API_ORIGIN) return failure(500, "web_config");

  const cookie = upstreamCookie((await cookies()).toString());
  const headers = new Headers({ accept: "application/json" });
  if (cookie) headers.set("cookie", cookie);

  let response: Response;
  try {
    response = await fetch(`${API_ORIGIN}${path}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return failure(503, "pool_unreachable");
  }

  if (!response.ok && !options.acceptStatus?.includes(response.status)) {
    return { ok: false, failure: await readFailure(response) };
  }

  const payload: unknown = response.status === 204 ? null : await response.json().catch(() => null);
  let data: T | null;
  try {
    data = parse(payload);
  } catch {
    data = null;
  }
  if (data === null) return failure(502, "invalid_response");
  return { ok: true, data };
}
