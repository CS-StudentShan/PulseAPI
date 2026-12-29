
import { prisma } from "../src/config/database.js";

import {
  performHealthCheck,
  HEALTH_CHECK_URL,
} from "../src/services/healthCheck.js";

async function main() {
  let monitor = await prisma.monitor.findFirst({
    where: {
      name: "PulseAPI Health (Live)",
      url: HEALTH_CHECK_URL,
    },
  });

  if (!monitor) {
    monitor = await prisma.monitor.create({
      data: {
        name: "PulseAPI Health (Live)",
        url: HEALTH_CHECK_URL,
        status: "pending",
        interval: 60,
        isActive: false,
      },
    });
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

    const totalChecks = await tx.monitorCheck.count({
      where: {
        monitorId: monitor.id,
      },
    });

    const successfulChecks = await tx.monitorCheck.count({
      where: {
        monitorId: monitor.id,
        status: {
          in: ["operational", "degraded"],
        },
      },
    });

    const uptime = (successfulChecks / totalChecks) * 100;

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

  console.log("Health check recorded successfully:");
  console.log(result);
}

main()
  .catch(() => {
    console.error("Monitoring test failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
