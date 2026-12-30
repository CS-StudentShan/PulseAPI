import test from "node:test";
import assert from "node:assert/strict";
import { analyticsCsv } from "../src/utils/analyticsCsv.ts";

test("CSV preserves measured zero versus missing values, UTC and column order", () => {
  const csv = analyticsCsv([
    { time:"2026-12-30T13:00:00-05:00", checks:1, successful:0, failed:1, uptime:0,
      averageLatency:null,p95Latency:null,maxLatency:null },
    { time:"2026-12-30T14:00:00-05:00", checks:0, successful:0, failed:0, uptime:null,
      averageLatency:null,p95Latency:null,maxLatency:null },
  ]);
  assert.match(csv,/2026-12-30T18:00:00.000Z,1,0,1,0,,,\r\n/);
  assert.match(csv,/2026-12-30T19:00:00.000Z,0,0,0,,,,\r\n/);
  assert.equal(csv.trim().split("\r\n").length,3);
});
