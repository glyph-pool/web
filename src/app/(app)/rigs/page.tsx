import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { fetchWorkers } from "@/components/features/miner/api.server";
import { AppPageLoading } from "@/components/features/miner/app-loading";
import { WorkersView } from "@/components/features/miner/rigs-view";
import { requirePoolSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Workers · Glyph Pool",
  robots: { index: false },
};

export default function WorkersPage() {
  return (
    <Suspense fallback={<AppPageLoading variant="rigs" label="Loading workers" />}>
      <WorkersContent />
    </Suspense>
  );
}

async function WorkersContent() {
  await requirePoolSession("/rigs");
  const result = await fetchWorkers();

  if (!result.ok && result.failure.status === 401) {
    redirect(`/login?redirectTo=${encodeURIComponent("/rigs")}`);
  }

  return (
    <WorkersView
      rigs={result.ok ? result.data : []}
      rigsError={result.ok ? null : result.failure}
    />
  );
}
