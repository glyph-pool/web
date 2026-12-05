import { SectionHeading } from "./section-heading";

export function Fees() {
  return (
    <section id="fees" aria-labelledby="fees-title" className="section-rule mt-16 scroll-mt-20">
      <SectionHeading
        index="03"
        label="Fees"
        title="Fees, before you mine."
        description="The pool fee is one number. The all-in operations cost also includes upstream provider costs, and both are itemized on a settlement statement."
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div data-reveal>
          <p className="mono-label">Pool fee</p>
          <p className="mt-2 font-mono text-[clamp(64px,10vw,116px)] leading-none tracking-[-0.08em] tabular">
            1.2%
          </p>
          <p className="mt-3 text-[13px] text-muted">charged by Glyph Pool</p>

          <div className="mt-8 space-y-4" aria-hidden="true">
            <div>
              <div className="flex items-baseline justify-between font-mono text-[10.5px] text-muted">
                <span>pool</span>
                <span>1.2</span>
              </div>
              <div className="mt-1.5 h-px w-full bg-line-soft">
                <div className="h-px bg-ink" style={{ width: "16.7%" }} />
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between font-mono text-[10.5px] text-muted">
                <span>all-in</span>
                <span>7.2</span>
              </div>
              <div className="mt-1.5 h-px w-full bg-line-soft">
                <div className="h-px bg-ink" style={{ width: "100%" }} />
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-line pt-5" data-reveal>
          <dl>
            <div className="flex items-baseline justify-between border-b border-line-soft py-3">
              <dt className="text-[13px] text-muted">Pool fee</dt>
              <dd className="font-mono text-[13px] tabular">1.2%</dd>
            </div>
            <div className="flex items-baseline justify-between border-b border-line-soft py-3">
              <dt className="text-[13px] text-muted">Provider operations</dt>
              <dd className="font-mono text-[13px] tabular">6.0%</dd>
            </div>
            <div className="flex items-baseline justify-between border-b border-line py-4">
              <dt className="text-[13px] font-medium">All-in operations cost</dt>
              <dd className="font-mono text-[20px] tracking-[-0.03em] tabular">7.2%</dd>
            </div>
          </dl>

          <p className="mt-5 max-w-[48ch] text-[12.5px] leading-relaxed text-muted">
            <span className="font-mono text-foreground">1.2% + 6.0% = 7.2%.</span> The provider portion covers
            upstream infrastructure and is not a second pool fee. Your settlement statement shows both lines.
          </p>
          <p className="mt-4 font-mono text-[10.5px] text-muted">no deposit · no withdrawal fee is implied here</p>
        </div>
      </div>
    </section>
  );
}
