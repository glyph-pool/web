import Link from "next/link";
import { Terminal } from "@/components/site/terminal";
import { SectionHeading } from "./section-heading";

const buildCommand = [
  "git clone https://github.com/glyph-pool/miner.git",
  "cd miner",
  "cargo build --release",
  "./target/release/glyph-pool-miner \\",
  "  --gateway https://pool.glyphq.org/api",
].join("\n");

export function Quickstart() {
  return (
    <section id="quickstart" aria-labelledby="quickstart-title" className="section-rule mt-16 scroll-mt-20">
      <SectionHeading
        index="05"
        label="Quickstart"
        title="Point a miner at the pool."
        description="Build from source or take a release. The pool handles leases, replay and commits; the worker's job is compute."
      />

      <div className="mt-8 grid gap-9 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div data-reveal>
          <p className="max-w-[52ch] text-[13px] leading-relaxed text-muted">
            Start with a worker token, then run the miner with the public gateway URL. Keep the base path free of a
            trailing slash.
          </p>

          <dl className="mt-6 border-t border-line">
            <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2.5">
              <dt className="text-[12px] text-muted">Gateway</dt>
              <dd className="font-mono text-[11.5px]">pool.glyphq.org/api</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2.5">
              <dt className="text-[12px] text-muted">Binary</dt>
              <dd className="font-mono text-[11.5px]">glyph-pool-miner</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2.5">
              <dt className="text-[12px] text-muted">Streaming</dt>
              <dd className="font-mono text-[11.5px]">wss://…/api/ws/miner</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/download" className="text-link text-[12px]">
              Release downloads
              <span aria-hidden="true">→</span>
            </Link>
            <Link href="/onboarding" className="text-link text-[12px]">
              Worker token setup
              <span aria-hidden="true">→</span>
            </Link>
            <a
              href="https://github.com/glyph-pool/miner"
              target="_blank"
              rel="noreferrer"
              className="text-link text-[12px]"
            >
              Source
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <div data-reveal>
          <Terminal
            title="shell · build & run"
            command={buildCommand}
            foot="requires Git, Rust, and network access to the gateway"
          />
        </div>
      </div>
    </section>
  );
}
