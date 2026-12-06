import { collectPoolActivity } from "@/lib/server/activity";
import {
  cached,
  GATEWAY_BASE,
  INDEXER_BASE,
  upstream,
} from "@/lib/server/upstream";
import type { PoolActivity } from "@/lib/types";
import type {
  OpsAlert,
  OpsBottleneck,
  OpsBottlenecks,
  OpsCoordinator,
  OpsFleet,
  OpsIdentities,
  OpsIdentity,
  OpsInventory,
  OpsLastSelection,
  OpsLeases,
  OpsLink,
  OpsPool,
  OpsProvider,
  OpsScheduler,
  OpsSeverity,
  OpsSourceReport,
  OpsStatus,
  OpsSubmissions,
  OpsTree,
  OpsVerifier,
  OpsVerifierReason,
  OpsViewer,
  OpsWorkers,
} from "@/components/ops/types";

const COORDINATOR_BASE = process.env.GLYPH_COORDINATOR_URL ?? "http://coordinator:8080";
const SCHEDULER_BASE = process.env.GLYPH_SCHEDULER_URL ?? "http://scheduler:8080";
const VERIFIER_BASE = process.env.GLYPH_VERIFIER_URL ?? "http://verifier:8080";
const SUBMITTER_BASE = process.env.GLYPH_SUBMITTER_URL ?? "http://submitter:8080";

const FETCH_TIMEOUT_MS = 4_500;
const METRICS_TIMEOUT_MS = 4_000;
const DATA_TTL_MS = 5_000;

const VERIFIER_REASON_PREFIX = "glyph_pool_verifier_reason_";
const VERIFIER_REASON_SUFFIX = "_total";
const VERIFIER_REASON_MICROS_SUFFIX = "_micros_total";

type JsonRecord = Record<string, unknown>;
type OpsData = Omit<OpsStatus, "generated_at" | "host" | "viewer">;

