import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const SESSION_MS = 60 * 60 * 1000;
const WINDOW_MS = 60 * 1000;
const MAX_FAILURES = 5;
const MAX_SESSIONS = 32;
const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export type AuthMode = "public" | "unconfigured" | "admin";

export function createAdminAuth(publicDemo: boolean, adminKey: string | undefined) {
  const mode: AuthMode = publicDemo ? "public" :
    adminKey && TOKEN_PATTERN.test(adminKey) ? "admin" : "unconfigured";
  const keyDigest = mode === "admin" && adminKey ? digest(adminKey) : null;
  const sessions = new Map<string, number>();
  const failures: number[] = [];

  function readToken(header: string | undefined) {
    if (!header?.startsWith("Bearer ")) return null;
    const token = header.slice(7);
    return TOKEN_PATTERN.test(token) ? digest(token).toString("hex") : null;
  }

  function prune(now: number) {
    for (const [token, expiry] of sessions) {
      if (expiry <= now) sessions.delete(token);
    }
    while (failures.length && failures[0] <= now - WINDOW_MS) failures.shift();
  }

  function isAuthorized(header: string | undefined, now = Date.now()) {
    if (mode !== "admin") return false;
    prune(now);
    const token = readToken(header);
    return token !== null && sessions.has(token);
  }

  function login(key: unknown, now = Date.now()) {
    if (mode !== "admin" || !keyDigest) return { ok: false as const, code: 403 as const };
    prune(now);
    if (failures.length >= MAX_FAILURES) return { ok: false as const, code: 429 as const };
    if (typeof key !== "string" || !TOKEN_PATTERN.test(key) ||
        !timingSafeEqual(digest(key), keyDigest)) {
      failures.push(now);
      return { ok: false as const, code: 401 as const };
    }
    if (sessions.size >= MAX_SESSIONS) {
      return { ok: false as const, code: 429 as const };
    }
    const token = randomBytes(32).toString("hex");
    const expiresAt = now + SESSION_MS;
    sessions.set(digest(token).toString("hex"), expiresAt);
    failures.length = 0;
    return { ok: true as const, token, expiresAt };
  }

  function logout(header: string | undefined) {
    const token = readToken(header);
    if (token !== null) sessions.delete(token);
  }

  function monitorAccess(method: string, header: string | undefined, now = Date.now()) {
    if (["GET", "HEAD", "OPTIONS"].includes(method)) return 200;
    if (mode !== "admin") return 403;
    return isAuthorized(header, now) ? 200 : 401;
  }

  return { mode, login, logout, isAuthorized, monitorAccess };
}

export type AdminAuth = ReturnType<typeof createAdminAuth>;
