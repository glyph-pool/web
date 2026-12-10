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

const HASHRATE_UNITS = ["H/s", "kH/s", "MH/s", "GH/s", "TH/s"] as const;

/** Decimal hashrate from the wire, with a fixed unit ladder and no rounding to zero. */
export function formatHashrate(value: string | null | undefined): string {
  if (typeof value !== "string" || value.length === 0) return MISSING;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return MISSING;
  let scaled = parsed;
  let unit = 0;
  while (scaled >= 1000 && unit < HASHRATE_UNITS.length - 1) {
    scaled /= 1000;
    unit += 1;
  }
  const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  return `${scaled.toFixed(digits)} ${HASHRATE_UNITS[unit]}`;
}

export function deviceSummary(devices: { id: string }[] | undefined): string {
  if (!devices || devices.length === 0) return MISSING;
  const cpu = devices.filter((device) => device.id.startsWith("cpu")).length;
  const gpu = devices.filter((device) => device.id.startsWith("gpu")).length;
  const other = devices.length - cpu - gpu;
  const parts = [
    cpu > 0 ? `CPU ${cpu}` : null,
    gpu > 0 ? `GPU ${gpu}` : null,
    other > 0 ? `Other ${other}` : null,
  ].filter((part): part is string => part !== null);
  return parts.join(" · ");
}
