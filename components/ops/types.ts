import type { PoolActivity } from "@/lib/types";

export type OpsSeverity = "critical" | "warning" | "info";

export type OpsAlert = {
  severity: OpsSeverity;
  code: string;
  message: string;
};

export type OpsViewer = {
  id: string;
  email: string;
  username: string | null;
  name: string | null;
};

export type OpsSourceReport = {
  name: string;
  ok: boolean;
  status: number | null;
  fetched_at: string | null;
  detail: string | null;
};

export type OpsPool = {
  mode: string | null;
  epoch: number | null;
  tick: number | null;
  stale: boolean | null;
  age_secs: number | null;
  last_success_at: string | null;
  counters_source: string | null;
  workers_online: number | null;
  leases_active: number | null;
  candidates_verified: number | null;
  seats: { target: number | null; active: number | null; known: boolean | null };
};

export type OpsProvider = {
  reachable: boolean | null;
  ready: boolean | null;
  stale: boolean | null;
  epoch: number | null;
  tick: number | null;
  last_success_at: string | null;
  age_secs: number | null;
  assignments: number | null;
  live: number | null;
  should_mine_for: number | null;
  qualified: number | null;
  last_error: string | null;
};

export type OpsWorkers = {
  active: number | null;
  stale: number | null;
  disabled: number | null;
  gateway_online: number | null;
  idle: number | null;
  idle_seconds: number | null;
};

export type OpsLeases = {
  active: number | null;
  oldest_age_secs: number | null;
  expired_open: number | null;
  issued: number | null;
  oldest_issued_age_secs: number | null;
};

export type OpsSubmissions = {
  source_ok: boolean | null;
  breaker_open: boolean | null;
  mode: string | null;
  breaker_reason: string | null;
  total: number | null;
  pending: number | null;
  accepted: number | null;
  rejected: number | null;
  expired: number | null;
  retracted: number | null;
  retryable: number | null;
  submitted_per_minute: number | null;
  accepted_per_minute: number | null;
  rejected_per_minute: number | null;
  reject_ratio: number | null;
};

export type OpsBottleneck = {
  queue_depth: number | null;
  oldest_queue_age_secs: number | null;
  latency_ms: number | null;
};

export type OpsBottlenecks = {
  gateway: OpsBottleneck;
  indexer: OpsBottleneck;
  scheduler: OpsBottleneck;
  submitter: OpsBottleneck;
  verifier: OpsBottleneck;
  database: OpsBottleneck;
  submission_rate_per_minute: number | null;
  rejection_rate_per_minute: number | null;
  verifier_in_flight: number | null;
  oldest_candidate_age_secs: number | null;
  accepted_unsubmitted: number | null;
  oldest_accepted_unsubmitted_age_secs: number | null;
  provider_receipt_lag_secs: number | null;
  workers_idle: number | null;
  worker_idle_seconds: number | null;
  submitted_last_window: number | null;
  zero_submit: boolean | null;
};

export type OpsCoordinator = {
  status: string | null;
  ready: boolean | null;
  observed_at: string | null;
  poll_seq: number | null;
  pool: OpsPool;
  provider: OpsProvider;
  scheduler: { reachable: boolean | null; draining: boolean | null };
  database: {
    reachable: boolean | null;
    epoch: number | null;
    tick: number | null;
    last_success_at: string | null;
    age_secs: number | null;
    error: string | null;
  };
  free_identities: number | null;
  workers: OpsWorkers;
  leases: OpsLeases;
  submissions: OpsSubmissions;
  bottlenecks: OpsBottlenecks;
  recommendations: OpsAlert[];
  sources: {
    name: string;
    configured: boolean;
    ok: boolean;
    latency_ms: number | null;
    error: string | null;
  }[];
  actions: {
    mode: string | null;
    allowed: string[];
    applied: string[];
    reason: string | null;
  };
};

export type OpsVerifierReason = {
  reason: string;
  total: number;
  micros: number | null;
  avg_ms: number | null;
};

export type OpsVerifier = {
  fetched_at: string | null;
  up: boolean;
  detail: string | null;
  queue_depth: number | null;
  oldest_queue_age_secs: number | null;
  in_flight: number | null;
  requests_total: number | null;
  replays_total: number | null;
  cache_hits: number | null;
  cache_misses: number | null;
  cache_hit_ratio: number | null;
  average_verify_ms: number | null;
  reasons: OpsVerifierReason[];
};

export type OpsLastSelection = {
  worker_id: string | null;
  device_mode: string | null;
  identity: string | null;
  parent_tick: number | null;
  anchor_tick: number | null;
  parent_index: number | null;
  parent_reason: string | null;
  seat_reason: string | null;
  phase: string | null;
  arm_l: number | null;
  arm_k: number | null;
};

