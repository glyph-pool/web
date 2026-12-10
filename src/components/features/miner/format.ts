/** Formatting helpers shared by the dashboard, rigs, and settings surfaces. */

const MISSING = "not reported";

/** ISO or Date to a stable UTC string; never fabricates a timestamp. */
export function formatTimestamp(value: string | Date | null | undefined): string {
  if (!value) return MISSING;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return MISSING;
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

/** UTC calendar day for compact date columns. */
export function formatDay(value: string | Date | null | undefined): string {
  const formatted = formatTimestamp(value);
  return formatted === MISSING ? formatted : formatted.slice(0, 10);
}

/** A count the pool actually returned, or the honest unavailable label. */
export function formatCount(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return MISSING;
  return new Intl.NumberFormat("en-US").format(value);
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/**
 * Rig listing does not include a live online flag or miner version. Keep the
 * unavailable labels in one place so no surface quietly substitutes a zero.
 */
export const RIG_STATE_UNAVAILABLE = "not reported";
