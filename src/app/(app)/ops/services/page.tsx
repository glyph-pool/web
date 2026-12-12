import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { HudPanel, PixelPageHeader, StatusBadge } from "@/components/app/hud";
import { AppPageLoading } from "@/components/features/miner/app-loading";
import { fetchOperatorStatus } from "@/components/features/ops/status.server";
import { OpsSectionNav } from "@/components/features/ops/ops-section-nav";
import { Button } from "@/components/ui/button";
import { requirePoolSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Services · Glyph Pool",
  robots: { index: false },
};

function value(input: string | number | null | undefined): string {
  return input === null || input === undefined ? "not reported" : String(input);
}

function bytes(input: number | null): string {
  if (input === null) return "not reported";
  return `${(input / 1024 / 1024).toFixed(1)} MiB`;
}

function stateTone(state: string | null): "ok" | "warn" | "bad" | "idle" {
  if (state === "ready" || state === "running" || state === "ok") return "ok";
  if (state === "degraded" || state === "unknown" || state === "stopped") return "warn";
  if (state === "failed" || state === "unavailable") return "bad";
  return "idle";
}

export default function OpsServicesPage() {
  return (
    <Suspense fallback={<AppPageLoading variant="ops" label="Loading services" />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const session = await requirePoolSession("/ops/services");
  if ((session.user.role ?? "user") !== "admin") {
    return (
      <div className="pixel-page">
        <PixelPageHeader title="Services" />
        <HudPanel title="Access" id="services-access">
          <p className="pixel-inline-note">Admin access required.</p>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/dashboard">Back to overview</Link>
          </Button>
        </HudPanel>
      </div>
    );
  }

  const result = await fetchOperatorStatus();
  if (!result.ok && result.failure.status === 401) redirect("/login?redirectTo=/ops/services");
  if (!result.ok) {
    return (
      <div className="pixel-page">
        <PixelPageHeader title="Services" />
        <HudPanel title="Status unavailable" id="services-error">
          <p className="pixel-inline-note">{result.failure.message}</p>
        </HudPanel>
      </div>
    );
  }
  const status = result.data;
  return (
    <div className="pixel-page">
      <PixelPageHeader title="Services" />
      <OpsSectionNav active="/ops/services" />
      <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <HudPanel title="Runtime" id="svc-runtime">
          <div className="flex items-center justify-between"><span>mode</span><StatusBadge tone={stateTone(status.runtime.mode)}>{value(status.runtime.mode)}</StatusBadge></div>
          <div className="flex items-center justify-between"><span>provider</span><StatusBadge tone={stateTone(status.runtime.provider)}>{value(status.runtime.provider)}</StatusBadge></div>
          <div className="flex items-center justify-between"><span>scorer</span><StatusBadge tone={stateTone(status.runtime.scorer)}>{value(status.runtime.scorer)}</StatusBadge></div>
          <div className="flex items-center justify-between"><span>gateway</span><StatusBadge tone={stateTone(status.runtime.gateway)}>{value(status.runtime.gateway)}</StatusBadge></div>
          {status.runtime.reasons.length > 0 ? <p className="pixel-inline-note">{status.runtime.reasons.join(" · ")}</p> : null}
        </HudPanel>
        <HudPanel title="Readiness" id="svc-readiness">
          <div className="flex items-center justify-between"><span>overall</span><StatusBadge tone={status.readiness.ready ? "ok" : "bad"}>{status.readiness.ready ? "ready" : "not ready"}</StatusBadge></div>
          <div className="flex items-center justify-between"><span>database</span><StatusBadge tone={stateTone(status.readiness.database)}>{value(status.readiness.database)}</StatusBadge></div>
          <div className="flex items-center justify-between"><span>migrations</span><StatusBadge tone={stateTone(status.readiness.migrations)}>{value(status.readiness.migrations)}</StatusBadge></div>
          <div className="flex items-center justify-between"><span>redis</span><StatusBadge tone={stateTone(status.readiness.redis)}>{value(status.readiness.redis)}</StatusBadge></div>
        </HudPanel>
        <HudPanel title="Process" id="svc-process">
          <div className="flex justify-between"><span>pid</span><span>{value(status.process.pid)}</span></div>
          <div className="flex justify-between"><span>uptime</span><span>{value(status.process.uptimeSeconds)} s</span></div>
          <div className="flex justify-between"><span>Bun</span><span>{value(status.process.bun)}</span></div>
          <div className="flex justify-between"><span>RSS</span><span>{bytes(status.process.rss)}</span></div>
          <div className="flex justify-between"><span>heap</span><span>{bytes(status.process.heapUsed)}</span></div>
        </HudPanel>
        <HudPanel title="Gateway" id="svc-gateway">
          <div className="flex justify-between"><span>sessions</span><span>{value(status.observability.gateway?.sessions)}</span></div>
          <div className="flex justify-between"><span>shares received</span><span>{value(status.observability.gateway?.sharesReceived)}</span></div>
          <div className="flex justify-between"><span>pending shares</span><span>{value(status.observability.gateway?.pendingShares)}</span></div>
          <div className="flex justify-between"><span>backpressure</span><span>{value(status.observability.gateway?.backpressureEvents)}</span></div>
          <div className="flex justify-between"><span>provider fetch</span><span>{value(status.observability.providerFetchedAt)}</span></div>
        </HudPanel>
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <HudPanel title="Rigs" id="svc-rigs">
          <div className="flex justify-between"><span>total</span><span>{status.rigs.total}</span></div>
          <div className="flex justify-between"><span>active</span><span>{status.rigs.active}</span></div>
          <div className="flex justify-between"><span>revoked</span><span>{status.rigs.revoked}</span></div>
          <div className="flex justify-between"><span>seen 5m</span><span>{status.rigs.seenLast5m}</span></div>
        </HudPanel>
        <HudPanel title="Jobs" id="svc-jobs">
          <div className="flex justify-between"><span>epoch</span><span>{value(status.jobs.currentEpoch)}</span></div>
          <div className="flex justify-between"><span>open</span><span>{status.jobs.open}</span></div>
          <div className="flex justify-between"><span>cancelled</span><span>{status.jobs.cancelled}</span></div>
        </HudPanel>
        <HudPanel title="Shares" id="svc-shares">
          <div className="flex justify-between"><span>total</span><span>{status.shares.total}</span></div>
          <div className="flex justify-between"><span>pending</span><span>{status.shares.pending}</span></div>
          <div className="flex justify-between"><span>accepted</span><span>{status.shares.accepted}</span></div>
          <div className="flex justify-between"><span>rejected</span><span>{status.shares.rejected}</span></div>
          <div className="flex justify-between"><span>stale</span><span>{status.shares.stale}</span></div>
          <div className="flex justify-between"><span>blocked</span><span>{status.shares.blocked}</span></div>
        </HudPanel>
        <HudPanel title="Provider" id="svc-provider">
          <div className="flex justify-between"><span>assignments</span><span>{status.provider.assignments}</span></div>
          <div className="flex justify-between"><span>live</span><span>{status.provider.liveAssignments}</span></div>
          <div className="flex justify-between"><span>qualified</span><span>{status.provider.qualified}</span></div>
          <div className="flex justify-between"><span>leases</span><span>{status.provider.leases}</span></div>
          <div className="flex justify-between"><span>active leases</span><span>{status.provider.activeLeases}</span></div>
        </HudPanel>
      </section>

      <section className="mt-4">
        <HudPanel title="Rig telemetry" id="svc-telemetry">
          {status.telemetry.length === 0 ? (
            <p className="pixel-inline-note">No rig telemetry has been persisted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead><tr><th>rig</th><th>state</th><th>backend</th><th>threads</th><th>hashrate</th><th>epoch</th><th>job</th><th>lanes</th><th>accepted</th><th>rejected</th><th>updated</th></tr></thead>
                <tbody>
                  {status.telemetry.map((row) => (
                    <tr key={row.rigId}>
                      <td>{row.rigName}</td><td>{value(row.state)}</td><td>{value(row.backend)}</td><td>{value(row.threads)}</td>
                      <td>{value(row.hashesPerSecond)}</td><td>{value(row.epoch)}</td><td>{value(row.jobId)}</td>
                      <td>
                        {row.lanes.length === 0
                          ? "not reported"
                          : row.lanes.map((lane) => (
                              <div key={lane.lane}>
                                L{lane.lane} · {value(lane.identity)} · {value(lane.jobId)}
                              </div>
                            ))}
                      </td>
                      <td>{value(row.accepted)}</td><td>{value(row.rejected)}</td><td>{value(row.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </HudPanel>
      </section>

      <section className="mt-4">
        <HudPanel title="Engine tables" id="svc-engine">
          <div className="grid gap-3 sm:grid-cols-4">
            <div><span>nodes</span><strong>{value(status.engine.nodes)}</strong></div>
            <div><span>lines</span><strong>{value(status.engine.lines)}</strong></div>
            <div><span>plans</span><strong>{value(status.engine.plans)}</strong></div>
            <div><span>episodes</span><strong>{value(status.engine.episodes)}</strong></div>
          </div>
        </HudPanel>
      </section>
    </div>
  );
}
