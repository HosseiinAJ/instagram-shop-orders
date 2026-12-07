import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { UserRole } from "../src/generated/prisma/client.ts";
import { authenticateUser } from "../src/lib/login.ts";
import { hashPassword, verifyPassword } from "../src/lib/password.ts";
import { prisma } from "../src/lib/prisma.ts";
import {
  assertSuperAdmin,
  createStoreOwner,
  resetUserPassword,
  SuperAdminForbiddenError,
  setUserActive,
} from "../src/lib/super-admin.ts";

const marker = `super-admin-test-${Date.now()}`;
const originalPassword = "strong-pass-1";
let adminId = "";
let ownerId = "";

before(async () => {
  const admin = await prisma.user.create({
    data: {
      email: `${marker}-admin@example.com`,
      fullName: "Admin",
      passwordHash: await hashPassword(originalPassword),
      role: UserRole.SUPER_ADMIN,
    },
  });
  const owner = await prisma.user.create({
    data: {
      email: `${marker}-owner@example.com`,
      fullName: "Owner",
      passwordHash: await hashPassword(originalPassword),
      role: UserRole.STORE_OWNER,
      store: { create: { name: "Existing Store" } },
    },
  });
  adminId = admin.id;
  ownerId = owner.id;
});

after(async () => {
  await prisma.user.deleteMany({ where: { email: { startsWith: marker } } });
  await prisma.$disconnect();
});

test("super admin access succeeds and store owner access is denied", async () => {
  assert.equal((await assertSuperAdmin(adminId)).id, adminId);
  await assert.rejects(assertSuperAdmin(ownerId), SuperAdminForbiddenError);
});

test("super admin creates a store owner and store without exposing credentials", async () => {
  const user = await createStoreOwner(adminId, {
    email: `${marker}-created@example.com`,
    fullName: "Created Owner",
    password: originalPassword,
    phone: "09120001111",
    storeName: "Created Store",
  });
  assert.equal(user.role, UserRole.STORE_OWNER);
  assert.equal(user.store?.name, "Created Store");
  assert.equal(await verifyPassword(originalPassword, user.passwordHash), true);
});

test("deactivated users cannot log in and their sessions are revoked", async () => {
  await prisma.session.create({
    data: {
      expiresAt: new Date(Date.now() + 60_000),
      tokenHash: `${marker}-token`,
      userId: ownerId,
    },
  });
  await setUserActive(adminId, ownerId, false);
  assert.equal(await authenticateUser(`${marker}-owner@example.com`, originalPassword), null);
  assert.equal(await prisma.session.count({ where: { userId: ownerId } }), 0);
});

test("manual password reset hashes the password and revokes the old password", async () => {
  const nextPassword = "new-strong-pass-2";
  await resetUserPassword(adminId, ownerId, nextPassword);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: ownerId } });
  assert.equal(await verifyPassword(nextPassword, user.passwordHash), true);
  assert.equal(await verifyPassword(originalPassword, user.passwordHash), false);
});
