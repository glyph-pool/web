import { poolGet } from "../miner/pool-server";
import type { ApiResult } from "../miner/types";
import {
  parseAccountingMode,
  parseAllocations,
  parseAuditEvents,
  parseBalance,
  parseCreditsPage,
  parseDestinationResponse,
  parseEpochDetail,
  parseIntegrity,
  parsePayoutList,
} from "./parsers";
import type {
  AccountingMode,
  AuditEvent,
  Balance,
  CreditsPage,
  EpochDetail,
  IntegrityReport,
  Payout,
  PayoutDestination,
  UserAllocation,
} from "./types";

function pathWithQuery(path: string, query: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const encoded = search.toString();
  return encoded ? `${path}?${encoded}` : path;
}

export function fetchAccountingMode(): Promise<ApiResult<AccountingMode>> {
  return poolGet("/v1/me/accounting-mode", parseAccountingMode);
}

export function fetchBalance(): Promise<ApiResult<Balance>> {
  return poolGet("/v1/me/ledger/balance", parseBalance);
}

export function fetchCredits(
  options: { epoch?: number; limit?: number } = {},
): Promise<ApiResult<CreditsPage>> {
  return poolGet(
    pathWithQuery("/v1/me/ledger/credits", { epoch: options.epoch, limit: options.limit }),
    parseCreditsPage,
  );
}

export function fetchAllocations(): Promise<ApiResult<UserAllocation[]>> {
  return poolGet("/v1/me/ledger/allocations", parseAllocations);
}

export function fetchPayoutDestination(): Promise<
  ApiResult<{ destination: PayoutDestination | null }>
> {
  return poolGet("/v1/me/payout-destination", parseDestinationResponse);
}

export function fetchPayouts(): Promise<ApiResult<Payout[]>> {
  return poolGet("/v1/me/payouts", parsePayoutList);
}

export function fetchAdminPayouts(
  query: { status?: string; limit?: number } = {},
): Promise<ApiResult<Payout[]>> {
  return poolGet(
    pathWithQuery("/v1/admin/payouts", { status: query.status, limit: query.limit }),
    parsePayoutList,
  );
}

export function fetchEpochDetail(epoch: number): Promise<ApiResult<EpochDetail>> {
  return poolGet(`/v1/admin/accounting/epochs/${epoch}`, parseEpochDetail);
}

export function fetchIntegrity(): Promise<ApiResult<IntegrityReport>> {
  return poolGet("/v1/admin/accounting/integrity", parseIntegrity, {
    // 409 is a successful integrity report describing an imbalance.
    acceptStatus: [409],
  });
}

export function fetchAudit(
  options: { limit?: number; action?: string } = {},
): Promise<ApiResult<AuditEvent[]>> {
  return poolGet(
    pathWithQuery("/v1/admin/accounting/audit", {
      limit: options.limit,
      action: options.action,
    }),
    parseAuditEvents,
  );
}

