import { describe, expect, it } from 'vitest';
import { activeRigs, contactLabel, latestContact, revokedRigs, rigStateLabel } from './state.js';
import type { Rig } from './types.js';

function rig(overrides: Partial<Rig> = {}): Rig {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'basement-01',
    tokenPrefix: 'gpr_abc',
    createdAt: '2026-12-01T09:00:00.000Z',
    lastSeenAt: null,
    revokedAt: null,
    rotatedAt: null,
    ...overrides,
  };
}

describe('rig state helpers', () => {
  it('splits active and revoked rigs without losing either group', () => {
    const active = rig({ id: 'a', name: 'one' });
    const revoked = rig({ id: 'b', name: 'two', revokedAt: '2026-12-05T10:00:00.000Z' });
    expect(activeRigs([active, revoked])).toEqual([active]);
    expect(revokedRigs([active, revoked])).toEqual([revoked]);
    expect(rigStateLabel(active)).toBe('Active');
    expect(rigStateLabel(revoked)).toBe('Revoked');
  });

  it('returns the newest valid contact and ignores invalid timestamps', () => {
    const rigs = [
      rig({ id: 'a', lastSeenAt: '2026-12-01T09:00:00.000Z' }),
      rig({ id: 'b', lastSeenAt: 'not a date' }),
      rig({ id: 'c', lastSeenAt: '2026-12-04T09:00:00.000Z' }),
      rig({ id: 'd', lastSeenAt: null }),
    ];
    expect(latestContact(rigs)).toBe('2026-12-04T09:00:00.000Z');
    expect(latestContact([])).toBeNull();
    expect(latestContact([rig({ lastSeenAt: null })])).toBeNull();
  });

  it('does not claim contact for a rig that never reported one', () => {
    expect(contactLabel(rig())).toBe('Never');
    expect(contactLabel(rig({ lastSeenAt: '2026-12-01T09:00:00.000Z' }))).toBe('Reported');
  });
});
