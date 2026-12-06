import { NextResponse, type NextRequest } from "next/server";
import { isOpsHost, requireOpsViewer } from "@/lib/server/ops-auth";

const OPS_LOGIN = "/login?next=%2Fops";

function isOpsPath(pathname: string): boolean {
  return (
    pathname === "/ops" ||
    pathname.startsWith("/ops/") ||
    pathname === "/api/app/ops" ||
    pathname.startsWith("/api/app/ops/")
  );
}

function isSharedAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.svg" ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname.startsWith("/.well-known/")
  );
}

function isAuthPath(pathname: string): boolean {
  return (
    pathname === "/api/auth" ||
    pathname.startsWith("/api/auth/") ||
    pathname === "/login" ||
    pathname === "/signup"
  );
}

function forbiddenPage(): NextResponse {
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Operator access required</title></head><body style="margin:0;background:#f1f2ef;color:#111310;font:15px/1.6 ui-monospace,monospace"><main style="max-width:560px;margin:12vh auto;padding:0 24px"><p style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#62665f">Glyph Pool · ops</p><h1 style="font-size:32px;font-weight:500;letter-spacing:-.03em">Operator access required.</h1><p style="color:#62665f">This console is private. Sign in with an allowlisted operator account.</p><p><a href="${OPS_LOGIN}" style="color:#111310;text-underline-offset:.22em">Operator sign in →</a></p></main></body></html>`;
  return new NextResponse(body, {
    status: 403,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}

function forbiddenJson(): NextResponse {
  return NextResponse.json(
    { error: "ops_forbidden" },
    {
      status: 403,
      headers: { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" },
    },
  );
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const opsHost = isOpsHost(request.headers);

  if (!opsHost) {
    if (isOpsPath(pathname)) {
      return new NextResponse("Not found", {
        status: 404,
        headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex" },
      });
    }
    return NextResponse.next();
  }

  if (isSharedAsset(pathname) || isAuthPath(pathname)) {
    return NextResponse.next();
  }

  const wantsPage = pathname === "/" || pathname === "/ops" || pathname.startsWith("/ops/");
  const wantsApi = pathname === "/api/app/ops" || pathname.startsWith("/api/app/ops/");

  if (!wantsPage && !wantsApi) {
    return new NextResponse("Not found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex" },
    });
  }

  const auth = await requireOpsViewer(request.headers);
  if (!auth.ok) {
    return wantsApi ? forbiddenJson() : forbiddenPage();
  }

  if (pathname === "/") {
    return NextResponse.rewrite(new URL("/ops", request.url));
  }

  return NextResponse.next();
}
