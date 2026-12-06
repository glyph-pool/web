export type PoolMode = "live" | "stale" | "demo";

export type PoolSummary = {
  mode: PoolMode;
  epoch: number;
  tick: number;
  stale: boolean;
  last_success_at: string | null;
  age_secs: number | null;
  counters_source: string;
  workers_online: number;
  leases_active: number;
  candidates_verified: number;
  seats: {
    target: number;
    active: number | null;
    known: boolean;
  };
  fees: {
    pool_percent: number;
    provider_percent: number;
  };
};

export type ActivitySourceState = "ready" | "collecting" | "unavailable";

export type RejectedReason = {
  reason: string;
  count: number;
  per_hour: number;
};

/**
 * Candidate activity sampled from the gateway and verifier Prometheus counters.
 * Rates are measured over `window_secs` of observed samples and are `null`
 * until at least 30 seconds of samples exist.
 */
export type PoolActivity = {
  generated_at: string;
  window_secs: number | null;
  submissions_per_hour: number | null;
  accepted_per_hour: number | null;
  rejected_total_per_hour: number | null;
  rejected_window_secs: number | null;
  rejected: RejectedReason[];
  sources: {
    gateway: ActivitySourceState;
    verifier: ActivitySourceState;
  };
  detail: string | null;
};

export type Inventory = {
  epoch: number;
  assignments: number;
  live: number;
  should_mine_for: number;
  qualified: number;
  balances_reported: number;
  balances_missing: number;
  total_balance_qu: number;
  roots_indexed: number;
  tree_nodes: number;
  parent_anns: number;
  computor_count: number;
  batch_count: number;
  last_errors: string[];
};

export type Proposal = {
  proposal_id: string;
  contract: string;
  index: number;
  proposal_tick: number;
  url: string;
  title: string;
  status: string;
  epoch: number;
  kind: string;
  proposal_type: string | null;
  proposer: string | null;
  results: {
    index: number;
    option_count: number;
    proposal_tick: number;
    total_votes_authorized: number;
    total_votes_casted: number;
    option_counts: number[];
    raw: string;
  } | null;
};

export type ProposalsResponse = {
  proposals: Proposal[];
  count: number;
};

export type TallyChoice = {
  choice: "yes" | "no" | "abstain" | string;
  ballots: number;
  weight: number;
};

export type Tally = {
  proposal_id: string;
  total_ballots: number;
  choices: TallyChoice[];
};

export type BallotChoice = "yes" | "no" | "abstain";

export type BallotResponse = {
  status: "recorded";
  ballot: {
    id: string;
    choice: BallotChoice;
    weight: number;
    created_at: string;
  };
};

export type DownloadAsset = {
  id: "linux" | "windows" | "hiveos";
  label: string;
  platform: string;
  kind: "raw executable" | "archive" | "release artifact" | "installer";
  href: string;
  file: string;
  releaseFile: string | null;
  releaseUrl: string | null;
  size: number | null;
};

export type ReleaseMetadata = {
  version: string | null;
  publishedAt: string | null;
  releasePage: string;
  checksums: { name: string; href: string }[];
  assets: DownloadAsset[];
  source: "github" | "stable-links";
};

export type ApiErrorBody = {
  error?: string;
  detail?: string;
  message?: string;
};
