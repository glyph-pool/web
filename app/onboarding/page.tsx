import type { Metadata } from "next";
import { OnboardingBody } from "@/components/onboarding/onboarding-body";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Worker setup",
  description:
    "Issue a Glyph Pool worker token, download the miner, and point it at the public gateway. Worker tokens are separate from portal login.",
};

export default function OnboardingPage() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="shell">
        <OnboardingBody />
      </main>
      <SiteFooter />
    </>
  );
}
