import test from "node:test";
import assert from "node:assert/strict";
import { createAdminAuth } from "../src/services/adminAuth.ts";

const key = "a".repeat(64);
const bad = "b".repeat(64);
const t = 1_000_000;
const bearer = (token) => `Bearer ${token}`;

test("public demo refuses all admin credentials", () => {
  const auth = createAdminAuth(true, key);
  assert.equal(auth.mode, "public");
  assert.equal(auth.login(key, t).code, 403);
  assert.equal(auth.isAuthorized(bearer(key), t), false);
});
test("missing or malformed config fails closed", () => {
  for (const candidate of [undefined, "", "password", "z".repeat(64)]) {
    const auth = createAdminAuth(false, candidate);
    assert.equal(auth.mode, "unconfigured");
    assert.equal(auth.login(candidate, t).code, 403);
  }
});
test("correct local key issues a distinct opaque session and rejects direct master key", () => {
  const auth = createAdminAuth(false, key);
  const result = auth.login(key, t);
  assert.equal(result.ok, true);
  assert.notEqual(result.token, key);
  assert.equal(auth.isAuthorized(bearer(result.token), t), true);
  assert.equal(auth.isAuthorized(bearer(key), t), false);
  assert.equal(auth.isAuthorized(undefined, t), false);
  assert.equal(auth.isAuthorized(result.token, t), false);
});
test("logout revokes only the supplied session", () => {
  const auth = createAdminAuth(false, key);
  const first = auth.login(key, t).token;
  const second = auth.login(key, t).token;
  auth.logout(bearer(first));
  assert.equal(auth.isAuthorized(bearer(first), t), false);
  assert.equal(auth.isAuthorized(bearer(second), t), true);
});
test("session expires exactly at one hour and cannot be reused after restart", () => {
  const auth = createAdminAuth(false, key);
  const result = auth.login(key, t);
  assert.equal(auth.isAuthorized(bearer(result.token), result.expiresAt - 1), true);
  assert.equal(auth.isAuthorized(bearer(result.token), result.expiresAt), false);
  assert.equal(createAdminAuth(false, key).isAuthorized(bearer(result.token), t), false);
});
test("five failed attempts block the next attempt until the window expires", () => {
  const auth = createAdminAuth(false, key);
  for (let i = 0; i < 5; i++) assert.equal(auth.login(bad, t).code, 401);
  assert.equal(auth.login(key, t + 100).code, 429);
  assert.equal(auth.login(key, t + 60_000).ok, true);
});
test("session capacity is bounded", () => {
  const auth = createAdminAuth(false, key);
  for (let i = 0; i < 32; i++) assert.equal(auth.login(key, t).ok, true);
  assert.equal(auth.login(key, t).code, 429);
  assert.equal(auth.login(key, t + 3_600_000).ok, true);
});

test("authorization policy allows reads and requires valid session for every mutation", () => {
  const auth = createAdminAuth(false, key);
  const token = auth.login(key, t).token;
  for (const method of ["GET", "HEAD", "OPTIONS"]) {
    assert.equal(auth.monitorAccess(method, undefined, t), 200);
    assert.equal(createAdminAuth(true, key).monitorAccess(method, undefined, t), 200);
  }
  for (const method of ["POST", "PATCH", "PUT", "DELETE"]) {
    assert.equal(auth.monitorAccess(method, undefined, t), 401);
    assert.equal(auth.monitorAccess(method, bearer(token), t), 200);
    assert.equal(createAdminAuth(true, key).monitorAccess(method, bearer(token), t), 403);
    assert.equal(createAdminAuth(false, undefined).monitorAccess(method, undefined, t), 403);
  }
  auth.logout(bearer(token));
  assert.equal(auth.monitorAccess("DELETE", bearer(token), t), 401);
});
