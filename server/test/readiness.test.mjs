import test from "node:test";
import assert from "node:assert/strict";
import { createReadinessCheck } from "../src/services/readiness.ts";

test("successful query reports ready with measured response time", async () => {
  const check = createReadinessCheck(async () => [{ "?column?":1 }]);
  const result = await check();
  assert.equal(result.status,"ready");
  assert.equal(result.database,"reachable");
  assert.ok(result.responseTimeMs >= 0);
  assert.ok(Number.isFinite(Date.parse(result.checkedAt)));
});
test("query failure exposes no internal error details", async () => {
  const check = createReadinessCheck(async () => { throw new Error("private connection string"); });
  const result = await check();
  assert.equal(result.status,"not_ready");
  assert.equal(result.database,"unavailable");
  assert.equal(result.responseTimeMs,null);
  assert.ok(!JSON.stringify(result).includes("private"));
});
test("concurrent requests coalesce and recent results are cached", async () => {
  let calls = 0;
  let resolve;
  const check = createReadinessCheck(() => { calls++; return new Promise(r => { resolve = r; }); });
  const first = check();
  const second = check();
  await Promise.resolve();
  resolve(1);
  assert.equal(await first, await second);
  const cached = await check();
  assert.equal(cached.status,"ready");
  assert.equal(calls,1);
});
test("timeout returns unavailable without issuing another hanging query, then recovers", async () => {
  let calls = 0;
  let finish;
  const check = createReadinessCheck(() => {
    calls++;
    if (calls === 1) return new Promise(r => { finish = r; });
    return Promise.resolve(1);
  }, 5, 0);
  const first = await check();
  assert.equal(first.status,"not_ready");
  assert.equal((await check()).status,"not_ready");
  assert.equal(calls,1);
  finish(1);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal((await check()).status,"ready");
  assert.equal(calls,2);
});
