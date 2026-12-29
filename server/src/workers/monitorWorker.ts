
import { prisma } from "../config/database.js";
import {
  performHealthCheck,
  HEALTH_CHECK_URL,
} from "../services/healthCheck.js";

let started = false;

export function startMonitoringWorker() {
  if (started) return;

  started = true;

  console.log("[Worker] Monitoring worker started");

  async function run() {
    try {
      const monitor = await prisma.monitor.findFirst({
        where: {
          name: "PulseAPI Health (Live)",
          url: HEALTH_CHECK_URL,
          isActive: true,
        },
      });

      if (!monitor) return;

      const elapsed = monitor.lastChecked
        ? Date.now() - monitor.lastChecked.getTime()
        : Infinity;

      const interval = Math.max(60, monitor.interval);

      if (elapsed < interval * 1000) return;

      const result = await performHealthCheck();

      await prisma.$transaction(async (tx) => {
        // Store the health check
        await tx.monitorCheck.create({
          data: {
            monitorId: monitor.id,
            status: result.status,
            responseTime: result.responseTime,
            statusCode: result.statusCode,
            errorMessage: result.errorMessage,
            checkedAt: result.checkedAt,
          },
        });

        // Calculate uptime
        const total = await tx.monitorCheck.count({
          where: { monitorId: monitor.id },
        });

        const successful = await tx.monitorCheck.count({
          where: {
            monitorId: monitor.id,
            status: {
              in: ["operational", "degraded"],
            },
          },
        });

        const uptime = (successful / total) * 100;

        // Update monitor
        await tx.monitor.update({
          where: { id: monitor.id },
          data: {
            status: result.status,
            responseTime: result.responseTime,
            lastChecked: result.checkedAt,
            uptime: Number(uptime.toFixed(2)),
          },
        });

        // Find any unresolved incident
        const openIncident = await tx.incident.findFirst({
          where: {
            monitorId: monitor.id,
            resolvedAt: null,
          },
        });

        // Create an incident when the API goes down
        if (result.status === "down" && !openIncident) {
          await tx.incident.create({
            data: {
              monitorId: monitor.id,
              reason:
                result.errorMessage ||
                `Health check failed: HTTP ${
                  result.statusCode ?? "Unavailable"
                }`,
              startedAt: result.checkedAt,
            },
          });

          console.log(
            `[Incident] Opened: ${monitor.name}`
          );
        }

        // Resolve incidents when availability returns
        if (result.status !== "down" && openIncident) {
          await tx.incident.updateMany({
            where: {
              monitorId: monitor.id,
              resolvedAt: null,
            },
            data: {
              resolvedAt: result.checkedAt,
            },
          });

          console.log(
            `[Incident] Resolved: ${monitor.name}`
          );
        }
      });

      console.log(
        `[Monitor] ${monitor.name}: ${result.status} | ${
          result.responseTime ?? "Timeout"
        } ms`
      );
    } catch (error) {
      console.error("[Worker] Monitoring error:", error);
    } finally {
      setTimeout(run, 10000);
    }
  }

  void run();
}
