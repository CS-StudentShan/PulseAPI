export type AnalyticsRange = "24h" | "7d" | "30d";

export interface CheckSample {
  checkedAt: Date;
  status: "pending" | "operational" | "degraded" | "down";
  responseTime: number | null;
}

export interface IncidentSample {
  startedAt: Date;
  resolvedAt: Date | null;
}

const HOUR = 3_600_000;
const DAY = HOUR * 24;

export function getAnalyticsRange(range: unknown): AnalyticsRange | null {
  return range === "24h" || range === "7d" || range === "30d" ? range : null;
}

export function getWindow(range: AnalyticsRange, now = new Date()) {
  const duration = range === "24h" ? DAY : range === "7d" ? 7 * DAY : 30 * DAY;
  const bucketSize = range === "24h" ? HOUR : DAY;
  return { start: new Date(now.getTime() - duration), end: now, bucketSize };
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

function summarize(checks: CheckSample[]) {
  const total = checks.length;
  const successful = checks.filter(
    (check) => check.status === "operational" || check.status === "degraded"
  );
  const latencies = successful
    .map((check) => check.responseTime)
    .filter((value): value is number => value !== null && Number.isFinite(value) && value >= 0)
    .sort((a, b) => a - b);
  const count = latencies.length;
  return {
    checks: total,
    successful: successful.length,
    failed: total - successful.length,
    uptime: total ? round(successful.length / total * 100) : null,
    averageLatency: count ? round(latencies.reduce((sum, value) => sum + value, 0) / count) : null,
    p95Latency: count ? latencies[Math.ceil(count * 0.95) - 1] : null,
    maxLatency: count ? latencies[count - 1] : null,
  };
}

export function buildAnalytics(
  range: AnalyticsRange,
  now: Date,
  monitorName: string | null,
  samples: CheckSample[],
  incidents: IncidentSample[],
) {
  const { start, end, bucketSize } = getWindow(range, now);
  const from = start.getTime();
  const to = end.getTime();
  const checks = samples.filter((check) =>
    check.status !== "pending" &&
    check.checkedAt.getTime() >= from &&
    check.checkedAt.getTime() < to
  );
  const buckets = Array.from({ length: (to - from) / bucketSize }, () => [] as CheckSample[]);
  for (const check of checks) {
    buckets[Math.floor((check.checkedAt.getTime() - from) / bucketSize)].push(check);
  }
  const resolved = incidents.filter((incident) =>
    incident.resolvedAt !== null &&
    incident.resolvedAt.getTime() >= from &&
    incident.resolvedAt.getTime() < to &&
    incident.resolvedAt.getTime() >= incident.startedAt.getTime()
  );
  const recoveryMs = resolved.reduce(
    (sum, incident) => sum + (incident.resolvedAt!.getTime() - incident.startedAt.getTime()), 0
  );
  const started = incidents.filter((incident) =>
    incident.startedAt.getTime() >= from && incident.startedAt.getTime() < to
  );
  return {
    monitorName,
    range,
    start: start.toISOString(),
    end: end.toISOString(),
    bucketHours: bucketSize / HOUR,
    summary: {
      ...summarize(checks),
      incidentsStarted: started.length,
      incidentsResolved: resolved.length,
      mttrSeconds: resolved.length ? round(recoveryMs / resolved.length / 1000) : null,
    },
    points: buckets.map((bucket, i) => ({
      time: new Date(from + i * bucketSize).toISOString(),
      ...summarize(bucket),
    })),
  };
}
