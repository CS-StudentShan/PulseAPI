interface AnalyticsCsvPoint {
  time: string;
  checks: number;
  successful: number;
  failed: number;
  uptime: number | null;
  averageLatency: number | null;
  p95Latency: number | null;
  maxLatency: number | null;
}

export function analyticsCsv(points: AnalyticsCsvPoint[]) {
  const header = "interval_start_utc,checks,successful,failed,observed_uptime_percent,average_latency_ms,p95_latency_ms,max_latency_ms";
  const rows = points.map(point => [
    // Re-format the timestamp; never emit arbitrary user-controlled spreadsheet cells.
    new Date(point.time).toISOString(),
    point.checks, point.successful, point.failed, point.uptime,
    point.averageLatency, point.p95Latency, point.maxLatency,
  ].map(value => value ?? "").join(","));
  return [header, ...rows].join("\r\n") + "\r\n";
}
