import test from "node:test";
import assert from "node:assert/strict";
import { buildAnalytics, getAnalyticsRange, getWindow } from "../src/services/analytics.ts";

const now = new Date("2026-12-30T12:00:00Z");
const sample = (minutesAgo, status, responseTime) => ({
  checkedAt: new Date(now.getTime() - minutesAgo * 60_000), status, responseTime,
});

test("supports only the three reporting windows", () => {
  for (const [range, count] of [["24h", 24], ["7d", 7], ["30d", 30]]) {
    assert.equal(getAnalyticsRange(range), range);
    const report = buildAnalytics(range, now, null, [], []);
    assert.equal(report.points.length, count);
    assert.equal(report.summary.uptime, null);
    assert.equal(report.summary.mttrSeconds, null);
    assert.ok(report.points.every(p => p.uptime === null));
  }
  assert.equal(getAnalyticsRange("1y"), null);
  assert.equal(getAnalyticsRange(["24h"]), null);
});

test("computes observed uptime, average, maximum and nearest-rank p95", () => {
  const checks = [
    sample(1, "operational", 20), sample(2, "degraded", 1001),
    sample(3, "down", 5), sample(4, "down", null), sample(5, "pending", null),
  ];
  const result = buildAnalytics("24h", now, "test", checks, []);
  assert.equal(result.summary.checks, 4);
  assert.equal(result.summary.successful, 2);
  assert.equal(result.summary.failed, 2);
  assert.equal(result.summary.uptime, 50);
  assert.equal(result.summary.averageLatency, 510.5);
  assert.equal(result.summary.maxLatency, 1001);
  assert.equal(result.summary.p95Latency, 1001);
  assert.equal(result.points[23].checks, 4);
  assert.equal(result.points[0].averageLatency, null);
});

test("p95 uses nearest-rank instead of the maximum for 20 measurements", () => {
  const result = buildAnalytics("24h", now, "test",
    Array.from({length:20}, (_, i) => sample(i+1, "operational", i+1)), []);
  assert.equal(result.summary.p95Latency, 19);
  assert.equal(result.summary.maxLatency, 20);
});

test("window is half-open, includes boundary and excludes future checks", () => {
  const { start } = getWindow("24h", now);
  const result = buildAnalytics("24h", now, "test", [
    sample(1440, "operational", 0),
    sample(1441, "down", null),
    sample(0, "down", null),
    sample(-1, "down", null),
  ], []);
  assert.equal(result.summary.checks, 1);
  assert.equal(result.summary.uptime, 100);
  assert.equal(result.points[0].time, start.toISOString());
  assert.equal(result.points[0].averageLatency, 0);
});

test("MTTR includes full duration for incidents resolved within the window", () => {
  const at = minutes => new Date(now.getTime() - minutes*60_000);
  const result = buildAnalytics("24h", now, "test", [], [
    {startedAt: at(1500), resolvedAt: at(1400)},
    {startedAt: at(20), resolvedAt: at(10)},
    {startedAt: at(1), resolvedAt: null},
    {startedAt: at(1600), resolvedAt: at(1500)},
  ]);
  assert.equal(result.summary.incidentsStarted, 2);
  assert.equal(result.summary.incidentsResolved, 2);
  assert.equal(result.summary.mttrSeconds, 3300);
});

test("all failed checks have zero uptime but no successful latency", () => {
  const result = buildAnalytics("7d", now, "test", [sample(5,"down",23)], []);
  assert.equal(result.summary.uptime, 0);
  assert.equal(result.summary.p95Latency, null);
  assert.equal(result.summary.averageLatency, null);
});
