const countFormat = new Intl.NumberFormat("en-US");

export function formatCount(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return countFormat.format(value);
}

export function formatTick(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US");
}

export function formatClock(timestamp: number | null | undefined): string {
  if (timestamp === null || timestamp === undefined || !Number.isFinite(timestamp)) return "—";
  return `${new Date(timestamp).toISOString().slice(11, 19)} UTC`;
}

export function formatAge(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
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

export function formatTimestamp(value: string | null | undefined): string {
  if (!value) return "unknown";

  const millis = Date.parse(value);
  if (Number.isNaN(millis)) return value;

  return `${new Date(millis).toISOString().slice(0, 19).replace("T", " ")} UTC`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "unknown";
  const millis = Date.parse(value);
  if (Number.isNaN(millis)) return value;
  return new Date(millis).toISOString().slice(0, 10);
}

export function contractLabel(contract: string | null | undefined): string {
  if (contract === "6") return "GQMPROP";
  if (contract === "8") return "CCF";
  return contract || "proposal";
}

export function errorText(cause: unknown, fallback: string): string {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}
