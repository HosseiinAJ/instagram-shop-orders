import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { OrderStatus, UserRole } from "../src/generated/prisma/client.ts";
import { OrderPricingError } from "../src/lib/order-pricing.ts";
import {
  createOrderForStore,
  type OrderWorkflowInput,
  replaceOrderForStore,
} from "../src/lib/order-workflow.ts";
import { hashPassword } from "../src/lib/password.ts";
import { prisma } from "../src/lib/prisma.ts";

const marker = `order-pricing-test-${Date.now()}`;
let storeAId = "";
let storeBId = "";

before(async () => {
  const [ownerA, ownerB] = await Promise.all([
    prisma.user.create({
      data: {
        email: `${marker}-a@example.com`,
        fullName: "Pricing Owner A",
        passwordHash: await hashPassword("pricing-pass-a"),
        role: UserRole.STORE_OWNER,
        store: { create: { name: "Pricing Store A" } },
      },
      include: { store: true },
    }),
    prisma.user.create({
      data: {
        email: `${marker}-b@example.com`,
        fullName: "Pricing Owner B",
        passwordHash: await hashPassword("pricing-pass-b"),
        role: UserRole.STORE_OWNER,
        store: { create: { name: "Pricing Store B" } },
      },
      include: { store: true },
    }),
  ]);

  assert(ownerA.store && ownerB.store);
  storeAId = ownerA.store.id;
  storeBId = ownerB.store.id;
});

after(async () => {
  await prisma.order.deleteMany({ where: { storeId: { in: [storeAId, storeBId] } } });
  await prisma.user.deleteMany({ where: { email: { startsWith: marker } } });
  await prisma.$disconnect();
});

test("uses the store product price instead of a manipulated client price", async () => {
  const product = await createProduct(storeAId, "trusted", "100000");
  const order = await createOrderForStore(
    storeAId,
    buildInput(`${marker}-trusted`, [
      {
        productId: product.id,
        productName: "Manipulated name",
        quantity: 1,
        unitPrice: "1000",
      },
    ]),
  );

  assert.equal(order.items[0]?.unitPrice.toString(), "100000");
  assert.equal(order.items[0]?.productName, product.name);
  assert.equal(order.totalAmount.toString(), "100000");
});

test("creates a catalog product for a new name and uses its persisted price", async () => {
  const order = await createOrderForStore(
    storeAId,
    buildInput(`${marker}-custom`, [
      {
        productName: `${marker}-custom-item`,
        quantity: 2,
        unitPrice: "73500",
      },
    ]),
  );

  assert.equal(order.items[0]?.unitPrice.toString(), "73500");
  assert.equal(order.items[0]?.totalAmount.toString(), "147000");
  assert.equal(order.totalAmount.toString(), "147000");
  assert(order.items[0]?.productId);

  const product = await prisma.product.findUniqueOrThrow({
    where: { id: order.items[0].productId },
  });
  const openingMovement = await prisma.inventoryMovement.findFirstOrThrow({
    where: {
      productId: product.id,
      reason: "product-created-from-order",
      storeId: storeAId,
    },
  });

  assert.equal(product.name, `${marker}-custom-item`);
  assert.equal(product.price.toString(), "73500");
  assert.equal(product.stock, 2);
  assert.equal(openingMovement.quantityDelta, 2);
});

test("typing an existing product name still uses the database price", async () => {
  const product = await createProduct(storeAId, "typed-existing", "222000");
  const order = await createOrderForStore(
    storeAId,
    buildInput(`${marker}-typed-existing`, [
      {
        productName: product.name,
        quantity: 1,
        unitPrice: "1",
      },
    ]),
  );

  assert.equal(order.items[0]?.productId, product.id);
  assert.equal(order.items[0]?.unitPrice.toString(), "222000");
  assert.equal(order.totalAmount.toString(), "222000");
});

test("rejects a product belonging to another store", async () => {
  const foreignProduct = await createProduct(storeBId, "foreign", "100000");

  await assert.rejects(
    createOrderForStore(
      storeAId,
      buildInput(`${marker}-foreign`, [
        {
          productId: foreignProduct.id,
          productName: foreignProduct.name,
          quantity: 1,
          unitPrice: "100000",
        },
      ]),
    ),
    (error) => error instanceof OrderPricingError && error.field === "items.0.productId",
  );
});

test("rejects negative, invalid, and excessively large custom prices", async () => {
  const invalidPrices: unknown[] = [-1, "invalid", Number.NaN, "10000000000"];

  for (const [index, unitPrice] of invalidPrices.entries()) {
    await assert.rejects(
      createOrderForStore(
        storeAId,
        buildInput(`${marker}-invalid-${index}`, [
          {
            productName: `${marker}-invalid-item-${index}`,
            quantity: 1,
            unitPrice,
          },
        ]),
      ),
      (error) => error instanceof OrderPricingError && error.field === "items.0.unitPrice",
    );
  }
});

test("update preserves server-stored prices for existing order products", async () => {
  const product = await createProduct(storeAId, "update", "100000");
  const customerPhone = `${marker}-update`;
  const order = await createOrderForStore(
    storeAId,
    buildInput(customerPhone, [
      {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        unitPrice: "1",
      },
    ]),
  );

  await prisma.product.update({ data: { price: "120000" }, where: { id: product.id } });

  const updated = await replaceOrderForStore(
    order.id,
    storeAId,
    buildInput(
      customerPhone,
      [
        {
          productId: product.id,
          productName: product.name,
          quantity: 2,
          unitPrice: "1",
        },
        {
          productName: `${marker}-update-custom`,
          quantity: 1,
          unitPrice: "30000",
        },
      ],
      "5000",
    ),
  );

  assert.equal(updated.items[0]?.unitPrice.toString(), "100000");
  assert.equal(updated.items[0]?.totalAmount.toString(), "200000");
  assert.equal(updated.items[1]?.unitPrice.toString(), "30000");
  assert.equal(updated.totalAmount.toString(), "235000");
});

function buildInput(
  customerPhone: string,
  items: OrderWorkflowInput["items"],
  shippingCost: unknown = 0,
): OrderWorkflowInput {
  return {
    address: "Tehran",
    customer: {
      address: "Tehran",
      fullName: "Pricing Customer",
      phone: customerPhone,
    },
    items,
    shippingCost,
    status: OrderStatus.NEW,
  };
}

function createProduct(storeId: string, suffix: string, price: string) {
  return prisma.product.create({
    data: {
      name: `${marker}-${suffix}`,
      price,
      stock: 20,
      storeId,
    },
  });
}
