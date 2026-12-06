import { Elysia, t } from "elysia";
import {
  cached,
  GATEWAY_BASE,
  GOVERNANCE_BASE,
  INDEXER_BASE,
  invalidateCache,
  upstream,
  type UpstreamResult,
} from "@/lib/server/upstream";
import { getReleaseMetadata } from "@/lib/server/releases";
import { collectPoolActivity } from "@/lib/server/activity";

function passThrough(
  set: { status?: number | string; headers: Record<string, string | number | undefined> },
  result: UpstreamResult,
  fallbackError: string,
) {
  set.status = result.status;
  set.headers["cache-control"] = "no-store";
  if (!result.ok) {
    const data = result.data;
    const upstreamError =
      typeof data === "object" && data !== null && "error" in data && typeof data.error === "string"
        ? data.error
        : null;
    const upstreamDetail =
      typeof data === "object" && data !== null && "detail" in data && typeof data.detail === "string"
        ? data.detail
        : typeof data === "object" && data !== null && "message" in data && typeof data.message === "string"
          ? data.message
          : "upstream did not answer";
    return {
      error: upstreamError ?? fallbackError,
      detail: upstreamDetail,
    };
  }
  return result.data ?? {};
}

export const appApi = new Elysia({ prefix: "/api/app" })
  .get("/health", () => ({
    ok: true,
    service: "glyph-pool-web",
    runtime: "nodejs",
    checkedAt: new Date().toISOString(),
  }))
  .get("/pool/summary", async ({ set }) => {
    const result = await cached("pool-summary", 6_000, () =>
      upstream(GATEWAY_BASE, "/v1/pool/summary", {}, 5_000),
    );
    set.headers["cache-control"] = "no-store";
    return passThrough(set, result, "pool_summary_unavailable");
  })
  .get("/inventory", async ({ set }) => {
    const result = await cached("inventory", 12_000, () =>
      upstream(INDEXER_BASE, "/v1/indexer/inventory", {}, 6_000),
    );
    set.headers["cache-control"] = "no-store";
    return passThrough(set, result, "inventory_unavailable");
  })
  .get("/pool/activity", async ({ set }) => {
    set.headers["cache-control"] = "no-store";
    return cached("pool-activity", 5_000, collectPoolActivity);
  })
  .get("/governance/proposals", async ({ set }) => {
    const result = await cached("proposals", 20_000, () =>
      upstream(GOVERNANCE_BASE, "/v1/governance/proposals", {}, 6_000),
    );
    set.headers["cache-control"] = "no-store";
    return passThrough(set, result, "proposals_unavailable");
  })
  .get("/governance/proposals/:id/tally", async ({ params, set }) => {
    const id = encodeURIComponent(params.id);
    const result = await cached(`tally:${id}`, 8_000, () =>
      upstream(GOVERNANCE_BASE, `/v1/governance/proposals/${id}/tally`, {}, 6_000),
    );
    set.headers["cache-control"] = "no-store";
    return passThrough(set, result, "tally_unavailable");
  })
  .post(
    "/governance/proposals/:id/ballot",
    async ({ params, body, request, set }) => {
      const id = encodeURIComponent(params.id);
      const cookie = request.headers.get("cookie");
      const headers = new Headers({ "content-type": "application/json" });
      if (cookie) headers.set("cookie", cookie);

      const result = await upstream(
        GOVERNANCE_BASE,
        `/v1/governance/proposals/${id}/ballot`,
        {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        },
        8_000,
      );

      invalidateCache(`tally:${id}`);
      set.headers["cache-control"] = "no-store";
      return passThrough(set, result, "ballot_not_recorded");
    },
    {
      body: t.Object({
        choice: t.Union([t.Literal("yes"), t.Literal("no"), t.Literal("abstain")]),
        rationale: t.Optional(t.String({ maxLength: 2000 })),
      }),
    },
  )
  .get("/downloads", async ({ set }) => {
    set.headers["cache-control"] = "no-store";
    return getReleaseMetadata();
  })
  .onError(({ code, set, error }) => {
    if (code === "VALIDATION") {
      set.status = 400;
      return { error: "invalid_request", detail: error.message };
    }
    if (code === "NOT_FOUND") {
      set.status = 404;
      return { error: "not_found" };
    }
    set.status = 500;
    return { error: "internal_error" };
  });

