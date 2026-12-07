import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { attemptPasswordLogin } from "../src/lib/login.ts";
import { loginThrottlePolicy } from "../src/lib/login-throttle.ts";
import { hashPassword } from "../src/lib/password.ts";
import { prisma } from "../src/lib/prisma.ts";
import { cleanupExpiredSessions } from "../src/lib/session-security.ts";

const marker = `auth-security-${Date.now()}`;
const email = `${marker}@example.com`;
const password = "valid-password-1";
const ip = "198.51.100.42";
let userId = "";

before(async () => {
  const user = await prisma.user.create({
    data: { email, fullName: "Auth Test", passwordHash: await hashPassword(password) },
  });
  userId = user.id;
});

after(async () => {
  await prisma.loginThrottle.deleteMany();
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

test("repeated failed attempts block login by IP and email", async () => {
  const now = new Date("2026-07-12T12:00:00.000Z");
  for (let attempt = 0; attempt < loginThrottlePolicy.maxFailures; attempt += 1) {
    assert.equal(await attemptPasswordLogin({ email, ip, now, password: "wrong-password" }), null);
  }
  assert.equal(await attemptPasswordLogin({ email, ip, now, password }), null);
});

test("successful login is allowed after the temporary block expires", async () => {
  const afterBlock = new Date(
    new Date("2026-07-12T12:00:00.000Z").getTime() + loginThrottlePolicy.blockDurationMs + 1,
  );
  const user = await attemptPasswordLogin({ email, ip, now: afterBlock, password });
  assert.equal(user?.id, userId);
});

test("expired sessions are cleaned up automatically", async () => {
  const now = new Date();
  await prisma.session.create({
    data: {
      expiresAt: new Date(now.getTime() - 1_000),
      tokenHash: `${marker}-expired`,
      userId,
    },
  });
  await cleanupExpiredSessions(now);
  assert.equal(await prisma.session.count({ where: { tokenHash: `${marker}-expired` } }), 0);
});
