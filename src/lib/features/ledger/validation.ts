import type { AccountingMode } from './types.js';

export type Validated<T> = { ok: true; value: T } | { ok: false; error: string };

const MAX_EPOCH = 2_147_483_647;
const AMOUNT_PATTERN = /^[1-9][0-9]*$/;
const ADDRESS_LENGTH = 60;
const QUBIC_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const UINT64_MAX = (1n << 64n) - 1n;
const CHECKSUM_MAX = 1n << 18n;

function text(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

function base26Fragment(value: string, start: number, length: number): bigint {
  let decoded = 0n;
  for (let index = length - 1; index >= 0; index -= 1) {
    const digit = QUBIC_ALPHABET.indexOf(value[start + index] ?? '');
    if (digit < 0) return -1n;
    decoded = decoded * 26n + BigInt(digit);
  }
  return decoded;
}

/**
 * Structural Qubic identity check: 60 uppercase letters, four canonical
 * little-endian base-26 8-byte fragments and an in-range 18-bit checksum.
 * The checksum cannot be recomputed without the public key, so the pool's
 * server performs the same structural test and owns final acceptance.
 */
export function validateQubicAddress(value: string | null | undefined): Validated<string> {
  const address = text(value);
  if (address.length !== ADDRESS_LENGTH) {
    return { ok: false, error: 'A Qubic address is exactly 60 uppercase letters.' };
  }
  for (const character of address) {
    if (!QUBIC_ALPHABET.includes(character)) {
      return {
        ok: false,
        error: 'A Qubic address uses uppercase A to Z only.',
      };
    }
  }
  for (let block = 0; block < 4; block += 1) {
    if (base26Fragment(address, block * 14, 14) > UINT64_MAX) {
      return { ok: false, error: 'A Qubic address fragment is not canonical.' };
    }
  }
  if (base26Fragment(address, 56, 4) >= CHECKSUM_MAX) {
    return { ok: false, error: 'A Qubic address checksum is out of range.' };
  }
  return { ok: true, value: address };
}

export function validateAmount(value: string | null | undefined): Validated<string> {
  const raw = typeof value === 'string' ? value : '';
  const amount = raw.trim();
  if (raw !== amount || !AMOUNT_PATTERN.test(amount)) {
    return {
      ok: false,
      error: 'Enter a positive whole number of QU without a decimal point or leading zero.',
    };
  }
  if (amount.length > 38) {
    return { ok: false, error: 'The amount is larger than the ledger can hold.' };
  }
  return { ok: true, value: amount };
}

export function validateEpoch(value: string | null | undefined): Validated<number> {
  const raw = text(value);
  if (!/^[0-9]{1,10}$/.test(raw)) {
    return { ok: false, error: 'Enter an epoch as a whole number.' };
  }
  const epoch = Number(raw);
  if (!Number.isSafeInteger(epoch) || epoch > MAX_EPOCH) {
    return { ok: false, error: 'The epoch is outside the accepted range.' };
  }
  return { ok: true, value: epoch };
}

export function validatePayoutId(value: string | null | undefined): Validated<string> {
  const id = text(value);
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    ? { ok: true, value: id }
    : { ok: false, error: 'Choose a valid payout request.' };
}

export function validateMode(value: string | null | undefined): Validated<AccountingMode> {
  return value === 'solo' || value === 'pplns'
    ? { ok: true, value }
    : { ok: false, error: 'Choose solo or PPLNS.' };
}

export function validateIdempotencyKey(value: string | null | undefined): Validated<string> {
  const key = text(value);
  return /^[A-Za-z0-9._:-]{8,100}$/.test(key)
    ? { ok: true, value: key }
    : { ok: false, error: 'The payout form key is missing or malformed. Reload the page.' };
}

export function validateTxReference(value: string | null | undefined): Validated<string> {
  const raw = typeof value === 'string' ? value : '';
  const reference = raw.trim();
  return raw === reference && /^[A-Za-z0-9][A-Za-z0-9:._-]{7,127}$/.test(reference)
    ? { ok: true, value: reference }
    : {
        ok: false,
        error:
          'Enter the real external transfer reference (8 to 128 characters of letters, digits, :, ., _, -).',
      };
}

function optionalInteger(
  value: string | null | undefined,
  minimum: number,
  maximum: number,
): number | undefined | null {
  const raw = text(value);
  if (raw.length === 0) return undefined;
  if (!/^[0-9]{1,10}$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= minimum && parsed <= maximum ? parsed : null;
}

export interface SettlementFormInput {
  revenueEpoch: number;
  workEpoch: number;
  scope: 'identity' | 'epoch';
  identity?: string;
  amount: string;
  source: string;
  reference: string;
  feeBps?: number;
  windowEpochs?: number;
}

export function validateSettlementForm(form: FormData): Validated<SettlementFormInput> {
  const revenueEpoch = validateEpoch(form.get('revenueEpoch')?.toString());
  if (!revenueEpoch.ok) return { ok: false, error: `Revenue epoch: ${revenueEpoch.error}` };
  const workEpoch = validateEpoch(form.get('workEpoch')?.toString());
  if (!workEpoch.ok) return { ok: false, error: `Work epoch: ${workEpoch.error}` };
  if (revenueEpoch.value <= workEpoch.value) {
    return { ok: false, error: 'Revenue epoch must be later than work epoch.' };
  }

  const rawScope = text(form.get('scope')?.toString());
  if (rawScope !== 'identity' && rawScope !== 'epoch') {
    return { ok: false, error: 'Choose identity or epoch scope.' };
  }

  const identity = text(form.get('identity')?.toString());
  if (rawScope === 'identity' && identity.length === 0) {
    return { ok: false, error: 'Identity scope requires the provider identity.' };
  }
  if (identity.length > 128) {
    return { ok: false, error: 'The identity is longer than the ledger accepts.' };
  }

  const amount = validateAmount(form.get('amount')?.toString());
  if (!amount.ok) return { ok: false, error: `Amount: ${amount.error}` };

  const source = text(form.get('source')?.toString());
  const reference = text(form.get('reference')?.toString());
  if (source.length === 0 || source.length > 200) {
    return { ok: false, error: 'Source is required (up to 200 characters).' };
  }
  if (reference.length === 0 || reference.length > 200) {
    return { ok: false, error: 'Statement reference is required (up to 200 characters).' };
  }

  const feeBps = optionalInteger(form.get('feeBps')?.toString(), 0, 10_000);
  if (feeBps === null) {
    return { ok: false, error: 'Fee must be 0 to 10,000 basis points.' };
  }
  const windowEpochs = optionalInteger(form.get('windowEpochs')?.toString(), 1, 64);
  if (windowEpochs === null) {
    return { ok: false, error: 'Window must be 1 to 64 work epochs.' };
  }

  return {
    ok: true,
    value: {
      revenueEpoch: revenueEpoch.value,
      workEpoch: workEpoch.value,
      scope: rawScope,
      ...(rawScope === 'identity' ? { identity } : {}),
      amount: amount.value,
      source,
      reference,
      ...(feeBps === undefined ? {} : { feeBps }),
      ...(windowEpochs === undefined ? {} : { windowEpochs }),
    },
  };
}
