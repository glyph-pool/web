import type { PayoutStatus } from './types.js';

const INTEGER_PATTERN = /^(0|[1-9][0-9]*)$/;

/** Group an exact integer string; never converts a huge value through a float. */
export function formatInteger(value: string | null | undefined): string {
  if (typeof value !== 'string' || !INTEGER_PATTERN.test(value)) return 'not reported';
  try {
    return new Intl.NumberFormat('en-US').format(BigInt(value));
  } catch {
    return value;
  }
}

export function formatQu(value: string | null | undefined): string {
  const formatted = formatInteger(value);
  return formatted === 'not reported' ? formatted : `${formatted} QU`;
}

export function formatWeight(value: string | null | undefined): string {
  const formatted = formatInteger(value);
  return formatted === 'not reported' ? formatted : `${formatted} weight`;
}

export function formatStatus(status: PayoutStatus | string | null | undefined): string {
  return typeof status === 'string' && status.length > 0 ? status.replaceAll('_', ' ') : 'unknown';
}

export function badgeVariantForStatus(
  status: PayoutStatus | string | null | undefined,
): 'default' | 'secondary' | 'outline' | 'destructive' {
  if (status === 'paid') return 'default';
  if (status === 'approved') return 'secondary';
  if (status === 'cancelled') return 'outline';
  if (status === 'requested') return 'secondary';
  return 'outline';
}

/** Shorten a hash or UUID for a table while keeping enough characters to scan. */
export function shortValue(value: string | null | undefined, keep = 10): string {
  if (typeof value !== 'string' || value.length === 0) return 'not reported';
  if (value.length <= keep * 2 + 1) return value;
  return `${value.slice(0, keep)}…${value.slice(-keep)}`;
}
