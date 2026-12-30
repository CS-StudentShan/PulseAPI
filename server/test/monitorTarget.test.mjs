import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { configuredTarget, freshness, localTarget } from "../src/services/monitorTarget.ts";
import { performHealthCheck } from "../src/services/healthCheck.ts";

test("selects distinct independent monitor rather than mixing history", () => {
  assert.deepEqual(configuredTarget(undefined), localTarget);
  assert.deepEqual(configuredTarget("http://127.0.0.1:5000"), {
    name: "PulseAPI Health (Independent)", url: "http://127.0.0.1:5000/api/health"
  });
  assert.equal(configuredTarget("https://api.example.com").url, "https://api.example.com/api/health");
});
test("configuration rejects URLs outside the supported origin form", () => {
  for (const input of ["http://example.com", "https://user:pass@example.com", "https://example.com/x",
    "https://example.com?q=1", "https://example.com/#x", "https://127.0.0.1", "https://example.com:8443", "http://localhost:5000", "file:///tmp/a"]) {
    assert.throws(() => configuredTarget(input), input);
  }
});
test("freshness distinguishes missing and stale observations from failures", () => {
  assert.equal(freshness(null,60,1_000_000), "waiting");
  assert.equal(freshness(new Date(820001),60,1_000_000), "fresh");
  assert.equal(freshness(new Date(820000),60,1_000_000), "stale");
  assert.equal(freshness(new Date(1_000_001),60,1_000_000), "stale");
  assert.equal(freshness(new Date(699999),120,1_000_000), "fresh");
});
test("real loopback HTTP check observes success, HTTP failure and redirect rejection", async () => {
  let status = 200;
  const server = http.createServer((_req,res) => {
    res.statusCode = status;
    if (status === 302) res.setHeader("Location","/other");
    res.end("test");
  });
  await new Promise((resolve,reject) => {
    server.once("error",reject);
    server.listen(0,"127.0.0.1",resolve);
  });
  try {
    const url = `http://127.0.0.1:${server.address().port}/api/health`;
    const success = await performHealthCheck(url);
    assert.ok(["operational","degraded"].includes(success.status));
    assert.equal(success.statusCode,200);
    assert.ok(success.responseTime >= 0);
    status=503;
    const failed = await performHealthCheck(url);
    assert.equal(failed.status,"down");
    assert.equal(failed.statusCode,503);
    status=302;
    assert.equal((await performHealthCheck(url)).status,"down");
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
