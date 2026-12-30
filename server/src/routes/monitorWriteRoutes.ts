
import { Router } from "express";
import { prisma } from "../config/database.js";
import { configuredTarget } from "../services/monitorTarget.js";

function isManaged(monitor: { name: string; url: string }) {
  const target = configuredTarget(process.env.PULSEAPI_PROBE_ORIGIN);
  return monitor.name === target.name && monitor.url === target.url;
}

const router = Router();

function isValidUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) {
    return false;
  }

  try {
    const url = new URL(value);

    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function isValidName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= 100
  );
}

function isValidInterval(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 60 &&
    value <= 3600
  );
}

// CREATE a monitor
router.post("/", async (req, res) => {
  try {
    const { name, url, interval = 60 } = req.body ?? {};

    if (!isValidName(name)) {
      res.status(400).json({
        message: "A valid monitor name is required",
      });
      return;
    }

    if (!isValidUrl(url)) {
      res.status(400).json({
        message: "A valid HTTP or HTTPS URL is required",
      });
      return;
    }

    if (!isValidInterval(interval)) {
      res.status(400).json({
        message: "Interval must be between 60 and 3600 seconds",
      });
      return;
    }

    if (isManaged({ name: name.trim(), url })) {
      res.status(409).json({ message: "Configured probe target is managed by the worker" });
      return;
    }

    const monitor = await prisma.monitor.create({
      data: {
        name: name.trim(),
        url,
        interval,
        status: "pending",
        isActive: false,
      },
    });

    res.status(201).json(monitor);

  } catch {
    res.status(500).json({
      message: "Failed to create monitor",
    });
  }
});

// UPDATE monitor settings
router.patch("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, interval } = req.body ?? {};

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        message: "Invalid monitor ID",
      });
      return;
    }

    if (
      !isValidName(name) ||
      !isValidInterval(interval)
    ) {
      res.status(400).json({
        message: "Valid name and interval are required",
      });
      return;
    }

    const existing = await prisma.monitor.findUnique({
      where: { id },
    });

    if (!existing) {
      res.status(404).json({
        message: "Monitor not found",
      });
      return;
    }

    if (isManaged(existing)) {
      res.status(409).json({ message: "Configured probe target is managed by the worker" });
      return;
    }
    if (isManaged({ name: name.trim(), url: existing.url })) {
      res.status(409).json({ message: "Configured probe target is reserved" });
      return;
    }

    const monitor = await prisma.monitor.update({
      where: { id },
      data: {
        name: name.trim(),
        interval,
      },
    });

    res.json(monitor);

  } catch {
    res.status(500).json({
      message: "Failed to update monitor",
    });
  }
});

// DELETE a monitor
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        message: "Invalid monitor ID",
      });
      return;
    }

    const existing = await prisma.monitor.findUnique({ where: { id } });
    if (existing && isManaged(existing)) {
      res.status(409).json({ message: "Configured probe target is managed by the worker" });
      return;
    }

    const result = await prisma.monitor.deleteMany({
      where: { id },
    });

    if (result.count === 0) {
      res.status(404).json({
        message: "Monitor not found",
      });
      return;
    }

    res.json({
      message: "Monitor deleted successfully",
    });

  } catch {
    res.status(500).json({
      message: "Failed to delete monitor",
    });
  }
});

export default router;
