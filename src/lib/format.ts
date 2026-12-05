const countFormat = new Intl.NumberFormat("en-US");

export function formatCount(value: number | null): string {
  return value === null ? "—" : countFormat.format(value);
}

export function formatClock(timestamp: number): string {
  return `${new Date(timestamp).toISOString().slice(11, 19)} UTC`;
}

export function formatAge(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return "unknown";
  }

  const total = Math.round(seconds);
  if (total < 60) return `${total}s`;

  const minutes = Math.floor(total / 60);
  if (minutes < 60) return `${minutes}m ${total % 60}s`;

  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h ${minutes % 60}m`;

  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

export function formatTimestamp(value: string | null): string {
  if (value === null) return "unknown";

  const millis = Date.parse(value);
  if (Number.isNaN(millis)) return value;

  return `${new Date(millis).toISOString().slice(0, 19).replace("T", " ")} UTC`;
}
