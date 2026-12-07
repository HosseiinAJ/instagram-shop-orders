import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import {
  OrderStatus,
  type Prisma,
  PrismaClient,
  UserRole,
} from "../src/generated/prisma/client.ts";
import { hashPassword } from "../src/lib/password.ts";

const databaseUrl = requireEnvironmentVariable("DATABASE_URL");
const superAdminEmail = readEmail("SUPER_ADMIN_EMAIL");
const superAdminPassword = readPassword("SUPER_ADMIN_PASSWORD");
const demoOwnerEmail = readEmail("DEMO_STORE_OWNER_EMAIL");
const demoOwnerPassword = readPassword("DEMO_STORE_OWNER_PASSWORD");

if (superAdminEmail === demoOwnerEmail) {
  throw new Error("SUPER_ADMIN_EMAIL and DEMO_STORE_OWNER_EMAIL must be different.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

async function main() {
  const [superAdminPasswordHash, demoOwnerPasswordHash] = await Promise.all([
    hashPassword(superAdminPassword),
    hashPassword(demoOwnerPassword),
  ]);

  const result = await prisma.$transaction(async (tx) => {
    const superAdmin = await ensureSuperAdmin(tx, superAdminPasswordHash);
    const owner = await ensureDemoOwner(tx, demoOwnerPasswordHash);
    const store = await tx.store.upsert({
      create: {
        address: "تهران، خیابان ولیعصر",
        instagramHandle: "test.shop",
        name: "فروشگاه تست اینستاگرام",
        phone: "09120000000",
        userId: owner.id,
      },
      update: {},
      where: { userId: owner.id },
    });

    const [customerOne, customerTwo, customerThree] = await Promise.all([
      ensureCustomer(tx, store.id, {
        address: "تهران، سعادت آباد، خیابان سرو",
        fullName: "مریم احمدی",
        notes: "ارسال بعد از ساعت ۱۸",
        phone: "09120000001",
      }),
      ensureCustomer(tx, store.id, {
        address: "کرج، عظیمیه، میدان مهران",
        fullName: "علی رضایی",
        phone: "09120000002",
      }),
      ensureCustomer(tx, store.id, {
        address: "شیراز، معالی آباد",
        fullName: "سارا کریمی",
        notes: "مشتری وفادار",
        phone: "09120000003",
      }),
    ]);

    const [linenShirt, toteBag, candle, giftBox] = await Promise.all([
      ensureProduct(tx, store.id, "linen-shirt", {
        lowStockThreshold: 4,
        name: "شومیز لینن",
        price: "1480000",
        stock: 11,
      }),
      ensureProduct(tx, store.id, "tote-bag", {
        lowStockThreshold: 3,
        name: "کیف پارچه‌ای",
        price: "690000",
        stock: 6,
      }),
      ensureProduct(tx, store.id, "candle", {
        lowStockThreshold: 5,
        name: "شمع دست‌ساز",
        price: "320000",
        stock: 23,
      }),
      ensureProduct(tx, store.id, "gift-box", {
        isActive: false,
        name: "بسته هدیه",
        price: "980000",
        stock: 0,
      }),
    ]);

    const inventoryAppliedAt = new Date("2026-01-01T00:00:00.000Z");
    const paidOrder = await ensureOrder(tx, store.id, "paid", {
      address: customerOne.address ?? "",
      customerId: customerOne.id,
      inventoryAppliedAt,
      notes: "پرداخت کارت به کارت تایید شد.",
      shippingCost: "40000",
      status: OrderStatus.PAID,
      totalAmount: "2210000",
    });
    await Promise.all([
      ensureOrderItem(tx, store.id, paidOrder.id, linenShirt, 1, "1480000", "1480000"),
      ensureOrderItem(tx, store.id, paidOrder.id, toteBag, 1, "690000", "690000"),
    ]);
    await Promise.all([
      ensureInventoryMovement(tx, store.id, paidOrder.id, linenShirt.id, -1),
      ensureInventoryMovement(tx, store.id, paidOrder.id, toteBag.id, -1),
    ]);

    const preparingOrder = await ensureOrder(tx, store.id, "preparing", {
      address: customerTwo.address ?? "",
      customerId: customerTwo.id,
      inventoryAppliedAt,
      shippingCost: "40000",
      status: OrderStatus.PREPARING,
      totalAmount: "680000",
      trackingCode: "POST-TEST-1001",
    });
    await ensureOrderItem(tx, store.id, preparingOrder.id, candle, 2, "320000", "640000");
    await ensureInventoryMovement(tx, store.id, preparingOrder.id, candle.id, -2);

    const newOrder = await ensureOrder(tx, store.id, "new", {
      address: customerThree.address ?? "",
      customerId: customerThree.id,
      notes: "از دایرکت اینستاگرام ثبت شده است.",
      shippingCost: "40000",
      status: OrderStatus.NEW,
      totalAmount: "1020000",
    });
    await ensureOrderItem(tx, store.id, newOrder.id, giftBox, 1, "980000", "980000");

    return { owner, store, superAdmin };
  });

  process.stdout.write(
    `Seed completed safely. Super admin: ${result.superAdmin.email}; demo store: ${result.store.name}; owner: ${result.owner.email}\n`,
  );
}

async function ensureSuperAdmin(tx: Prisma.TransactionClient, passwordHash: string) {
  const existing = await tx.user.findUnique({
    include: { store: { select: { id: true } } },
    where: { email: superAdminEmail },
  });

  if (existing && (existing.role !== UserRole.SUPER_ADMIN || existing.store)) {
    throw new Error(
      "SUPER_ADMIN_EMAIL already belongs to a non-super-admin account. Existing data was not changed.",
    );
  }

  return tx.user.upsert({
    create: {
      email: superAdminEmail,
      fullName: "مدیر کل",
      isActive: true,
      passwordHash,
      role: UserRole.SUPER_ADMIN,
    },
    update: {},
    where: { email: superAdminEmail },
  });
}

async function ensureDemoOwner(tx: Prisma.TransactionClient, passwordHash: string) {
  const existing = await tx.user.findUnique({ where: { email: demoOwnerEmail } });

  if (existing && existing.role !== UserRole.STORE_OWNER) {
    throw new Error(
      "DEMO_STORE_OWNER_EMAIL already belongs to a non-store-owner account. Existing data was not changed.",
    );
  }

  return tx.user.upsert({
    create: {
      email: demoOwnerEmail,
      fullName: "کاربر تست",
      isActive: true,
      passwordHash,
      role: UserRole.STORE_OWNER,
    },
    update: {},
    where: { email: demoOwnerEmail },
  });
}

function ensureCustomer(
  tx: Prisma.TransactionClient,
  storeId: string,
  data: {
    address: string;
    fullName: string;
    notes?: string;
    phone: string;
  },
) {
  return tx.customer.upsert({
    create: { ...data, storeId },
    update: {},
    where: { storeId_phone: { phone: data.phone, storeId } },
  });
}

async function ensureProduct(
  tx: Prisma.TransactionClient,
  storeId: string,
  key: string,
  data: {
    isActive?: boolean;
    lowStockThreshold?: number;
    name: string;
    price: string;
    stock: number;
  },
) {
  const stableId = `${storeId}_seed_product_${key}`;
  const existing = await tx.product.findFirst({
    where: {
      OR: [{ id: stableId }, { name: data.name, storeId }],
    },
  });

  if (existing) {
    if (existing.storeId !== storeId) {
      throw new Error(`Stable seed product id collision for ${key}.`);
    }

    return existing;
  }

  return tx.product.create({
    data: {
      id: stableId,
      isActive: data.isActive ?? true,
      lowStockThreshold: data.lowStockThreshold,
      name: data.name,
      price: data.price,
      stock: data.stock,
      storeId,
    },
  });
}

async function ensureOrder(
  tx: Prisma.TransactionClient,
  storeId: string,
  key: string,
  data: {
    address: string;
    customerId: string;
    inventoryAppliedAt?: Date;
    notes?: string;
    shippingCost: string;
    status: OrderStatus;
    totalAmount: string;
    trackingCode?: string;
  },
) {
  const stableId = `${storeId}_seed_order_${key}`;
  const existing = await tx.order.findFirst({
    where: {
      OR: [
        { id: stableId },
        {
          customerId: data.customerId,
          notes: data.notes,
          status: data.status,
          storeId,
          trackingCode: data.trackingCode,
        },
      ],
    },
  });

  if (existing) {
    if (existing.storeId !== storeId) {
      throw new Error(`Stable seed order id collision for ${key}.`);
    }

    return existing;
  }

  return tx.order.create({
    data: {
      ...data,
      id: stableId,
      storeId,
    },
  });
}

async function ensureOrderItem(
  tx: Prisma.TransactionClient,
  storeId: string,
  orderId: string,
  product: { id: string; name: string },
  quantity: number,
  unitPrice: string,
  totalAmount: string,
) {
  const stableId = `${orderId}_product_${product.id}`;
  const existing = await tx.orderItem.findFirst({
    where: {
      OR: [{ id: stableId }, { orderId, productId: product.id, storeId }],
    },
  });

  if (existing) {
    return existing;
  }

  return tx.orderItem.create({
    data: {
      id: stableId,
      orderId,
      productId: product.id,
      productName: product.name,
      quantity,
      storeId,
      totalAmount,
      unitPrice,
    },
  });
}

async function ensureInventoryMovement(
  tx: Prisma.TransactionClient,
  storeId: string,
  orderId: string,
  productId: string,
  quantityDelta: number,
) {
  const stableId = `${orderId}_movement_${productId}`;
  const existing = await tx.inventoryMovement.findFirst({
    where: {
      OR: [{ id: stableId }, { orderId, productId, reason: "seed", storeId }],
    },
  });

  if (existing) {
    return existing;
  }

  return tx.inventoryMovement.create({
    data: {
      id: stableId,
      orderId,
      productId,
      quantityDelta,
      reason: "seed",
      storeId,
    },
  });
}

function requireEnvironmentVariable(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} is required to seed the database.`);
  }

  return value;
}

function readEmail(name: string) {
  return requireEnvironmentVariable(name).toLowerCase();
}

function readPassword(name: string) {
  const password = requireEnvironmentVariable(name);

  if (password.length < 12) {
    throw new Error(`${name} must be at least 12 characters.`);
  }

  return password;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
