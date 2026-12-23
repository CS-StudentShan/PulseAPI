
import { Router } from "express";
import { monitors } from "../data/monitors.js";

const router = Router();

// GET all monitors
router.get("/", (_req, res) => {
  res.json(monitors);
});

// GET dashboard statistics
router.get("/stats", (_req, res) => {
  const total = monitors.length;

  const operational = monitors.filter(
    (m) => m.status === "operational"
  ).length;

  const down = monitors.filter(
    (m) => m.status === "down"
  ).length;

  const degraded = monitors.filter(
    (m) => m.status === "degraded"
  ).length;

  const averageUptime = total
    ? monitors.reduce((sum, m) => sum + m.uptime, 0) / total
    : 0;

  const responding = monitors.filter(
    (m) => m.responseTime !== null
  );

  const averageLatency = responding.length
    ? responding.reduce(
        (sum, m) => sum + (m.responseTime ?? 0), 0
      ) / responding.length
    : 0;

  res.json({
    total,
    operational,
    down,
    degraded,
    averageUptime: Number(averageUptime.toFixed(2)),
    averageLatency: Math.round(averageLatency),
  });
});

// GET a specific monitor
router.get("/:id", (req, res) => {
  const id = Number(req.params.id);
  const monitor = monitors.find((m) => m.id === id);

  if (!monitor) {
    res.status(404).json({
      message: "Monitor not found",
    });
    return;
  }

  res.json(monitor);
});

export default router;
