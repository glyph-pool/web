const steps = [
  {
    index: "01",
    title: "A worker gets a lease",
    body: "Work is scoped to the current epoch and the worker's seat. A lease defines exactly what is being computed.",
  },
  {
    index: "02",
    title: "It computes",
    body: "The miner runs the leased workload. No raw result is accepted on the strength of a submitter's word.",
  },
  {
    index: "03",
    title: "A candidate is submitted",
    body: "The miner sends a result candidate to the pool gateway, where it enters verification.",
  },
  {
    index: "04",
    title: "A verifier replays it",
    body: "The candidate is recomputed by an independent verifier. A mismatch does not proceed to accounting.",
  },
  {
    index: "05",
    title: "The submitter commits",
    body: "A verified candidate is committed on-chain by the submitter. That commit is the accounting fact.",
  },
  {
    index: "06",
    title: "PPLNS settles",
    body: "Epoch rewards are split pool-wide by verified, committed weight. Settlement never reads a private ledger.",
  },
];

export default function HowItWorks() {
  return (
    <section className="section how" id="how" aria-labelledby="how-title">
      <div className="shell how-grid">
        <div className="how-intro">
          <p className="kicker">
            <span className="kicker-index mono">02</span>
            Protocol
          </p>
          <h2 id="how-title">Every candidate earns its commit.</h2>
          <p className="section-lede">
            Verification sits between compute and accounting. A result that cannot be replayed never becomes a payout
            line.
          </p>
          <p className="how-aside mono">lease → compute → candidate → replay → commit → settle</p>
        </div>

        <ol className="how-steps">
          {steps.map((step) => (
            <li key={step.index}>
              <span className="how-index mono">{step.index}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
