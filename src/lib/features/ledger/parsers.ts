import type {
  AccountingMode,
  AccountingModeView,
  Allocation,
  AuditEvent,
  Balance,
  Credit,
  CreditSummary,
  CreditsPage,
  DestinationStatus,
  DistributionResult,
  EpochDetail,
  EpochWindow,
  IntegrityReport,
  Payout,
  PayoutDestination,
  PayoutStatus,
  Settlement,
  UserAllocation,
} from './types.js';

export type UnknownRecord = Record<string, unknown>;

const AMOUNT_PATTERN = /^(0|[1-9][0-9]*)$/;

export function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asText(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function asOptionalText(value: unknown): string | null {
  return value === null || value === undefined ? null : asText(value);
}

function asAmount(value: unknown): string | null {
  return typeof value === 'string' && AMOUNT_PATTERN.test(value) ? value : null;
}

function asInteger(value: unknown, minimum = 0): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum
    ? value
    : null;
}

function asOptionalInteger(value: unknown, minimum = 0): number | null | undefined {
  if (value === null || value === undefined) return null;
  const parsed = asInteger(value, minimum);
  return parsed === null ? undefined : parsed;
}

function asTimestamp(value: unknown): string | null {
  const text = asText(value);
  if (!text) return null;
  return Number.isNaN(Date.parse(text)) ? null : new Date(text).toISOString();
}

function asNullableTimestamp(value: unknown): string | null | undefined {
  if (value === null || value === undefined) return null;
  return asTimestamp(value) ?? undefined;
}

function asMode(value: unknown): AccountingMode | null {
  return value === 'solo' || value === 'pplns' ? value : null;
}

function asModeView(value: unknown): AccountingModeView | null {
  return value === 'solo' || value === 'pplns' || value === 'mixed' ? value : null;
}

function asPayoutStatus(value: unknown): PayoutStatus | null {
  return value === 'requested' || value === 'approved' || value === 'paid' || value === 'cancelled'
    ? value
    : null;
}

function asDestinationStatus(value: unknown): DestinationStatus | null {
  return value === 'unverified' || value === 'verified' ? value : null;
}

export function parseAccountingMode(value: unknown): AccountingMode | null {
  const root = asRecord(value);
  if (!root) return null;
  if (!asText(root.userId)) return null;
  const mode = asMode(root.mode);
  if (!mode) return null;
  if (root.effectiveMode !== undefined && asMode(root.effectiveMode) !== mode) return null;
  return mode;
}

export function parseAccountingModeMutation(value: unknown): AccountingMode | null {
  const root = asRecord(value);
  if (!root) return null;
  if (root.subjectType !== 'user' && root.subjectType !== 'rig') return null;
  if (!asText(root.subjectId)) return null;
  return asMode(root.mode);
}

export function parseBalance(value: unknown): Balance | null {
  const root = asRecord(value);
  if (!root) return null;
  if (root.currency !== 'QU') return null;
  const available = asAmount(root.available);
  const reserved = asAmount(root.reserved);
  const paid = asAmount(root.paid);
  if (available === null || reserved === null || paid === null) return null;
  return { currency: 'QU', available, reserved, paid };
}

function parseCreditSummary(value: unknown): CreditSummary | null {
  const root = asRecord(value);
  if (!root) return null;
  const workEpoch = asInteger(root.workEpoch);
  const mode = asModeView(root.mode);
  const shares = asInteger(root.shares);
  const weight = asAmount(root.weight);
  if (workEpoch === null || mode === null || shares === null || weight === null) return null;
  if (!Array.isArray(root.identities)) return null;
  const identities: string[] = [];
  for (const identity of root.identities) {
    const text = asText(identity);
    if (!text) return null;
    identities.push(text);
  }
  return { workEpoch, mode, shares, weight, identities };
}

function parseCredit(value: unknown): Credit | null {
  const root = asRecord(value);
  if (!root) return null;
  const shareId = asText(root.shareId);
  const identity = asText(root.identity);
  const mode = asMode(root.mode);
  const workEpoch = asInteger(root.workEpoch);
  const providerScore = asAmount(root.providerScore);
  const providerShift = asInteger(root.providerShift);
  const weight = asAmount(root.weight);
  const formula = asText(root.formula);
  const evidence =
    root.evidence === 'onchain' || root.evidence === 'epoch_close' ? root.evidence : null;
  const onchainTick = asOptionalInteger(root.onchainTick);
  const onchainIndex = asOptionalInteger(root.onchainIndex);
  const createdAt = asTimestamp(root.createdAt);
  if (
    !shareId ||
    !identity ||
    !mode ||
    workEpoch === null ||
    providerScore === null ||
    providerShift === null ||
    weight === null ||
    !formula ||
    !evidence ||
    onchainTick === undefined ||
    onchainIndex === undefined ||
    !createdAt
  ) {
    return null;
  }
  return {
    shareId,
    identity,
    mode,
    workEpoch,
    providerScore,
    providerShift,
    weight,
    formula,
    evidence,
    onchainTick,
    onchainIndex,
    createdAt,
  };
}

