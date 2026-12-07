import { prisma } from "./prisma.ts";

export async function cleanupExpiredSessions(now = new Date()) {
  return prisma.session.deleteMany({ where: { expiresAt: { lte: now } } });
}
