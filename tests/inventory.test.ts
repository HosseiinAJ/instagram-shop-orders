import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { OrderStatus, UserRole } from "../src/generated/prisma/client.ts";
import { InventoryError } from "../src/lib/inventory.ts";
import { createOrderForStore, replaceOrderForStore } from "../src/lib/order-workflow.ts";
import { hashPassword } from "../src/lib/password.ts";
import { prisma } from "../src/lib/prisma.ts";

const marker = `inventory-test-${Date.now()}`;
let storeId = "";

before(async () => {
  const owner = await prisma.user.create({
    data: {
      email: `${marker}-owner@example.com`,
      fullName: "Inventory Owner",
      passwordHash: await hashPassword("inventory-pass-1"),
      role: UserRole.STORE_OWNER,
      store: {
        create: {
          name: "Inventory Store",
        },
      },
    },
    include: {
      store: true,
    },
  });

  assert(owner.store);
  storeId = owner.store.id;
});

after(async () => {
  await prisma.orderItem.deleteMany({
    where: {
      productName: {
        startsWith: marker,
      },
    },
  });
  await prisma.order.deleteMany({
    where: {
      customer: {
        phone: {
          startsWith: marker,
        },
      },
    },
  });
  await prisma.customer.deleteMany({
    where: {
      phone: {
        startsWith: marker,
      },
    },
  });
  await prisma.product.deleteMany({
    where: {
      name: {
        startsWith: marker,
      },
    },
  });
  await prisma.user.deleteMany({
    where: {
      email: {
        startsWith: marker,
      },
    },
  });
  await prisma.$disconnect();
});

test("stock is deducted when an order first becomes paid", async () => {
  const product = await prisma.product.create({
    data: {
      name: `${marker}-deduct`,
      price: "10.00",
      stock: 10,
      storeId,
    },
  });
  const customer = await prisma.customer.create({
    data: {
      fullName: "Deduct Customer",
      phone: `${marker}-deduct`,
      storeId,
    },
  });

  await createOrderForStore(
    storeId,
    buildOrderInput({
      customerPhone: customer.phone,
      product,
      quantity: 2,
      status: OrderStatus.PAID,
    }),
  );

  const nextProduct = await prisma.product.findUniqueOrThrow({
    where: {
      id: product.id,
    },
  });

  assert.equal(nextProduct.stock, 8);
});

test("stock is restored after cancel", async () => {
  const product = await prisma.product.create({
    data: {
      name: `${marker}-cancel`,
      price: "10.00",
      stock: 10,
      storeId,
    },
  });
  const customer = await prisma.customer.create({
    data: {
      fullName: "Cancel Customer",
      phone: `${marker}-cancel`,
      storeId,
    },
  });

  const order = await createOrderForStore(
    storeId,
    buildOrderInput({
      customerPhone: customer.phone,
      product,
      quantity: 3,
      status: OrderStatus.PAID,
    }),
  );

  await replaceOrderForStore(
    order.id,
    storeId,
    buildOrderInput({
      customerPhone: customer.phone,
      product,
      quantity: 3,
      status: OrderStatus.CANCELED,
    }),
  );

  const nextProduct = await prisma.product.findUniqueOrThrow({
    where: {
      id: product.id,
    },
  });

  assert.equal(nextProduct.stock, 10);
});

test("changing an order quantity only applies the stock difference", async () => {
  const product = await prisma.product.create({
    data: {
      name: `${marker}-difference`,
      price: "10.00",
      stock: 10,
      storeId,
    },
  });
  const customer = await prisma.customer.create({
    data: {
      fullName: "Difference Customer",
      phone: `${marker}-difference`,
      storeId,
    },
  });

  const order = await createOrderForStore(
    storeId,
    buildOrderInput({
      customerPhone: customer.phone,
      product,
      quantity: 2,
      status: OrderStatus.PAID,
    }),
  );

  await replaceOrderForStore(
    order.id,
    storeId,
    buildOrderInput({
      customerPhone: customer.phone,
      product,
      quantity: 5,
      status: OrderStatus.PAID,
    }),
  );

  const nextProduct = await prisma.product.findUniqueOrThrow({
    where: {
      id: product.id,
    },
  });

  assert.equal(nextProduct.stock, 5);
});

test("insufficient stock rejects create and leaves stock untouched", async () => {
  const product = await prisma.product.create({
    data: {
      name: `${marker}-insufficient`,
      price: "10.00",
      stock: 1,
      storeId,
    },
  });
  const customer = await prisma.customer.create({
    data: {
      fullName: "Insufficient Customer",
      phone: `${marker}-insufficient`,
      storeId,
    },
  });

  await assert.rejects(
    createOrderForStore(
      storeId,
      buildOrderInput({
        customerPhone: customer.phone,
        product,
        quantity: 2,
        status: OrderStatus.PAID,
      }),
    ),
    InventoryError,
  );

  const nextProduct = await prisma.product.findUniqueOrThrow({
    where: {
      id: product.id,
    },
  });

  assert.equal(nextProduct.stock, 1);
});

test("stock is not deducted twice when moving through consuming statuses", async () => {
  const product = await prisma.product.create({
    data: {
      name: `${marker}-double`,
      price: "10.00",
      stock: 10,
      storeId,
    },
  });
  const customer = await prisma.customer.create({
    data: {
      fullName: "Double Customer",
      phone: `${marker}-double`,
      storeId,
    },
  });

  const order = await createOrderForStore(
    storeId,
    buildOrderInput({
      customerPhone: customer.phone,
      product,
      quantity: 2,
      status: OrderStatus.PAID,
    }),
  );

  await replaceOrderForStore(
    order.id,
    storeId,
    buildOrderInput({
      customerPhone: customer.phone,
      product,
      quantity: 2,
      status: OrderStatus.SHIPPED,
    }),
  );

  const nextProduct = await prisma.product.findUniqueOrThrow({
    where: {
      id: product.id,
    },
  });

  assert.equal(nextProduct.stock, 8);
});

function buildOrderInput(input: {
  customerPhone: string;
  product: {
    id: string;
    name: string;
  };
  quantity: number;
  status: OrderStatus;
}): Parameters<typeof createOrderForStore>[1] {
  const unitPrice = "10.00";

  return {
    address: "Tehran",
    customer: {
      address: "Tehran",
      fullName: "Test Customer",
      phone: input.customerPhone,
    },
    items: [
      {
        productId: input.product.id,
        productName: input.product.name,
        quantity: input.quantity,
        unitPrice,
      },
    ],
    notes: undefined,
    shippingCost: "0.00",
    status: input.status,
    trackingCode: undefined,
  };
}