export function parseCreditsPage(value: unknown): CreditsPage | null {
  const root = asRecord(value);
  if (!root) return null;
  if (!Array.isArray(root.credits)) return null;
  const credits: Credit[] = [];
  for (const item of root.credits) {
    const credit = parseCredit(item);
    if (!credit) return null;
    credits.push(credit);
  }
  const summary = root.summary === null ? null : parseCreditSummary(root.summary);
  if (root.summary !== null && summary === null) return null;
  return { summary, credits };
}

function parseAllocation(value: unknown): Allocation | null {
  const root = asRecord(value);
  if (!root) return null;
  const userId = asText(root.userId);
  const mode = asMode(root.mode);
  const weight = asAmount(root.weight);
  const gross = asAmount(root.gross);
  const fee = asAmount(root.fee);
  const net = asAmount(root.net);
  if (!userId || !mode || weight === null || gross === null || fee === null || net === null) {
    return null;
  }
  return { userId, mode, weight, gross, fee, net };
}

function parseUserAllocation(value: unknown): UserAllocation | null {
  const base = parseAllocation(value);
  const root = asRecord(value);
  if (!base || !root) return null;
  const revenueEpoch = asInteger(root.revenueEpoch);
  const workEpoch = asInteger(root.workEpoch);
  const ledgerTxnId = asText(root.ledgerTxnId);
  if (revenueEpoch === null || workEpoch === null || !ledgerTxnId) return null;
  return { ...base, revenueEpoch, workEpoch, ledgerTxnId };
}

export function parseAllocations(value: unknown): UserAllocation[] | null {
  const root = asRecord(value);
  if (!root || !Array.isArray(root.allocations)) return null;
  const allocations: UserAllocation[] = [];
  for (const item of root.allocations) {
    const allocation = parseUserAllocation(item);
    if (!allocation) return null;
    allocations.push(allocation);
  }
  return allocations;
}

function parseDestination(value: unknown): PayoutDestination | null {
  const root = asRecord(value);
  if (!root) return null;
  const address = asText(root.address);
  const status = asDestinationStatus(root.status);
  if (!address || !status) return null;
  return { address, status };
}

export function parseDestinationResponse(
  value: unknown,
): { destination: PayoutDestination | null } | null {
  const root = asRecord(value);
  if (!root) return null;
  if (root.destination === null) return { destination: null };
  const destination = parseDestination(root.destination);
  return destination ? { destination } : null;
}

function parsePayout(value: unknown): Payout | null {
  const root = asRecord(value);
  if (!root) return null;
  const id = asText(root.id);
  const userId = asText(root.userId);
  const amount = asAmount(root.amount);
  const address = asText(root.address);
  const status = asPayoutStatus(root.status);
  const requestedAt = asTimestamp(root.requestedAt);
  const approvedAt = asNullableTimestamp(root.approvedAt);
  const paidAt = asNullableTimestamp(root.paidAt);
  const cancelledAt = asNullableTimestamp(root.cancelledAt);
  if (
    !id ||
    !userId ||
    amount === null ||
    !address ||
    !status ||
    !requestedAt ||
    approvedAt === undefined ||
    paidAt === undefined ||
    cancelledAt === undefined
  ) {
    return null;
  }
  const txReference = asOptionalText(root.txReference);
  return {
    id,
    userId,
    amount,
    address,
    status,
    txReference,
    requestedAt,
    approvedAt,
    paidAt,
    cancelledAt,
  };
}

export function parsePayoutList(value: unknown): Payout[] | null {
  const root = asRecord(value);
  if (!root || !Array.isArray(root.payouts)) return null;
  const payouts: Payout[] = [];
  for (const item of root.payouts) {
    const payout = parsePayout(item);
    if (!payout) return null;
    payouts.push(payout);
  }
  return payouts;
}

export function parsePayoutResponse(value: unknown): Payout | null {
  const root = asRecord(value);
  return root ? parsePayout(root.payout) : null;
}

function parseSettlement(value: unknown): Settlement | null {
  const root = asRecord(value);
  if (!root) return null;
  const id = asText(root.id);
  const revenueEpoch = asInteger(root.revenueEpoch);
  const workEpoch = asInteger(root.workEpoch);
  const scope = root.scope === 'identity' || root.scope === 'epoch' ? root.scope : null;
  const amount = asAmount(root.amount);
  const feeBps = asInteger(root.feeBps);
  const source = asText(root.source);
  const reference = asText(root.reference);
  const status = root.status === 'recorded' || root.status === 'distributed' ? root.status : null;
  if (
    !id ||
    revenueEpoch === null ||
    workEpoch === null ||
    !scope ||
    amount === null ||
    feeBps === null ||
    feeBps > 10_000 ||
    !source ||
    !reference ||
    !status
  ) {
    return null;
  }
  return {
    id,
    revenueEpoch,
    workEpoch,
    scope,
    identity: typeof root.identity === 'string' ? root.identity : '',
    amount,
    feeBps,
    source,
    reference,
    status,
    ledgerTxnId: typeof root.ledgerTxnId === 'string' ? root.ledgerTxnId : '',
  };
}

