import { writeFile, rename } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const API = "http://127.0.0.1:5000/api";
const RANGES = ["24h", "7d", "30d"];
const COUNT_FIELDS = ["checks", "successful", "failed"];
const METRIC_FIELDS = ["uptime", "averageLatency", "p95Latency", "maxLatency"];

function count(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error("Invalid measurement count");
  return value;
}
function numberOrNull(value) {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error("Invalid numeric measurement");
  return value;
}
function time(value) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) throw new Error("Invalid measurement time");
  return new Date(value).toISOString();
}
function metrics(value) {
  const result = {};
  for (const field of COUNT_FIELDS) result[field] = count(value[field]);
  for (const field of METRIC_FIELDS) result[field] = numberOrNull(value[field]);
  if (result.successful + result.failed !== result.checks ||
      result.uptime !== null && result.uptime > 100) throw new Error("Invalid measurement totals");
  return result;
}
export function sanitizeReport(value, range) {
  if (value.range !== range || value.monitorName !== "PulseAPI Health (Independent)") {
    throw new Error("Start the independent worker and select its report before exporting");
  }
  const expected = range === "24h" ? 24 : range === "7d" ? 7 : 30;
  if (!Array.isArray(value.points) || value.points.length !== expected) {
    throw new Error("Unexpected report intervals");
  }
  const summary = {
    ...metrics(value.summary),
    incidentsStarted: count(value.summary.incidentsStarted),
    incidentsResolved: count(value.summary.incidentsResolved),
    mttrSeconds: numberOrNull(value.summary.mttrSeconds),
  };
  return {
    range,
    start: time(value.start),
    end: time(value.end),
    summary,
    points: value.points.map(point => ({ time: time(point.time), ...metrics(point) })),
  };
}
export function createSnapshot(reports, now = new Date()) {
  const sanitized = Object.fromEntries(RANGES.map(range => [range, sanitizeReport(reports[range], range)]));
  if (sanitized["24h"].summary.checks === 0) throw new Error("No recorded checks during the last 24 hours; collect observations first");
  return { schemaVersion: 1, capturedAt: now.toISOString(), reports: sanitized };
}

async function main() {
  const pairs = await Promise.all(RANGES.map(async range => {
    const response = await fetch(`${API}/analytics?range=${range}`, {
      signal: AbortSignal.timeout(15000), redirect: "error",
    });
    if (!response.ok) throw new Error(`Analytics API returned HTTP ${response.status}`);
    return [range, await response.json()];
  }));
  const data = createSnapshot(Object.fromEntries(pairs));
  const output = new URL("../client/public/status-snapshot.json", import.meta.url);
  const temporary = new URL("../client/public/status-snapshot.json.tmp", import.meta.url);
  await writeFile(temporary, JSON.stringify(data, null, 2) + "\n", "utf8");
  await rename(temporary, output);
  console.log("Exported client/public/status-snapshot.json");
  console.log(`Captured ${data.reports["24h"].summary.checks} observed checks in the past 24 hours.`);
  console.log("Review the sanitized aggregate data, then commit only if you want it public.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
