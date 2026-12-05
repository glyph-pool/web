import { useEffect, useState } from "react";
import { usePoolSummary } from "../hooks/usePoolSummary";
import { formatCount } from "../lib/format";
import { Wordmark } from "./Wordmark";

type Session = { user?: { id: string; email: string; username?: string; name?: string } };
type Proposal = { proposal_id: string; title: string; contract: string; status: string; epoch: number; url: string };

export default function Dashboard() {
  const pool = usePoolSummary();
  const [session, setSession] = useState<Session | null>(null);
  const [checked, setChecked] = useState(false);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [inventory, setInventory] = useState<Record<string, unknown> | null>(null);
  const [ballotError, setBallotError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const response = await fetch("/api/auth/get-session", { credentials: "include" });
      const body = response.ok ? await response.json() : null;
      if (cancelled) return;
      if (!body?.user) {
        window.location.href = "/login";
        return;
      }
      setSession(body);
      setChecked(true);
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    Promise.all([
      fetch("/api/v1/governance/proposals").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/v1/indexer/inventory").then((r) => (r.ok ? r.json() : null)),
    ]).then(([gov, inv]) => {
      if (cancelled) return;
      if (gov?.proposals) setProposals(gov.proposals);
      if (inv) setInventory(inv);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [session]);

  async function castBallot(proposalId: string, choice: string) {
    setBallotError(null);
    const response = await fetch(`/api/v1/governance/proposals/${encodeURIComponent(proposalId)}/ballot`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ choice }),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      setBallotError(body?.detail ?? "ballot not recorded");
    }
  }

  async function signOut() {
    await fetch("/api/auth/sign-out", { method: "POST", credentials: "include" });
    window.location.href = "/";
  }

  if (!checked) return <main className="dashboard shell"><p className="mono">Checking session…</p></main>;

  const data = pool.state.summary;
  return (
    <main className="dashboard shell">
      <header className="dashboard-head">
        <a className="wordmark-link" href="/"><Wordmark /></a>
        <div>
          <span className="mono dashboard-user">{session?.user?.username ?? session?.user?.email}</span>
          <button className="btn btn-ghost btn-small" onClick={signOut}>Sign out</button>
        </div>
      </header>
      <p className="eyebrow mono">OPERATOR DASHBOARD</p>
      <h1>Pool control.</h1>

      <section className="dashboard-grid">
        <article className="dashboard-card">
          <h2>Pool</h2>
          <dl>
            <dt>Mode</dt><dd>{data?.mode ?? "unknown"}</dd>
            <dt>Epoch</dt><dd>{formatCount(data?.epoch ?? null)}</dd>
            <dt>Workers</dt><dd>{formatCount(data?.workers ?? null)}</dd>
            <dt>Verified candidates</dt><dd>{formatCount(data?.verifiedCandidates ?? null)}</dd>
            <dt>Seats</dt><dd>{formatCount(data?.seats?.active ?? null)} / {formatCount(data?.seats?.target ?? null)}</dd>
          </dl>
        </article>
        <article className="dashboard-card">
          <h2>Inventory</h2>
          <dl>
            <dt>Hosted IDs</dt><dd>{formatCount(inventory?.assignments as number ?? null)}</dd>
            <dt>Balances reported</dt><dd>{formatCount(inventory?.balances_reported as number ?? null)}</dd>
            <dt>Roots indexed</dt><dd>{formatCount(inventory?.roots_indexed as number ?? null)}</dd>
            <dt>Tree nodes</dt><dd>{formatCount(inventory?.tree_nodes as number ?? null)}</dd>
            <dt>Computors</dt><dd>{formatCount(inventory?.computor_count as number ?? null)}</dd>
          </dl>
        </article>
      </section>

      <section className="dashboard-card dashboard-wide">
        <h2>Governance proposals</h2>
        {proposals.length === 0 ? <p className="muted">No proposals ingested yet.</p> : (
          <ul className="proposal-list">
            {proposals.slice(0, 8).map((proposal) => (
              <li key={proposal.proposal_id}>
                <a href={proposal.url} target="_blank" rel="noreferrer">{proposal.title}</a>
                <span className="mono">{proposal.contract === "6" ? "GQMPROP" : "CCF"} · epoch {proposal.epoch} · {proposal.status}</span>
                <span className="ballot-actions">
                  <button className="btn btn-ghost btn-small" onClick={() => castBallot(proposal.proposal_id, "yes")}>Yes</button>
                  <button className="btn btn-ghost btn-small" onClick={() => castBallot(proposal.proposal_id, "no")}>No</button>
                  <button className="btn btn-ghost btn-small" onClick={() => castBallot(proposal.proposal_id, "abstain")}>Abstain</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {ballotError && <p className="auth-error" role="alert">{ballotError}</p>}
      </section>
    </main>
  );
}
