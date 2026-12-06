"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimatedDialog } from "@/components/ui/animated-dialog";
import { ModeBadge, type Mode } from "@/components/site/mode-badge";
import { useSessionGate } from "@/hooks/use-session-gate";
import {
  displayName,
  loginHref,
} from "@/lib/auth";
import {
  contractLabel,
  errorText,
  formatAge,
  formatClock,
  formatCount,
  formatTick,
  formatTimestamp,
} from "@/lib/format";
import { ApiError, useCastBallot, useInventory, usePoolSummary, useProposals, useTally } from "@/lib/queries";
import type { BallotChoice, Inventory, PoolSummary } from "@/lib/types";

const BALLOT_CHOICES: BallotChoice[] = ["yes", "no", "abstain"];

function healthAlerts(pool?: PoolSummary, inventory?: Inventory): string[] {
  const alerts: string[] = [];
  if (!pool) return alerts;
  if (pool.mode === "stale") {
    alerts.push(
      `Gateway counters are stale${pool.age_secs === null ? "" : ` by ${formatAge(pool.age_secs)}`}.`,
    );
  }
  if (pool.mode === "demo") {
    alerts.push("Gateway is reporting demo counters, not live pool data.");
  }
  if (pool.workers_online === 0) alerts.push("No miner workers are online.");
  if (pool.leases_active === 0) alerts.push("No active leases; mining is not advancing.");
  if (!pool.seats.known) alerts.push("Qualified seat count is unavailable.");
  if (inventory?.last_errors.length) {
    alerts.push(`Indexer feed errors: ${inventory.last_errors.join(", ")}.`);
  }
  return alerts;
}

