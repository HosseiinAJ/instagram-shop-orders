import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient, UserRole } from "../src/generated/prisma/client.ts";
import { canAccessStore, canAccessSuperAdmin } from "../src/lib/access-policy.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required for tenant integration tests.");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const marker = `tenant-test-${Date.now()}`;
let storeAId = "";
let storeBId = "";
let orderBId = "";
let customerBId = "";
let productBId = "";
let ownerAId = "";

before(async () => {
  const [ownerA, ownerB] = await Promise.all([
    prisma.user.create({
      data: {
        email: `${marker}-a@example.com`,
        fullName: "Owner A",
        passwordHash: marker,
        store: { create: { name: "Store A" } },
      },
      include: { store: true },
    }),
    prisma.user.create({
      data: {
        email: `${marker}-b@example.com`,
        fullName: "Owner B",
        passwordHash: marker,
        store: { create: { name: "Store B" } },
      },
      include: { store: true },
    }),
  ]);
  assert(ownerA.store && ownerB.store);
  ownerAId = ownerA.id;
  storeAId = ownerA.store.id;
  storeBId = ownerB.store.id;
  const [customerB, productB] = await Promise.all([
    prisma.customer.create({ data: { fullName: "B Customer", phone: marker, storeId: storeBId } }),
    prisma.product.create({ data: { name: "B Product", price: "10", storeId: storeBId } }),
  ]);
  customerBId = customerB.id;
  productBId = productB.id;
  const orderB = await prisma.order.create({
    data: { address: "B", customerId: customerBId, storeId: storeBId, totalAmount: "10" },
  });
  orderBId = orderB.id;
});

after(async () => {
  await prisma.user.deleteMany({ where: { email: { startsWith: marker } } });
  await prisma.$disconnect();
});

test("store A cannot read, edit, or delete store B orders", async () => {
  assert.equal(await prisma.order.findFirst({ where: { id: orderBId, storeId: storeAId } }), null);
  assert.equal(
    (
      await prisma.order.updateMany({
        data: { address: "hacked" },
        where: { id: orderBId, storeId: storeAId },
      })
    ).count,
    0,
  );
  assert.equal(
    (await prisma.order.deleteMany({ where: { id: orderBId, storeId: storeAId } })).count,
    0,
  );
});

test("store A cannot attach store B customers or products", async () => {
  await assert.rejects(
    prisma.order.create({
      data: { address: "A", customerId: customerBId, storeId: storeAId, totalAmount: "10" },
    }),
    (error) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003",
  );
  const customerA = await prisma.customer.create({
    data: { fullName: "A Customer", phone: `${marker}-a`, storeId: storeAId },
  });
  const orderA = await prisma.order.create({
    data: { address: "A", customerId: customerA.id, storeId: storeAId, totalAmount: "10" },
  });
  await assert.rejects(
    prisma.orderItem.create({
      data: {
        orderId: orderA.id,
        productId: productBId,
        productName: "B Product",
        quantity: 1,
        storeId: storeAId,
        totalAmount: "10",
        unitPrice: "10",
      },
    }),
    (error) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003",
  );
});

test("public links cannot cross store and order boundaries", async () => {
  await assert.rejects(
    prisma.orderPublicLink.create({
      data: {
        orderId: orderBId,
        storeId: storeAId,
        tokenHash: `${marker}-cross-store-link`,
      },
    }),
    (error) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003",
  );
});

test("store A report and settings scopes exclude store B", async () => {
  assert.equal(await prisma.order.count({ where: { id: orderBId, storeId: storeAId } }), 0);
  assert.equal(
    (
      await prisma.store.updateMany({
        data: { name: "hacked" },
        where: { id: storeBId, userId: ownerAId },
      })
    ).count,
    0,
  );
});

test("super admin access is explicit and does not imply store-owner access", () => {
  assert.equal(canAccessStore(UserRole.SUPER_ADMIN, null, storeBId), false);
  assert.equal(canAccessSuperAdmin(UserRole.SUPER_ADMIN), true);
  assert.equal(canAccessSuperAdmin(UserRole.STORE_OWNER), false);
});
