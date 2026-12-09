import { describe, expect, it } from 'vitest';
import { formatUptime, parseAdminOverview } from './overview.js';

function overview(overrides: Record<string, unknown> = {}) {
  return {
    users: { total: 12, admins: 2, banned: 0 },
    sessions: { active: 3 },
    miners: { profiles: 4 },
    system: {
      environment: 'production',
      version: '0.9.0',
      uptimeSeconds: 90_000,
      providerConfigured: true,
      scorerConfigured: false,
      turnstileConfigured: null,
    },
    recentUsers: [
      { username: 'ada', role: 'admin', createdAt: '2026-12-01T09:00:00.000Z', banned: false },
    ],
    ...overrides,
  };
}

describe('admin overview parser', () => {
  it('keeps every reported count and optional system flag', () => {
    const parsed = parseAdminOverview(overview());
    expect(parsed).not.toBeNull();
    expect(parsed?.users).toEqual({ total: 12, admins: 2, banned: 0 });
    expect(parsed?.system.turnstileConfigured).toBeNull();
    expect(parsed?.recentUsers?.[0].username).toBe('ada');
  });

  it('fails closed when a required count is missing or invalid', () => {
    expect(parseAdminOverview(overview({ users: { total: 12, admins: 2 } }))).toBeNull();
    expect(parseAdminOverview(overview({ sessions: { active: -1 } }))).toBeNull();
    expect(parseAdminOverview(overview({ miners: { profiles: 1.5 } }))).toBeNull();
  });

  it('drops a malformed recent user list instead of guessing rows', () => {
    const parsed = parseAdminOverview(overview({ recentUsers: [{ username: 'ada' }, null] }));
    expect(parsed?.recentUsers).toBeNull();
  });

  it('formats uptime only from a reported non-negative value', () => {
    expect(formatUptime(90_000)).toBe('1d 1h');
    expect(formatUptime(null)).toBe('not reported');
    expect(formatUptime(-1)).toBe('not reported');
  });
});