export function DashboardClient() {
  const router = useRouter();
  const gate = useSessionGate("/dashboard");
  const authenticated = gate.state.status === "authenticated";

  const pool = usePoolSummary(authenticated);
  const inventory = useInventory(authenticated);
  const proposalsQuery = useProposals(authenticated);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sessionBallots, setSessionBallots] = useState<Record<string, BallotChoice>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [ballotError, setBallotError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const proposals = proposalsQuery.data?.proposals ?? [];
  const selected = proposals.find((proposal) => proposal.proposal_id === selectedId) ?? null;
  const tally = useTally(selectedId, authenticated && Boolean(selectedId));
  const ballot = useCastBallot(selectedId);

  useEffect(() => {
    if (!selectedId && proposals.length > 0) {
      setSelectedId(proposals[0]?.proposal_id ?? null);
    }
  }, [proposals, selectedId]);

  async function cast(choice: BallotChoice) {
    if (!selectedId) return;
    setNotice(null);
    setBallotError(null);

    try {
      await ballot.mutateAsync(choice);
      setSessionBallots((current) => ({ ...current, [selectedId]: choice }));
      setNotice("Ballot recorded. Advisory, not binding.");
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        router.replace(loginHref("/dashboard"));
        return;
      }
      setBallotError(errorText(cause, "Ballot not recorded."));
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    await gate.signOut();
  }

  if (gate.state.status === "loading" || gate.state.status === "anonymous") {
    return (
      <main id="main" className="shell">
        <div className="py-24">
          <p className="mono-label">Operator console</p>
          <p className="mt-3 text-[15px]">Checking your session…</p>
          <p className="mt-1 text-[12.5px] text-muted">
            You will be sent to sign in if this browser has no active session.
          </p>
        </div>
      </main>
    );
  }

  if (gate.state.status === "error") {
    return (
      <main id="main" className="shell">
        <div className="max-w-[560px] py-24">
          <p className="mono-label">Operator console</p>
          <h1 className="section-title mt-4">Session check failed.</h1>
          <p className="mt-4 border-l border-error pl-3 text-[13px] leading-relaxed text-error">
            {gate.state.error}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button type="button" size="sm" onClick={gate.refresh}>
              Try again
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={loginHref("/dashboard")}>Sign in</Link>
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const user = gate.state.user;
  const name = displayName(user);
  const firstName = name.split(/\s+/)[0] || name;
  const mode: Mode = pool.isError ? "unavailable" : pool.data?.mode ?? "loading";
  const seats = pool.data?.seats;
  const seatsKnown = Boolean(seats?.known && seats.active !== null);
  const selectedChoice = selected ? sessionBallots[selected.proposal_id] : undefined;
  const tallyRows = new Map((tally.data?.choices ?? []).map((row) => [row.choice, row]));
  const tallyTotal = tally.data?.total_ballots ?? 0;

  return (
    <main id="main" className="shell">
      <div className="ledger-grid pt-8 lg:pt-12">
        <aside className="desktop-rail" aria-label="Session and pool state">
          <div className="rail-sticky">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="mono-label">Session</span>
              <span className="font-mono text-[10.5px] text-muted">better-auth</span>
            </div>

            <div className="mt-4">
              <p className="text-[17px] font-medium tracking-[-0.02em]">{name}</p>
              <p className="mt-1 font-mono text-[11px] text-muted">{user.username ?? user.email}</p>
              <p className="mt-1 break-all font-mono text-[10.5px] text-muted">{user.email}</p>
              <p className="mt-2 font-mono text-[10.5px] text-muted">role {user.role ?? "miner"}</p>
            </div>

            <div className="mt-5 border-t border-line pt-3">
              <div className="flex items-center justify-between gap-3">
                <span className="mono-label">Pool</span>
                <ModeBadge mode={mode} />
              </div>
              <dl className="mt-2">
                <RailRow label="Epoch" value={formatCount(pool.data?.epoch)} />
                <RailRow label="Tick" value={formatTick(pool.data?.tick)} />
                <RailRow
                  label="Seats"
                  value={
                    seatsKnown && seats
                      ? `${formatCount(seats.active)} / ${formatCount(seats.target)}`
                      : `unknown / ${formatCount(seats?.target)}`
                  }
                />
                <RailRow label="Workers" value={formatCount(pool.data?.workers_online)} />
                <RailRow label="Leases" value={formatCount(pool.data?.leases_active)} />
              </dl>
              <p className="mt-2 font-mono text-[10px] leading-relaxed text-muted">
                {pool.isError
                  ? "summary unavailable"
                  : pool.data
                    ? `${formatClock(pool.dataUpdatedAt)} · ${pool.data.counters_source}`
                    : "reading summary"}
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2 border-t border-line pt-3">
              <Button asChild variant="outline" size="sm" className="justify-start">
                <Link href="/onboarding">Worker setup</Link>
              </Button>
              <Button asChild variant="ghost" size="sm" className="justify-start">
                <Link href="/download">Download miner</Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="justify-start"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </Button>
            </div>

            <div className="mt-4 border-t border-line pt-3">
              <DataSourcesDialog />
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <section aria-labelledby="dashboard-title" className="pb-8 pt-2">
            <p className="mono-label">Operator console</p>
            <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 id="dashboard-title" className="display text-[clamp(40px,5.4vw,66px)]">
                  Welcome back,
                  <br />
                  <span className="text-muted">{firstName}.</span>
                </h1>
                <p className="lede mt-5 text-[15px]">
                  Pool state, indexed inventory and advisory governance ballots. Worker credentials live on the
                  gateway, not in this account.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <Link href="/onboarding">Worker setup</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/download">Download miner</Link>
                </Button>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 border-y border-line py-2.5 lg:hidden">
              <span className="font-mono text-[10.5px] text-muted">
                signed in as {user.username ?? user.email}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                {signingOut ? "signing out" : "sign out"}
              </Button>
            </div>
          </section>

          <section aria-labelledby="pool-health-title" className="section-rule">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="pool-health-title" className="text-[15px] font-medium">
                Pool health
              </h2>
              <div className="flex items-center gap-3">
                <ModeBadge mode={mode} />
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => void pool.refetch()}
                  disabled={pool.isFetching}
                >
                  <RefreshCw aria-hidden="true" />
                  {pool.isFetching ? "syncing" : "refresh"}
                </Button>
              </div>
            </div>

            {pool.isError ? (
              <ErrorLine
                title="Pool summary unavailable."
                detail={errorText(pool.error, "The app API did not return the gateway summary.")}
                onRetry={() => void pool.refetch()}
              />
            ) : (
              <>
                <dl className="mt-5 grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-3">
                  <Stat label="Epoch" value={formatCount(pool.data?.epoch)} />
                  <Stat label="Tick" value={formatTick(pool.data?.tick)} />
                  <Stat
                    label="Qualified seats"
                    value={
                      seatsKnown && seats
                        ? `${formatCount(seats.active)} / ${formatCount(seats.target)}`
                        : `unknown / ${formatCount(seats?.target)}`
                    }
                  />
                  <Stat label="Workers online" value={formatCount(pool.data?.workers_online)} />
                  <Stat label="Active leases" value={formatCount(pool.data?.leases_active)} />
                  <Stat label="Verified candidates" value={formatCount(pool.data?.candidates_verified)} />
                </dl>
                <p className="mt-3 max-w-[74ch] font-mono text-[10.5px] leading-relaxed text-muted">
                  {mode === "stale" && pool.data
                    ? `Stale · age ${formatAge(pool.data.age_secs)} · last success ${formatTimestamp(pool.data.last_success_at)}`
                    : mode === "demo" && pool.data
                      ? "Gateway reports demo counters. These are not live pool numbers."
                      : mode === "live" && pool.data
                        ? `Live · updated ${formatClock(pool.dataUpdatedAt)} · source ${pool.data.counters_source}`
                        : "Reading /api/v1/pool/summary"}
                </p>
                {healthAlerts(pool.data, inventory.data).length > 0 ? (
                  <ul role="alert" className="mt-3 space-y-1 border-l border-warn pl-3 font-mono text-[10.5px] leading-relaxed text-warn">
                    {healthAlerts(pool.data, inventory.data).map((alert) => (
                      <li key={alert}>{alert}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 font-mono text-[10.5px] text-muted">No active operator alerts.</p>
                )}
              </>
            )}
          </section>

          <section aria-labelledby="inventory-title" className="section-rule mt-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="inventory-title" className="text-[15px] font-medium">
                Indexed inventory
              </h2>
              <span className="font-mono text-[10.5px] text-muted">indexer</span>
            </div>

            {inventory.isError ? (
              <ErrorLine
                title="Inventory unavailable."
                detail={errorText(inventory.error, "The indexer did not answer.")}
                onRetry={() => void inventory.refetch()}
              />
            ) : inventory.isPending ? (
              <p className="mt-5 font-mono text-[11px] text-muted">Reading indexer inventory…</p>
            ) : inventory.data ? (
              <>
                <dl className="mt-5 grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-4">
                  <Stat label="Epoch" value={formatCount(inventory.data.epoch)} />
                  <Stat label="Assignments" value={formatCount(inventory.data.assignments)} />
                  <Stat label="Qualified" value={formatCount(inventory.data.qualified)} />
                  <Stat label="Live" value={formatCount(inventory.data.live)} />
                  <Stat label="Roots indexed" value={formatCount(inventory.data.roots_indexed)} />
                  <Stat label="Tree nodes" value={formatCount(inventory.data.tree_nodes)} />
                  <Stat label="Computors" value={formatCount(inventory.data.computor_count)} />
                  <Stat
                    label="Balances"
                    value={`${formatCount(inventory.data.balances_reported)} / ${formatCount(inventory.data.assignments)}`}
                  />
                </dl>
                {inventory.data.last_errors.length > 0 ? (
                  <p className="mt-3 border-l border-warn pl-3 font-mono text-[10.5px] leading-relaxed text-warn">
                    feed errors: {inventory.data.last_errors.join(", ")}
                  </p>
                ) : (
                  <p className="mt-3 font-mono text-[10.5px] text-muted">no feed errors in the last poll</p>
                )}
              </>
            ) : null}
          </section>

          <section aria-labelledby="governance-title" className="section-rule mt-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mono-label">Governance</p>
                <h2 id="governance-title" className="mt-2 text-[clamp(24px,3vw,34px)] font-medium tracking-[-0.03em]">
                  Proposals and advisory ballot.
                </h2>
              </div>
              <p className="max-w-[44ch] text-[12px] leading-relaxed text-muted">
                Ballots are stored against your BetterAuth account. No on-chain vote instruction is produced here.
              </p>
            </div>

            <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
              <div className="border-t border-line">
                <div className="flex items-center justify-between border-b border-line-soft py-2">
                  <span className="text-[12px] text-muted">Proposals</span>
                  <span className="font-mono text-[10.5px] text-muted">
                    {proposalsQuery.isPending ? "reading" : `${proposals.length} total`}
                  </span>
                </div>

                {proposalsQuery.isError ? (
                  <ErrorLine
                    title="Proposals unavailable."
                    detail={errorText(proposalsQuery.error, "The governance service did not answer.")}
                    onRetry={() => void proposalsQuery.refetch()}
                  />
                ) : proposalsQuery.isPending ? (
                  <p className="py-4 font-mono text-[11px] text-muted">Reading governance index…</p>
                ) : proposals.length === 0 ? (
                  <p className="py-4 text-[12.5px] text-muted">
                    No proposals ingested yet. The governance indexer fills this list.
                  </p>
                ) : (
                  <ul>
                    {proposals.map((proposal) => {
                      const active = proposal.proposal_id === selectedId;
                      return (
                        <li key={proposal.proposal_id} className="border-b border-line-soft">
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setSelectedId(proposal.proposal_id);
                              setNotice(null);
                              setBallotError(null);
                            }}
                            className={`w-full border-l py-3 pl-3 pr-2 text-left transition-colors ${
                              active
                                ? "border-ink bg-ink/[0.045]"
                                : "border-transparent hover:border-line hover:bg-ink/[0.025]"
                            }`}
                          >
                            <span className="block text-[13.5px] leading-snug">{proposal.title}</span>
                            <span className="mt-1 block font-mono text-[10.5px] text-muted">
                              {contractLabel(proposal.contract)} · epoch {proposal.epoch} · {proposal.status}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="border-t border-line pt-3">
                <div className="flex items-center justify-between">
                  <span className="mono-label">Current ballot</span>
                  <span className="font-mono text-[10.5px] text-muted">advisory</span>
                </div>

                {!selected ? (
                  <p className="mt-4 text-[12.5px] text-muted">Select a proposal to see its ballot.</p>
                ) : (
                  <>
                    <h3 className="mt-3 text-[18px] font-medium leading-snug tracking-[-0.02em]">
                      {selected.title}
                    </h3>
                    <p className="mt-1.5 font-mono text-[10.5px] leading-relaxed text-muted">
                      {contractLabel(selected.contract)} · epoch {selected.epoch} · {selected.status}
                      {selected.proposer ? ` · ${selected.proposer}` : ""}
                    </p>
                    <a
                      href={selected.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-link mt-3 inline-flex text-[12px]"
                    >
                      Open proposal
                      <span aria-hidden="true">↗</span>
                    </a>

                    <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={`Ballot for ${selected.title}`}>
                      {BALLOT_CHOICES.map((choice) => {
                        const active = selectedChoice === choice;
                        const pending = ballot.isPending && ballot.variables === choice;
                        return (
                          <Button
                            key={choice}
                            type="button"
                            size="sm"
                            variant={active ? "default" : "outline"}
                            disabled={ballot.isPending}
                            aria-pressed={active}
                            onClick={() => void cast(choice)}
                          >
                            {pending ? "Recording…" : choice}
                          </Button>
                        );
                      })}
                    </div>

                    <p className="mt-3 font-mono text-[10.5px] text-muted">
                      your ballot this session: {selectedChoice ?? "not cast"}
                    </p>

                    {notice ? (
                      <p role="status" className="mt-3 border-l border-ok pl-3 text-[12px] text-ok">
                        {notice}
                      </p>
                    ) : null}
                    {ballotError ? (
                      <p role="alert" className="mt-3 border-l border-error pl-3 text-[12px] text-error">
                        {ballotError}
                      </p>
                    ) : null}

                    <div className="mt-6 border-t border-line pt-3" aria-live="polite">
                      <div className="flex items-baseline justify-between">
                        <span className="mono-label">Tally</span>
                        <span className="font-mono text-[10.5px] text-muted">
                          {tally.isPending
                            ? "reading"
                            : `${formatCount(tallyTotal)} ballot${tallyTotal === 1 ? "" : "s"}`}
                        </span>
                      </div>

                      {tally.isError ? (
                        <p className="mt-3 border-l border-error pl-3 text-[12px] text-error">
                          {errorText(tally.error, "Tally unavailable.")}
                        </p>
                      ) : (
                        <div className="mt-3">
                          {BALLOT_CHOICES.map((choice) => {
                            const row = tallyRows.get(choice);
                            const count = row?.ballots ?? 0;
                            const percent = tallyTotal > 0 ? Math.round((count / tallyTotal) * 100) : 0;
                            return (
                              <div key={choice} className="grid grid-cols-[64px_minmax(0,1fr)_48px] items-center gap-3 py-1">
                                <span className="font-mono text-[10.5px] text-muted">{choice}</span>
                                <span className="h-px w-full bg-line-soft" aria-hidden="true">
                                  <span className="block h-px bg-ink" style={{ width: `${percent}%` }} />
                                </span>
                                <span className="text-right font-mono text-[10.5px] tabular">
                                  {formatCount(count)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <p className="mt-4 border-l border-line pl-3 text-[11px] leading-relaxed text-muted">
                      Advisory at launch. The governance API does not read a ballot back; this page shows the choice
                      cast in this session. Voting again replaces the stored ballot.
                    </p>
                  </>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function RailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line-soft py-1.5 last:border-b-0">
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className="font-mono text-[11px] tabular">{value}</dd>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-paper px-3 py-3">
      <dt className="mono-label">{label}</dt>
      <dd className="mt-1 font-mono text-[15px] tabular">{value}</dd>
    </div>
  );
}

function ErrorLine({
  title,
  detail,
  onRetry,
}: {
  title: string;
  detail: string;
  onRetry: () => void;
}) {
  return (
    <div className="mt-4 border-l border-error pl-3">
      <p className="text-[12.5px] text-error">{title}</p>
      <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{detail}</p>
      <Button type="button" variant="ghost" size="xs" className="mt-2 px-0" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

function DataSourcesDialog() {
  return (
    <AnimatedDialog
      trigger={
        <Button type="button" variant="ghost" size="xs" className="px-0 text-muted">
          Data sources
        </Button>
      }
      title="Data sources"
      description="The browser calls the pooled app API. Service addresses resolve server-side; internal tokens are never sent to the browser."
    >
      <dl className="border-t border-line">
        <SourceRow label="Pool state" value="/api/app/pool/summary" note="gateway · cached 6s" />
        <SourceRow label="Inventory" value="/api/app/inventory" note="indexer · cached 12s" />
        <SourceRow label="Proposals" value="/api/app/governance/proposals" note="governance · cached 20s" />
        <SourceRow label="Tally" value="/api/app/governance/proposals/:id/tally" note="governance · cached 8s" />
        <SourceRow label="Ballot" value="POST /api/app/governance/proposals/:id/ballot" note="cookie forwarded" />
        <SourceRow label="Session" value="/api/auth/get-session" note="BetterAuth service" />
      </dl>
      <p className="text-[11.5px] leading-relaxed text-muted">
        TanStack Query refreshes pooled data on 15–30 second intervals. A failed upstream is reported as unavailable,
        never replaced with fabricated counters.
      </p>
    </AnimatedDialog>
  );
}

function SourceRow({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="border-b border-line-soft py-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <dt className="text-[12px]">{label}</dt>
        <dd className="font-mono text-[10.5px] text-muted">{note}</dd>
      </div>
      <p className="mt-1 break-all font-mono text-[10.5px] text-muted">{value}</p>
    </div>
  );
}
