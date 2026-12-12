import { isRecord } from "../miner/guards";

export type MiningLane = {
  lane: number;
  rigId: string;
  jobId: string;
};

export type MiningIdentity = {
  identity: string;
  epoch: number;
  rigId: string | null;
  userId: string | null;
  jobs: number;
  shares: number;
  qualified: number;
  minScore: string | null;
  maxScore: string | null;
  providerQualified: boolean;
  live: boolean;
  node: string | null;
  /** Latest job per lane for this identity, sorted by lane. */
  lanes: MiningLane[];
};

export type MiningCandidate = {
  shareId: string;
  jobId: string;
  identity: string | null;
  userId: string;
  status: string;
  final: boolean;
  score: string | null;
  providerScore: string | null;
  providerState: string | null;
  shift: number | null;
  receivedAt: string;
};

export type MiningOverview = {
  epoch: number;
  identities: MiningIdentity[];
  candidates: MiningCandidate[];
  progress: {
    jobs: number;
    shares: number;
    accepted: number;
    pending: number;
    rejected: number;
    blocked: number;
    qualifiedIdentities: number;
  };
  scores: { min: string | null; average: string | null; max: string | null };
  generatedAt: string;
};

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function integer(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

function numericText(value: unknown): string | null {
  return typeof value === "string" && /^-?\d+(?:\.\d+)?$/.test(value) ? value : null;
}

function timestamp(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return Number.isNaN(Date.parse(value)) ? null : new Date(value).toISOString();
}

function parseLane(value: unknown): MiningLane | null {
  if (!isRecord(value)) return null;
  const lane = integer(value.lane);
  const rigId = text(value.rigId);
  const jobId = text(value.jobId);
  if (lane === null || !rigId || !jobId) return null;
  return { lane, rigId, jobId };
}

function parseIdentity(value: unknown): MiningIdentity | null {
  if (!isRecord(value)) return null;
  const identity = text(value.identity);
  const epoch = integer(value.epoch);
  const jobs = integer(value.jobs);
  const shares = integer(value.shares);
  const qualified = integer(value.qualified);
  if (!identity || epoch === null || jobs === null || shares === null || qualified === null) {
    return null;
  }
  return {
    identity,
    epoch,
    rigId: text(value.rigId),
    userId: text(value.userId),
    jobs,
    shares,
    qualified,
    minScore: numericText(value.minScore),
    maxScore: numericText(value.maxScore),
    providerQualified: value.providerQualified === true,
    live: value.live === true,
    node: text(value.node),
    lanes: Array.isArray(value.lanes)
      ? value.lanes.flatMap((lane) => {
          const parsed = parseLane(lane);
          return parsed ? [parsed] : [];
        })
      : [],
  };
}

function parseCandidate(value: unknown): MiningCandidate | null {
  if (!isRecord(value)) return null;
  const shareId = text(value.shareId);
  const jobId = text(value.jobId);
  const userId = text(value.userId);
  const status = text(value.status);
  const receivedAt = timestamp(value.receivedAt);
  if (!shareId || !jobId || !userId || !status || !receivedAt) return null;
  return {
    shareId,
    jobId,
    identity: text(value.identity),
    userId,
    status,
    final: value.final === true,
    score: numericText(value.score),
    providerScore: numericText(value.providerScore),
    providerState: text(value.providerState),
    shift: typeof value.shift === "number" && Number.isInteger(value.shift) ? value.shift : null,
    receivedAt,
  };
}

export function parseMiningOverview(value: unknown): MiningOverview | null {
  if (!isRecord(value)) return null;
  const epoch = integer(value.epoch);
  const progress = isRecord(value.progress) ? value.progress : null;
  const scores = isRecord(value.scores) ? value.scores : null;
  const generatedAt = timestamp(value.generatedAt);
  if (epoch === null || !progress || !scores || !generatedAt) return null;
  if (!Array.isArray(value.identities) || !Array.isArray(value.candidates)) return null;

  const identities = value.identities.map(parseIdentity);
  const candidates = value.candidates.map(parseCandidate);
  if (identities.some((entry) => entry === null) || candidates.some((entry) => entry === null)) {
    return null;
  }

  return {
    epoch,
    identities: identities as MiningIdentity[],
    candidates: candidates as MiningCandidate[],
    progress: {
      jobs: integer(progress.jobs) ?? 0,
      shares: integer(progress.shares) ?? 0,
      accepted: integer(progress.accepted) ?? 0,
      pending: integer(progress.pending) ?? 0,
      rejected: integer(progress.rejected) ?? 0,
      blocked: integer(progress.blocked) ?? 0,
      qualifiedIdentities: integer(progress.qualifiedIdentities) ?? 0,
    },
    scores: {
      min: numericText(scores.min),
      average: numericText(scores.average),
      max: numericText(scores.max),
    },
    generatedAt,
  };
}
