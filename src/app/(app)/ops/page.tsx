import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import {
  fetchAdminPayouts,
  fetchAudit,
  fetchEpochDetail,
  fetchIntegrity,
} from "@/components/features/ledger/api.server";
import type { EpochDetail, Payout } from "@/components/features/ledger/types";
import { validateEpoch } from "@/components/features/ledger/validation";
import { HudPanel, PixelPageHeader } from "@/components/app/hud";
import { AppPageLoading } from "@/components/features/miner/app-loading";
import type { ApiFailure } from "@/components/features/miner/types";
import { poolGet } from "@/components/features/miner/pool-server";
import { parseAdminOverview } from "@/components/features/ops/overview";
import { OpsView } from "@/components/features/ops/ops-view";
import { Button } from "@/components/ui/button";
import { requirePoolSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Operations · Glyph Pool",
  robots: { index: false },
};

const PAYOUT_STATUSES = ["requested", "approved", "paid", "cancelled"];

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function OpsPage({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<AppPageLoading variant="ops" label="Loading operations" />}>
      <OpsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function OpsContent({ searchParams }: PageProps) {
  const session = await requirePoolSession("/ops");
  if ((session.user.role ?? "user") !== "admin") {
    return <OpsForbidden username={session.user.username} />;
  }

  const params = await searchParams;
  const rawStatus = typeof params.status === "string" ? params.status : null;
  const payoutStatus = rawStatus && PAYOUT_STATUSES.includes(rawStatus) ? rawStatus : null;
  const rawEpoch = typeof params.epoch === "string" ? params.epoch : null;
  const epochQuery = rawEpoch === null ? null : validateEpoch(rawEpoch);
  const rawAction = typeof params.action === "string" ? params.action : null;
  const auditAction =
    rawAction !== null && /^[A-Za-z0-9._-]{1,100}$/.test(rawAction) ? rawAction : null;

  const overviewPromise = poolGet("/v1/admin/overview", parseAdminOverview);

  const [overviewResult, integrity, audit, payouts, epoch] = await Promise.all([
    overviewPromise,
    fetchIntegrity(),
    fetchAudit({ limit: 100, ...(auditAction ? { action: auditAction } : {}) }),
    fetchAdminPayouts({ limit: 100, ...(payoutStatus ? { status: payoutStatus } : {}) }),
    epochQuery?.ok ? fetchEpochDetail(epochQuery.value) : Promise.resolve(null),
  ]);

  if (!overviewResult.ok && overviewResult.failure.status === 401) {
    redirect(`/login?redirectTo=${encodeURIComponent("/ops")}`);
  }
  for (const result of [integrity, audit, payouts, epoch]) {
    if (result && !result.ok && result.failure.status === 401) {
      redirect(`/login?redirectTo=${encodeURIComponent("/ops")}`);
    }
  }

  const epochDetail: EpochDetail | null = epoch?.ok ? epoch.data : null;
  const epochError: ApiFailure | null =
    epoch && !epoch.ok && epoch.failure.code !== "not_found" ? epoch.failure : null;
  const epochMissing = epoch !== null && !epoch.ok && epoch.failure.code === "not_found";
  const adminPayoutList: Payout[] = payouts.ok ? payouts.data : [];

  return (
    <OpsView
      overview={overviewResult.ok ? overviewResult.data : null}
      overviewError={overviewResult.ok ? null : overviewResult.failure}
      fetchedAt={new Date().toISOString()}
      integrity={integrity.ok ? integrity.data : null}
      integrityError={integrity.ok ? null : integrity.failure}
      audit={audit.ok ? audit.data : []}
      auditError={audit.ok ? null : audit.failure}
      adminPayouts={adminPayoutList}
      adminPayoutsError={payouts.ok ? null : payouts.failure}
      payoutStatus={payoutStatus}
      auditAction={auditAction}
      epochQueryRaw={rawEpoch}
      epochInputError={epochQuery !== null && !epochQuery.ok ? epochQuery.error : null}
      epochDetail={epochDetail}
      epochError={epochError}
      epochMissing={epochMissing}
    />
  );
}

function OpsForbidden({ username }: { username: string }) {
  return (
    <div className="pixel-page">
      <PixelPageHeader
        title="Operations"
      />
      <HudPanel title="Access" id="ops-access">
        <p className="pixel-inline-note">
          Admin access required. @{username} is not an admin.
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link href="/dashboard">Back to overview</Link>
        </Button>
      </HudPanel>
    </div>
  );
}
