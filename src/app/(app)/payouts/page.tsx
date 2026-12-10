import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AppPageLoading } from "@/components/features/miner/app-loading";
import type { ApiFailure } from "@/components/features/miner/types";
import {
  fetchAllocations,
  fetchBalance,
  fetchCredits,
  fetchPayoutDestination,
  fetchPayouts,
} from "@/components/features/ledger/api.server";
import { PayoutsView } from "@/components/features/ledger/payouts-view";
import type {
  Balance,
  Credit,
  CreditSummary,
  Payout,
  PayoutDestination,
  UserAllocation,
} from "@/components/features/ledger/types";
import { validateEpoch } from "@/components/features/ledger/validation";
import { requirePoolSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Payouts · Glyph Pool",
  robots: { index: false },
};

const CREDIT_LIMIT = 50;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function PayoutsPage({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<AppPageLoading variant="payouts" label="Loading payouts" />}>
      <PayoutsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PayoutsContent({ searchParams }: PageProps) {
  await requirePoolSession("/payouts");
  const params = await searchParams;
  const requestedEpochRaw = typeof params.epoch === "string" ? params.epoch : null;

  const [balance, destination, payouts, allocations, initialCredits] = await Promise.all([
    fetchBalance(),
    fetchPayoutDestination(),
    fetchPayouts(),
    fetchAllocations(),
    fetchCredits({ limit: CREDIT_LIMIT }),
  ]);

  for (const result of [balance, destination, payouts, allocations, initialCredits]) {
    if (!result.ok && result.failure.status === 401) {
      redirect(`/login?redirectTo=${encodeURIComponent("/payouts")}`);
    }
  }

  const requestedEpoch = requestedEpochRaw === null ? null : validateEpoch(requestedEpochRaw);
  let creditEpoch: number | null = null;
  let credits: Credit[] = initialCredits.ok ? initialCredits.data.credits : [];
  let creditSummary: CreditSummary | null = initialCredits.ok
    ? initialCredits.data.summary
    : null;
  let creditSummaryError: ApiFailure | null = null;
  let epochQueryError: string | null =
    requestedEpoch !== null && !requestedEpoch.ok ? requestedEpoch.error : null;

  if (requestedEpoch?.ok) {
    const selected = await fetchCredits({ epoch: requestedEpoch.value, limit: CREDIT_LIMIT });
    if (!selected.ok) {
      if (selected.failure.status === 401) {
        redirect(`/login?redirectTo=${encodeURIComponent("/payouts")}`);
      }
      creditSummaryError = selected.failure;
      epochQueryError = selected.failure.message;
    } else {
      creditEpoch = requestedEpoch.value;
      credits = selected.data.credits;
      creditSummary = selected.data.summary;
    }
  } else if (initialCredits.ok && initialCredits.data.credits.length > 0) {
    const latest = initialCredits.data.credits.reduce(
      (highest, credit) => Math.max(highest, credit.workEpoch),
      0,
    );
    const summary = await fetchCredits({ epoch: latest, limit: CREDIT_LIMIT });
    if (!summary.ok) {
      if (summary.failure.status === 401) {
        redirect(`/login?redirectTo=${encodeURIComponent("/payouts")}`);
      }
      creditSummaryError = summary.failure;
    } else {
      creditEpoch = latest;
      credits = summary.data.credits;
      creditSummary = summary.data.summary;
    }
  }

  const balanceValue: Balance | null = balance.ok ? balance.data : null;
  const destinationValue: PayoutDestination | null = destination.ok
    ? destination.data.destination
    : null;
  const payoutList: Payout[] = payouts.ok ? payouts.data : [];
  const allocationList: UserAllocation[] = allocations.ok ? allocations.data : [];

  return (
    <PayoutsView
      balance={balanceValue}
      balanceError={balance.ok ? null : balance.failure}
      destination={destinationValue}
      destinationError={destination.ok ? null : destination.failure}
      payouts={payoutList}
      payoutsError={payouts.ok ? null : payouts.failure}
      allocations={allocationList}
      allocationsError={allocations.ok ? null : allocations.failure}
      credits={credits}
      creditsError={initialCredits.ok ? null : initialCredits.failure}
      creditEpoch={creditEpoch}
      creditSummary={creditSummary}
      creditSummaryError={creditSummaryError}
      epochQueryError={epochQueryError}
      epochInput={requestedEpochRaw}
      idempotencyKey={crypto.randomUUID()}
    />
  );
}
