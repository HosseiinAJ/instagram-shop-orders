import "dotenv/config";

import { prisma } from "../src/lib/prisma.ts";

try {
  await prisma.$queryRaw`SELECT 1`;
  process.stdout.write("Database connection is healthy.\n");
} catch {
  process.stderr.write("Database health check failed.\n");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
