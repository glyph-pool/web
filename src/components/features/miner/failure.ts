import type { ApiFailure, ApiResult } from "./types";
import { isRecord } from "./guards";

/** Copy shown for pool failures. The pool's diagnostic `detail` is never rendered verbatim. */

const AUTH_REQUIRED = "Your pool session is no longer valid. Sign in again.";
const FORBIDDEN = "The pool rejected this request for this account.";
const NOT_FOUND = "The requested record does not exist for this account.";
const VALIDATION = "The pool rejected one or more fields. Check the values and try again.";

const KNOWN_FAILURES: Record<string, string> = {
  auth_required: AUTH_REQUIRED,
  forbidden: FORBIDDEN,
  not_found: NOT_FOUND,
  validation_failed: VALIDATION,
  invalid_address: "The pool rejected that address as an invalid Qubic identity.",
  insufficient_funds: "The requested amount exceeds the available payable balance.",
  destination_unverified: "A verified payout destination is required before requesting a payout.",
  destination_missing: "No payout destination is registered for this account.",
  destination_invalid: "The registered payout destination is not a valid Qubic identity.",
  idempotency_key_required: "The payout form key is missing. Reload the page and try again.",
  idempotency_conflict:
    "This payout form was already used for a different amount. Reload the page and try again.",
  payout_not_approved: "A payout must be approved before it can be marked paid.",
  payout_paid: "That payout is already paid. Paid records are immutable.",
  payout_cancelled: "That payout was cancelled and cannot change state.",
  payout_not_found: "That payout request does not exist.",
  rig_revoked: "That rig is revoked. Its credential cannot be changed; create a new rig instead.",
  settlement_conflict:
    "A settlement for this epoch and identity already exists with a different amount or reference.",
  scope_mixed: "An epoch cannot mix identity-scope and epoch-scope settlements.",
  no_settlement: "No settlement has been imported for that revenue epoch.",
  epoch_not_found: "That revenue epoch has no accounting window yet.",
  epoch_settled: "That epoch is already settled and cannot be distributed again.",
  weights_changed:
    "The confirmed credit set changed after the weights were frozen. Distribution aborted.",
  rate_limited: "The pool rate limit rejected this request. Wait, then try again.",
  pool_unreachable: "The pool API could not be reached. Try again shortly.",
  web_config: "The web server is missing its pool API origin.",
  invalid_response: "The pool API returned a response this page could not read.",
};

export function failureMessage(
  status: number,
  code: string,
  retryAfter: number | null,
): string {
  if (code === "rate_limited" || status === 429) {
    return retryAfter === null
      ? "Too many requests. Wait for the rate limit to reset, then try again."
      : `Too many requests. Try again in ${retryAfter} seconds.`;
  }
  const known = KNOWN_FAILURES[code];
  if (known) return known;
  if (status === 401) return AUTH_REQUIRED;
  if (status === 403) return FORBIDDEN;
  if (status === 404) return NOT_FOUND;
  if (status === 409) return "The ledger state changed while this request was in flight. Reload.";
  if (status === 422) return VALIDATION;
  if (status === 503) return "The pool is temporarily unavailable. Try again shortly.";
  if (status >= 500) return "The pool could not complete the request. Try again shortly.";
  return `The pool rejected the request (HTTP ${status}).`;
}

export function retryAfterSeconds(headers: Headers): number | null {
  const raw = headers.get("retry-after");
  if (!raw) return null;
  const numeric = Number(raw);
  if (Number.isFinite(numeric) && numeric >= 0) return Math.ceil(numeric);
  const date = Date.parse(raw);
  if (Number.isNaN(date)) return null;
  return Math.max(0, Math.ceil((date - Date.now()) / 1_000));
}

export function failure(
  status: number,
  code: string,
  message = failureMessage(status, code, null),
  requestId: string | null = null,
  retryAfter: number | null = null,
): ApiResult<never> {
  return {
    ok: false,
    failure: { status, code, message, requestId, retryAfterSeconds: retryAfter },
  };
}

export async function readFailure(response: Response): Promise<ApiFailure> {
  const retryAfter = retryAfterSeconds(response.headers);
  const body: unknown = await response.json().catch(() => null);
  const code = isRecord(body) && typeof body.code === "string" ? body.code : "";
  const requestId = isRecord(body) && typeof body.requestId === "string" ? body.requestId : null;
  return {
    status: response.status,
    code: code || `http_${response.status}`,
    message: failureMessage(response.status, code, retryAfter),
    requestId,
    retryAfterSeconds: retryAfter,
  };
}
