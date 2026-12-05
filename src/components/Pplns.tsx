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
    body: "Glyph Pool does not run a second, per-identity PPLNS book that can drift away from chain state. One ledger, public and replayable.",
  },
];

export default function Pplns() {
  return (
    <section className="section pplns" id="pplns" aria-labelledby="pplns-title">
      <div className="shell">
        <div className="section-head">
          <div>
            <p className="kicker">
              <span className="kicker-index mono">03</span>
              Payouts
            </p>
            <h2 id="pplns-title">One pool. One ledger.</h2>
          </div>
          <p className="section-lede section-lede-narrow">
            Pool-wide PPLNS replaces private balances with a single calculation over verified, committed work.
          </p>
        </div>

        <div className="pplns-grid">
          <div className="pplns-points">
            {points.map((point, index) => (
              <article className="pplns-point" key={point.title}>
                <span className="mono pplns-index">{String(index + 1).padStart(2, "0")}</span>
                <h3>{point.title}</h3>
                <p>{point.body}</p>
              </article>
            ))}
          </div>

          <aside className="formula" aria-labelledby="formula-title">
            <p className="mono formula-label" id="formula-title">
              PPLNS
            </p>
            <p className="formula-line">
              payout<sub>i</sub> = <span className="formula-fraction">weight<sub>i</sub></span> /{" "}
              <span className="formula-fraction">Σ weight</span> × epoch reward
            </p>
            <p className="formula-note">weight = verified work committed on-chain during the epoch</p>
            <div className="formula-rule" aria-hidden="true" />
            <p className="formula-stamp">settled pool-wide · no identity balances</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
