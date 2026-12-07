import { OrderStatus, type Prisma } from "../generated/prisma/client.ts";
import {
  INPUT_LIMITS,
  isRecord,
  readOptionalText,
  readRequiredPhone,
  readRequiredText,
} from "./input-validation.ts";
import { syncOrderInventory } from "./inventory.ts";
import { calculateOrderAmounts, InvalidOrderAmountError } from "./order-calculations.ts";
import {
  OrderPricingError,
  resolveTrustedOrderPricing,
  type UntrustedOrderItem,
} from "./order-pricing.ts";
import { prisma } from "./prisma.ts";

export const orderInclude = {
  customer: true,
  items: {
    include: {
      product: {
        select: {
          id: true,
          isActive: true,
          lowStockThreshold: true,
          name: true,
          price: true,
          stock: true,
        },
      },
    },
    orderBy: {
      id: "asc",
    },
  },
} satisfies Prisma.OrderInclude;

export type OrderWorkflowInput = {
  address: string;
  customer: {
    address?: string;
    fullName: string;
    notes?: string;
    phone: string;
  };
  items: UntrustedOrderItem[];
  notes?: string;
  shippingCost: unknown;
  status: OrderStatus;
  trackingCode?: string;
};

export class OrderInputValidationError extends Error {
  readonly fields: Record<string, string>;

  constructor(fields: Record<string, string>) {
    super("Order input is invalid.");
    this.name = "OrderInputValidationError";
    this.fields = fields;
  }
}

export function normalizeOrderWorkflowInput(input: unknown): OrderWorkflowInput {
  const errors: Record<string, string> = {};

  if (!isRecord(input)) {
    throw new OrderInputValidationError({
      body: "بدنه درخواست باید یک شیء JSON معتبر باشد.",
    });
  }

  const customerInput = isRecord(input.customer) ? input.customer : {};
  const customerFullName = readRequiredText(
    customerInput.fullName,
    "customer.fullName",
    "نام مشتری",
    INPUT_LIMITS.name,
    errors,
  );
  const customerPhone = readRequiredPhone(customerInput.phone, "customer.phone", errors);
  const customerAddress = readOptionalText(
    customerInput.address,
    "customer.address",
    "آدرس مشتری",
    INPUT_LIMITS.address,
    errors,
  );
  const customerNotes = readOptionalText(
    customerInput.notes,
    "customer.notes",
    "یادداشت مشتری",
    INPUT_LIMITS.notes,
    errors,
  );
  const address =
    readOptionalText(input.address, "address", "آدرس سفارش", INPUT_LIMITS.address, errors) ??
    customerAddress;
  const notes = readOptionalText(input.notes, "notes", "یادداشت سفارش", INPUT_LIMITS.notes, errors);
  const trackingCode = readOptionalText(
    input.trackingCode,
    "trackingCode",
    "کد رهگیری",
    INPUT_LIMITS.trackingCode,
    errors,
  );

  if (!address) {
    errors.address = "آدرس سفارش الزامی است.";
  }

  const rawItems = Array.isArray(input.items) ? input.items : null;

  if (!rawItems || rawItems.length === 0) {
    errors.items = "ثبت حداقل یک آیتم سفارش الزامی است.";
  } else if (rawItems.length > 100) {
    errors.items = "تعداد آیتم‌های سفارش بیش از حد مجاز است.";
  }

  const items =
    rawItems?.map((rawItem, index) => {
      const item = isRecord(rawItem) ? rawItem : {};
      const productId = readOptionalText(
        item.productId,
        `items.${index}.productId`,
        "شناسه محصول",
        INPUT_LIMITS.url,
        errors,
      );
      const productName = readOptionalText(
        item.productName,
        `items.${index}.productName`,
        "نام محصول",
        INPUT_LIMITS.productName,
        errors,
      );

      if (!productId && !productName) {
        errors[`items.${index}.productName`] = "نام محصول برای آیتم دستی الزامی است.";
      }

      return {
        productId,
        productName: productName ?? "",
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      };
    }) ?? [];

  const status = input.status;
  if (!Object.values(OrderStatus).includes(status as OrderStatus)) {
    errors.status = "وضعیت سفارش معتبر نیست.";
  }

  if (Object.keys(errors).length > 0) {
    throw new OrderInputValidationError(errors);
  }

  return {
    address: address ?? "",
    customer: {
      ...(customerAddress ? { address: customerAddress } : {}),
      fullName: customerFullName,
      ...(customerNotes ? { notes: customerNotes } : {}),
      phone: customerPhone,
    },
    items,
    ...(notes ? { notes } : {}),
    shippingCost: input.shippingCost ?? 0,
    status: status as OrderStatus,
    ...(trackingCode ? { trackingCode } : {}),
  };
}

