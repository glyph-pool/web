const rows = [
  { label: "Pool fee", value: "1.2%" },
  { label: "All-in operations cost", value: "7.2%", strong: true },
];

export default function Fees() {
  return (
    <section className="section fees" id="fees" aria-labelledby="fees-title">
      <div className="shell">
        <div className="section-head">
          <div>
            <p className="kicker">
              <span className="kicker-index mono">04</span>
              Fees
            </p>
            <h2 id="fees-title">Fees, before you mine.</h2>
          </div>
          <p className="section-lede section-lede-narrow">
            The pool fee is one number. The all-in operations cost includes upstream provider costs and is shown
            before you mine, not buried in a settlement statement.
          </p>
        </div>

        <div className="fee-panel">
          <div className="fee-headline">
            <p className="fee-kicker mono">Pool fee</p>
            <p className="fee-number">1.2%</p>
            <p className="fee-caption">charged by Glyph Pool</p>
          </div>

          <div className="fee-detail">
            <dl className="fee-rows">
              {rows.map((row) => (
                <div className={`fee-row${row.strong ? " is-strong" : ""}`} key={row.label}>
                  <dt>{row.label}</dt>
                  <dd className="mono">{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="fee-statement">
              <strong>7.2% all-in operations cost.</strong> This combines the 1.2% pool fee with upstream provider costs.
              Your settlement statement itemizes both.
            </p>
            <p className="fee-scale mono">
              <span>1.2% pool</span>
              <span>7.2% all-in</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
