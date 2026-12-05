import { SectionHeading } from "./section-heading";

const steps = [
  {
    index: "01",
    title: "Lease",
    actor: "gateway",
    body: "A worker receives a lease scoped to the current epoch and its qualified seat. The lease defines exactly what is computed.",
  },
  {
    index: "02",
    title: "Compute",
    actor: "miner",
    body: "The miner runs the leased workload. Nothing is accepted on the strength of a submitter's word.",
  },
  {
    index: "03",
    title: "Candidate",
    actor: "gateway",
    body: "The result candidate is submitted to the pool gateway and enters verification.",
  },
  {
    index: "04",
    title: "Replay",
    actor: "verifier",
    body: "An independent verifier recomputes the candidate. A mismatch does not proceed to accounting.",
  },
  {
    index: "05",
    title: "Commit",
    actor: "submitter",
    body: "A verified candidate is committed on-chain. That commit is the accounting fact downstream services read.",
  },
  {
    index: "06",
    title: "Settle",
    actor: "accounting",
    body: "Epoch rewards split pool-wide by verified, committed weight. No private per-miner ledger decides a payout.",
  },
];

export function Protocol() {
  return (
    <section id="protocol" aria-labelledby="protocol-title" className="section-rule mt-16 scroll-mt-20">
      <SectionHeading
        index="01"
        label="Protocol"
        title="Six steps. One accounting fact."
        description="Verification sits between compute and accounting. A result that cannot be replayed never becomes a payout line."
      />

      <p className="mt-5 font-mono text-[11px] text-muted" data-reveal>
        lease → compute → candidate → replay → commit → settle
      </p>

      <ol className="mt-8 border-t border-line">
        {steps.map((step) => (
          <li
            key={step.index}
            className="grid gap-3 border-b border-line-soft py-5 sm:grid-cols-[42px_minmax(0,1fr)_112px] sm:gap-5"
            data-reveal
          >
            <span className="font-mono text-[11px] text-muted tabular">{step.index}</span>
            <div>
              <h3 className="text-[17px] font-medium tracking-[-0.02em]">{step.title}</h3>
              <p className="mt-1.5 max-w-[62ch] text-[13px] leading-relaxed text-muted">{step.body}</p>
            </div>
            <span className="font-mono text-[10.5px] text-muted sm:justify-self-end">{step.actor}</span>
          </li>
        ))}
      </ol>

      <p className="mt-4 max-w-[70ch] text-[12px] leading-relaxed text-muted" data-reveal>
        The miner can fall back to HTTP polling when a proxy strips WebSocket upgrades. Verification is identical
        either way.
      </p>
    </section>
  );
}
