"use client";

import Link from "next/link";
import { ArrowDownToLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Terminal } from "@/components/site/terminal";
import { PoolStatusLine } from "@/components/site/pool-status-line";
import { DOWNLOAD_ASSETS, RELEASE_PAGE } from "@/lib/downloads";
import { useDownloadMetadata, usePoolSummary } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import type { DownloadAsset } from "@/lib/types";

function linuxCommandFor(kind: DownloadAsset["kind"]): string {
  if (kind === "raw executable") {
    return [
      "curl -fL https://pool.glyphq.org/download/miner/linux \\",
      "  -o glyph-pool-miner",
      "chmod +x glyph-pool-miner",
    ].join("\n");
  }
  if (kind === "archive") {
    return [
      "curl -fL https://pool.glyphq.org/download/miner/linux \\",
      "  -o glyph-pool-miner.tar.gz",
      "tar -xzf glyph-pool-miner.tar.gz",
    ].join("\n");
  }
  return [
    "curl -fL https://pool.glyphq.org/download/miner/linux \\",
    "  -o glyph-pool-miner.bin",
    "file glyph-pool-miner.bin",
  ].join("\n");
}

function windowsCommandFor(kind: DownloadAsset["kind"]): string {
  if (kind === "raw executable") {
    return [
      "Invoke-WebRequest `",
      "  -Uri https://pool.glyphq.org/download/miner/windows `",
      "  -OutFile glyph-pool-miner.exe",
    ].join("\n");
  }
  if (kind === "archive") {
    return [
      "Invoke-WebRequest `",
      "  -Uri https://pool.glyphq.org/download/miner/windows `",
      "  -OutFile glyph-pool-miner.zip",
      "Expand-Archive glyph-pool-miner.zip -DestinationPath .",
    ].join("\n");
  }
  return [
    "Invoke-WebRequest `",
    "  -Uri https://pool.glyphq.org/download/miner/windows `",
    "  -OutFile glyph-pool-miner.bin",
    "Get-Item glyph-pool-miner.bin",
  ].join("\n");
}

const hiveCommand = [
  "curl -fsSL https://miner.glyphq.org/install.sh | sh -s -- --hiveos",
].join("\n");

function kindLabel(kind: DownloadAsset["kind"]): string {
  if (kind === "raw executable") return "raw binary";
  if (kind === "archive") return "archive";
  if (kind === "installer") return "installer";
  return "release artifact";
}

