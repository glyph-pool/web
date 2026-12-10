import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  AddCircleIcon,
  SendSquareIcon,
  ServerOffIcon,
  ServerSquareIcon,
  WalletIcon,
} from "@solar-icons/react/outline";

import { PixelPageHeader } from "@/components/app/hud";
import { RefreshButton } from "@/components/app/refresh-button";
import { ApiFailureNote } from "@/components/features/miner/api-failure-note";
import { AppPageLoading } from "@/components/features/miner/app-loading";
import { fetchWorkers } from "@/components/features/miner/api.server";
import { formatInteger, formatQu } from "@/components/features/ledger/format";
import { formatHashrate } from "@/components/features/miner/format";
import {
  fetchBalance,
  fetchPayouts,
} from "@/components/features/ledger/api.server";
import { RecentWorkersTable } from "@/components/features/miner/recent-rigs-table";
import type { ApiFailure } from "@/components/features/miner/types";
import { Button } from "@/components/ui/button";
import { requirePoolSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Overview · Glyph Pool",
  robots: { index: false },
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<AppPageLoading variant="dashboard" label="Loading overview" />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  await requirePoolSession("/dashboard");
  const [rigsResult, balanceResult, payoutsResult] = await Promise.all([
    fetchWorkers(),
    fetchBalance(),
    fetchPayouts(),
  ]);

  for (const result of [rigsResult, balanceResult, payoutsResult]) {
    if (!result.ok && result.failure.status === 401) {
      redirect(`/login?redirectTo=${encodeURIComponent("/dashboard")}`);
    }
  }

  const rigs = rigsResult.ok ? rigsResult.data : [];
  const rigsError: ApiFailure | null = rigsResult.ok ? null : rigsResult.failure;
  const balance = balanceResult.ok ? balanceResult.data : null;
  const payouts = payoutsResult.ok ? payoutsResult.data : [];
  const active = rigs.filter((rig) => rig.revokedAt === null);
  const inactive = rigs.length - active.length;
  const pending = payouts.filter(
    (payout) => payout.status === "requested" || payout.status === "approved",
  );
  const pendingTotal = pending.reduce((total, payout) => total + BigInt(payout.amount), 0n);
  const reportedHashrate = active.reduce((total, rig) => {
    const value = Number(rig.telemetry?.hashesPerSecond ?? 0);
    return Number.isFinite(value) ? total + value : total;
  }, 0);

  return (
    <div className="pixel-page">
      <PixelPageHeader
        title="Overview"
        actions={
          <Button asChild>
            <Link href="/rigs">
              {active.length === 0 ? (
                <AddCircleIcon size={16} aria-hidden="true" />
              ) : (
                <ServerSquareIcon size={16} aria-hidden="true" />
              )}
              {active.length === 0 ? "Create worker" : "Manage workers"}
            </Link>
          </Button>
        }
      />

      <section aria-label="Workspace summary" className="pixel-stat-grid">
        <article className="pixel-stat-card" data-ascii="surface">
          <ServerSquareIcon
            size={104}
            className="pixel-stat-watermark"
            aria-hidden="true"
          />
          <span className="pixel-stat-label">Active workers</span>
          <span className="pixel-stat-value">
            {rigsError ? "—" : active.length}
          </span>
          <span className="pixel-stat-context">
            {rigsError
              ? "Workers unavailable"
              : `${formatHashrate(String(reportedHashrate))} · of ${rigs.length} total`}
          </span>
        </article>

        <article className="pixel-stat-card" data-ascii="surface">
          <ServerOffIcon
            size={104}
            className="pixel-stat-watermark"
            aria-hidden="true"
          />
          <span className="pixel-stat-label">Inactive workers</span>
          <span className="pixel-stat-value">
            {rigsError ? "—" : inactive}
          </span>
          <span className="pixel-stat-context">
            {rigsError ? "Workers unavailable" : `of ${rigs.length} total`}
          </span>
        </article>

        <article className="pixel-stat-card" data-ascii="surface">
          <WalletIcon size={104} className="pixel-stat-watermark" aria-hidden="true" />
          <span className="pixel-stat-label">Available balance</span>
          <span className="pixel-stat-value">
            {balance ? formatInteger(balance.available) : "—"}
            {balance ? <span className="pixel-stat-unit">QU</span> : null}
          </span>
          <span className="pixel-stat-context">
            {balance ? `Reserved ${formatQu(balance.reserved)}` : "Balance unavailable"}
          </span>
        </article>

        <article className="pixel-stat-card" data-ascii="surface">
          <SendSquareIcon size={104} className="pixel-stat-watermark" aria-hidden="true" />
          <span className="pixel-stat-label">Pending payouts</span>
          <span className="pixel-stat-value">
            {payoutsResult.ok ? pending.length : "—"}
          </span>
          <span className="pixel-stat-context">
            {payoutsResult.ok
              ? pending.length > 0
                ? `${formatInteger(pendingTotal.toString())} QU`
                : "Nothing pending"
              : "Payouts unavailable"}
          </span>
        </article>
      </section>

      <section aria-labelledby="recent-rigs">
        <div className="pixel-block-head">
          <h2 id="recent-rigs" className="pixel-section-title">
            Recent workers
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <RefreshButton />
            <Link href="/rigs" className="pixel-link">
              View all
            </Link>
          </div>
        </div>
        {rigsError ? (
          <ApiFailureNote failure={rigsError} title="Worker list unavailable" />
        ) : (
          <RecentWorkersTable rigs={rigs} />
        )}
      </section>
    </div>
  );
}
