type FailureLike = {
  status: number;
  code: string;
  message?: string;
  error?: string;
  requestId: string | null;
  retryAfterSeconds: number | null;
};

/** Quiet failure block used by every app surface. */
export function ApiFailureNote({
  failure,
  title = "Request failed",
}: {
  failure: FailureLike;
  title?: string;
}) {
  const message = failure.message ?? failure.error ?? "The pool rejected the request.";
  return (
    <div role="alert" className="pixel-alert">
      <p className="pixel-alert-title">{title}</p>
      <p className="pixel-alert-message">{message}</p>
      <p className="pixel-alert-meta">
        {failure.code} · HTTP {failure.status}
        {failure.requestId ? ` · request ${failure.requestId}` : null}
        {failure.retryAfterSeconds !== null ? ` · retry in ${failure.retryAfterSeconds}s` : null}
      </p>
    </div>
  );
}