export function parseSettlementResponse(value: unknown): Settlement | null {
  const root = asRecord(value);
  return root ? parseSettlement(root.settlement) : null;
}

function parseEpochWindow(value: unknown): EpochWindow | null {
  const root = asRecord(value);
  if (!root) return null;
  const revenueEpoch = asInteger(root.revenueEpoch);
  const workEpoch = asInteger(root.workEpoch);
  const windowEpochs = asInteger(root.windowEpochs, 1);
  const feeBps = asInteger(root.feeBps);
  const status = asText(root.status);
  const weightsHash = asOptionalText(root.weightsHash);
  const settledAt = asNullableTimestamp(root.settledAt);
  if (
    revenueEpoch === null ||
    workEpoch === null ||
    windowEpochs === null ||
    feeBps === null ||
    feeBps > 10_000 ||
    !status ||
    settledAt === undefined
  ) {
    return null;
  }
  return { revenueEpoch, workEpoch, windowEpochs, feeBps, status, weightsHash, settledAt };
}

export function parseEpochDetail(value: unknown): EpochDetail | null {
  const root = asRecord(value);
  if (!root) return null;
  const window = parseEpochWindow(root.window);
  if (!window || !Array.isArray(root.settlements) || !Array.isArray(root.allocations)) return null;
  const settlements: Settlement[] = [];
  for (const item of root.settlements) {
    const settlement = parseSettlement(item);
    if (!settlement) return null;
    settlements.push(settlement);
  }
  const allocations: Allocation[] = [];
  for (const item of root.allocations) {
    const allocation = parseAllocation(item);
    if (!allocation) return null;
    allocations.push(allocation);
  }
  return { window, settlements, allocations };
}

export function parseDistributionResult(value: unknown): DistributionResult | null {
  const root = asRecord(value);
  if (!root) return null;
  const revenueEpoch = asInteger(root.revenueEpoch);
  const workEpoch = asInteger(root.workEpoch);
  const gross = asAmount(root.gross);
  const fee = asAmount(root.fee);
  const net = asAmount(root.net);
  const unallocated = asAmount(root.unallocated);
  const weightsHash = asText(root.weightsHash);
  const ledgerTxnId = asText(root.ledgerTxnId);
  if (
    revenueEpoch === null ||
    workEpoch === null ||
    gross === null ||
    fee === null ||
    net === null ||
    unallocated === null ||
    !weightsHash ||
    !ledgerTxnId ||
    !Array.isArray(root.allocations)
  ) {
    return null;
  }
  const allocations: Allocation[] = [];
  for (const item of root.allocations) {
    const allocation = parseAllocation(item);
    if (!allocation) return null;
    allocations.push(allocation);
  }
  return {
    revenueEpoch,
    workEpoch,
    gross,
    fee,
    net,
    unallocated,
    weightsHash,
    ledgerTxnId,
    allocations,
  };
}

export function parseIntegrity(value: unknown): IntegrityReport | null {
  const root = asRecord(value);
  if (!root) return null;
  const transactions = asInteger(root.transactions);
  const duplicateKeys = asInteger(root.duplicateKeys);
  if (transactions === null || duplicateKeys === null || !Array.isArray(root.unbalanced)) {
    return null;
  }
  const unbalanced: IntegrityReport['unbalanced'] = [];
  for (const item of root.unbalanced) {
    const row = asRecord(item);
    if (!row) return null;
    const txnId = asText(row.txnId);
    const total = asAmount(row.total);
    const debits = asAmount(row.debits);
    const credits = asAmount(row.credits);
    if (!txnId || total === null || debits === null || credits === null) return null;
    unbalanced.push({ txnId, total, debits, credits });
  }
  return { transactions, unbalanced, duplicateKeys };
}

function parseAuditEvent(value: unknown): AuditEvent | null {
  const root = asRecord(value);
  if (!root) return null;
  const id = asText(root.id);
  const actorType = asText(root.actorType);
  const actorId = asText(root.actorId);
  const action = asText(root.action);
  const targetType = asText(root.targetType);
  const targetId = asText(root.targetId);
  const createdAt = asTimestamp(root.createdAt);
  if (!id || !actorType || !actorId || !action || !targetType || !targetId || !createdAt) {
    return null;
  }
  return {
    id,
    actorType,
    actorId,
    action,
    targetType,
    targetId,
    requestId: asOptionalText(root.requestId),
    metadata: root.metadata ?? null,
    createdAt,
  };
}

export function parseAuditEvents(value: unknown): AuditEvent[] | null {
  const root = asRecord(value);
  if (!root || !Array.isArray(root.events)) return null;
  const events: AuditEvent[] = [];
  for (const item of root.events) {
    const event = parseAuditEvent(item);
    if (!event) return null;
    events.push(event);
  }
  return events;
}