function asRecord(value: unknown): JsonRecord | null {
  return typeof value === "object" && value !== null ? (value as JsonRecord) : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function flag(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function stringArray(value: unknown): string[] {
  return asArray(value).filter((item): item is string => typeof item === "string");
}

function upstreamDetail(data: unknown): string | null {
  const record = asRecord(data);
  if (!record) return typeof data === "string" && data.length > 0 ? data.slice(0, 240) : null;
  for (const key of ["detail", "error", "message", "reason"]) {
    const value = text(record[key]);
    if (value) return value;
  }
  return null;
}

type JsonFetch = { source: OpsSourceReport; data: unknown };

async function fetchJson(name: string, base: string, path: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<JsonFetch> {
  const fetchedAt = new Date().toISOString();
  const result = await upstream(base, path, {}, timeoutMs);
  return {
    source: {
      name,
      ok: result.ok,
      status: result.status,
      fetched_at: fetchedAt,
      detail: result.ok ? null : upstreamDetail(result.data),
    },
    data: result.data,
  };
}

type MetricsFetch = {
  source: OpsSourceReport;
  counters: Map<string, number> | null;
};

function parseMetricCounters(body: string): Map<string, number> {
  const counters = new Map<string, number>();
  for (const rawLine of body.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const fields = line.split(/\s+/);
    const name = fields[0];
    const value = Number(fields[1]);
    if (!name || name.includes("{") || !Number.isFinite(value)) continue;
    counters.set(name, value);
  }
  return counters;
}

async function fetchMetrics(name: string, base: string): Promise<MetricsFetch> {
  const fetchedAt = new Date().toISOString();
  try {
    const response = await fetch(`${base.replace(/\/+$/, "")}/metrics`, {
      cache: "no-store",
      headers: { accept: "text/plain" },
      signal: AbortSignal.timeout(METRICS_TIMEOUT_MS),
    });
    if (!response.ok) {
      return {
        source: {
          name,
          ok: false,
          status: response.status,
          fetched_at: fetchedAt,
          detail: `metrics returned HTTP ${response.status}`,
        },
        counters: null,
      };
    }
    const counters = parseMetricCounters(await response.text());
    return {
      source: { name, ok: true, status: response.status, fetched_at: fetchedAt, detail: null },
      counters: counters.size > 0 ? counters : null,
    };
  } catch {
    return {
      source: {
        name,
        ok: false,
        status: null,
        fetched_at: fetchedAt,
        detail: "metrics endpoint unreachable",
      },
      counters: null,
    };
  }
}

function normalizePool(raw: JsonRecord | null): OpsPool {
  if (!raw) {
    return {
      mode: null,
      epoch: null,
      tick: null,
      stale: null,
      age_secs: null,
      last_success_at: null,
      counters_source: null,
      workers_online: null,
      leases_active: null,
      candidates_verified: null,
      seats: { target: null, active: null, known: null },
    };
  }
  const seats = asRecord(raw.seats);
  return {
    mode: text(raw.mode),
    epoch: num(raw.epoch),
    tick: num(raw.tick),
    stale: flag(raw.stale),
    age_secs: num(raw.age_secs),
    last_success_at: text(raw.last_success_at),
    counters_source: text(raw.counters_source),
    workers_online: num(raw.workers_online),
    leases_active: num(raw.leases_active),
    candidates_verified: num(raw.candidates_verified),
    seats: {
      target: num(seats?.target),
      active: num(seats?.active),
      known: flag(seats?.known),
    },
  };
}

function normalizeProvider(raw: JsonRecord | null): OpsProvider {
  return {
    reachable: flag(raw?.reachable),
    ready: flag(raw?.ready),
    stale: flag(raw?.stale),
    epoch: num(raw?.epoch),
    tick: num(raw?.tick),
    last_success_at: text(raw?.last_success_at),
    age_secs: num(raw?.age_secs),
    assignments: num(raw?.assignments),
    live: num(raw?.live),
    should_mine_for: num(raw?.should_mine_for),
    qualified: num(raw?.qualified),
    last_error: text(raw?.last_error),
  };
}

function normalizeWorkers(raw: JsonRecord | null, bottlenecks: JsonRecord | null): OpsWorkers {
  return {
    active: num(raw?.active),
    stale: num(raw?.stale),
    disabled: num(raw?.disabled),
    gateway_online: num(raw?.gateway_online),
    idle: num(bottlenecks?.workers_idle),
    idle_seconds: num(bottlenecks?.worker_idle_seconds),
  };
}

function normalizeLeases(raw: JsonRecord | null, schedulerBottleneck: JsonRecord | null): OpsLeases {
  return {
    active: num(raw?.active),
    oldest_age_secs: num(raw?.oldest_age_secs),
    expired_open: num(raw?.expired_open),
    issued: num(schedulerBottleneck?.queue_depth),
    oldest_issued_age_secs: num(schedulerBottleneck?.oldest_queue_age_secs),
  };
}

function normalizeSubmissions(raw: JsonRecord | null): OpsSubmissions {
  return {
    source_ok: flag(raw?.source_ok),
    breaker_open: flag(raw?.breaker_open),
    mode: text(raw?.mode),
    breaker_reason: text(raw?.breaker_reason),
    total: num(raw?.total),
    pending: num(raw?.pending),
    accepted: num(raw?.accepted),
    rejected: num(raw?.rejected),
    expired: num(raw?.expired),
    retracted: num(raw?.retracted),
    retryable: num(raw?.retryable),
    submitted_per_minute: num(raw?.submitted_per_minute),
    accepted_per_minute: num(raw?.accepted_per_minute),
    rejected_per_minute: num(raw?.rejected_per_minute),
    reject_ratio: num(raw?.reject_ratio),
  };
}

function normalizeBottleneck(raw: unknown): OpsBottleneck {
  const record = asRecord(raw);
  return {
    queue_depth: num(record?.queue_depth),
    oldest_queue_age_secs: num(record?.oldest_queue_age_secs),
    latency_ms: num(record?.latency_ms),
  };
}

function normalizeBottlenecks(raw: JsonRecord | null): OpsBottlenecks {
  return {
    gateway: normalizeBottleneck(raw?.gateway),
    indexer: normalizeBottleneck(raw?.indexer),
    scheduler: normalizeBottleneck(raw?.scheduler),
    submitter: normalizeBottleneck(raw?.submitter),
    verifier: normalizeBottleneck(raw?.verifier),
    database: normalizeBottleneck(raw?.database),
    submission_rate_per_minute: num(raw?.submission_rate_per_minute),
    rejection_rate_per_minute: num(raw?.rejection_rate_per_minute),
    verifier_in_flight: num(raw?.verifier_in_flight),
    oldest_candidate_age_secs: num(raw?.oldest_candidate_age_secs),
    accepted_unsubmitted: num(raw?.accepted_unsubmitted),
    oldest_accepted_unsubmitted_age_secs: num(raw?.oldest_accepted_unsubmitted_age_secs),
    provider_receipt_lag_secs: num(raw?.provider_receipt_lag_secs),
    workers_idle: num(raw?.workers_idle),
    worker_idle_seconds: num(raw?.worker_idle_seconds),
    submitted_last_window: num(raw?.submitted_last_window),
    zero_submit: flag(raw?.zero_submit),
  };
}

function normalizeRecommendations(value: unknown): OpsAlert[] {
  const alerts: OpsAlert[] = [];
  for (const item of asArray(value)) {
    const record = asRecord(item);
    if (!record) continue;
    const message = text(record.message);
    if (!message) continue;
    const rawSeverity = text(record.severity);
    const severity: OpsSeverity =
      rawSeverity === "critical" || rawSeverity === "warning" || rawSeverity === "info"
        ? rawSeverity
        : "info";
    alerts.push({ severity, code: text(record.code) ?? "coordinator", message });
  }
  return alerts;
}

function normalizeCoordinator(raw: JsonRecord): OpsCoordinator {
  const bottlenecksRaw = asRecord(raw.bottlenecks);
  const bottlenecks = normalizeBottlenecks(bottlenecksRaw);
  return {
    status: text(raw.status),
    ready: flag(raw.ready),
    observed_at: text(raw.observed_at),
    poll_seq: num(raw.poll_seq),
    pool: normalizePool(asRecord(raw.pool)),
    provider: normalizeProvider(asRecord(raw.provider)),
    scheduler: {
      reachable: flag(asRecord(raw.scheduler)?.reachable),
      draining: flag(asRecord(raw.scheduler)?.draining),
    },
    database: {
      reachable: flag(asRecord(raw.database)?.reachable),
      epoch: num(asRecord(raw.database)?.epoch),
      tick: num(asRecord(raw.database)?.tick),
      last_success_at: text(asRecord(raw.database)?.last_success_at),
      age_secs: num(asRecord(raw.database)?.age_secs),
      error: text(asRecord(raw.database)?.error),
    },
    free_identities: num(raw.free_identities),
    workers: normalizeWorkers(asRecord(raw.workers), bottlenecksRaw),
    leases: normalizeLeases(asRecord(raw.leases), asRecord(bottlenecksRaw?.scheduler)),
    submissions: normalizeSubmissions(asRecord(raw.submissions)),
    bottlenecks,
    recommendations: normalizeRecommendations(raw.recommendations),
    sources: asArray(raw.sources).flatMap((item) => {
      const record = asRecord(item);
      if (!record) return [];
      return [
        {
          name: text(record.name) ?? "unknown",
          configured: flag(record.configured) ?? false,
          ok: flag(record.ok) ?? false,
          latency_ms: num(record.latency_ms),
          error: text(record.error),
        },
      ];
    }),
    actions: {
      mode: text(asRecord(raw.actions)?.mode),
      allowed: stringArray(asRecord(raw.actions)?.allowed),
      applied: stringArray(asRecord(raw.actions)?.applied),
      reason: text(asRecord(raw.actions)?.reason),
    },
  };
}

function normalizeScheduler(raw: JsonRecord | null, source: OpsSourceReport): OpsScheduler {
  const budgets = asRecord(raw?.capability_budgets);
  const last = asRecord(raw?.last_selection);
  const lastSelection: OpsLastSelection | null = last
    ? {
        worker_id: text(last.worker_id),
        device_mode: text(last.device_mode),
        identity: text(last.identity),
        parent_tick: num(last.parent_tick),
        anchor_tick: num(last.anchor_tick),
        parent_index: num(last.parent_index),
        parent_reason: text(last.parent_reason),
        seat_reason: text(last.seat_reason),
        phase: text(last.phase),
        arm_l: num(last.arm_l),
        arm_k: num(last.arm_k),
      }
    : null;

  return {
    fetched_at: source.fetched_at,
    up: source.ok,
    detail: source.detail,
    draining: flag(raw?.draining),
    capability_budgets: {
      cpu_nonce_count: num(budgets?.cpu_nonce_count),
      gpu_nonce_count: num(budgets?.gpu_nonce_count),
      gpu_parent_nonce_count: num(budgets?.gpu_parent_nonce_count),
    },
    last_selection: lastSelection,
  };
}

function normalizeIdentity(value: unknown): OpsIdentity | null {
  const record = asRecord(value);
  if (!record) return null;
  const identity = text(record.identity);
  if (!identity) return null;
  const prediction = asRecord(record.prediction);
  return {
    identity,
    qualified: flag(record.qualified),
    best_shift: num(record.best_shift),
    best_error: num(record.best_error),
    best_tick: num(record.best_tick),
    fresh: flag(prediction?.fresh),
    prediction_required: flag(record.prediction_required),
  };
}

function normalizeIdentities(
  raw: JsonRecord | null,
  source: OpsSourceReport,
): OpsIdentities {
  const feed = asRecord(raw?.feed);
  const rows = asArray(raw?.identities)
    .map(normalizeIdentity)
    .filter((row): row is OpsIdentity => row !== null);

  const top = [...rows]
    .sort((left, right) => {
      const leftShift = left.best_shift ?? -1;
      const rightShift = right.best_shift ?? -1;
      if (rightShift !== leftShift) return rightShift - leftShift;
      return (
        (left.best_error ?? Number.MAX_SAFE_INTEGER) -
        (right.best_error ?? Number.MAX_SAFE_INTEGER)
      );
    })
    .slice(0, 12);

  let bestShift: number | null = null;
  let bestError: number | null = null;
  let bestIdentity: string | null = null;
  for (const row of rows) {
    if (row.best_shift !== null && (bestShift === null || row.best_shift > bestShift)) {
      bestShift = row.best_shift;
    }
    if (row.best_error !== null && (bestError === null || row.best_error < bestError)) {
      bestError = row.best_error;
      bestIdentity = row.identity;
    }
  }

  return {
    total: num(feed?.count) ?? (rows.length > 0 ? rows.length : null),
    qualified:
      feed !== null || rows.length > 0
        ? rows.filter((row) => row.qualified === true).length
        : null,
    stale: num(feed?.stale),
    prediction_required: num(feed?.prediction_required),
    best_shift: bestShift,
    best_error: bestError,
    best_identity: bestIdentity,
    fetched_at: source.fetched_at,
    top,
  };
}

function normalizeInventory(raw: JsonRecord | null): OpsInventory | null {
  if (!raw) return null;
  return {
    epoch: num(raw.epoch),
    assignments: num(raw.assignments),
    live: num(raw.live),
    should_mine_for: num(raw.should_mine_for),
    qualified: num(raw.qualified),
    balances_reported: num(raw.balances_reported),
    balances_missing: num(raw.balances_missing),
    total_balance_qu: num(raw.total_balance_qu),
    roots_indexed: num(raw.roots_indexed),
    tree_nodes: num(raw.tree_nodes),
    parent_anns: num(raw.parent_anns),
    computor_count: num(raw.computor_count),
    batch_count: num(raw.batch_count),
    last_errors: stringArray(raw.last_errors),
  };
}

function normalizeVerifier(metrics: MetricsFetch, coordinator: OpsCoordinator | null): OpsVerifier {
  const counters = metrics.counters;
  const reasonTotals = new Map<string, { total: number; micros: number | null }>();
  let allMicros = 0;

  if (counters) {
    for (const [name, value] of counters) {
      if (!name.startsWith(VERIFIER_REASON_PREFIX) || !name.endsWith(VERIFIER_REASON_SUFFIX)) {
        continue;
      }
      const isMicros = name.endsWith(VERIFIER_REASON_MICROS_SUFFIX);
      const suffixLength = isMicros
        ? VERIFIER_REASON_MICROS_SUFFIX.length
        : VERIFIER_REASON_SUFFIX.length;
      const reason = name.slice(VERIFIER_REASON_PREFIX.length, name.length - suffixLength);
      if (isMicros) allMicros += value;
      if (!reason || reason === "ok") continue;

      const entry = reasonTotals.get(reason) ?? { total: 0, micros: null };
      if (isMicros) entry.micros = value;
      else entry.total = value;
      reasonTotals.set(reason, entry);
    }
  }

  const reasons: OpsVerifierReason[] = [...reasonTotals.entries()]
    .map(([reason, entry]) => ({
      reason,
      total: entry.total,
      micros: entry.micros,
      avg_ms:
        entry.micros !== null && entry.total > 0
          ? entry.micros / entry.total / 1_000
          : null,
    }))
    .sort((left, right) => right.total - left.total);

  const requests = counters?.get("glyph_pool_verifier_requests_total") ?? null;
  const replays = counters?.get("glyph_pool_verifier_replays_total") ?? null;
  const hits = counters?.get("glyph_pool_verifier_cache_hits_total") ?? null;
  const misses = counters?.get("glyph_pool_verifier_cache_misses_total") ?? null;
  const queue = coordinator?.bottlenecks.verifier;

  return {
    fetched_at: metrics.source.fetched_at,
    up: metrics.counters !== null,
    detail: metrics.source.detail,
    queue_depth: queue?.queue_depth ?? null,
    oldest_queue_age_secs: queue?.oldest_queue_age_secs ?? null,
    in_flight: coordinator?.bottlenecks.verifier_in_flight ?? null,
    requests_total: requests,
    replays_total: replays,
    cache_hits: hits,
    cache_misses: misses,
    cache_hit_ratio:
      hits !== null && misses !== null && hits + misses > 0 ? hits / (hits + misses) : null,
    average_verify_ms:
      requests !== null && requests > 0 && allMicros > 0 ? allMicros / requests / 1_000 : null,
    reasons,
  };
}

function normalizeFleet(
  coordinator: OpsCoordinator | null,
  scheduler: OpsScheduler,
): OpsFleet {
  return {
    cpu: null,
    gpu: null,
    both: null,
    unknown: null,
    active: coordinator?.workers.active ?? null,
    gateway_online: coordinator?.pool.workers_online ?? null,
    last_mode: scheduler.last_selection?.device_mode ?? null,
    detail:
      "The read-only gateway summary exposes one online-worker count, not a device-mode breakdown. Mode counts are unknown; only the last granted lease mode is observed.",
  };
}

function normalizeTree(
  inventory: OpsInventory | null,
  identities: OpsIdentities,
  source: OpsSourceReport,
): OpsTree {
  return {
    tree_nodes: inventory?.tree_nodes ?? null,
    roots_indexed: inventory?.roots_indexed ?? null,
    parent_anns: inventory?.parent_anns ?? null,
    max_depth: null,
    best_error: identities.best_error,
    best_shift: identities.best_shift,
    best_identity: identities.best_identity,
    fetched_at: source.fetched_at,
    detail:
      "Tree depth is not exposed by an existing read-only status endpoint. Best score and shift are the best values across the scheduler prediction rows, not a global indexed maximum.",
  };
}

function buildAlerts(
  coordinator: OpsCoordinator | null,
  pool: OpsPool,
  activity: PoolActivity | null,
  verifier: OpsVerifier,
): OpsAlert[] {
  const alerts: OpsAlert[] = [];
  const seen = new Set<string>();
  const push = (severity: OpsSeverity, code: string, message: string) => {
    if (seen.has(code)) return;
    seen.add(code);
    alerts.push({ severity, code, message });
  };

  if (!coordinator) {
    push(
      "critical",
      "coordinator_unavailable",
      "Coordinator status is unavailable; cross-service health and queue state are unknown.",
    );
  } else {
    for (const alert of coordinator.recommendations) {
      push(alert.severity, alert.code, alert.message);
    }
    if (coordinator.bottlenecks.zero_submit === true) {
      push(
        "critical",
        "zero_submit",
        "Work is waiting, but no provider submission was attempted inside the zero-submit window.",
      );
    }
    if (coordinator.submissions.breaker_open === true) {
      push(
        "critical",
        "submitter_breaker_open",
        `Submitter circuit breaker is open${coordinator.submissions.breaker_reason ? `: ${coordinator.submissions.breaker_reason}` : "."}`,
      );
    }
  }

  if (pool.mode === "demo") {
    push(
      "critical",
      "demo_counters",
      "Gateway is serving demo or in-memory counters, not live pool data.",
    );
  }
  if (pool.stale === true) {
    push("warning", "pool_stale", "Gateway pool snapshot is stale.");
  }
  if (pool.workers_online === 0) {
    push("critical", "no_workers", "No miner workers are online.");
  }
  if ((pool.workers_online ?? 0) > 0 && (pool.leases_active ?? 0) === 0) {
    push("warning", "no_active_leases", "Workers are online but no lease is active.");
  }

  if (!activity) {
    push("warning", "activity_unavailable", "Activity counters are unavailable; rates are unknown.");
  } else if (activity.submissions_per_hour === 0 && (pool.leases_active ?? 0) > 0) {
    push("warning", "submission_rate_zero", "Submission rate is zero while leases are active.");
  }

  if (!verifier.up) {
    push("warning", "verifier_metrics_unavailable", "Verifier metrics are unavailable; latency is unknown.");
  }
  if ((verifier.queue_depth ?? 0) > 0 && (verifier.oldest_queue_age_secs ?? 0) > 120) {
    push(
      "warning",
      "verifier_backlog",
      `Verifier queue holds ${verifier.queue_depth} candidate(s); the oldest is ${verifier.oldest_queue_age_secs}s old.`,
    );
  }
  if ((coordinator?.bottlenecks.provider_receipt_lag_secs ?? 0) > 600) {
    push(
      "warning",
      "provider_receipt_lag",
      `Oldest in-flight provider receipt is ${coordinator?.bottlenecks.provider_receipt_lag_secs}s old.`,
    );
  }

  const order: Record<OpsSeverity, number> = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((left, right) => order[left.severity] - order[right.severity]);
}

function envLink(label: string, envName: string): OpsLink {
  const value = process.env[envName]?.trim();
  return {
    label,
    href: value && value.length > 0 ? value : null,
    note: value ? envName : `set ${envName} to link the operator ${label.toLowerCase()}`,
  };
}

function opsLinks(): OpsLink[] {
  return [
    envLink("Service logs", "OPS_LOGS_URL"),
    envLink("Metrics dashboards", "OPS_METRICS_URL"),
    envLink("Runbook", "OPS_RUNBOOK_URL"),
    { label: "Raw ops snapshot", href: "/api/app/ops/status", note: "protected JSON" },
    {
      label: "Coordinator status",
      href: "/api/app/ops/source/coordinator",
      note: "protected raw status",
    },
    {
      label: "Scheduler status",
      href: "/api/app/ops/source/scheduler",
      note: "protected raw status",
    },
    {
      label: "Scheduler predictions",
      href: "/api/app/ops/source/predictions",
      note: "protected raw identity rows",
    },
    {
      label: "Verifier metrics",
      href: "/api/app/ops/source/verifier",
      note: "protected Prometheus text",
    },
    {
      label: "Submitter status",
      href: "/api/app/ops/source/submitter",
      note: "protected raw status",
    },
  ];
}

async function collectActivity(): Promise<{ activity: PoolActivity | null; error: string | null }> {
  try {
    const activity = await cached("pool-activity", DATA_TTL_MS, collectPoolActivity);
    return { activity, error: null };
  } catch {
    return { activity: null, error: "activity collector failed" };
  }
}

async function loadOpsData(): Promise<OpsData> {
  const [coordinatorFetch, gatewayFetch, inventoryFetch, schedulerFetch, predictionsFetch, verifierMetrics, activityResult] =
    await Promise.all([
      fetchJson("coordinator", COORDINATOR_BASE, "/v1/coordinator/status"),
      fetchJson("gateway", GATEWAY_BASE, "/v1/pool/summary"),
      fetchJson("indexer", INDEXER_BASE, "/v1/indexer/inventory"),
      fetchJson("scheduler", SCHEDULER_BASE, "/v1/scheduler/status"),
      fetchJson("predictions", SCHEDULER_BASE, "/v1/scheduler/predictions", 6_000),
      fetchMetrics("verifier", VERIFIER_BASE),
      collectActivity(),
    ]);

  const coordinatorRecord = asRecord(coordinatorFetch.data);
  const coordinator =
    coordinatorRecord && asRecord(coordinatorRecord.pool)
      ? normalizeCoordinator(coordinatorRecord)
      : null;

  const gatewayPool = normalizePool(asRecord(gatewayFetch.data));
  const pool =
    coordinator && (coordinator.pool.mode !== null || coordinator.pool.epoch !== null)
      ? coordinator.pool
      : gatewayPool;

  const inventory = normalizeInventory(asRecord(inventoryFetch.data));
  const scheduler = normalizeScheduler(asRecord(schedulerFetch.data), schedulerFetch.source);
  const identities = normalizeIdentities(asRecord(predictionsFetch.data), predictionsFetch.source);
  const verifier = normalizeVerifier(verifierMetrics, coordinator);
  const tree = normalizeTree(inventory, identities, inventoryFetch.source);
  const fleet = normalizeFleet(coordinator, scheduler);

  const activity = activityResult.activity;
  const activitySource: OpsSourceReport = {
    name: "activity",
    ok: activity !== null,
    status: null,
    fetched_at: activity?.generated_at ?? null,
    detail: activity?.detail ?? activityResult.error,
  };

  const sources = [
    coordinatorFetch.source,
    gatewayFetch.source,
    inventoryFetch.source,
    schedulerFetch.source,
    predictionsFetch.source,
    verifierMetrics.source,
    activitySource,
  ];

  return {
    coordinator,
    pool,
    gateway_source: gatewayFetch.source,
    activity,
    activity_source: activitySource,
    verifier,
    scheduler,
    identities,
    tree,
    inventory,
    inventory_source: inventoryFetch.source,
    fleet,
    alerts: buildAlerts(coordinator, pool, activity, verifier),
    sources,
    links: opsLinks(),
  };
}

export async function loadOpsStatus(viewer: OpsViewer, host: string): Promise<OpsStatus> {
  const data = await cached("ops-data", DATA_TTL_MS, loadOpsData);
  return {
    generated_at: new Date().toISOString(),
    host,
    viewer,
    ...data,
  };
}

export const OPS_SOURCE_NAMES = [
  "coordinator",
  "gateway",
  "indexer",
  "scheduler",
  "predictions",
  "submitter",
  "verifier",
] as const;

export type OpsSourceName = (typeof OPS_SOURCE_NAMES)[number];

export function isOpsSourceName(value: string): value is OpsSourceName {
  return (OPS_SOURCE_NAMES as readonly string[]).includes(value);
}

export type OpsRawSource = {
  status: number;
  contentType: string;
  body: string;
};

/**
 * Return one upstream control-plane document without interpreting it. Only the
 * fixed names below are reachable; the caller enforces host and allowlist.
 */
export async function loadOpsRawSource(name: OpsSourceName): Promise<OpsRawSource> {
  if (name === "verifier") {
    const metrics = await fetchMetrics("verifier", VERIFIER_BASE);
    const counters = metrics.counters;
    if (!counters) {
      return {
        status: metrics.source.status ?? 503,
        contentType: "text/plain; charset=utf-8",
        body: metrics.source.detail ?? "verifier metrics unavailable",
      };
    }
    const body = [...counters.entries()]
      .map(([metric, value]) => `${metric} ${value}`)
      .join("\n");
    return { status: 200, contentType: "text/plain; charset=utf-8", body };
  }

  const target =
    name === "coordinator"
      ? { base: COORDINATOR_BASE, path: "/v1/coordinator/status" }
      : name === "gateway"
        ? { base: GATEWAY_BASE, path: "/v1/pool/summary" }
        : name === "indexer"
          ? { base: INDEXER_BASE, path: "/v1/indexer/inventory" }
          : name === "scheduler"
            ? { base: SCHEDULER_BASE, path: "/v1/scheduler/status" }
            : name === "predictions"
              ? { base: SCHEDULER_BASE, path: "/v1/scheduler/predictions" }
              : { base: SUBMITTER_BASE, path: "/v1/submitter/status" };

  const result = await upstream(target.base, target.path, {}, 6_000);
  return {
    status: result.status,
    contentType: "application/json; charset=utf-8",
    body: JSON.stringify(result.data ?? {}),
  };
}
