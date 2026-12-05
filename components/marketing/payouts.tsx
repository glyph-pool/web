import { SectionHeading } from "./section-heading";

const points = [
  {
    title: "Pool-wide by design",
    body: "There is one PPLNS calculation for the whole pool each epoch. Weight belongs to the pool, not to a private per-miner account.",
  },
  {
    title: "The commit is the fact",
    body: "Accounting starts at the on-chain commit. If a result was not committed, it is not owed.",
  },
  {
    title: "No per-identity PPLNS",
    body: "No second ledger that can drift away from chain state. One ledger, public and replayable.",
  },
];

export function Payouts() {
  return (
    <section id="payouts" aria-labelledby="payouts-title" className="section-rule mt-16 scroll-mt-20">
      <SectionHeading
        index="02"
        label="Payouts"
        title="One pool. One ledger."
        description="Pool-wide PPLNS replaces private balances with a single calculation over verified, committed work."
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <ol className="border-t border-line" data-reveal>
          {points.map((point, index) => (
            <li key={point.title} className="grid grid-cols-[32px_minmax(0,1fr)] gap-4 border-b border-line-soft py-5">
              <span className="font-mono text-[11px] text-muted tabular">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-[16px] font-medium tracking-[-0.02em]">{point.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{point.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="border-t border-line pt-5 lg:pl-8 lg:border-l" data-reveal>
          <p className="mono-label">PPLNS</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
            <span className="font-mono text-[14px]">payout<sub>i</sub> =</span>
            <span className="inline-grid text-center font-mono text-[15px] leading-tight">
              <span className="border-b border-ink px-1.5 pb-1">weight<sub>i</sub></span>
              <span className="px-1.5 pt-1">Σ weight</span>
            </span>
            <span className="font-mono text-[14px]">× epoch reward</span>
          </div>
          <p className="mt-6 border-t border-line-soft pt-3 text-[12px] leading-relaxed text-muted">
            weight = verified work committed on-chain during the epoch
          </p>
          <p className="mt-4 font-mono text-[10.5px] text-muted">settled pool-wide · no identity balances</p>
        </div>
      </div>
    </section>
  );
}
