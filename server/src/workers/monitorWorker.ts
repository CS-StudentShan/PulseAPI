
import { prisma } from "../config/database.js";
import {
  performHealthCheck,
  HEALTH_CHECK_URL,
} from "../services/healthCheck.js";

let started = false;

export function startMonitoringWorker() {
  if (started) return;

  started = true;

  console.log("Monitoring worker started");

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

      if (elapsed < interval * 1000) {
        return;
      }

      const result = await performHealthCheck();

      await prisma.$transaction(async (tx) => {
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

        const total = await tx.monitorCheck.count({
          where: {
            monitorId: monitor.id,
          },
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

        await tx.monitor.update({
          where: {
            id: monitor.id,
          },
          data: {
            status: result.status,
            responseTime: result.responseTime,
            lastChecked: result.checkedAt,
            uptime,
          },
        });
      });

      console.log(
        `[Monitor] ${monitor.name}: ${result.status} | ${
          result.responseTime ?? "Timeout"
        } ms`
      );

    } catch {
      console.error("Monitoring worker encountered an error");
    } finally {
      setTimeout(run, 10000);
    }
  }

  void run();
}
