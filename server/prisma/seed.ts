
import { prisma } from "../src/config/database.js";
import { monitors } from "../src/data/monitors.js";

async function main() {
  console.log("Starting database seed...");

  const existing = await prisma.monitor.count();

  if (existing > 0) {
    console.log("Database already contains monitors.");
    return;
  }

  const result = await prisma.monitor.createMany({
    data: monitors.map((monitor) => ({
      name: monitor.name,
      url: monitor.url,
      status: monitor.status,
      responseTime: monitor.responseTime,
      uptime: monitor.uptime,
      interval: 60,
      isActive: false,
    })),
  });

  console.log(`Successfully seeded ${result.count} monitors.`);
}

main()
  .catch(() => {
    console.error("Database seeding failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
