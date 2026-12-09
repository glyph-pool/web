import { describe, expect, it } from 'vitest';
import {
  validateAmount,
  validateEpoch,
  validateIdempotencyKey,
  validateMode,
  validatePayoutId,
  validateQubicAddress,
  validateSettlementForm,
  validateTxReference,
} from './validation.js';

const userId = '11111111-1111-4111-8111-111111111111';
const address = 'A'.repeat(60);

function settlementForm(overrides: Record<string, string> = {}): FormData {
  const form = new FormData();
  const values: Record<string, string> = {
    revenueEpoch: '13',
    workEpoch: '12',
    scope: 'epoch',
    amount: '1000',
    source: 'provider statement',
    reference: 'stmt-1',
    feeBps: '100',
    windowEpochs: '1',
    ...overrides,
  };
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return form;
}

describe('ledger form validation', () => {
  it('accepts positive whole amounts and rejects zero, decimals, and leading zeros', () => {
    expect(validateAmount('1')).toEqual({ ok: true, value: '1' });
    expect(validateAmount('9000000')).toEqual({ ok: true, value: '9000000' });
    for (const value of ['0', '01', '1.5', '-1', '', ' 2 ']) {
      expect(validateAmount(value).ok).toBe(false);
    }
  });

  it('accepts only supported epochs', () => {
    expect(validateEpoch('0')).toEqual({ ok: true, value: 0 });
    expect(validateEpoch('2147483647')).toEqual({ ok: true, value: 2147483647 });
    for (const value of ['2147483648', '-1', '1.5', '', 'abc']) {
      expect(validateEpoch(value).ok).toBe(false);
    }
  });

  it('validates a structurally canonical Qubic identity', () => {
    expect(validateQubicAddress(address)).toEqual({ ok: true, value: address });
    expect(validateQubicAddress('A'.repeat(59)).ok).toBe(false);
    expect(validateQubicAddress('a'.repeat(60)).ok).toBe(false);
    expect(validateQubicAddress('Z'.repeat(60)).ok).toBe(false);
  });

  it('accepts only solo or pplns modes', () => {
    expect(validateMode('solo')).toEqual({ ok: true, value: 'solo' });
    expect(validateMode('pplns')).toEqual({ ok: true, value: 'pplns' });
    expect(validateMode('mixed').ok).toBe(false);
  });

  it('requires a real external transaction reference', () => {
    expect(validateTxReference('TX:abc12345')).toEqual({ ok: true, value: 'TX:abc12345' });
    expect(validateTxReference('short').ok).toBe(false);
    expect(validateTxReference(' has space ').ok).toBe(false);
    expect(validateTxReference('').ok).toBe(false);
  });

  it('requires a uuid payout id and a bounded idempotency key', () => {
    expect(validatePayoutId(userId)).toEqual({ ok: true, value: userId });
    expect(validatePayoutId('payout-1').ok).toBe(false);
    expect(validateIdempotencyKey('0f8fad5b-d9cb-469f-a165-70867728950e')).toEqual({
      ok: true,
      value: '0f8fad5b-d9cb-469f-a165-70867728950e',
    });
    expect(validateIdempotencyKey('short').ok).toBe(false);
  });

  it('accepts a complete settlement form and preserves optional fields', () => {
    const result = validateSettlementForm(settlementForm());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toMatchObject({
        revenueEpoch: 13,
        workEpoch: 12,
        scope: 'epoch',
        amount: '1000',
        feeBps: 100,
        windowEpochs: 1,
      });
      expect(result.value.identity).toBeUndefined();
    }
  });

  it('omits blank optional settlement fields instead of sending empty values', () => {
    const result = validateSettlementForm(settlementForm({ feeBps: '', windowEpochs: '' }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.feeBps).toBeUndefined();
      expect(result.value.windowEpochs).toBeUndefined();
    }
  });

  it('requires an identity for identity scope', () => {
    const result = validateSettlementForm(settlementForm({ scope: 'identity' }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('identity');
  });

  it('rejects revenue epochs that are not later than work epochs', () => {
    const result = validateSettlementForm(settlementForm({ revenueEpoch: '12' }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('later');
  });

  it('rejects missing source and reference because revenue needs external evidence', () => {
    expect(validateSettlementForm(settlementForm({ source: '' })).ok).toBe(false);
    expect(validateSettlementForm(settlementForm({ reference: '' })).ok).toBe(false);
  });

  it('rejects out-of-range fee and window values', () => {
    expect(validateSettlementForm(settlementForm({ feeBps: '10001' })).ok).toBe(false);
    expect(validateSettlementForm(settlementForm({ feeBps: '101' })).ok).toBe(true);
    expect(validateSettlementForm(settlementForm({ windowEpochs: '0' })).ok).toBe(false);
    expect(validateSettlementForm(settlementForm({ windowEpochs: '65' })).ok).toBe(false);
  });
});
