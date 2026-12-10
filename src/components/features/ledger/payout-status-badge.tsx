import { StatusBadge, type StatusTone } from "@/components/app/hud";

import { formatStatus } from "./format";
import type { PayoutStatus } from "./types";

const toneFor: Record<PayoutStatus, StatusTone> = {
  paid: "ok",
  approved: "warn",
  requested: "accent",
  cancelled: "idle",
};

export function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
  return <StatusBadge tone={toneFor[status]}>{formatStatus(status)}</StatusBadge>;
}
