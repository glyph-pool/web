import { LandingMotion } from "@/components/marketing/landing-motion";
import { Hero } from "@/components/marketing/hero";
import { Protocol } from "@/components/marketing/protocol";
import { Payouts } from "@/components/marketing/payouts";
import { Fees } from "@/components/marketing/fees";
import { Governance } from "@/components/marketing/governance";
import { Quickstart } from "@/components/marketing/quickstart";
import { MobilePoolStrip } from "@/components/site/mobile-pool-strip";
import { PoolRail } from "@/components/site/pool-rail";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export default function HomePage() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="shell">
        <div className="ledger-grid pt-8 lg:pt-12">
          <PoolRail />

          <div className="min-w-0">
            <MobilePoolStrip />
            <Hero />
            <Protocol />
            <Payouts />
            <Fees />
            <Governance />
            <Quickstart />
          </div>
        </div>
      </main>
      <SiteFooter />
      <LandingMotion />
    </>
  );
}
