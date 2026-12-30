import { Router } from "express";
import type { AdminAuth } from "../services/adminAuth.js";

export default function createAuthRoutes(auth: AdminAuth) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  router.get("/status", (req, res) => {
    res.json({
      mode: auth.mode,
      canWrite: auth.isAuthorized(req.get("Authorization")),
    });
  });

  router.post("/login", (req, res) => {
    const result = auth.login(req.body?.key);
    if (!result.ok) {
      const message = result.code === 403
        ? "Administrator access is unavailable"
        : result.code === 429
          ? "Too many attempts or active sessions. Try again later."
          : "Invalid administrator key";
      res.status(result.code).json({ message });
      return;
    }
    res.json({ token: result.token, expiresAt: new Date(result.expiresAt).toISOString() });
  });

  router.post("/logout", (req, res) => {
    auth.logout(req.get("Authorization"));
    res.sendStatus(204);
  });
  return router;
}
