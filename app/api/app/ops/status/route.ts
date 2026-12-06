import { NextResponse } from "next/server";
import { isOpsHost, requestHost, requireOpsViewer } from "@/lib/server/ops-auth";
import { loadOpsStatus } from "@/lib/server/ops";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

const NO_STORE = {
  "cache-control": "no-store",
  "x-robots-tag": "noindex, nofollow",
} as const;

function denied(status: number): NextResponse {
  return NextResponse.json(
    { error: status === 404 ? "not_found" : "ops_forbidden" },
    { status, headers: NO_STORE },
  );
}

export async function GET(request: Request) {
  if (!isOpsHost(request.headers)) return denied(404);

  const auth = await requireOpsViewer(request.headers);
  if (!auth.ok) return denied(403);

  const status = await loadOpsStatus(auth.viewer, requestHost(request.headers));
  return NextResponse.json(status, { headers: NO_STORE });
}
