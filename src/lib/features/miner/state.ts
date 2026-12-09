import type { Rig } from './types.js';

/** Rigs the pool still authenticates. Revoked rigs remain listed for history. */
export function activeRigs(rigs: Rig[]): Rig[] {
  return rigs.filter((rig) => rig.revokedAt === null);
}

export function revokedRigs(rigs: Rig[]): Rig[] {
  return rigs.filter((rig) => rig.revokedAt !== null);
}

export function rigStateLabel(rig: Rig): 'Active' | 'Revoked' {
  return rig.revokedAt === null ? 'Active' : 'Revoked';
}

/** Latest valid contact timestamp across the account's rigs, or null. */
export function latestContact(rigs: Rig[]): string | null {
  let latest: string | null = null;
  let latestTime = Number.NEGATIVE_INFINITY;
  for (const rig of rigs) {
    if (!rig.lastSeenAt) continue;
    const time = Date.parse(rig.lastSeenAt);
    if (Number.isNaN(time) || time <= latestTime) continue;
    latestTime = time;
    latest = rig.lastSeenAt;
  }
  return latest;
}

/** The listing has no live online flag, so an absent contact stays unknown. */
export function contactLabel(rig: Rig): string {
  return rig.lastSeenAt ? 'Reported' : 'Never';
}
