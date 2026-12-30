export interface ReadinessResult {
  status: "ready" | "not_ready";
  database: "reachable" | "unavailable";
  checkedAt: string;
  responseTimeMs: number | null;
}

/**
 * Coalesces dependency checks and keeps at most one outstanding database query.
 * A timeout ends the HTTP readiness wait, not the underlying database query.
 */
export function createReadinessCheck(
  query: () => Promise<unknown>,
  timeoutMs = 2000,
  cacheMs = 5000,
) {
  let cached: ReadinessResult | null = null;
  let expiresAt = 0;
  let inFlight: Promise<ReadinessResult> | null = null;
  let queryPending = false;

  function check(): Promise<ReadinessResult> {
    if (cached && Date.now() < expiresAt) return Promise.resolve(cached);
    if (inFlight) return inFlight;
    // Do not issue additional queries if the previous timed-out query is still pending.
    if (queryPending && cached) return Promise.resolve(cached);

    queryPending = true;
    const start = performance.now();
    const work = Promise.resolve()
      .then(query)
      .then(
        () => { queryPending = false; return true; },
        () => { queryPending = false; return false; },
      );
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<boolean>(resolve => { timer = setTimeout(() => resolve(false), timeoutMs); });
    inFlight = Promise.race([work, deadline])
      .then((ok): ReadinessResult => {
        cached = {
          status: ok ? "ready" : "not_ready",
          database: ok ? "reachable" : "unavailable",
          checkedAt: new Date().toISOString(),
          responseTimeMs: ok ? Math.round(performance.now() - start) : null,
        };
        expiresAt = Date.now() + cacheMs;
        return cached;
      })
      .finally(() => {
        if (timer !== undefined) clearTimeout(timer);
        inFlight = null;
      });
    return inFlight;
  }

  return check;
}
