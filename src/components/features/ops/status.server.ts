import { poolGet } from "../miner/pool-server";
import type { ApiResult } from "../miner/types";
import { parseOperatorStatus, type OperatorStatus } from "./status";

export function fetchOperatorStatus(): Promise<ApiResult<OperatorStatus>> {
  return poolGet("/v1/admin/status", parseOperatorStatus);
}
