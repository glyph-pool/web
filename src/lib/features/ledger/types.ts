/**
 * Shapes returned by the pool ledger API. Amounts and weights are decimal
 * integer strings (QU and weight units); the web never converts them to float.
 */

export type AccountingMode = 'solo' | 'pplns';
export type AccountingModeView = AccountingMode | 'mixed';
export type PayoutStatus = 'requested' | 'approved' | 'paid' | 'cancelled';
export type DestinationStatus = 'unverified' | 'verified';

export interface Balance {
  currency: 'QU';
  available: string;
  reserved: string;
  paid: string;
}

export interface CreditSummary {
  workEpoch: number;
  mode: AccountingModeView;
  shares: number;
  weight: string;
  identities: string[];
}

export interface Credit {
  shareId: string;
  identity: string;
  mode: AccountingMode;
  workEpoch: number;
  providerScore: string;
  providerShift: number;
  weight: string;
  formula: string;
  evidence: 'onchain' | 'epoch_close';
  onchainTick: number | null;
  onchainIndex: number | null;
  createdAt: string;
}

export interface Allocation {
  userId: string;
  mode: AccountingMode;
  weight: string;
  gross: string;
  fee: string;
  net: string;
}

export interface UserAllocation extends Allocation {
  revenueEpoch: number;
  workEpoch: number;
  ledgerTxnId: string;
}

export interface PayoutDestination {
  address: string;
  status: DestinationStatus;
}

export interface Payout {
  id: string;
  userId: string;
  amount: string;
  address: string;
  status: PayoutStatus;
  txReference: string | null;
  requestedAt: string;
  approvedAt: string | null;
  paidAt: string | null;
  cancelledAt: string | null;
}

export interface Settlement {
  id: string;
  revenueEpoch: number;
  workEpoch: number;
  scope: 'identity' | 'epoch';
  identity: string;
  amount: string;
  feeBps: number;
  source: string;
  reference: string;
  status: 'recorded' | 'distributed';
  ledgerTxnId: string;
}

export interface EpochWindow {
  revenueEpoch: number;
  workEpoch: number;
  windowEpochs: number;
  feeBps: number;
  status: string;
  weightsHash: string | null;
  settledAt: string | null;
}

export interface EpochDetail {
  window: EpochWindow;
  settlements: Settlement[];
  allocations: Allocation[];
}

export interface DistributionResult {
  revenueEpoch: number;
  workEpoch: number;
  gross: string;
  fee: string;
  net: string;
  unallocated: string;
  weightsHash: string;
  ledgerTxnId: string;
  allocations: Allocation[];
}

export interface IntegrityReport {
  transactions: number;
  unbalanced: Array<{
    txnId: string;
    total: string;
    debits: string;
    credits: string;
  }>;
  duplicateKeys: number;
}

export interface AuditEvent {
  id: string;
  actorType: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  requestId: string | null;
  metadata: unknown;
  createdAt: string;
}

export interface CreditsPage {
  summary: CreditSummary | null;
  credits: Credit[];
}

/** Common shape for a rejected server action, rendered by the page. */
export type FormFailure = {
  ok: false;
  intent: string;
  error: string;
  code: string;
  status: number;
  requestId: string | null;
  retryAfterSeconds: number | null;
};

export type PayoutActionIntent = 'mode' | 'destination' | 'request' | 'cancel';

export type PayoutActionSuccess = {
  ok: true;
  intent: PayoutActionIntent;
  message: string;
  /** Only present where the page must roll a one-time idempotency key. */
  idempotencyKey?: string;
};

export type PayoutActionResult = PayoutActionSuccess | FormFailure;

export type OpsActionIntent =
  | 'import-settlement'
  | 'distribute'
  | 'approve'
  | 'paid'
  | 'cancel'
  | 'verify-destination';

export type OpsActionSuccess = {
  ok: true;
  intent: OpsActionIntent;
  message: string;
};

export type OpsActionResult = OpsActionSuccess | FormFailure;
