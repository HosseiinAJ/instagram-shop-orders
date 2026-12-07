import { createHash } from "node:crypto";
import { prisma } from "./prisma.ts";

export const loginThrottlePolicy = {
  blockDurationMs: 15 * 60 * 1000,
  maxFailures: 5,
  windowMs: 15 * 60 * 1000,
} as const;

function throttleKey(kind: "email" | "ip", value: string) {
  return `${kind}:${createHash("sha256").update(value).digest("hex")}`;
}

function keys(ip: string, email: string) {
  return [throttleKey("ip", ip), throttleKey("email", email.trim().toLowerCase())];
}

export async function isLoginBlocked(ip: string, email: string, now = new Date()) {
  const records = await prisma.loginThrottle.findMany({
    select: { blockedUntil: true },
    where: { key: { in: keys(ip, email) } },
  });
  return records.some((record) => record.blockedUntil && record.blockedUntil > now);
}

export async function recordLoginFailure(ip: string, email: string, now = new Date()) {
  await prisma.$transaction(async (tx) => {
    for (const key of keys(ip, email)) {
      const current = await tx.loginThrottle.findUnique({ where: { key } });
      const windowExpired =
        !current ||
        now.getTime() - current.windowStartedAt.getTime() >= loginThrottlePolicy.windowMs;
      const failureCount = windowExpired ? 1 : current.failureCount + 1;
      const blockedUntil =
        failureCount >= loginThrottlePolicy.maxFailures
          ? new Date(now.getTime() + loginThrottlePolicy.blockDurationMs)
          : null;

      await tx.loginThrottle.upsert({
        create: { blockedUntil, failureCount, key, windowStartedAt: now },
        update: {
          blockedUntil,
          failureCount,
          ...(windowExpired ? { windowStartedAt: now } : {}),
        },
        where: { key },
      });
    }
  });
}

export async function clearLoginFailures(ip: string, email: string) {
  await prisma.loginThrottle.deleteMany({ where: { key: { in: keys(ip, email) } } });
}

export async function cleanupLoginThrottles(now = new Date()) {
  await prisma.loginThrottle.deleteMany({
    where: {
      blockedUntil: { lt: now },
      updatedAt: { lt: new Date(now.getTime() - loginThrottlePolicy.windowMs) },
    },
  });
}
