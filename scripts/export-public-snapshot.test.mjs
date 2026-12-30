import test from "node:test";
import assert from "node:assert/strict";
import { createSnapshot, sanitizeReport } from "./export-public-snapshot.mjs";
const metric = { checks: 1, successful: 1, failed: 0, uptime: 100, averageLatency: 23, p95Latency: 23, maxLatency: 23 };
const time = "2026-12-30T10:00:00Z";
function report(range, count) {
  return {
    range, monitorName: "PulseAPI Health (Independent)", start: time, end: time,
    summary: { ...metric, incidentsStarted: 0, incidentsResolved: 0, mttrSeconds: null, confidential: "never publish" },
    points: Array.from({length:count}, () => ({...metric,time, url:"http://localhost:5000", secret:"never publish"})),
    url: "postgresql://secret",
  };
}
test("snapshot uses explicit public fields only and retains missing values", () => {
  const result = createSnapshot({"24h":report("24h",24),"7d":report("7d",7),"30d":report("30d",30)});
  const serialized = JSON.stringify(result);
  assert.ok(!serialized.includes("secret"));
  assert.ok(!serialized.includes("localhost"));
  assert.ok(!serialized.includes("confidential"));
  assert.equal(result.reports["24h"].summary.mttrSeconds,null);
  assert.equal(result.reports["24h"].points[0].averageLatency,23);
});
test("rejects legacy monitor and malformed data", () => {
  assert.throws(() => sanitizeReport({...report("24h",24), monitorName:"PulseAPI Health (Live)"},"24h"));
  assert.throws(() => sanitizeReport(report("24h",3),"24h"));
  const bad = report("24h",24);
  bad.summary.uptime = "100%";
  assert.throws(() => sanitizeReport(bad,"24h"));
});
test("rejects empty current history rather than fabricating a status", () => {
  const value = report("24h",24);
  Object.assign(value.summary,{ checks:0,successful:0,failed:0,uptime:null });
  assert.throws(() => createSnapshot({"24h":value,"7d":report("7d",7),"30d":report("30d",30)}));
});
