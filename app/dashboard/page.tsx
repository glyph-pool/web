import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Console",
  description: "Glyph Pool operator console: pool health, candidate activity, indexed inventory and advisory governance ballots.",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <DashboardClient />
      <SiteFooter />
    </>
  );
}
