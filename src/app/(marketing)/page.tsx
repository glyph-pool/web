import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TinyObject } from "@/components/objects";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: { absolute: "Glyph Pool: a community mining pool for Qubic L1" },
  description: "A community mining pool for Qubic L1.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Glyph Pool: a community mining pool for Qubic L1",
    description: "A community mining pool for Qubic L1.",
    url: "/",
  },
};

const steps = [
  {
    title: "Create a Worker ID",
    body: "The dashboard issues one secret per machine and shows it once. Copy it before you close the panel.",
  },
  {
    title: "Connect the miner",
    body: "The miner sends the Worker ID in the authenticated hello frame.",
  },
  {
    title: "Receive a job",
    body: "The pool sends the current epoch, anchor, parent ANN, and thresholds. Task data is fetched over HTTPS and checked by hash.",
  },
  {
    title: "Submit and settle",
    body: "The miner submits a share with a UUIDv7 id. The pool re-scores it, then records the provider's verdict.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="wrap flex min-h-[34rem] sm:min-h-[38rem] flex-col items-center justify-center pt-14 pb-16 text-center sm:pt-20 sm:pb-20">
          <h1
            data-enter
            className="display max-w-[15ch] text-[clamp(2.85rem,6.6vw,5.3rem)] text-foreground"
          >
            A community pool for Qubic mining.
          </h1>

          <p
            data-enter
            className="mt-8 max-w-[38rem] text-pretty text-[17px] leading-[1.75] text-muted-foreground sm:text-[19px]"
          >
            Glyph Pool collects shares from Qubic workers, checks every one with the native scorer, and
            credits only what the provider accepts.
          </p>

          <div data-enter className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
            <Button asChild size="lg" className="h-12 px-6 text-sm">
              <Link href="/register">
                Create account
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Link href="/protocol" className="link-quiet text-sm font-medium text-foreground">
              Read the protocol
            </Link>
          </div>
        </div>
      </section>

      <section id="pool" className="marketing-section">
        <div className="content-column">
          <h2 data-reveal className="display text-[clamp(2rem,4.2vw,3.1rem)] text-foreground">
            The pool does the accounting.
          </h2>
          <p data-reveal className="mt-6 text-[17px] leading-[1.75] text-muted-foreground">
            A worker proposes candidate solutions for a Qubic epoch. The pool decides what each
            candidate is worth, and the provider decides whether it is credited.
          </p>

          <dl className="mt-14 space-y-12">
            <div data-reveal>
              <dt className="text-[17px] font-medium text-foreground">Re-score</dt>
              <dd className="mt-3 text-[16px] leading-[1.8] text-muted-foreground">
                Accepted shares go through the native bpp9000 scorer on the pool. The local result
                is a check on the work, not the final word.
              </dd>
            </div>
            <div data-reveal>
              <dt className="text-[17px] font-medium text-foreground">Verdict</dt>
              <dd className="mt-3 text-[16px] leading-[1.8] text-muted-foreground">
                The provider owns identities, assignments, and solutions. Its verdict is what the
                ledger records.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="rig" className="marketing-section">
        <div className="content-column">
          <h2 data-reveal className="display text-[clamp(2rem,4.2vw,3.1rem)] text-foreground">
            A worker connects with one secret.
          </h2>
          <p data-reveal className="mt-6 text-[17px] leading-[1.75] text-muted-foreground">
            Create a worker in the dashboard and give the miner its Worker ID.
          </p>

          <ol className="mt-14 space-y-10">
            {steps.map((step) => (
              <li key={step.title} data-reveal>
                <h3 className="text-[18px] font-medium tracking-[-0.015em] text-foreground">
                  {step.title}
                </h3>
                <p className="mt-3 text-[16px] leading-[1.8] text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>

          <div
            data-reveal
            className="surface mt-16 flex items-center gap-6 px-7 py-7 sm:px-9"
          >
            <p className="min-w-0 font-mono text-[12px] leading-7 text-ink-soft sm:whitespace-nowrap sm:text-[13px]">
              hello → welcome → epoch · job → share → verdict → credit
            </p>
            <TinyObject name="rig" size={96} className="ml-auto hidden shrink-0 opacity-90 sm:block" />
          </div>
        </div>
      </section>

      <section id="accounting" className="marketing-section">
        <div className="content-column">
          <h2 data-reveal className="display text-[clamp(2rem,4.2vw,3.1rem)] text-foreground">
            Two payout modes.
          </h2>
          <p data-reveal className="mt-6 text-[17px] leading-[1.75] text-muted-foreground">
            Every account starts on PPLNS. Solo is available when an operator binds a provider
            identity to the account before shares are credited.
          </p>

          <div className="mt-14 space-y-14">
            <div data-reveal>
              <h3 className="text-[22px] font-medium tracking-[-0.02em] text-foreground">Solo</h3>
              <p className="mt-3 text-[16px] leading-[1.8] text-muted-foreground">
                Revenue from a bound identity goes to the account that owns it. The binding has to
                exist before the first share is credited.
              </p>
            </div>
            <div data-reveal>
              <h3 className="text-[22px] font-medium tracking-[-0.02em] text-foreground">PPLNS</h3>
              <p className="mt-3 text-[16px] leading-[1.8] text-muted-foreground">
                Confirmed work for the epoch is split by frozen weights. Lower error, higher shift,
                improvement over the parent, and deeper descent all raise a share&apos;s weight.
                Payouts settle at the next epoch after the work epoch.
              </p>
              <p className="marketing-code mt-6 overflow-x-auto px-5 py-4 font-mono text-[12.5px] leading-relaxed text-ink-soft">
                weight = max(threshold − score + 1, 1) × (1 + 4·shift)
                       × (1 + errorGain / 64) × (1 + 8·shiftGain) × (1 + depth / 16)
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="protocol" className="marketing-section">
        <div className="wrap">
          <div data-reveal className="surface mx-auto max-w-3xl px-7 py-12 sm:px-14 sm:py-16">
            <div className="flex items-start justify-between gap-8">
              <h2 className="display text-[clamp(1.9rem,3.6vw,2.75rem)] text-foreground">
                The provider has the final word.
              </h2>
              <TinyObject
                name="cpu"
                size={96}
                className="hidden shrink-0 opacity-90 sm:block"
              />
            </div>
            <p className="mt-6 text-[16px] leading-[1.8] text-muted-foreground sm:text-[17px]">
              GPP/1 carries one session over WSS. Shares are deduplicated by a UUIDv7 share id and by
              the hash of the solution, then re-scored. The pool&apos;s verdict is provisional; the
              provider&apos;s verdict is written to the ledger.
            </p>

            <p className="mt-8 font-mono text-[12px] leading-8 text-ink-soft sm:whitespace-nowrap sm:text-[13px]">
              hello → welcome → epoch · job → share → pool verdict → provider verdict → credit
            </p>

            <dl className="mt-10 space-y-8">
              <div>
                <dt className="text-[13px] text-faint">Transport</dt>
                <dd className="mt-2 text-[15px] leading-[1.8] text-muted-foreground">
                  WSS and TLS 1.2 or newer. One binary frame carries one MessagePack envelope, up to
                  256 KiB.
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-faint">Dedup</dt>
                <dd className="mt-2 text-[15px] leading-[1.8] text-muted-foreground">
                  A UUIDv7 share id plus the job id and SHA-256 of the solution. Retries and
                  reconnects cannot double-count work.
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-faint">Frame-0 floor</dt>
                <dd className="mt-2 text-[15px] leading-[1.8] text-muted-foreground">
                  A share passes at{" "}
                  <code className="font-mono text-[13px] text-ink-soft">
                    shift &gt; 0 || score &lt;= thresholds.pool
                  </code>
                  . A higher shift wins before a lower error count.
                </dd>
              </div>
            </dl>

            <Link
              href="/protocol"
              className="link-quiet mt-10 inline-flex text-sm font-medium text-foreground"
            >
              Read the protocol
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <section id="start" className="pb-32 sm:pb-40">
        <div className="content-column text-center">
          <h2 data-reveal className="display text-[clamp(2rem,4.2vw,3.1rem)] text-foreground">
            Start mining in two commands.
          </h2>
          <p
            data-reveal
            className="mx-auto mt-6 max-w-[36rem] text-[17px] leading-[1.75] text-muted-foreground"
          >
            Create a worker, install the miner for Linux x64 or Windows x64, and paste the worker ID.
            The pool supplies tasks, verifies shares, and keeps the ledger.
          </p>
          <div
            data-reveal
            className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-4"
          >
            <Button asChild size="lg" className="h-12 px-6 text-sm">
              <Link href="/register">Create account</Link>
            </Button>
            <Link href="/download" className="link-quiet text-sm font-medium text-foreground">
              Check build status
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
