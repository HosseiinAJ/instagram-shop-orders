import {
  cleanupLoginThrottles,
  clearLoginFailures,
  isLoginBlocked,
  recordLoginFailure,
} from "./login-throttle.ts";
import { verifyPassword } from "./password.ts";
import { prisma } from "./prisma.ts";

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.isActive) return null;
  if (!(await verifyPassword(password, user.passwordHash))) return null;
  return user;
}

export async function attemptPasswordLogin({
  email,
  ip,
  now = new Date(),
  password,
}: {
  email: string;
  ip: string;
  now?: Date;
  password: string;
}) {
  const normalizedEmail = email.trim().toLowerCase();
  if (
    !normalizedEmail ||
    normalizedEmail.length > 254 ||
    !password ||
    password.length < 8 ||
    password.length > 256
  ) {
    return null;
  }

  await cleanupLoginThrottles(now);
  if (await isLoginBlocked(ip, normalizedEmail, now)) return null;

  const user = await authenticateUser(normalizedEmail, password);
  if (!user) {
    await recordLoginFailure(ip, normalizedEmail, now);
    return null;
  }

  await clearLoginFailures(ip, normalizedEmail);
  return user;
}
