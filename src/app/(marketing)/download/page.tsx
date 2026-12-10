import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingPageHeader } from "../_components/page-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Miner download · Glyph Pool",
  description:
    "Download the Glyph miner for Linux x86_64 or Windows x64, verify the SHA-256 manifest, and connect a worker ID.",
  alternates: { canonical: "/download" },
};

const targets = [
  {
    platform: "linux-x64",
    detail: "Linux x86_64 · glibc",
    note: "AVX-512, AVX2, or scalar scorer",
    install: "curl -fsSL https://raw.githubusercontent.com/glyph-pool/miner/main/install.sh | sh",
  },
  {
    platform: "windows-x64",
    detail: "Windows 10/11 x64",
    note: "AVX-512, AVX2, or scalar scorer",
    install: "irm https://raw.githubusercontent.com/glyph-pool/miner/main/install.ps1 | iex",
  },
];

const requirements = [
  "A terminal of at least 80 columns by 24 rows.",
  "The bundled libglyph_scorer shared library beside the binary. Set GLYPH_SCORER_LIB only to override it.",
  "Network access to the pool API and the GPP/1 WebSocket endpoint.",
  "Bun 1.4.0 or newer for source runs; compiled builds bundle the runtime.",
  "Linux x86_64 with glibc, or Windows 10/11 x64.",
  "No root access is required or requested by the installer.",
];

const installer = [
  "Detect Linux x86_64 or Windows x64 and reject every other platform.",
  "Download the binary, the matching scorer library, and SHA256SUMS before installing anything.",
  "Verify both SHA-256 values and the scorer ABI (2) before touching the installed pair.",
  "Install the binary and scorer library beside each other, with both checksums verified first.",
  "Never call sudo implicitly. Stop if the prefix is not writable.",
  "Replace both files atomically and keep the previous pair as <file>.rollback.",
  "Preserve config and the stored Worker ID. --dry-run resolves everything without network or writes.",
];

const channels = [
  { channel: "stable", source: "Latest non-prerelease", tag: "v0.2.12", use: "Default" },
  { channel: "beta", source: "Rolling beta release", tag: "v0.2.12-beta.1", use: "Opt-in" },
  {
    channel: "nightly",
    source: "Rolling nightly release",
    tag: "v0.2.12-nightly.<date>",
    use: "Opt-in",
  },
];

const firstRun = [
  "Create a worker in the dashboard and copy the one-time Worker ID.",
  "Start the miner and paste the ID, or pass it through GLYPH_RIG_ID.",
  "The credential is stored at ~/.config/glyph-pool/credentials with mode 0600.",
  "Settings shows the masked ID, install path, channel, and update state. Rotate or revoke from the worker console.",
];

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="text-[clamp(1.6rem,3vw,2.1rem)] font-medium tracking-[-0.035em] text-foreground"
    >
      {children}
    </h2>
  );
}