export function DownloadBody() {
  const query = useDownloadMetadata();
  const pool = usePoolSummary();
  const metadata = query.data;
  const assets = metadata?.assets ?? DOWNLOAD_ASSETS;
  const version = metadata?.version;
  const checksums = metadata?.checksums ?? [];
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  const linuxKind = byId.get("linux")?.kind ?? "release artifact";
  const windowsKind = byId.get("windows")?.kind ?? "release artifact";

  return (
    <div className="ledger-grid pt-8 lg:pt-12">
      <aside className="desktop-rail" aria-label="Release metadata">
        <div className="rail-sticky">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <span className="mono-label">Release channel</span>
            <span className="font-mono text-[10.5px] text-muted">stable links</span>
          </div>

          <div className="mt-3">
            <PoolStatusLine summary={pool.data} isError={pool.isError} />
          </div>

          <div className="mt-4">
            <p className="mono-label">Version</p>
            <p className="mt-1 font-mono text-[22px] tracking-[-0.04em]">
              {version ?? "latest"}
            </p>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              {version
                ? `Read from the GitHub release published ${formatDate(metadata?.publishedAt)}.`
                : "The portal did not receive GitHub release metadata. The stable links still point at the newest release."}
            </p>
          </div>

          <dl className="mt-6 border-t border-line">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2.5"
              >
                <dt className="text-[12px] text-muted">{asset.label}</dt>
                <dd className="text-right font-mono text-[10.5px]">{kindLabel(asset.kind)}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 border-t border-line pt-3">
            <p className="mono-label">Checksums</p>
            {checksums.length > 0 ? (
              <ul className="mt-2 grid gap-2">
                {checksums.map((checksum) => (
                  <li key={checksum.href}>
                    <a
                      href={checksum.href}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all font-mono text-[10.5px] text-muted underline decoration-line underline-offset-4 hover:text-foreground"
                    >
                      {checksum.name}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Published as <code>SHA256SUMS.*</code> on each release. Unavailable until GitHub answers.
              </p>
            )}
          </div>

          <a
            href={metadata?.releasePage ?? RELEASE_PAGE}
            target="_blank"
            rel="noreferrer"
            className="text-link mt-5 inline-flex text-[12px]"
          >
            Release page
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </aside>

      <div className="min-w-0">
        <section aria-labelledby="download-title" className="pt-2">
          <p className="mono-label">Miner downloads</p>
          <h1 id="download-title" className="display mt-4 text-[clamp(40px,6vw,72px)]">
            Take the miner
            <br />
            to the metal.
          </h1>
          <p className="lede mt-6">
            Stable links resolve the newest GitHub release. This page labels what that release actually publishes:
            a raw executable or an archive. HiveOS is always a package, not a raw binary. No version is pinned in
            the links, so they do not rot.
          </p>

          <div className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-2 border-y border-line py-3 font-mono text-[10.5px] text-muted lg:hidden">
            <span>version {version ?? "latest"}</span>
            <span>checksums {checksums.length > 0 ? `${checksums.length} file(s)` : "on release page"}</span>
            <a
              href={metadata?.releasePage ?? RELEASE_PAGE}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-line underline-offset-4"
            >
              release ↗
            </a>
            <PoolStatusLine summary={pool.data} isError={pool.isError} className="basis-full" />
          </div>
        </section>

        <section aria-labelledby="assets-title" className="mt-10">
          <div className="flex items-baseline justify-between border-b border-line pb-2">
            <h2 id="assets-title" className="text-[13px] font-medium">
              Assets
            </h2>
            <span className="font-mono text-[10.5px] text-muted">
              {query.isPending ? "reading metadata" : query.isError ? "metadata unavailable" : "stable"}
            </span>
          </div>

          {assets.map((asset) => (
            <div
              key={asset.id}
              className="grid gap-4 border-b border-line-soft py-6 sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center"
            >
              <div>
                <p className="font-mono text-[11px]">{asset.label}</p>
                <p className="mt-1 text-[11.5px] text-muted">{asset.kind}</p>
              </div>
              <div>
                <p className="break-all font-mono text-[13px]">{asset.file}</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  {asset.id === "hiveos"
                    ? "Installs the binary, wrapper and h-config.sh under /hive/miners/custom. No archive to extract."
                    : asset.kind === "raw executable"
                      ? "Raw executable. Download, mark executable, and run with --gateway."
                      : asset.kind === "archive"
                        ? "Release archive. Extract it before running the binary."
                        : "The release did not report a matching asset. The stable link opens the release page."}
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <a href={asset.href}>
                  <ArrowDownToLine aria-hidden="true" />
                  {asset.kind === "installer" ? "Installer" : "Download"}
                </a>
              </Button>
            </div>
          ))}
        </section>

        <section aria-labelledby="install-title" className="section-rule mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="install-title" className="text-[clamp(24px,3vw,34px)] font-medium tracking-[-0.03em]">
              Install commands.
            </h2>
            <Link href="/onboarding" className="text-link text-[12px]">
              Worker token setup
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="mt-6 grid gap-6">
            <Terminal
              title="shell · linux"
              command={linuxCommandFor(linuxKind)}
              foot={`${kindLabel(linuxKind)} · stable path resolves the newest release`}
            />
            <Terminal
              title="powershell · windows"
              command={windowsCommandFor(windowsKind)}
              foot={`${kindLabel(windowsKind)} · stable path resolves the newest release`}
            />
            <Terminal title="shell · hiveos" command={hiveCommand} foot="installer · no archive" />
          </div>
        </section>

        <section aria-labelledby="network-title" className="section-rule mt-12">
          <h2 id="network-title" className="text-[clamp(24px,3vw,34px)] font-medium tracking-[-0.03em]">
            WebSocket / HTTP.
          </h2>
          <p className="mt-4 max-w-[68ch] text-[13px] leading-relaxed text-muted">
            The miner talks to the gateway at <code className="text-foreground">https://pool.glyphq.org/api</code>;
            the streaming endpoint is <code className="text-foreground">wss://pool.glyphq.org/api/ws/miner</code>.
            The default lease loop is HTTP polling, so a proxy that strips WebSocket upgrades degrades to HTTP
            instead of killing the worker.
          </p>

          <ul className="mt-6 border-t border-line">
            <li className="grid gap-2 border-b border-line-soft py-3 text-[12.5px] sm:grid-cols-[210px_minmax(0,1fr)]">
              <span className="text-muted">No trailing slash</span>
              <span className="font-mono text-[11.5px]">https://pool.glyphq.org/api</span>
            </li>
            <li className="grid gap-2 border-b border-line-soft py-3 text-[12.5px] sm:grid-cols-[210px_minmax(0,1fr)]">
              <span className="text-muted">401</span>
              <span>Bad or rotated token. Register again and replace the worker credential.</span>
            </li>
            <li className="grid gap-2 border-b border-line-soft py-3 text-[12.5px] sm:grid-cols-[210px_minmax(0,1fr)]">
              <span className="text-muted">204</span>
              <span>No work for this worker right now. Not an error.</span>
            </li>
            <li className="grid gap-2 border-b border-line-soft py-3 text-[12.5px] sm:grid-cols-[210px_minmax(0,1fr)]">
              <span className="text-muted">TLS inspection</span>
              <span>May break <code>wss://</code>. Allow the upgrade or keep HTTP polling.</span>
            </li>
          </ul>

          <pre className="mt-6 overflow-x-auto border border-line bg-surface px-3 py-3 font-mono text-[11.5px]">
            <code>curl -fsS https://pool.glyphq.org/api/v1/pool/summary</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