export async function findOrCreateCustomer(
  tx: Prisma.TransactionClient,
  storeId: string,
  input: OrderWorkflowInput["customer"],
) {
  const existingCustomer = await tx.customer.findUnique({
    where: {
      storeId_phone: {
        phone: input.phone,
        storeId,
      },
    },
  });

  if (existingCustomer) {
    return tx.customer.update({
      data: {
        address: input.address ?? existingCustomer.address,
        fullName: input.fullName,
        notes: input.notes ?? existingCustomer.notes,
      },
      where: {
        id_storeId: {
          id: existingCustomer.id,
          storeId,
        },
      },
    });
  }

  return tx.customer.create({
    data: {
      address: input.address,
      fullName: input.fullName,
      notes: input.notes,
      phone: input.phone,
      storeId,
    },
  });
}

export async function createOrderForStore(storeId: string, input: OrderWorkflowInput) {
  const normalizedInput = normalizeOrderWorkflowInput(input);

  return prisma.$transaction(async (tx) => {
    const materializedItems = await materializeOrderProducts(tx, storeId, normalizedInput.items);
    const pricing = await resolveTrustedOrderPricing(
      tx,
      storeId,
      materializedItems,
      normalizedInput.shippingCost,
    );
    const customer = await findOrCreateCustomer(tx, storeId, normalizedInput.customer);

    const order = await tx.order.create({
      data: {
        address: normalizedInput.address,
        customerId: customer.id,
        inventoryAppliedAt: null,
        notes: normalizedInput.notes,
        shippingCost: pricing.shippingCost,
        status: normalizedInput.status,
        storeId,
        totalAmount: pricing.totalAmount,
        trackingCode: normalizedInput.trackingCode,
      },
    });

    await tx.orderItem.createMany({
      data: pricing.items.map((item) => ({
        orderId: order.id,
        storeId,
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        totalAmount: item.totalAmount,
        unitPrice: item.unitPrice,
      })),
    });

    await syncOrderInventory(tx, {
      nextState: {
        items: pricing.items.map((item) => ({
          productId: item.productId ?? null,
          quantity: item.quantity,
        })),
        status: normalizedInput.status,
      },
      orderId: order.id,
      previousState: null,
      reason: "order-created",
      storeId,
    });

    return tx.order.findUniqueOrThrow({
      where: {
        id_storeId: { id: order.id, storeId },
      },
      include: orderInclude,
    });
  });
}

export async function replaceOrderForStore(id: string, storeId: string, input: OrderWorkflowInput) {
  const normalizedInput = normalizeOrderWorkflowInput(input);

  return prisma.$transaction(async (tx) => {
    const existingOrder = await tx.order.findUnique({
      include: {
        items: {
          orderBy: {
            id: "asc",
          },
        },
      },
      where: {
        id_storeId: {
          id,
          storeId,
        },
      },
    });

    if (!existingOrder) {
      throw new Error("Order was not found.");
    }

    const pricing = await resolveTrustedOrderPricing(
      tx,
      storeId,
      await materializeOrderProducts(tx, storeId, normalizedInput.items),
      normalizedInput.shippingCost,
      {
        allowedArchivedProductIds: new Set(
          existingOrder.items.flatMap((item) => (item.productId ? [item.productId] : [])),
        ),
        trustedUnitPricesByProductId: new Map(
          existingOrder.items.flatMap((item) =>
            item.productId ? [[item.productId, item.unitPrice] as const] : [],
          ),
        ),
      },
    );
    const customer = await findOrCreateCustomer(tx, storeId, normalizedInput.customer);

    await tx.orderItem.deleteMany({
      where: {
        orderId: id,
        storeId,
      },
    });

    await tx.order.update({
      data: {
        address: normalizedInput.address,
        customerId: customer.id,
        inventoryAppliedAt: existingOrder.inventoryAppliedAt,
        notes: normalizedInput.notes,
        shippingCost: pricing.shippingCost,
        status: normalizedInput.status,
        totalAmount: pricing.totalAmount,
        trackingCode: normalizedInput.trackingCode,
      },
      where: {
        id_storeId: {
          id,
          storeId,
        },
      },
    });

    await tx.orderItem.createMany({
      data: pricing.items.map((item) => ({
        orderId: id,
        storeId,
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        totalAmount: item.totalAmount,
        unitPrice: item.unitPrice,
      })),
    });

    await syncOrderInventory(tx, {
      nextState: {
        items: pricing.items.map((item) => ({
          productId: item.productId ?? null,
          quantity: item.quantity,
        })),
        status: normalizedInput.status,
      },
      orderId: id,
      previousState: {
        inventoryAppliedAt: existingOrder.inventoryAppliedAt,
        items: existingOrder.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        status: existingOrder.status,
      },
      reason: "order-updated",
      storeId,
    });

    return tx.order.findUniqueOrThrow({
      include: orderInclude,
      where: {
        id_storeId: { id, storeId },
      },
    });
  });
}

