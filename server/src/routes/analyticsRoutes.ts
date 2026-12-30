import { Router } from "express";
import { prisma } from "../config/database.js";
import { HEALTH_CHECK_URL } from "../services/healthCheck.js";
import { buildAnalytics, getAnalyticsRange, getWindow } from "../services/analytics.js";

const router = Router();

router.get("/", async (req, res) => {
  const range = getAnalyticsRange(req.query.range ?? "24h");
  if (!range) {
    res.status(400).json({ message: "Range must be 24h, 7d or 30d" });
    return;
  }

  try {
    const now = new Date();
    const { start, end } = getWindow(range, now);
    const monitor = await prisma.monitor.findFirst({
      where: { name: "PulseAPI Health (Live)", url: HEALTH_CHECK_URL },
      orderBy: { id: "asc" },
      select: { id: true, name: true },
    });
    if (!monitor) {
      res.json(buildAnalytics(range, now, null, [], []));
      return;
    }

    const [checks, incidents] = await Promise.all([
      prisma.monitorCheck.findMany({
        where: { monitorId: monitor.id, checkedAt: { gte: start, lt: end } },
        select: { status: true, checkedAt: true, responseTime: true },
      }),
      prisma.incident.findMany({
        where: {
          monitorId: monitor.id,
          OR: [
            { startedAt: { gte: start, lt: end } },
            { resolvedAt: { gte: start, lt: end } },
          ],
        },
        select: { startedAt: true, resolvedAt: true },
      }),
    ]);
    res.json(buildAnalytics(range, now, monitor.name, checks, incidents));
  } catch {
    res.status(500).json({ message: "Failed to retrieve analytics" });
  }
});

export default router;
