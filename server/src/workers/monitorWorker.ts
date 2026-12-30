
import { prisma } from "../config/database.js";
import {
  performHealthCheck,
} from "../services/healthCheck.js";
import { localTarget } from "../services/monitorTarget.js";
import type { MonitorTarget } from "../services/monitorTarget.js";

let started = false;

export function startMonitoringWorker(target: MonitorTarget = localTarget, provision = false) {
  if (started) return;

  started = true;

  console.log("[Worker] Monitoring worker started");

  async function run() {
    try {
      let monitor = await prisma.monitor.findFirst({
        where: { name: target.name, url: target.url },
        orderBy: { id: "asc" },
      });

      if (!monitor && provision) {
        monitor = await prisma.monitor.create({
          data: { name: target.name, url: target.url, interval: 60, isActive: true },
        });
      }
      if (!monitor || !monitor.isActive) return;

      const elapsed = monitor.lastChecked
        ? Date.now() - monitor.lastChecked.getTime()
        : Infinity;

      const interval = Math.max(60, monitor.interval);

      if (elapsed < interval * 1000) return;

      const result = await performHealthCheck(target.url);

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
      console.error("[Worker] Monitoring check could not be persisted");
    } finally {
      setTimeout(run, 10000);
    }
  }

  void run();
}
