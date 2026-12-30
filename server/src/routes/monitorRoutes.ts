import { Router } from "express";
import { prisma } from "../config/database.js";
import monitorWriteRoutes from "./monitorWriteRoutes.js";
import { configuredTarget, freshness } from "../services/monitorTarget.js";
import { buildAnalytics, getWindow } from "../services/analytics.js";

const router = Router();
const target = () => configuredTarget(process.env.PULSEAPI_PROBE_ORIGIN);
const publicMode = () => process.env.PUBLIC_DEMO === "true" || process.env.NODE_ENV === "production";

async function getOverview() {
  const now = new Date();
  const { start, end } = getWindow("24h", now);
  const monitor = await prisma.monitor.findFirst({
    where: target(), orderBy: { id: "asc" },
  });
  const checks = monitor ? await prisma.monitorCheck.findMany({
    where: { monitorId: monitor.id, checkedAt: { gte: start, lt: end }, status: { not: "pending" } },
    select: { status: true, checkedAt: true, responseTime: true },
    orderBy: { checkedAt: "desc" },
  }) : [];
  const summary = buildAnalytics("24h", now, monitor?.name ?? null, checks, []).summary;
  const latest = checks[0];
  const state = monitor ? freshness(latest?.checkedAt ?? monitor.lastChecked, monitor.interval, now.getTime()) : "waiting";
  const status = state === "fresh" && latest ? latest.status : "pending";
  const monitors = monitor ? [{
    ...monitor,
    status,
    responseTime: state === "fresh" ? latest?.responseTime ?? null : null,
    uptime: summary.uptime,
    freshness: state,
    isManaged: true,
    lastChecked: (latest?.checkedAt ?? monitor.lastChecked)?.toISOString() ?? "Not checked",
  }] : [];
  return {
    monitors,
    stats: {
      total: monitors.length,
      operational: status === "operational" ? 1 : 0,
      degraded: status === "degraded" ? 1 : 0,
      down: status === "down" ? 1 : 0,
      pending: monitor && status === "pending" ? 1 : 0,
      freshness: state,
      checks: summary.checks,
      averageUptime: summary.uptime,
      averageLatency: summary.averageLatency,
    },
  };
}

router.get("/", async (_req, res) => {
  try {
    if (publicMode()) {
      res.json((await getOverview()).monitors);
      return;
    }
    const [overview, monitors] = await Promise.all([
      getOverview(),
      prisma.monitor.findMany({ orderBy: { id: "asc" } }),
    ]);
    res.json(monitors.map((monitor) => {
      const selected = overview.monitors.find((item) => item.id === monitor.id);
      // Inactive examples and unconfigured monitors cannot be mistaken for live data.
      return selected ?? {
        ...monitor,
        status: "pending",
        responseTime: null,
        uptime: null,
        lastChecked: "Not checked",
        isActive: false,
        isManaged: false,
      };
    }));
  } catch {
    res.status(500).json({ message: "Failed to retrieve monitors" });
  }
});

router.get("/overview", async (_req, res) => {
  try { res.json(await getOverview()); }
  catch { res.status(500).json({ message: "Failed to retrieve overview" }); }
});

router.get("/stats", async (_req, res) => {
  try { res.json((await getOverview()).stats); }
  catch { res.status(500).json({ message: "Failed to retrieve statistics" }); }
});

router.get("/live/history", async (_req, res) => {
  try {
    const monitor = await prisma.monitor.findFirst({
      where: target(), orderBy: { id: "asc" },
    });
    if (!monitor) {
      res.json({ monitorName: null, points: [] });
      return;
    }
    const checks = await prisma.monitorCheck.findMany({
      where: { monitorId: monitor.id, checkedAt: { gte: new Date(Date.now() - 86_400_000) } },
      orderBy: { checkedAt: "desc" },
      // One check/minute = approximately 1440 checks in 24 hours.
      take: 1500,
    });
    res.json({
      monitorName: monitor.name,
      points: checks.reverse().map((check) => ({
        time: check.checkedAt.toISOString(), latency: check.responseTime, status: check.status,
      })),
    });
  } catch {
    res.status(500).json({ message: "Failed to retrieve monitoring history" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({ message: "Invalid monitor ID" });
      return;
    }
    if (publicMode()) {
      const monitor = (await getOverview()).monitors.find((item) => item.id === id);
      if (!monitor) { res.status(404).json({ message: "Monitor not found" }); return; }
      res.json(monitor);
      return;
    }
    const monitor = await prisma.monitor.findUnique({ where: { id } });
    if (!monitor) { res.status(404).json({ message: "Monitor not found" }); return; }
    const selected = (await getOverview()).monitors.find((item) => item.id === id);
    res.json(selected ?? {
      ...monitor,
      status: "pending",
      responseTime: null,
      uptime: null,
      isActive: false,
      isManaged: false,
      lastChecked: "Not checked",
    });
  } catch {
    res.status(500).json({ message: "Failed to retrieve monitor" });
  }
});

router.use(monitorWriteRoutes);
export default router;
