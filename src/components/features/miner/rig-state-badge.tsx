import type { Rig } from "./types";

import { StatusBadge } from "@/components/app/hud";

/** Text-led rig state. The listing has no live online flag. */
export function RigStateBadge({ rig }: { rig: Rig }) {
  const revoked = rig.revokedAt !== null;
  return (
    <StatusBadge tone={revoked ? "idle" : "ok"}>
      {revoked ? "Revoked" : "Active"}
    </StatusBadge>
  );
}