export default function DownloadPage() {
  return (
    <div className="content-column py-24 sm:py-32">
      <MarketingPageHeader
        title="Miner 0.2.12 for Linux and Windows."
        description="Two x86-64 builds, one pinned scorer ABI, and a SHA-256 manifest. The installer verifies the pair before it replaces anything."
      />

      <section className="mt-24" aria-labelledby="release-state">
        <SectionHeading id="release-state">Release state</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The release workflow publishes the binary, the matching native scorer library, its
          SPDX SBOM, and checksums. Installers stage both files, verify both digests, and keep the
          previous pair for rollback.
        </p>

        <dl className="surface mt-10 space-y-5 px-7 py-7 sm:px-9">
          {[
            { label: "Target version", value: "0.2.12", technical: true },
            { label: "Artifacts", value: "Linux x64 · Windows x64", technical: false },
            { label: "Checksum manifest", value: "SHA256SUMS", technical: true },
            { label: "Release state", value: "Published", technical: false },
          ].map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-6">
              <dt className="text-[14px] text-muted-foreground">{row.label}</dt>
              <dd
                className={
                  row.technical
                    ? "font-mono text-[13px] text-foreground"
                    : "text-[14px] text-foreground"
                }
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-24" aria-labelledby="targets">
        <SectionHeading id="targets">Platform targets</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The release ships two x86-64 targets. Each artifact is checked against a SHA-256 manifest
          before the installer writes anything. There is no ARM or macOS build.
        </p>

        <div className="mt-10 space-y-8">
          {targets.map((target) => (
            <article key={target.platform}>
              <h3 className="font-mono text-[13px] text-foreground">{target.platform}</h3>
              <p className="mt-1.5 text-[15px] text-muted-foreground">{target.detail}</p>
              <p className="mt-1 text-[13px] text-faint">{target.note}</p>
              <code className="mt-4 block overflow-x-auto rounded-md bg-surface px-3 py-2.5 font-mono text-[12px] text-ink-soft">
                {target.install}
              </code>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-24" aria-labelledby="bundled-scorer">
        <SectionHeading id="bundled-scorer">The scorer ships with the miner</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The miner loads the native libglyph_scorer library through Bun FFI and calls the C ABI
          directly. There is no sidecar process and no scoring protocol between processes. The
          library reports ABI 2 and one CPU backend: AVX-512, AVX2, or scalar.
        </p>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The installer and updater download the matching library with the binary, verify both
          checksums, and keep the previous pair for an explicit rollback. A missing library is an
          explicit{" "}
          <code className="font-mono text-[13px] text-ink-soft">scorer.unavailable</code> state. The
          miner never fabricates a score.
        </p>
      </section>

      <section className="mt-24" aria-labelledby="requirements">
        <SectionHeading id="requirements">Runtime requirements</SectionHeading>
        <ul className="mt-8 space-y-4">
          {requirements.map((item) => (
            <li key={item} className="text-[15px] leading-[1.75] text-muted-foreground">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-24" aria-labelledby="installer">
        <SectionHeading id="installer">Installer contract</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          This is the installer interface that ships with the first release, taken from the miner
          source. It is not runnable from this site today.
        </p>

        <div className="marketing-code mt-10 px-6 py-6">
          <p className="text-[12px] text-faint">Install commands</p>
          <pre className="mt-4 overflow-x-auto font-mono text-[12.5px] leading-7 text-ink-soft">
            <code>{`sh install.sh
sh install.sh --channel beta
sh install.sh --version 0.2.12
sh install.sh --prefix /opt/glyph/bin
sh install.sh --dry-run
sh install.sh --rollback`}</code>
          </pre>
        </div>

        <ul className="mt-10 space-y-5">
          {installer.map((rule) => (
            <li key={rule} className="text-[15px] leading-[1.75] text-muted-foreground">
              {rule}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-24" aria-labelledby="rig-id">
        <SectionHeading id="rig-id">First run uses a Worker ID</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The miner presents its Worker ID when the GPP/1 session opens. The pool checks it there.
        </p>

        <div className="marketing-code mt-10 px-6 py-6">
          <pre className="overflow-x-auto font-mono text-[12.5px] leading-7 text-ink-soft">
            <code>{`glyph-miner

GLYPH_RIG_ID='gpr_…' glyph-miner`}</code>
          </pre>
        </div>

        <ul className="mt-10 space-y-5">
          {firstRun.map((item) => (
            <li key={item} className="text-[15px] leading-[1.75] text-muted-foreground">
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Button asChild className="h-11 px-5 text-sm">
            <Link href="/workers">Open worker console</Link>
          </Button>
          <Link href="/protocol" className="link-quiet text-sm font-medium text-foreground">
            Read the protocol
          </Link>
        </div>
      </section>

      <section className="mt-24" aria-labelledby="channels">
        <SectionHeading id="channels">Channels and updates</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          Startup checks are notify-only by default. Nothing installs without an explicit update
          command.
        </p>

        <ul className="mt-10 space-y-7 sm:hidden">
          {channels.map((row) => (
            <li key={row.channel}>
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-[15px] font-medium text-foreground">{row.channel}</h3>
                <span className="text-[13px] text-faint">{row.use}</span>
              </div>
              <p className="mt-1.5 text-[14px] text-muted-foreground">{row.source}</p>
              <p className="mt-1 font-mono text-[12px] text-ink-soft">{row.tag}</p>
            </li>
          ))}
        </ul>

        <div className="mt-10 hidden overflow-x-auto sm:block">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Miner release channels and tag shapes</caption>
            <thead>
              <tr className="text-[12px] text-faint">
                <th scope="col" className="py-3 pr-4 font-normal">
                  Channel
                </th>
                <th scope="col" className="py-3 pr-4 font-normal">
                  Source
                </th>
                <th scope="col" className="py-3 pr-4 font-normal">
                  Tag shape
                </th>
                <th scope="col" className="py-3 text-right font-normal">
                  Use
                </th>
              </tr>
            </thead>
            <tbody>
              {channels.map((row) => (
                <tr key={row.channel} className="transition-colors hover:bg-paper-raised">
                  <th
                    scope="row"
                    className="py-4 pr-4 text-left text-[14px] font-medium text-foreground"
                  >
                    {row.channel}
                  </th>
                  <td className="py-4 pr-4 text-[14px] text-muted-foreground">{row.source}</td>
                  <td className="py-4 pr-4 font-mono text-[12px] text-ink-soft">{row.tag}</td>
                  <td className="py-4 text-right text-[14px] text-muted-foreground">{row.use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-12">
          <h3 className="text-[17px] font-medium tracking-[-0.015em] text-foreground">
            Explicit updates
          </h3>
          <div className="marketing-code mt-4 px-6 py-6">
            <pre className="overflow-x-auto font-mono text-[12.5px] leading-7 text-ink-soft">
              <code>{`glyph-miner update --check
glyph-miner update
glyph-miner update --channel beta
glyph-miner update --rollback`}</code>
            </pre>
          </div>
          <p className="mt-4 text-[14px] leading-[1.75] text-muted-foreground">
            A manifest, download, checksum, or ABI failure leaves the installed pair untouched.
          </p>
        </div>
      </section>

      <section className="mt-24" aria-label="Create an account">
        <p className="text-[16px] leading-[1.75] text-muted-foreground">
          Create the account before the first build lands. The install path opens when a verified
          release is published; no checksum, download URL, or release date is invented here.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Button asChild className="h-11 px-5 text-sm">
            <Link href="/register">
              Create account
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Link href="/login" className="link-quiet text-sm font-medium text-foreground">
            Sign in
          </Link>
        </div>
      </section>
    </div>
  );
}
