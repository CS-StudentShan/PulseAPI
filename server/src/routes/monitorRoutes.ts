
import { Router } from "express";
import { prisma } from "../config/database.js";
import monitorWriteRoutes from "./monitorWriteRoutes.js";

const router = Router();

// GET all monitors
router.get("/", async (_req, res) => {
  try {
    const monitors = await prisma.monitor.findMany({
      orderBy: {
        id: "asc",
      },
    });

    res.json(
      monitors.map((monitor) => ({
        ...monitor,
        lastChecked:
          monitor.lastChecked?.toISOString() ?? "Not checked",
      }))
    );
  } catch {
    res.status(500).json({
      message: "Failed to retrieve monitors",
    });
  }
});

// GET dashboard statistics
router.get("/stats", async (_req, res) => {
  try {
    const monitors = await prisma.monitor.findMany();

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

    const pending = monitors.filter(
      (m) => m.status === "pending"
    ).length;

    const uptimeRecords = monitors.filter(
      (m) => m.uptime !== null
    );

    const averageUptime = uptimeRecords.length
      ? uptimeRecords.reduce(
          (sum, m) => sum + (m.uptime ?? 0),
          0
        ) / uptimeRecords.length
      : 0;

    const responding = monitors.filter(
      (m) => m.responseTime !== null
    );

    const averageLatency = responding.length
      ? responding.reduce(
          (sum, m) => sum + (m.responseTime ?? 0),
          0
        ) / responding.length
      : 0;

    res.json({
      total,
      operational,
      down,
      degraded,
      pending,
      averageUptime: Number(averageUptime.toFixed(2)),
      averageLatency: Math.round(averageLatency),
    });

  } catch {
    res.status(500).json({
      message: "Failed to retrieve statistics",
    });
  }
});

// GET an individual monitor
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        message: "Invalid monitor ID",
      });
      return;
    }

    const monitor = await prisma.monitor.findUnique({
      where: { id },
    });

    if (!monitor) {
      res.status(404).json({
        message: "Monitor not found",
      });
      return;
    }

    res.json({
      ...monitor,
      lastChecked:
        monitor.lastChecked?.toISOString() ?? "Not checked",
    });

  } catch {
    res.status(500).json({
      message: "Failed to retrieve monitor",
    });
  }
});

// Register create, update and delete routes
router.use(monitorWriteRoutes);

export default router;
