const rows = [
  { label: "Pool fee", value: "1.2%" },
  { label: "Upstream hosting pass-through", value: "6%" },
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
            The pool fee is one number. The hosting pass-through is another. Both are shown here, not buried in a
            settlement statement.
          </p>
        </div>

        <div className="fee-panel">
          <div className="fee-headline">
            <p className="fee-kicker mono">Pool fee</p>
            <p className="fee-number">1.2%</p>
            <p className="fee-caption">charged by AbyssPool</p>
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
              <strong>6% upstream hosting pass-through; 7.2% all-in operations cost.</strong> The all-in figure is the
              pool fee plus the upstream pass-through: 1.2% + 6% = 7.2%.
            </p>
            <div className="fee-split" aria-hidden="true">
              <span className="fee-split-pool" />
              <span className="fee-split-hosting" />
            </div>
            <p className="fee-scale mono">
              <span>1.2% pool</span>
              <span>6% hosting</span>
              <span>7.2% all-in</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
