import { Router } from "express";
import { prisma } from "../config/database.js";
import { createReadinessCheck } from "../services/readiness.js";

const router = Router();
const check = createReadinessCheck(() => prisma.$queryRaw`SELECT 1`);

router.get("/", async (_req, res) => {
  res.set("Cache-Control", "no-store");
  const result = await check();
  res.status(result.status === "ready" ? 200 : 503).json(result);
});

export default router;
