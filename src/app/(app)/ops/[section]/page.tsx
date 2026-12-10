import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { HudPanel, PixelPageHeader } from "@/components/app/hud";
import { AppPageLoading } from "@/components/features/miner/app-loading";
import { fetchAdminMining } from "@/components/features/ops/api.server";
import { OpsMiningView } from "@/components/features/ops/mining-view";
import { Button } from "@/components/ui/button";
import { requirePoolSession } from "@/lib/session";

const SECTIONS = ["identities", "candidates", "progress", "scores"] as const;
type Section = (typeof SECTIONS)[number];

export const metadata: Metadata = {
  title: "Operations · Glyph Pool",
  robots: { index: false },
};

type PageProps = {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function OpsSectionPage({ params, searchParams }: PageProps) {
  return (
    <Suspense fallback={<AppPageLoading variant="ops" label="Loading operations" />}>
      <OpsSectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OpsSectionContent({ params, searchParams }: PageProps) {
  const session = await requirePoolSession("/ops");
  if ((session.user.role ?? "user") !== "admin") {
    return (
      <div className="pixel-page">
        <PixelPageHeader title="Operations" />
        <HudPanel title="Access" id="ops-access">
          <p className="pixel-inline-note">Admin access required.</p>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/dashboard">Back to overview</Link>
          </Button>
        </HudPanel>
      </div>
    );
  }

  const { section: rawSection } = await params;
  if (!SECTIONS.includes(rawSection as Section)) {
    redirect("/ops");
  }
  const section = rawSection as Section;
  const query = await searchParams;
  const rawEpoch = typeof query.epoch === "string" ? query.epoch : null;
  const epoch = rawEpoch !== null && /^\d{1,10}$/.test(rawEpoch) ? Number(rawEpoch) : null;
  const result = await fetchAdminMining(epoch);

  if (!result.ok && result.failure.status === 401) {
    redirect("/login?redirectTo=/ops");
  }
  if (!result.ok) {
    return (
      <div className="pixel-page">
        <PixelPageHeader title="Operations" />
        <HudPanel title="Mining data" id="ops-mining-error">
          <p className="pixel-inline-note">
            {result.failure.message || "Mining data is unavailable."}
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/ops">Back to operations</Link>
          </Button>
        </HudPanel>
      </div>
    );
  }

  return <OpsMiningView section={section} data={result.data} />;
}
