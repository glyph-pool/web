export type OpsSystem = {
  environment: string | null;
  version: string | null;
  uptimeSeconds: number | null;
  providerConfigured: boolean | null;
  scorerConfigured: boolean | null;
  turnstileConfigured: boolean | null;
};

export type OpsRecentUser = {
  username: string | null;
  role: string | null;
  createdAt: string | null;
  banned: boolean | null;
};

export type OpsOverview = {
  users: { total: number; admins: number; banned: number };
  sessions: { active: number };
  miners: { profiles: number };
  system: OpsSystem;
  recentUsers: OpsRecentUser[] | null;
};

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asCount(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

function asText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text.length > 0 ? text : null;
}

function asBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function asTimestamp(value: unknown): string | null {
  const text = asText(value);
  if (!text) return null;
  const time = Date.parse(text);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

function asUptime(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : null;
}

function asRecentUser(value: UnknownRecord): OpsRecentUser {
  return {
    username: asText(value.username),
    role: asText(value.role),
    createdAt: asTimestamp(value.createdAt),
    banned: asBoolean(value.banned),
  };
}

/**
 * Accept only the documented admin overview shape. Counts are required; a
 * missing or malformed count makes the whole response unusable rather than
 * rendering a guessed number. Optional system fields and recent user fields
 * become `null`, which the UI renders as "not reported".
 */
export function parseAdminOverview(value: unknown): OpsOverview | null {
  const root = asRecord(value);
  if (!root) return null;

  const users = asRecord(root.users);
  const sessions = asRecord(root.sessions);
  const miners = asRecord(root.miners);
  const total = asCount(users?.total);
  const admins = asCount(users?.admins);
  const banned = asCount(users?.banned);
  const activeSessions = asCount(sessions?.active);
  const minerProfiles = asCount(miners?.profiles);
  if (
    total === null ||
    admins === null ||
    banned === null ||
    activeSessions === null ||
    minerProfiles === null
  ) {
    return null;
  }

  const system = asRecord(root.system);
  const rawRecent = root.recentUsers;
  let recentUsers: OpsRecentUser[] | null = null;
  if (Array.isArray(rawRecent)) {
    const records = rawRecent.slice(0, 10).map(asRecord);
    if (records.every((entry): entry is UnknownRecord => entry !== null)) {
      recentUsers = records.map(asRecentUser);
    }
  }

  return {
    users: { total, admins, banned },
    sessions: { active: activeSessions },
    miners: { profiles: minerProfiles },
    system: {
      environment: asText(system?.environment),
      version: asText(system?.version),
      uptimeSeconds: asUptime(system?.uptimeSeconds),
      providerConfigured: asBoolean(system?.providerConfigured),
      scorerConfigured: asBoolean(system?.scorerConfigured),
      turnstileConfigured: asBoolean(system?.turnstileConfigured),
    },
    recentUsers,
  };
}

const countFormatter = new Intl.NumberFormat('en-US');

export function formatCount(value: number): string {
  return countFormatter.format(value);
}

export function formatUtc(value: string | null | undefined): string {
  if (!value) return 'not reported';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'not reported';
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

export function formatUptime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return 'not reported';
  const whole = Math.floor(seconds);
  const days = Math.floor(whole / 86_400);
  const hours = Math.floor((whole % 86_400) / 3_600);
  const minutes = Math.floor((whole % 3_600) / 60);
  if (days > 0) return `${countFormatter.format(days)}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${whole}s`;
}
