import { poolGet } from "./pool-server";
import { parseOverview, parseRigList } from "./parsers";
import type { ApiResult, Overview, Rig } from "./types";

export function fetchOverview(): Promise<ApiResult<Overview>> {
  return poolGet("/v1/me/overview", parseOverview);
}

export function fetchWorkers(): Promise<ApiResult<Rig[]>> {
  return poolGet("/v1/rigs", parseRigList);
}
