import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { OrderStatus, UserRole } from "../src/generated/prisma/client.ts";
import { hashPassword } from "../src/lib/password.ts";
import {
  createDisposableDatabase,
  createPrismaClient,
  dropDisposableDatabase,
  runMigrateDeploy,
  runResetLocal,
  runSeed,
} from "./disposable-database.ts";

const seedEnv = {
  DEMO_STORE_OWNER_EMAIL: "demo-owner-seed-test@example.com",
  DEMO_STORE_OWNER_PASSWORD: "demo-owner-seed-test-pass",
  SUPER_ADMIN_EMAIL: "super-admin-seed-test@example.com",
  SUPER_ADMIN_PASSWORD: "super-admin-seed-test-pass",
};

test("db:seed twice is idempotent and preserves manual records", async () => {
  const database = createDisposableDatabase("seed_safety");
  const prisma = createPrismaClient(database.databaseUrl);

  try {
    const deploy = runMigrateDeploy(database.databaseUrl);
    assert.equal(deploy.status, 0, deploy.stderr);

    const firstSeed = runSeed(database.databaseUrl, seedEnv);
    assert.equal(firstSeed.status, 0, firstSeed.stderr);

    const firstSnapshot = await snapshotSeedState(prisma, seedEnv);

    const manualPasswordHash = await hashPassword("manual-record-pass");
    const manualOwner = await prisma.user.create({
      data: {
        email: "manual-owner-seed-test@example.com",
        fullName: "Manual Owner",
        passwordHash: manualPasswordHash,
        role: UserRole.STORE_OWNER,
        store: { create: { name: "Manual Store" } },
      },
      include: { store: true },
    });

    assert(manualOwner.store);
    const manualCustomer = await prisma.customer.create({
      data: {
        address: "Manual Address",
        fullName: "Manual Customer",
        phone: "manual-seed-test-phone",
        storeId: manualOwner.store.id,
      },
    });
    const manualProduct = await prisma.product.create({
      data: {
        name: "Manual Product",
        price: "123.45",
        stock: 7,
        storeId: manualOwner.store.id,
      },
    });
    const manualOrder = await prisma.order.create({
      data: {
        address: "Manual Order Address",
        customerId: manualCustomer.id,
        shippingCost: "10.00",
        status: OrderStatus.NEW,
        storeId: manualOwner.store.id,
        totalAmount: "133.45",
      },
    });
    await prisma.orderItem.create({
      data: {
        orderId: manualOrder.id,
        productId: manualProduct.id,
        productName: manualProduct.name,
        quantity: 1,
        storeId: manualOwner.store.id,
        totalAmount: "123.45",
        unitPrice: "123.45",
      },
    });

    const secondSeed = runSeed(database.databaseUrl, seedEnv);
    assert.equal(secondSeed.status, 0, secondSeed.stderr);

    const secondSnapshot = await snapshotSeedState(prisma, seedEnv);
    assert.deepEqual(secondSnapshot, firstSnapshot);

    const manualOwnerAfter = await prisma.user.findUnique({
      where: { email: "manual-owner-seed-test@example.com" },
      include: { store: true },
    });
    assert(manualOwnerAfter?.store);
    assert.equal(manualOwnerAfter.fullName, "Manual Owner");
    assert.equal(manualOwnerAfter.store.name, "Manual Store");
    assert.equal(await prisma.product.count({ where: { name: "Manual Product" } }), 1);
  } finally {
    await prisma.$disconnect();
    dropDisposableDatabase(database.databaseName);
  }
});

test("db:seed uses environment credentials and fails clearly when they are missing", () => {
  const database = createDisposableDatabase("seed_env");

  try {
    const result = runSeed(database.databaseUrl, {
      DEMO_STORE_OWNER_EMAIL: "",
      DEMO_STORE_OWNER_PASSWORD: "",
      DOTENV_CONFIG_PATH: "/nonexistent/.env",
      SUPER_ADMIN_EMAIL: "",
      SUPER_ADMIN_PASSWORD: "",
    });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /SUPER_ADMIN_EMAIL is required to seed the database\./);
  } finally {
    dropDisposableDatabase(database.databaseName);
  }
});

test("seed file does not contain destructive cleanup", async () => {
  const seedSource = await readFile("prisma/seed.ts", "utf8");

  assert.doesNotMatch(seedSource, /deleteMany\s*\(/);
  assert.doesNotMatch(seedSource, /\bTRUNCATE\b/);
  assert.doesNotMatch(seedSource, /\bDROP\s+TABLE\b/);
});

test("db:reset:local refuses production, non-local hosts, and missing local safety flags", () => {
  const localDatabaseUrl =
    "postgresql://instagram_shop:instagram_shop_password@localhost:5432/local_reset_test?schema=public";

  const productionResult = runResetLocal(localDatabaseUrl, {
    ALLOW_LOCAL_DATABASE_RESET: "false",
    NODE_ENV: "production",
  });
  assert.notEqual(productionResult.status, 0);
  assert.match(productionResult.stderr, /Refusing destructive reset/);

  const remoteResult = runResetLocal(
    "postgresql://instagram_shop:instagram_shop_password@10.0.0.1:5432/remote_reset_test?schema=public",
    {
      ALLOW_LOCAL_DATABASE_RESET: "true",
      NODE_ENV: "development",
    },
  );
  assert.notEqual(remoteResult.status, 0);
  assert.match(remoteResult.stderr, /must point to localhost/);

  const missingFlagResult = runResetLocal(localDatabaseUrl, {
    NODE_ENV: "staging",
  });
  assert.notEqual(missingFlagResult.status, 0);
  assert.match(missingFlagResult.stderr, /ALLOW_LOCAL_DATABASE_RESET=true/);
});

async function snapshotSeedState(
  prisma: ReturnType<typeof createPrismaClient>,
  env: typeof seedEnv,
) {
  const [superAdmin, demoOwner, store] = await Promise.all([
    prisma.user.findUnique({
      where: { email: env.SUPER_ADMIN_EMAIL },
    }),
    prisma.user.findUnique({
      where: { email: env.DEMO_STORE_OWNER_EMAIL },
    }),
    prisma.store.findFirst({
      where: { user: { email: env.DEMO_STORE_OWNER_EMAIL } },
    }),
  ]);

  if (!store) {
    return {
      customers: 0,
      demoOwnerEmail: demoOwner?.email ?? null,
      movements: 0,
      orders: 0,
      orderItems: 0,
      products: 0,
      storeId: null,
      superAdminEmail: superAdmin?.email ?? null,
      userCount: await prisma.user.count({
        where: {
          email: {
            in: [env.SUPER_ADMIN_EMAIL, env.DEMO_STORE_OWNER_EMAIL],
          },
        },
      }),
    };
  }

  const [customers, products, orders, orderItems, movements] = await Promise.all([
    prisma.customer.count({ where: { storeId: store.id } }),
    prisma.product.count({ where: { storeId: store.id } }),
    prisma.order.count({ where: { storeId: store.id } }),
    prisma.orderItem.count({ where: { storeId: store.id } }),
    prisma.inventoryMovement.count({ where: { storeId: store.id } }),
  ]);

  return {
    customers,
    demoOwnerEmail: demoOwner?.email ?? null,
    movements,
    orders,
    orderItems,
    products,
    storeId: store.id,
    superAdminEmail: superAdmin?.email ?? null,
    userCount: await prisma.user.count({
      where: {
        email: {
          in: [env.SUPER_ADMIN_EMAIL, env.DEMO_STORE_OWNER_EMAIL],
        },
      },
    }),
  };
}
