import { Router } from "express";
import { prisma } from "../config/database.js";
import { configuredTarget } from "../services/monitorTarget.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const incidents = await prisma.incident.findMany({
      where: { monitor: configuredTarget(process.env.PULSEAPI_PROBE_ORIGIN) },
      include: {
        monitor: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        startedAt: "desc",
      },
      take: 100,
    });

    const result = incidents.map((incident) => ({
      ...incident,
      status: incident.resolvedAt ? "resolved" : "ongoing",
      duration: Math.max(
        0,
        Math.floor(
          (
            (incident.resolvedAt?.getTime() ?? Date.now()) -
            incident.startedAt.getTime()
          ) / 1000
        )
      ),
    }));

    res.json(result);
  } catch (error) {
    console.error("Incident fetch error:", error);

    res.status(500).json({
      message: "Failed to fetch incidents",
    });
  }
});

router.get("/stats", async (_req, res) => {
  try {
    const monitor = configuredTarget(process.env.PULSEAPI_PROBE_ORIGIN);
    const total = await prisma.incident.count({ where: { monitor } });

    const ongoing = await prisma.incident.count({
      where: { resolvedAt: null, monitor },
    });

    res.json({
      total,
      ongoing,
      resolved: total - ongoing,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch incident statistics",
    });
  }
});

export default router;