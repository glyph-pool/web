import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { fetchPublicStats } from "@/components/features/dashboard/api.server";
import { DashboardView } from "@/components/features/dashboard/dashboard-view";
import {
  epochForCredits,
  reportedHashrate,
  resolveSelection,
  type WorkerSelection,
} from "@/components/features/dashboard/data";
import { fetchCredits } from "@/components/features/ledger/api.server";
import { AppPageLoading } from "@/components/features/miner/app-loading";
import { fetchWorkers } from "@/components/features/miner/api.server";
import type { ApiFailure, Rig } from "@/components/features/miner/types";
import { requirePoolSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Miner · Glyph Pool",
  robots: { index: false },
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function DashboardPage({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<AppPageLoading variant="dashboard" label="Loading miner" />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

function sampleSeed(
  selection: WorkerSelection,
  rigs: Rig[],
  hashrate: number | null,
): { at: number; rate: number } | null {
  if (hashrate === null) return null;
  const sampled =
    selection.rig?.telemetry?.sampledAt ??
    rigs
      .filter((rig) => rig.revokedAt === null && rig.telemetry)
      .map((rig) => rig.telemetry?.sampledAt ?? "")
      .sort()
      .at(-1);
  if (!sampled) return null;
  const at = Date.parse(sampled);
  if (Number.isNaN(at) || Date.now() - at > 60_000) return null;
  return { at, rate: hashrate };
}

async function DashboardContent({ searchParams }: PageProps) {
  const session = await requirePoolSession("/dashboard");
  const params = await searchParams;
  const [rigsResult, statsResult] = await Promise.all([fetchWorkers(), fetchPublicStats()]);

  if (!rigsResult.ok && rigsResult.failure.status === 401) {
    redirect(`/login?redirectTo=${encodeURIComponent("/dashboard")}`);
  }

  const rigs = rigsResult.ok ? rigsResult.data : [];
  const rigsError: ApiFailure | null = rigsResult.ok ? null : rigsResult.failure;
  const stats = statsResult.ok ? statsResult.data : null;
  const selection = resolveSelection(rigs, params.worker);
  const poolEpoch = stats?.epoch ?? null;
  const creditEpoch = epochForCredits(selection, rigs, poolEpoch);
  const creditsResult =
    creditEpoch === null ? null : await fetchCredits({ epoch: creditEpoch, limit: 10 });

  if (creditsResult && !creditsResult.ok && creditsResult.failure.status === 401) {
    redirect(`/login?redirectTo=${encodeURIComponent("/dashboard")}`);
  }

  const hashrate = reportedHashrate(selection, rigs);
  return (
    <DashboardView
      selection={selection}
      rigs={rigs}
      rigsError={rigsError}
      stats={stats}
      creditPage={creditsResult?.ok ? creditsResult.data : null}
      accountCreatedAt={session.user.createdAt ?? null}
      initialSample={sampleSeed(selection, rigs, hashrate)}
    />
  );
}
