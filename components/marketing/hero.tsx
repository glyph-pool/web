import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EpochReadout } from "@/components/site/epoch-readout";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="pt-11 lg:pt-14">
      <p className="mono-label" data-hero-reveal>
        Qubic mining pool · epoch leases · PPLNS
      </p>

      <h1 id="hero-title" className="display mt-4 max-w-[900px]" data-hero-reveal>
        Qubic mining,
        <br />
        replayed before it settles.
      </h1>

      <div className="mt-9 grid gap-9 lg:grid-cols-[minmax(0,1.08fr)_minmax(280px,0.92fr)] lg:gap-12">
        <div data-hero-reveal>
          <p className="lede">
            Glyph Pool leases work by epoch, replays every candidate on an independent verifier, and settles
            rewards from one pool-wide ledger. The on-chain commit is the only accounting fact.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button asChild>
              <Link href="/onboarding">Start a miner</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/download">Download a release</Link>
            </Button>
            <Link href="#protocol" className="text-link ml-1 text-[13px] text-muted">
              Read the protocol
              <span aria-hidden="true">↓</span>
            </Link>
          </div>

          <dl className="mt-9 grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-4">
            <Fact label="Pool fee" value="1.2%" />
            <Fact label="Payout" value="PPLNS" />
            <Fact label="Seat target" value="225" />
            <Fact label="Settlement" value="per epoch" />
          </dl>
        </div>

        <div className="lg:border-l lg:border-line lg:pl-8" data-hero-reveal>
          <EpochReadout />
        </div>
      </div>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-paper px-3 py-3 first:pl-0">
      <dt className="mono-label">{label}</dt>
      <dd className="mt-1 font-mono text-[13px] tabular">{value}</dd>
    </div>
  );
}
