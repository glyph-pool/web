import { isRecord } from "../miner/guards";

export type MiningLane = {
  lane: number;
  rigId: string;
  identity: string | null;
  jobId: string;
  state: string | null;
  intent: string | null;
  leaseExpiresAt: string | null;
  policyArm: string | null;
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
  eligible: boolean | null;
  /** Record tuple: higher shift wins, then lower error; tick is provenance. */
  bestShift: number | null;
  bestError: string | null;
  bestTick: number | null;
  recordGap: number | null;
  policyArm: string | null;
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
  recordCandidate: boolean;
  onchainTick: number | null;
  onchainIndex: number | null;
};

export type MiningRecordFunnel = {
  poolAccepted: number;
  providerAccepted: number;
  onchain: number;
  recordCandidates: number;
  records: number;
  acceptedLastHour: number;
  recordsLastHour: number;
};

export type MiningQueue = {
  ready: number | null;
  processing: number | null;
  dead: number | null;
  p95WaitMs: number | null;
  admissionRejected: number | null;
};

export type MiningPolicy = {
  experimentId: string | null;
  arm: string | null;
  schedulerVersion: string | null;
  parentPolicy: string | null;
  queuePolicy: string | null;
  arms: { arm: string; jobs: number }[];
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
  records: MiningRecordFunnel | null;
  queue: MiningQueue | null;
  policy: MiningPolicy | null;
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
  return {
    lane,
    rigId,
    identity: text(value.identity),
    jobId,
    state: text(value.state),
    intent: text(value.intent),
    leaseExpiresAt: timestamp(value.leaseExpiresAt),
    policyArm: text(value.policyArm),
  };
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
    eligible: typeof value.eligible === "boolean" ? value.eligible : null,
    bestShift: integer(value.bestShift),
    bestError: numericText(value.bestError),
    bestTick: integer(value.bestTick),
    recordGap: integer(value.recordGap),
    policyArm: text(value.policyArm),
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
    recordCandidate: value.recordCandidate === true,
    onchainTick: integer(value.onchainTick),
    onchainIndex: integer(value.onchainIndex),
  };
}

function parseRecords(value: unknown): MiningRecordFunnel | null {
  if (!isRecord(value)) return null;
  const counts = [
    value.poolAccepted,
    value.providerAccepted,
    value.onchain,
    value.recordCandidates,
    value.records,
    value.acceptedLastHour,
    value.recordsLastHour,
  ].map(integer);
  if (counts.some((count) => count === null)) return null;
  const [
    poolAccepted,
    providerAccepted,
    onchain,
    recordCandidates,
    records,
    acceptedLastHour,
    recordsLastHour,
  ] = counts as number[];
  return {
    poolAccepted,
    providerAccepted,
    onchain,
    recordCandidates,
    records,
    acceptedLastHour,
    recordsLastHour,
  };
}

function parseQueue(value: unknown): MiningQueue | null {
  if (!isRecord(value)) return null;
  return {
    ready: integer(value.ready),
    processing: integer(value.processing),
    dead: integer(value.dead),
    p95WaitMs: integer(value.p95WaitMs),
    admissionRejected: integer(value.admissionRejected),
  };
}

function parsePolicy(value: unknown): MiningPolicy | null {
  if (!isRecord(value)) return null;
  const arms = Array.isArray(value.arms)
    ? value.arms.flatMap((entry) => {
        if (!isRecord(entry)) return [];
        const arm = text(entry.arm);
        const jobs = integer(entry.jobs);
        return arm && jobs !== null ? [{ arm, jobs }] : [];
      })
    : [];
  return {
    experimentId: text(value.experimentId),
    arm: text(value.arm),
    schedulerVersion: text(value.schedulerVersion),
    parentPolicy: text(value.parentPolicy),
    queuePolicy: text(value.queuePolicy),
    arms,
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
    records: parseRecords(value.records),
    queue: parseQueue(value.queue),
    policy: parsePolicy(value.policy),
    generatedAt,
  };
}
