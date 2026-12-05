import { formatClock, formatCount } from "../lib/format";
import { usePoolSummary } from "../hooks/usePoolSummary";

export default function PoolStrip() {
  const { state, pending, refresh } = usePoolSummary();
  const isDemo = state.status === "demo";
  const summary = state.summary;
  const seatsTarget = summary?.seatsTarget ?? 225;
  const seats = summary?.seats ?? null;
  const seatPercent = seats === null ? 0 : Math.min(100, Math.round((seats / seatsTarget) * 100));

  return (
    <section className="section live" id="live" aria-labelledby="live-title">
      <div className="shell">
        <div className="section-head">
          <div>
            <p className="kicker">
              <span className="kicker-index mono">01</span>
              Live pool
            </p>
            <h2 id="live-title">The pool, right now.</h2>
            <p className="section-lede">
              Read from <code>/api/v1/pool/summary</code>. If the endpoint does not answer, the strip falls back to
              values explicitly marked demo — never guessed live numbers.
            </p>
          </div>
          <div className="live-meta">
            <span className={`status status-${state.status}`}>
              <span className="status-dot" aria-hidden="true" />
              {state.status === "live" ? "Live" : state.status === "demo" ? "Demo fallback" : "Connecting"}
            </span>
            <span className="live-updated mono">
              {state.fetchedAt === null ? "Awaiting data" : formatClock(state.fetchedAt)}
            </span>
            <button className="btn btn-quiet btn-small" type="button" onClick={refresh} disabled={pending}>
              {pending ? "Syncing…" : "Refresh"}
            </button>
          </div>
        </div>

        <div className={`pool-band${isDemo ? " is-demo" : ""}`} aria-live="polite" aria-busy={pending}>
          <dl className="pool-stats">
            <div className="stat">
              <dt>Epoch</dt>
              <dd>{formatCount(summary?.epoch ?? null)}</dd>
            </div>
            <div className="stat">
              <dt>Workers</dt>
              <dd>{formatCount(summary?.workers ?? null)}</dd>
            </div>
            <div className="stat">
              <dt>Leases</dt>
              <dd>{formatCount(summary?.leases ?? null)}</dd>
            </div>
            <div className="stat">
              <dt>Verified candidates</dt>
              <dd>{formatCount(summary?.verifiedCandidates ?? null)}</dd>
            </div>
            <div className="stat stat-seats">
              <dt>
                Seats <span className="stat-target mono">/ target {formatCount(seatsTarget)}</span>
              </dt>
              <dd>
                {formatCount(summary?.seats ?? null)}
                <span className="stat-suffix"> / {formatCount(seatsTarget)}</span>
              </dd>
              <div className="seat-meter" aria-hidden="true">
                <span style={{ width: `${seatPercent}%` }} />
              </div>
            </div>
          </dl>

          {isDemo ? (
            <p className="pool-notice">
              <span className="pool-notice-badge mono">DEMO</span>
              The live pool endpoint is unavailable ({state.reason}). These values are demo data, not live pool
              numbers.
            </p>
          ) : state.status === "loading" ? (
            <p className="pool-notice">
              <span className="pool-notice-badge mono">SYNC</span>
              Fetching live pool state…
            </p>
          ) : (
            <p className="pool-notice pool-notice-live">
              <span className="pool-notice-badge mono">LIVE</span>
              Live pool summary from the gateway. Seats target is {formatCount(seatsTarget)}.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
