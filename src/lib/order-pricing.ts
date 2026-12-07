import type { Prisma } from "../generated/prisma/client.ts";
import { calculateOrderAmounts, InvalidOrderAmountError } from "./order-calculations.ts";

export type UntrustedOrderItem = {
  productId?: string;
  productName: string;
  quantity: unknown;
  unitPrice: unknown;
};

export class OrderPricingError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = "OrderPricingError";
    this.field = field;
  }
}

export async function resolveTrustedOrderPricing(
  tx: Prisma.TransactionClient,
  storeId: string,
  items: UntrustedOrderItem[],
  shippingCost: unknown,
  options?: {
    allowedArchivedProductIds?: ReadonlySet<string>;
    trustedUnitPricesByProductId?: ReadonlyMap<string, unknown>;
  },
) {
  const productIds = [
    ...new Set(items.flatMap((item) => (item.productId ? [item.productId] : []))),
  ];
  const products = productIds.length
    ? await tx.product.findMany({
        select: {
          id: true,
          isActive: true,
          name: true,
          price: true,
        },
        where: {
          id: { in: productIds },
          storeId,
        },
      })
    : [];
  const productsById = new Map(products.map((product) => [product.id, product]));

  const pricedItems = items.map((item, index) => {
    if (!item.productId) {
      if (!item.productName.trim()) {
        throw new OrderPricingError(
          `items.${index}.productName`,
          "Product name is required for a custom item.",
        );
      }

      return item;
    }

    const product = productsById.get(item.productId);

    if (!product) {
      throw new OrderPricingError(
        `items.${index}.productId`,
        "Product was not found in this store.",
      );
    }

    if (!product.isActive && !options?.allowedArchivedProductIds?.has(product.id)) {
      throw new OrderPricingError(
        `items.${index}.productId`,
        "محصول بایگانی‌شده برای سفارش جدید قابل انتخاب نیست.",
      );
    }

    return {
      ...item,
      productName: product.name,
      unitPrice: options?.trustedUnitPricesByProductId?.get(product.id) ?? product.price,
    };
  });

  try {
    const amounts = calculateOrderAmounts(pricedItems, shippingCost);

    return {
      ...amounts,
      items: pricedItems.map((item, index) => ({
        productId: item.productId,
        productName: item.productName,
        ...amounts.items[index],
      })),
    };
  } catch (error) {
    if (error instanceof InvalidOrderAmountError) {
      throw new OrderPricingError(error.field, error.message);
    }

    throw error;
  }
}
