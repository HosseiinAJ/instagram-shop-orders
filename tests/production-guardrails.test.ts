import "dotenv/config";

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import robots from "../src/app/robots.ts";
import { PrismaClient, UserRole } from "../src/generated/prisma/client.ts";
import {
  INPUT_LIMITS,
  parseLimitedJsonBody,
  readOptionalText,
  readRequiredText,
} from "../src/lib/input-validation.ts";
import { hashPassword } from "../src/lib/password.ts";
import {
  InvalidSuperAdminOperationError,
  resetUserPassword,
  setUserActive,
} from "../src/lib/super-admin.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required for production guardrail tests.");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const marker = `production-guardrail-test-${Date.now()}`;
const password = "strong-pass-1";
let adminId = "";
let otherAdminId = "";
let storeId = "";

before(async () => {
  const [admin, otherAdmin, owner] = await Promise.all([
    prisma.user.create({
      data: {
        email: `${marker}-admin@example.com`,
        fullName: "Admin",
        passwordHash: await hashPassword(password),
        role: UserRole.SUPER_ADMIN,
      },
    }),
    prisma.user.create({
      data: {
        email: `${marker}-other-admin@example.com`,
        fullName: "Other Admin",
        passwordHash: await hashPassword(password),
        role: UserRole.SUPER_ADMIN,
      },
    }),
    prisma.user.create({
      data: {
        email: `${marker}-owner@example.com`,
        fullName: "Owner",
        passwordHash: await hashPassword(password),
        role: UserRole.STORE_OWNER,
        store: { create: { name: "Guardrail Store" } },
      },
      include: { store: true },
    }),
  ]);

  adminId = admin.id;
  otherAdminId = otherAdmin.id;
  assert(owner.store);
  storeId = owner.store.id;
});

after(async () => {
  await prisma.user.deleteMany({ where: { email: { startsWith: marker } } });
  await prisma.$disconnect();
});

test("maximum input lengths and oversized JSON payloads are rejected", async () => {
  const errors: Record<string, string> = {};
  readRequiredText(
    "x".repeat(INPUT_LIMITS.productName + 1),
    "name",
    "نام محصول",
    INPUT_LIMITS.productName,
    errors,
  );
  readOptionalText(
    "x".repeat(INPUT_LIMITS.notes + 1),
    "notes",
    "یادداشت",
    INPUT_LIMITS.notes,
    errors,
  );
  assert.match(errors.name, /نباید بیشتر/);
  assert.match(errors.notes, /نباید بیشتر/);

  const oversizedBody = "x".repeat(65 * 1024);
  const payload = await parseLimitedJsonBody(
    new Request("http://localhost/api/products", {
      body: oversizedBody,
      headers: { "content-length": String(oversizedBody.length) },
      method: "POST",
    }),
  );
  assert.equal(payload.ok, false);
  assert.equal(payload.status, 413);
});

test("private owner and super-admin routes include noindex metadata", async () => {
  const [ownerLayout, superAdminLayout] = await Promise.all([
    readFile("src/app/(admin)/layout.tsx", "utf8"),
    readFile("src/app/(super-admin)/super-admin/layout.tsx", "utf8"),
  ]);

  assert.match(ownerLayout, /robots:\s*{/);
  assert.match(ownerLayout, /follow:\s*false/);
  assert.match(ownerLayout, /index:\s*false/);
  assert.match(superAdminLayout, /robots:\s*{/);
  assert.match(superAdminLayout, /follow:\s*false/);
  assert.match(superAdminLayout, /index:\s*false/);

  const robotRules = robots().rules;
  assert(Array.isArray(robotRules));
  assert(robotRules[0].disallow?.includes("/dashboard"));
  assert(robotRules[0].disallow?.includes("/super-admin"));
});

test("database rejects negative product stock", async () => {
  await assert.rejects(
    prisma.product.create({
      data: {
        name: `${marker}-negative-stock`,
        price: "10",
        stock: -1,
        storeId,
      },
    }),
  );
});

test("store-owner management mutations cannot modify a super admin", async () => {
  await assert.rejects(
    setUserActive(adminId, otherAdminId, false),
    InvalidSuperAdminOperationError,
  );
  await assert.rejects(
    resetUserPassword(adminId, otherAdminId, "another-strong-pass"),
    InvalidSuperAdminOperationError,
  );

  const otherAdmin = await prisma.user.findUniqueOrThrow({ where: { id: otherAdminId } });
  assert.equal(otherAdmin.isActive, true);
});

test("the last active super admin cannot be deactivated", async () => {
  await prisma.user.updateMany({
    data: { isActive: false },
    where: { id: otherAdminId, role: UserRole.SUPER_ADMIN },
  });

  await assert.rejects(setUserActive(adminId, adminId, false), InvalidSuperAdminOperationError);

  const admin = await prisma.user.findUniqueOrThrow({ where: { id: adminId } });
  assert.equal(admin.isActive, true);
});
