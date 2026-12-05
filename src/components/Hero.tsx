const flow = [
  {
    index: "01",
    title: "Lease",
    body: "A worker receives a lease scoped to the current epoch.",
  },
  {
    index: "02",
    title: "Compute",
    body: "The leased workload is computed by abysspool-miner.",
  },
  {
    index: "03",
    title: "Candidate",
    body: "A result candidate is submitted to the pool gateway.",
  },
  {
    index: "04",
    title: "Replay",
    body: "An independent verifier replays the candidate before it counts.",
  },
];

export default function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="shell">
        <div className="hero-head">
          <p className="eyebrow">
            <span className="eyebrow-rule" aria-hidden="true" />
            Qubic mining pool
          </p>
          <h1 id="hero-title">
            Qubic mining,
            <br />
            <em>verified</em> and shared.
          </h1>
        </div>

        <div className="hero-grid">
          <div className="hero-copy">
            <p className="lede">
              Leases, verifier-replayed candidates, and on-chain commits. One pool-wide PPLNS ledger — no per-identity
              balances to trust.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#quickstart">
                Start mining
                <span className="btn-arrow" aria-hidden="true">
                  ↓
                </span>
              </a>
              <a className="btn btn-ghost" href="#live">
                View pool
                <span className="btn-arrow" aria-hidden="true">
                  →
                </span>
              </a>
            </div>
            <dl className="hero-facts">
              <div>
                <dt>Pool fee</dt>
                <dd>1.2%</dd>
              </div>
              <div>
                <dt>Payout</dt>
                <dd>Pool-wide PPLNS</dd>
              </div>
              <div>
                <dt>Seat target</dt>
                <dd>225</dd>
              </div>
            </dl>
          </div>

          <aside className="specimen" aria-labelledby="specimen-title">
            <div className="specimen-head">
              <h2 id="specimen-title">Epoch loop</h2>
              <span className="mono specimen-tag">verified → committed</span>
            </div>
            <ol className="specimen-flow">
              {flow.map((step) => (
                <li key={step.index}>
                  <span className="flow-index mono">{step.index}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="specimen-foot">
              The on-chain commit is the only accounting fact. Everything downstream reads from it.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
