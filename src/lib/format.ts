const countFormat = new Intl.NumberFormat("en-US");

export function formatCount(value: number | null): string {
  return value === null ? "—" : countFormat.format(value);
}

export function formatClock(timestamp: number): string {
  return `${new Date(timestamp).toISOString().slice(11, 19)} UTC`;
}
