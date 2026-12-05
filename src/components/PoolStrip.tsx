import { formatAge, formatClock, formatCount, formatTimestamp } from "../lib/format";
import { SEATS_TARGET, usePoolSummary } from "../hooks/usePoolSummary";

const statusLabels = {
  loading: "Connecting",
  live: "Live",
  stale: "Stale",
  demo: "Demo fallback",
} as const;

export default function PoolStrip() {
  const { state, pending, refresh } = usePoolSummary();
  const summary = state.summary;
  const isDemo = state.status === "demo";
  const isStale = state.status === "stale";

  const seats = summary?.seats ?? null;
  const seatsTarget = seats?.target ?? SEATS_TARGET;
  const seatsActive = seats?.known === true ? seats.active : null;
  const seatsKnown = seatsActive !== null;
  const seatPercent = seatsActive === null ? 0 : Math.min(100, Math.round((seatsActive / seatsTarget) * 100));

  const updatedLabel =
    state.status === "loading"
      ? "Awaiting data"
      : state.status === "stale"
        ? `Age ${formatAge(state.summary.ageSecs)} · last success ${formatTimestamp(state.summary.lastSuccessAt)}`
        : `Updated ${formatClock(state.fetchedAt)}`;

  const bandClass = ["pool-band", isDemo ? "is-demo" : "", isStale ? "is-stale" : ""]
    .filter(Boolean)
    .join(" ");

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
              Read from <code>/api/v1/pool/summary</code>. Live data, a stale snapshot, and the demo fallback are
              labelled differently. Seat counts the gateway does not know are shown as unknown, never as zero.
            </p>
          </div>
          <div className="live-meta">
            <span className={`status status-${state.status}`}>
              <span className="status-dot" aria-hidden="true" />
              {statusLabels[state.status]}
            </span>
            <span className="live-updated mono">{updatedLabel}</span>
            <button className="btn btn-quiet btn-small" type="button" onClick={refresh} disabled={pending}>
              {pending ? "Syncing…" : "Refresh"}
            </button>
          </div>
        </div>

        <div className={bandClass} aria-live="polite" aria-busy={pending}>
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
                {seatsActive === null ? "—" : formatCount(seatsActive)}
                <span className="stat-suffix"> / {formatCount(seatsTarget)}</span>
              </dd>
              {seatsKnown ? (
                <div className="seat-meter" aria-hidden="true">
                  <span style={{ width: `${seatPercent}%` }} />
                </div>
              ) : (
                <p className="stat-unknown mono">unknown</p>
              )}
            </div>
          </dl>

          {isDemo ? (
            <p className="pool-notice">
              <span className="pool-notice-badge mono">DEMO</span>
              {state.reason === "gateway reports demo mode"
                ? "The gateway is reporting demo data. These values are not live pool numbers."
                : `The live pool endpoint is unavailable (${state.reason}). These values are demo data, not live pool numbers.`}
            </p>
          ) : isStale ? (
            <p className="pool-notice pool-notice-stale">
              <span className="pool-notice-badge mono">STALE</span>
              The gateway is serving stale data (age {formatAge(state.summary.ageSecs)}, last success{" "}
              {formatTimestamp(state.summary.lastSuccessAt)}). Counts are the last known values, not a live reading.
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