export type OpsScheduler = {
  fetched_at: string | null;
  up: boolean;
  detail: string | null;
  draining: boolean | null;
  capability_budgets: {
    cpu_nonce_count: number | null;
    gpu_nonce_count: number | null;
    gpu_parent_nonce_count: number | null;
  };
  last_selection: OpsLastSelection | null;
};

export type OpsIdentity = {
  identity: string;
  qualified: boolean | null;
  best_shift: number | null;
  best_error: number | null;
  best_tick: number | null;
  fresh: boolean | null;
  prediction_required: boolean | null;
};

export type OpsIdentities = {
  total: number | null;
  qualified: number | null;
  stale: number | null;
  prediction_required: number | null;
  best_shift: number | null;
  best_error: number | null;
  best_identity: string | null;
  fetched_at: string | null;
  top: OpsIdentity[];
};

export type OpsTree = {
  tree_nodes: number | null;
  roots_indexed: number | null;
  parent_anns: number | null;
  max_depth: number | null;
  best_error: number | null;
  best_shift: number | null;
  best_identity: string | null;
  fetched_at: string | null;
  detail: string | null;
};

export type OpsFleet = {
  cpu: number | null;
  gpu: number | null;
  both: number | null;
  unknown: number | null;
  active: number | null;
  gateway_online: number | null;
  last_mode: string | null;
  detail: string | null;
};

export type OpsInventory = {
  epoch: number | null;
  assignments: number | null;
  live: number | null;
  should_mine_for: number | null;
  qualified: number | null;
  balances_reported: number | null;
  balances_missing: number | null;
  total_balance_qu: number | null;
  roots_indexed: number | null;
  tree_nodes: number | null;
  parent_anns: number | null;
  computor_count: number | null;
  batch_count: number | null;
  last_errors: string[];
};

export type OpsFees = {
  pool_percent: number | null;
  provider_percent: number | null;
  source: string | null;
  fetched_at: string | null;
};

export type OpsAccountingCycle = {
  status: string | null;
  gross_qu: string | null;
  provider_fee_qu: string | null;
  pool_fee_qu: string | null;
  operations_fee_qu: string | null;
  operations_fee_ppm: number | null;
  distributable_qu: string | null;
  reserve_qu: string | null;
  eligible_count: number | null;
  excluded_count: number | null;
  attempt_count: number | null;
  accepted_count: number | null;
  improved_count: number | null;
  reward_per_attempt_qu: string | null;
  reward_per_accepted_qu: string | null;
  cost_per_accepted_qu: string | null;
  accepted_per_attempt_ppm: number | null;
  closed_at: string | null;
  updated_at: string | null;
};

export type OpsAccounting = {
  fetched_at: string | null;
  up: boolean;
  detail: string | null;
  epoch: number | null;
  cycle: OpsAccountingCycle | null;
  counts: {
    candidates_total: number | null;
    candidates_eligible: number | null;
  };
  weights: {
    rows: number | null;
    total_weight: string | null;
  };
  payouts_promised: boolean | null;
};

export type OpsClosedEpoch = {
  epoch: number | null;
  gross_qu: string | null;
  distributable_qu: string | null;
  closed_at: string | null;
};

export type OpsReconciliation = {
  status: string | null;
  epoch: number | null;
  created_at: string | null;
};

export type OpsPayout = {
  fetched_at: string | null;
  up: boolean;
  detail: string | null;
  closed_epoch_count: number | null;
  recent_closed_epochs: OpsClosedEpoch[];
  intents: {
    intents_total: number | null;
    planned_qu: string | null;
    approved_qu: string | null;
    instruction_ready_qu: string | null;
    paid_qu: string | null;
    cancelled_qu: string | null;
  };
  unmatched_revenue_total_qu: string | null;
  last_reconciliation: OpsReconciliation | null;
};

export type OpsLink = {
  label: string;
  href: string | null;
  note: string;
};

export type OpsStatus = {
  generated_at: string;
  host: string;
  viewer: OpsViewer;
  coordinator: OpsCoordinator | null;
  pool: OpsPool;
  fees: OpsFees;
  gateway_source: OpsSourceReport;
  activity: PoolActivity | null;
  activity_source: OpsSourceReport;
  verifier: OpsVerifier;
  scheduler: OpsScheduler;
  identities: OpsIdentities;
  tree: OpsTree;
  inventory: OpsInventory | null;
  inventory_source: OpsSourceReport;
  accounting: OpsAccounting;
  payout: OpsPayout;
  fleet: OpsFleet;
  alerts: OpsAlert[];
  sources: OpsSourceReport[];
  links: OpsLink[];
};
