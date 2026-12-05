const stages = [
  {
    label: "At launch",
    status: "Active",
    body: "Governance is advisory and read-only. The pool publishes intent and takes feedback; it does not run binding votes.",
  },
  {
    label: "Proposals",
    status: "CCF / GQMPROP",
    body: "Changes are raised through Qubic's existing proposal instruments rather than a bespoke pool ballot.",
  },
  {
    label: "Execution gate",
    status: "Required",
    body: "Execution must be approved before any vote can bind. There are no on-chain votes until then.",
  },
];

export default function Governance() {
  return (
    <section className="section governance" id="governance" aria-labelledby="governance-title">
      <div className="shell">
        <div className="section-head">
          <div>
            <p className="kicker">
              <span className="kicker-index mono">05</span>
              Governance
            </p>
            <h2 id="governance-title">Advisory at launch. Read-only by design.</h2>
          </div>
          <p className="section-lede section-lede-narrow">
            No on-chain votes until execution is approved. Proposals run through CCF and GQMPROP, not a private
            governance layer.
          </p>
        </div>

        <div className="gov-track" role="list" aria-label="Governance stages">
          {stages.map((stage, index) => (
            <div className="gov-stage" role="listitem" key={stage.label}>
              <div className="gov-stage-head">
                <span className="mono gov-index">{String(index + 1).padStart(2, "0")}</span>
                <span className={`gov-status mono${index === 0 ? " is-active" : ""}`}>{stage.status}</span>
              </div>
              <h3>{stage.label}</h3>
              <p>{stage.body}</p>
            </div>
          ))}
        </div>

        <p className="gov-note">
          <span className="gov-note-mark" aria-hidden="true" />
          Advisory means advisory: reading and proposing, not binding. Governance stays read-only until execution
          approval exists.
        </p>
      </div>
    </section>
  );
}
