import { poolGet } from "../miner/pool-server";
import type { ApiResult } from "../miner/types";
import { parseMiningOverview, type MiningOverview } from "./mining";

export function fetchAdminMining(epoch: number | null): Promise<ApiResult<MiningOverview>> {
  return poolGet(
    `/v1/admin/mining/overview${epoch === null ? "" : `?epoch=${epoch}`}`,
    parseMiningOverview,
  );
}