async function materializeOrderProducts(
  tx: Prisma.TransactionClient,
  storeId: string,
  items: UntrustedOrderItem[],
) {
  const customItems = items.flatMap((item, index) => (item.productId ? [] : [{ index, item }]));

  if (customItems.length === 0) {
    return items;
  }

  let normalizedCustomAmounts: ReturnType<typeof calculateOrderAmounts>["items"];

  try {
    normalizedCustomAmounts = calculateOrderAmounts(
      customItems.map(({ item }) => item),
      0,
    ).items;
  } catch (error) {
    if (error instanceof InvalidOrderAmountError) {
      const itemField = /^items\.(\d+)\.(.+)$/.exec(error.field);
      const customIndex = itemField ? Number(itemField[1]) : null;
      const originalIndex = customIndex === null ? null : customItems[customIndex]?.index;
      const field =
        originalIndex === null || originalIndex === undefined || !itemField
          ? error.field
          : `items.${originalIndex}.${itemField[2]}`;

      throw new OrderPricingError(field, error.message);
    }

    throw error;
  }
  const groups = new Map<
    string,
    {
      indexes: number[];
      name: string;
      quantity: number;
      unitPrice: string;
    }
  >();

  customItems.forEach(({ index, item }, customIndex) => {
    const name = item.productName.trim();
    const key = name.toLocaleLowerCase("fa-IR");
    const amount = normalizedCustomAmounts[customIndex];
    const existingGroup = groups.get(key);

    if (existingGroup) {
      if (existingGroup.unitPrice !== amount.unitPrice) {
        throw new OrderPricingError(
          `items.${index}.unitPrice`,
          "قیمت یک محصول جدید در ردیف‌های سفارش باید یکسان باشد.",
        );
      }

      existingGroup.indexes.push(index);
      existingGroup.quantity += amount.quantity;
      return;
    }

    groups.set(key, {
      indexes: [index],
      name,
      quantity: amount.quantity,
      unitPrice: amount.unitPrice,
    });
  });

  const existingProducts = await tx.product.findMany({
    select: {
      id: true,
      isActive: true,
      name: true,
    },
    where: {
      OR: [...groups.values()].map((group) => ({
        name: { equals: group.name, mode: "insensitive" },
      })),
      storeId,
    },
  });
  const existingByName = new Map(
    existingProducts.map((product) => [product.name.trim().toLocaleLowerCase("fa-IR"), product]),
  );
  const resolvedProductIds = new Map<string, string>();

  for (const [key, group] of groups) {
    const existingProduct = existingByName.get(key);

    if (existingProduct) {
      if (!existingProduct.isActive) {
        throw new OrderPricingError(
          `items.${group.indexes[0]}.productName`,
          "این محصول بایگانی شده است؛ ابتدا آن را دوباره فعال کنید.",
        );
      }

      resolvedProductIds.set(key, existingProduct.id);
      continue;
    }

    const product = await tx.product.create({
      data: {
        name: group.name,
        price: group.unitPrice,
        stock: group.quantity,
        storeId,
      },
      select: { id: true },
    });

    await tx.inventoryMovement.create({
      data: {
        productId: product.id,
        quantityDelta: group.quantity,
        reason: "product-created-from-order",
        storeId,
      },
    });

    resolvedProductIds.set(key, product.id);
  }

  return items.map((item) => {
    if (item.productId) {
      return item;
    }

    return {
      ...item,
      productId: resolvedProductIds.get(item.productName.trim().toLocaleLowerCase("fa-IR")),
    };
  });
}

export async function deleteOrderForStore(id: string, storeId: string) {
  return prisma.$transaction(async (tx) => {
    const existingOrder = await tx.order.findUnique({
      include: {
        items: {
          orderBy: {
            id: "asc",
          },
        },
      },
      where: {
        id_storeId: {
          id,
          storeId,
        },
      },
    });

    if (!existingOrder) {
      return false;
    }

    await syncOrderInventory(tx, {
      nextState: {
        items: [],
        status: OrderStatus.NEW,
      },
      orderId: id,
      previousState: {
        inventoryAppliedAt: existingOrder.inventoryAppliedAt,
        items: existingOrder.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        status: existingOrder.status,
      },
      reason: "order-deleted",
      storeId,
    });

    await tx.order.delete({
      where: {
        id_storeId: {
          id,
          storeId,
        },
      },
    });

    return true;
  });
}
