import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { OrderStatus, UserRole } from "../src/generated/prisma/client.ts";
import { OrderPricingError } from "../src/lib/order-pricing.ts";
import { createOrderForStore } from "../src/lib/order-workflow.ts";
import { prisma } from "../src/lib/prisma.ts";
import {
  archiveProductForStore,
  listOrderProductsForStore,
  reactivateProductForStore,
} from "../src/lib/product-lifecycle.ts";

const marker = `product-archive-test-${Date.now()}`;
let storeAId = "";
let storeBId = "";

before(async () => {
  const [ownerA, ownerB] = await Promise.all([
    prisma.user.create({
      data: {
        email: `${marker}-a@example.com`,
        fullName: "Archive Owner A",
        passwordHash: marker,
        role: UserRole.STORE_OWNER,
        store: { create: { name: "Archive Store A" } },
      },
      include: { store: true },
    }),
    prisma.user.create({
      data: {
        email: `${marker}-b@example.com`,
        fullName: "Archive Owner B",
        passwordHash: marker,
        role: UserRole.STORE_OWNER,
        store: { create: { name: "Archive Store B" } },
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

test("archives a used product without changing its historical order", async () => {
  const product = await createProduct(storeAId, "used", "100000");
  const order = await createOrderForStore(storeAId, {
    address: "تهران",
    customer: {
      address: "تهران",
      fullName: "مشتری بایگانی",
      phone: `${marker}-used`,
    },
    items: [
      {
        productId: product.id,
        productName: product.name,
        quantity: 2,
        unitPrice: "1",
      },
    ],
    shippingCost: 0,
    status: OrderStatus.NEW,
  });

  assert.equal(await archiveProductForStore(product.id, storeAId), true);

  const historicalOrder = await prisma.order.findUniqueOrThrow({
    include: {
      items: {
        include: { product: true },
      },
    },
    where: { id_storeId: { id: order.id, storeId: storeAId } },
  });

  assert.equal(historicalOrder.items[0]?.product?.id, product.id);
  assert.equal(historicalOrder.items[0]?.product?.isActive, false);
  assert.equal(historicalOrder.items[0]?.productName, product.name);
  assert.equal(historicalOrder.items[0]?.unitPrice.toString(), "100000");
  assert.equal(historicalOrder.items[0]?.totalAmount.toString(), "200000");
});

test("archived products are absent from new-order choices and rejected by create", async () => {
  const product = await createProduct(storeAId, "not-selectable", "80000");
  await archiveProductForStore(product.id, storeAId);

  const selectableProducts = await listOrderProductsForStore(storeAId);
  assert.equal(
    selectableProducts.some((selectableProduct) => selectableProduct.id === product.id),
    false,
  );

  await assert.rejects(
    createOrderForStore(storeAId, {
      address: "تهران",
      customer: {
        address: "تهران",
        fullName: "مشتری محصول بایگانی",
        phone: `${marker}-archived-create`,
      },
      items: [
        {
          productId: product.id,
          productName: product.name,
          quantity: 1,
          unitPrice: product.price,
        },
      ],
      shippingCost: 0,
      status: OrderStatus.NEW,
    }),
    (error) => error instanceof OrderPricingError && error.field === "items.0.productId",
  );
});

test("a store cannot archive another store's product", async () => {
  const foreignProduct = await createProduct(storeBId, "foreign", "50000");

  assert.equal(await archiveProductForStore(foreignProduct.id, storeAId), false);

  const unchangedProduct = await prisma.product.findUniqueOrThrow({
    where: { id_storeId: { id: foreignProduct.id, storeId: storeBId } },
  });
  assert.equal(unchangedProduct.isActive, true);
});

test("reactivation makes an archived product selectable again", async () => {
  const product = await createProduct(storeAId, "restore", "65000");
  await archiveProductForStore(product.id, storeAId);

  assert.equal(await reactivateProductForStore(product.id, storeAId), true);

  const selectableProducts = await listOrderProductsForStore(storeAId);
  assert.equal(
    selectableProducts.some((selectableProduct) => selectableProduct.id === product.id),
    true,
  );
});

function createProduct(storeId: string, suffix: string, price: string) {
  return prisma.product.create({
    data: {
      name: `${marker}-${suffix}`,
      price,
      stock: 10,
      storeId,
    },
  });
}
