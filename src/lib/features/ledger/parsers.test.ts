import { describe, expect, it } from 'vitest';
import {
  parseAccountingMode,
  parseAllocations,
  parseAuditEvents,
  parseBalance,
  parseCreditsPage,
  parseDestinationResponse,
  parseDistributionResult,
  parseEpochDetail,
  parseIntegrity,
  parsePayoutList,
  parsePayoutResponse,
  parseSettlementResponse,
} from './parsers.js';

const user = '11111111-1111-4111-8111-111111111111';
const payoutId = '22222222-2222-4222-8222-222222222222';
const timestamp = '2026-12-08T10:00:00.000Z';
const address = 'A'.repeat(60);

function payout(overrides: Record<string, unknown> = {}) {
  return {
    id: payoutId,
    userId: user,
    amount: '5000',
    address,
    status: 'requested',
    txReference: null,
    requestedAt: timestamp,
    approvedAt: null,
    paidAt: null,
    cancelledAt: null,
    ...overrides,
  };
}

describe('ledger parsers', () => {
  it('parses a balance only when all integer strings are present', () => {
    expect(parseBalance({ currency: 'QU', available: '10', reserved: '0', paid: '5000' })).toEqual({
      currency: 'QU',
      available: '10',
      reserved: '0',
      paid: '5000',
    });
    expect(parseBalance({ currency: 'QU', available: '1.5', reserved: '0', paid: '0' })).toBeNull();
    expect(parseBalance({ currency: 'USD', available: '1', reserved: '0', paid: '0' })).toBeNull();
    expect(parseBalance({ currency: 'QU', available: '1', reserved: '0' })).toBeNull();
  });

  it('parses an accounting mode and rejects a mismatched effective mode', () => {
    expect(parseAccountingMode({ userId: user, mode: 'solo', effectiveMode: 'solo' })).toBe('solo');
    expect(parseAccountingMode({ userId: user, mode: 'solo', effectiveMode: 'pplns' })).toBeNull();
    expect(parseAccountingMode({ userId: user, mode: 'other' })).toBeNull();
  });

  it('parses credit summary and rejects malformed credit rows', () => {
    const page = parseCreditsPage({
      summary: {
        workEpoch: 12,
        mode: 'pplns',
        shares: 3,
        weight: '900',
        identities: ['ANT'],
      },
      credits: [
        {
          shareId: 'share-1',
          identity: 'ANT',
          mode: 'pplns',
          workEpoch: 12,
          providerScore: '100',
          providerShift: 4,
          weight: '900',
          formula: 'bpp9000_quality_v1',
          evidence: 'onchain',
          onchainTick: 50,
          onchainIndex: 3,
          createdAt: timestamp,
        },
      ],
    });
    expect(page?.summary?.weight).toBe('900');
    expect(page?.credits).toHaveLength(1);

    const malformed = parseCreditsPage({
      summary: null,
      credits: [{ ...page?.credits[0], weight: 900 }],
    });
    expect(malformed).toBeNull();
  });

  it('rejects a credits response that omits the summary field', () => {
    expect(parseCreditsPage({ credits: [] })).toBeNull();
  });

  it('parses user allocations and keeps exact amount strings', () => {
    const allocations = parseAllocations({
      allocations: [
        {
          userId: user,
          mode: 'pplns',
          weight: '900',
          gross: '1000',
          fee: '10',
          net: '990',
          revenueEpoch: 13,
          workEpoch: 12,
          ledgerTxnId: 'txn-1',
        },
      ],
    });
    expect(allocations?.[0]?.net).toBe('990');
    expect(parseAllocations({ allocations: [{ userId: user }] })).toBeNull();
  });

  it('parses a null destination and a destination record', () => {
    expect(parseDestinationResponse({ destination: null })).toEqual({ destination: null });
    expect(parseDestinationResponse({ destination: { address, status: 'verified' } })).toEqual({
      destination: { address, status: 'verified' },
    });
    expect(parseDestinationResponse({ destination: { address, status: 'pending' } })).toBeNull();
  });

  it('parses payouts and keeps an absent reference null', () => {
    const payouts = parsePayoutList({ payouts: [payout()] });
    expect(payouts?.[0]?.txReference).toBeNull();
    expect(
      parsePayoutResponse({ payout: payout({ status: 'paid', txReference: 'TX:1' }) }),
    ).toMatchObject({
      status: 'paid',
      txReference: 'TX:1',
    });
    expect(parsePayoutList({ payouts: [payout({ requestedAt: 'not-a-date' })] })).toBeNull();
    expect(parsePayoutList({ payouts: [payout({ status: 'unknown' })] })).toBeNull();
  });

  it('parses a settlement response', () => {
    const settlement = parseSettlementResponse({
      settlement: {
        id: 'settlement-1',
        revenueEpoch: 13,
        workEpoch: 12,
        scope: 'epoch',
        identity: '',
        amount: '1000',
        feeBps: 100,
        source: 'provider statement',
        reference: 'stmt-1',
        status: 'recorded',
        ledgerTxnId: 'txn-1',
      },
    });
    expect(settlement?.amount).toBe('1000');
  });

  it('parses epoch detail with frozen window and allocations', () => {
    const detail = parseEpochDetail({
      window: {
        revenueEpoch: 13,
        workEpoch: 12,
        windowEpochs: 1,
        feeBps: 100,
        status: 'settled',
        weightsHash: 'hash',
        settledAt: timestamp,
      },
      settlements: [],
      allocations: [{ userId: user, mode: 'pplns', weight: '1', gross: '1', fee: '0', net: '1' }],
    });
    expect(detail?.window.status).toBe('settled');
    expect(detail?.allocations[0]?.net).toBe('1');
    expect(parseEpochDetail({ window: {}, settlements: [], allocations: [] })).toBeNull();
  });

  it('parses a distribution result with exact totals', () => {
    const result = parseDistributionResult({
      revenueEpoch: 13,
      workEpoch: 12,
      gross: '1000',
      fee: '10',
      net: '990',
      unallocated: '0',
      weightsHash: 'hash',
      ledgerTxnId: 'txn-1',
      allocations: [],
    });
    expect(result?.net).toBe('990');
    expect(
      parseDistributionResult({
        revenueEpoch: 13,
        workEpoch: 12,
        gross: '1000',
        fee: '10',
        net: '990',
        unallocated: '0',
        weightsHash: 'hash',
        ledgerTxnId: 'txn-1',
      }),
    ).toBeNull();
  });

  it('parses an integrity report, including an unbalanced 409 body', () => {
    const report = parseIntegrity({
      transactions: 2,
      unbalanced: [{ txnId: 'txn-1', total: '10', debits: '9', credits: '10' }],
      duplicateKeys: 0,
    });
    expect(report?.unbalanced).toHaveLength(1);
    expect(parseIntegrity({ transactions: 2, unbalanced: [], duplicateKeys: '0' })).toBeNull();
  });

  it('parses audit events and tolerates null request ids', () => {
    const events = parseAuditEvents({
      events: [
        {
          id: 'event-1',
          actorType: 'admin',
          actorId: user,
          action: 'payout.paid',
          targetType: 'payout',
          targetId: payoutId,
          requestId: null,
          metadata: { amount: '5000' },
          createdAt: timestamp,
        },
      ],
    });
    expect(events?.[0]?.requestId).toBeNull();
    expect(parseAuditEvents({ events: [{ id: 'event-1' }] })).toBeNull();
  });
});
