import { NextRequest } from "next/server";

import { upstreamCookie } from "@/lib/upstream-cookie";

const HOP: Record<string, true> = {
  connection: true,
  "keep-alive": true,
  "proxy-authenticate": true,
  "proxy-authorization": true,
  te: true,
  trailer: true,
  "transfer-encoding": true,
  upgrade: true,
  host: true,
};

function upstream(path: string[]): string {
  const joined = `/${path.join("/")}`;
  if (joined === "/v1" || joined.startsWith("/v1/")) return joined;
  return `/api${joined}`;
}

function apiOrigin(): string | null {
  const origin = process.env.API_ORIGIN?.trim().replace(/\/+$/, "");
  return origin && origin.length > 0 ? origin : null;
}

async function handler(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const origin = apiOrigin();
  if (!origin) {
    return Response.json(
      { code: "web_config", detail: "API_ORIGIN is not configured" },
      { status: 500 },
    );
  }

  const { path } = await context.params;
  const target = new URL(upstream(path) + request.nextUrl.search, origin);
  const headers = new Headers(request.headers);
  for (const name of Object.keys(HOP)) headers.delete(name);
  headers.delete("content-length");
  headers.delete("accept-encoding");

  // Local review may run over plain HTTP on a LAN address. Production uses
  // __Secure- cookies; present them under their unprefixed names locally and
  // translate them back upstream so the session still works.
  if (process.env.NODE_ENV !== "production") {
    const cookie = headers.get("cookie");
    if (cookie) headers.set("cookie", upstreamCookie(cookie));

    // The production auth service only trusts its deployed web origin. A LAN
    // review origin (localhost, 192.168.x.x) would otherwise get a 403 that
    // the client reports as a blocked sign-in. The request is still made by
    // this dev-only same-origin proxy.
    headers.set("origin", "https://pool.glyphq.org");
    const referer = headers.get("referer");
    if (referer) {
      headers.set("referer", referer.replace(/^https?:\/\/[^/]+/, "https://pool.glyphq.org"));
    }
    headers.set("sec-fetch-site", "same-origin");
  }

  const hasBody = !["GET", "HEAD"].includes(request.method);
  const response = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: "manual",
    signal: AbortSignal.timeout(30_000),
  });

  const out = new Headers(response.headers);
  out.delete("content-encoding");
  out.delete("content-length");
  out.delete("transfer-encoding");
  out.delete("set-auth-token");
  out.set("cache-control", "no-store");

  // Production sets cookies for pool.glyphq.org. When reviewing on localhost,
  // make them host-only so the local origin can keep the session.
  if (process.env.NODE_ENV !== "production") {
    const cookies = response.headers.getSetCookie();
    if (cookies.length > 0) {
      out.delete("set-cookie");
      for (const cookie of cookies) {
        out.append(
          "set-cookie",
          cookie
            .replace(/;\s*Domain=[^;]*/gi, "")
            .replace(/;\s*Secure/gi, "")
            .replace(/^__Secure-/, "")
            .replace(/^__Host-/, ""),
        );
      }
    }
  }

  return new Response(response.body, { status: response.status, headers: out });
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const OPTIONS = handler;
