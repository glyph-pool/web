import type { Metadata } from "next";
import { DownloadBody } from "@/components/download/download-body";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Download the miner",
  description:
    "Stable Linux, Windows and HiveOS miner downloads for Glyph Pool. Raw executables, HiveOS archive, checksum note and network troubleshooting.",
};

export default function DownloadPage() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="shell">
        <DownloadBody />
      </main>
      <SiteFooter />
    </>
  );
}
