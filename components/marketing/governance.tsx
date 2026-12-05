import Link from "next/link";
import { SectionHeading } from "./section-heading";

const stages = [
  {
    index: "01",
    label: "At launch",
    status: "Advisory",
    body: "The pool publishes intent and takes feedback. It does not run binding votes.",
  },
  {
    index: "02",
    label: "Proposals",
    status: "CCF / GQMPROP",
    body: "Changes use Qubic's existing proposal instruments rather than a bespoke pool ballot.",
  },
  {
    index: "03",
    label: "Execution gate",
    status: "Required",
    body: "Execution must be approved before a vote can bind. Until then there are no on-chain votes.",
  },
];

export function Governance() {
  return (
    <section id="governance" aria-labelledby="governance-title" className="section-rule mt-16 scroll-mt-20">
      <SectionHeading
        index="04"
        label="Governance"
        title="Advisory at launch. Read-only by design."
        description="Proposals run through CCF and GQMPROP. The console records advisory ballots against a signed-in account; it does not produce an on-chain vote instruction."
      />

      <div className="mt-8 border-t border-line" data-reveal>
        {stages.map((stage) => (
          <div
            key={stage.index}
            className="grid gap-3 border-b border-line-soft py-5 sm:grid-cols-[42px_150px_minmax(0,1fr)_120px] sm:items-baseline sm:gap-5"
          >
            <span className="font-mono text-[11px] text-muted tabular">{stage.index}</span>
            <h3 className="text-[15px] font-medium">{stage.label}</h3>
            <p className="max-w-[58ch] text-[13px] leading-relaxed text-muted">{stage.body}</p>
            <span className="font-mono text-[10.5px] text-muted sm:justify-self-end">{stage.status}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" data-reveal>
        <p className="max-w-[62ch] text-[12px] leading-relaxed text-muted">
          Advisory means advisory: reading and proposing, not binding. Governance stays read-only until execution
          approval exists.
        </p>
        <Link href="/dashboard" className="text-link shrink-0 text-[12px]">
          Open the console
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
