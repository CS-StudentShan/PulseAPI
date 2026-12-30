
export const HEALTH_CHECK_URL =
  "http://127.0.0.1:5000/api/health";

export interface HealthCheckResult {
  status: "operational" | "degraded" | "down";
  responseTime: number | null;
  statusCode: number | null;
  errorMessage: string | null;
  checkedAt: Date;
}

export async function performHealthCheck(targetUrl = HEALTH_CHECK_URL): Promise<HealthCheckResult> {
  const start = performance.now();

  try {
    const response = await fetch(targetUrl, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
      redirect: "error",
    });

    const responseTime = Math.round(
      performance.now() - start
    );

    await response.body?.cancel();

    return {
      status: !response.ok
        ? "down"
        : responseTime > 1000
          ? "degraded"
          : "operational",
      responseTime,
      statusCode: response.status,
      errorMessage: response.ok
        ? null
        : `HTTP ${response.status}`,
      checkedAt: new Date(),
    };
  } catch {
    return {
      status: "down",
      responseTime: null,
      statusCode: null,
      errorMessage: "Connection failed or timed out",
      checkedAt: new Date(),
    };
  }
}
