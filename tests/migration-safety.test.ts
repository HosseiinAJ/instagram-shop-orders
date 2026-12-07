import assert from "node:assert/strict";
import { test } from "node:test";
import { OrderStatus, UserRole } from "../src/generated/prisma/client.ts";
import { hashPassword } from "../src/lib/password.ts";
import {
  createDisposableDatabase,
  createPrismaClient,
  dropDisposableDatabase,
  runMigrateDeploy,
  runSql,
} from "./disposable-database.ts";

test("prisma migrate deploy succeeds on a fresh test database and when already up to date", async () => {
  const database = createDisposableDatabase("migrate_fresh");
  try {
    const firstDeploy = runMigrateDeploy(database.databaseUrl);
    assert.equal(firstDeploy.status, 0, firstDeploy.stderr);

    const secondDeploy = runMigrateDeploy(database.databaseUrl);
    assert.equal(secondDeploy.status, 0, secondDeploy.stderr);
  } finally {
    dropDisposableDatabase(database.databaseName);
  }
});

test("existing records survive prisma migrate deploy", async () => {
  const database = createDisposableDatabase("migrate_survival");
  const prisma = createPrismaClient(database.databaseUrl);

  try {
    const initialDeploy = runMigrateDeploy(database.databaseUrl);
    assert.equal(initialDeploy.status, 0, initialDeploy.stderr);

    const marker = `migration-survival-${Date.now()}`;
    const owner = await prisma.user.create({
      data: {
        email: `${marker}-owner@example.com`,
        fullName: "Migration Owner",
        passwordHash: await hashPassword("migration-owner-pass"),
        role: UserRole.STORE_OWNER,
        store: { create: { name: "Migration Store" } },
      },
      include: { store: true },
    });

    assert(owner.store);
    const customer = await prisma.customer.create({
      data: {
        address: "Tehran",
        fullName: "Migration Customer",
        phone: `${marker}-customer`,
        storeId: owner.store.id,
      },
    });
    const product = await prisma.product.create({
      data: {
        name: `${marker}-product`,
        price: "150.00",
        stock: 5,
        storeId: owner.store.id,
      },
    });
    const order = await prisma.order.create({
      data: {
        address: "Tehran",
        customerId: customer.id,
        shippingCost: "20.00",
        status: OrderStatus.NEW,
        storeId: owner.store.id,
        totalAmount: "170.00",
      },
    });

    await prisma.orderItem.create({
      data: {
        orderId: order.id,
        productId: product.id,
        productName: product.name,
        quantity: 1,
        storeId: owner.store.id,
        totalAmount: "150.00",
        unitPrice: "150.00",
      },
    });

    const beforeCounts = await snapshotStoreData(prisma, owner.store.id);
    const redeploy = runMigrateDeploy(database.databaseUrl);
    assert.equal(redeploy.status, 0, redeploy.stderr);

    const afterCounts = await snapshotStoreData(prisma, owner.store.id);
    assert.deepEqual(afterCounts, beforeCounts);
  } finally {
    await prisma.$disconnect();
    dropDisposableDatabase(database.databaseName);
  }
});

test("production guardrail migration fails on invalid existing negative stock and money values without altering them", async () => {
  const database = createDisposableDatabase("migrate_guardrail");
  const prisma = createPrismaClient(database.databaseUrl);

  try {
    const initialDeploy = runMigrateDeploy(database.databaseUrl);
    assert.equal(initialDeploy.status, 0, initialDeploy.stderr);

    await runSql(
      database.databaseName,
      `
ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_stock_nonnegative";
ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_lowStockThreshold_nonnegative";
ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_price_nonnegative";
ALTER TABLE "Order" DROP CONSTRAINT IF EXISTS "Order_totalAmount_nonnegative";
ALTER TABLE "Order" DROP CONSTRAINT IF EXISTS "Order_shippingCost_nonnegative";
ALTER TABLE "OrderItem" DROP CONSTRAINT IF EXISTS "OrderItem_quantity_positive";
ALTER TABLE "OrderItem" DROP CONSTRAINT IF EXISTS "OrderItem_unitPrice_nonnegative";
ALTER TABLE "OrderItem" DROP CONSTRAINT IF EXISTS "OrderItem_totalAmount_nonnegative";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20260720183000_add_production_data_guardrails';
`,
    );

    const owner = await prisma.user.create({
      data: {
        email: "guardrail-owner@example.com",
        fullName: "Guardrail Owner",
        passwordHash: await hashPassword("guardrail-owner-pass"),
        role: UserRole.STORE_OWNER,
        store: { create: { name: "Guardrail Store" } },
      },
      include: { store: true },
    });
    assert(owner.store);

    const customer = await prisma.customer.create({
      data: {
        address: "Tehran",
        fullName: "Guardrail Customer",
        phone: "guardrail-customer",
        storeId: owner.store.id,
      },
    });
    const product = await prisma.product.create({
      data: {
        name: "Guardrail Product",
        price: "-150.00",
        stock: -5,
        storeId: owner.store.id,
      },
    });
    const order = await prisma.order.create({
      data: {
        address: "Tehran",
        customerId: customer.id,
        shippingCost: "-20.00",
        status: OrderStatus.NEW,
        storeId: owner.store.id,
        totalAmount: "-170.00",
      },
    });

    await prisma.orderItem.create({
      data: {
        orderId: order.id,
        productId: product.id,
        productName: product.name,
        quantity: 1,
        storeId: owner.store.id,
        totalAmount: "-150.00",
        unitPrice: "-150.00",
      },
    });

    const redeploy = runMigrateDeploy(database.databaseUrl);
    assert.notEqual(redeploy.status, 0);
    assert.match(
      `${redeploy.stderr}\n${redeploy.stdout}`,
      /constraint|violates|negative|price|stock/i,
    );

    const persistedProduct = await prisma.product.findUniqueOrThrow({
      where: { id_storeId: { id: product.id, storeId: owner.store.id } },
    });
    assert.equal(persistedProduct.stock, -5);
    assert.equal(persistedProduct.price.toString(), "-150");

    const persistedOrder = await prisma.order.findUniqueOrThrow({
      where: { id_storeId: { id: order.id, storeId: owner.store.id } },
    });
    assert.equal(persistedOrder.totalAmount.toString(), "-170");
    assert.equal(persistedOrder.shippingCost.toString(), "-20");
  } finally {
    await prisma.$disconnect();
    dropDisposableDatabase(database.databaseName);
  }
});

async function snapshotStoreData(prisma: ReturnType<typeof createPrismaClient>, storeId: string) {
  const [customers, products, orders, orderItems, movements] = await Promise.all([
    prisma.customer.count({ where: { storeId } }),
    prisma.product.count({ where: { storeId } }),
    prisma.order.count({ where: { storeId } }),
    prisma.orderItem.count({ where: { storeId } }),
    prisma.inventoryMovement.count({ where: { storeId } }),
  ]);

  return {
    customers,
    movements,
    orders,
    orderItems,
    products,
  };
}
