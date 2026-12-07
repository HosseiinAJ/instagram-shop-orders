import { OrderStatus, type Prisma } from "../generated/prisma/client.ts";

export const inventoryConsumingStatuses = new Set<OrderStatus>([
  OrderStatus.DELIVERED,
  OrderStatus.PAID,
  OrderStatus.PREPARING,
  OrderStatus.SHIPPED,
]);

export class InventoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InventoryError";
  }
}

export class InsufficientStockError extends InventoryError {
  readonly available: number;
  readonly productId: string;
  readonly productName: string;
  readonly requested: number;

  constructor(input: {
    available: number;
    productId: string;
    productName: string;
    requested: number;
  }) {
    super("Insufficient stock.");
    this.name = "InsufficientStockError";
    this.available = input.available;
    this.productId = input.productId;
    this.productName = input.productName;
    this.requested = input.requested;
  }
}

export type InventoryOrderItem = {
  productId: string | null;
  quantity: number;
};

export type InventoryOrderState = {
  inventoryAppliedAt: Date | null;
  items: InventoryOrderItem[];
  status: OrderStatus;
};

export type InventoryStockChange = {
  delta: number;
  productId: string;
};

export function isInventoryConsumingStatus(status: OrderStatus) {
  return inventoryConsumingStatuses.has(status);
}

export function aggregateProductQuantities(items: InventoryOrderItem[]) {
  const quantities = new Map<string, number>();

  for (const item of items) {
    if (!item.productId) {
      continue;
    }

    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }

  return quantities;
}

export function buildInventoryChanges(
  previousState: InventoryOrderState | null,
  nextState: Pick<InventoryOrderState, "items" | "status">,
) {
  const previousApplied = previousState?.inventoryAppliedAt != null;
  const nextApplied = isInventoryConsumingStatus(nextState.status);
  const previousQuantities = aggregateProductQuantities(previousState?.items ?? []);
  const nextQuantities = aggregateProductQuantities(nextState.items);
  const productIds = new Set([...previousQuantities.keys(), ...nextQuantities.keys()]);

  const changes: InventoryStockChange[] = [];

  for (const productId of productIds) {
    const previousQuantity = previousQuantities.get(productId) ?? 0;
    const nextQuantity = nextQuantities.get(productId) ?? 0;

    let delta = 0;

    if (previousApplied && nextApplied) {
      delta = previousQuantity - nextQuantity;
    } else if (previousApplied && !nextApplied) {
      delta = previousQuantity;
    } else if (!previousApplied && nextApplied) {
      delta = -nextQuantity;
    }

    if (delta !== 0) {
      changes.push({
        delta,
        productId,
      });
    }
  }

  return {
    changes,
    nextApplied,
    previousApplied,
  };
}

async function loadInventoryProducts(
  tx: Prisma.TransactionClient,
  storeId: string,
  productIds: string[],
) {
  const products = await tx.product.findMany({
    select: {
      id: true,
      isActive: true,
      name: true,
      stock: true,
    },
    where: {
      id: {
        in: productIds,
      },
      storeId,
    },
  });

  return new Map(products.map((product) => [product.id, product] as const));
}

export async function applyInventoryChanges(
  tx: Prisma.TransactionClient,
  input: {
    orderId?: string;
    reason: string;
    storeId: string;
    changes: InventoryStockChange[];
  },
) {
  if (input.changes.length === 0) {
    return;
  }

  const productMap = await loadInventoryProducts(
    tx,
    input.storeId,
    input.changes.map((change) => change.productId),
  );

  if (productMap.size !== input.changes.length) {
    throw new InventoryError("One or more products were not found.");
  }

  for (const change of input.changes) {
    const product = productMap.get(change.productId);

    if (!product) {
      throw new InventoryError("One or more products were not found.");
    }

    if (change.delta < 0) {
      const requested = Math.abs(change.delta);

      if (!product.isActive) {
        throw new InventoryError("Inactive products cannot consume stock.");
      }

      if (product.stock < requested) {
        throw new InsufficientStockError({
          available: product.stock,
          productId: product.id,
          productName: product.name,
          requested,
        });
      }
    }
  }

  for (const change of input.changes) {
    await tx.product.update({
      data: {
        stock: {
          increment: change.delta,
        },
      },
      where: {
        id_storeId: {
          id: change.productId,
          storeId: input.storeId,
        },
      },
    });

    await tx.inventoryMovement.create({
      data: {
        orderId: input.orderId,
        productId: change.productId,
        quantityDelta: change.delta,
        reason: input.reason,
        storeId: input.storeId,
      },
    });
  }
}

export async function syncOrderInventory(
  tx: Prisma.TransactionClient,
  input: {
    orderId: string;
    reason: string;
    storeId: string;
    nextState: Pick<InventoryOrderState, "items" | "status">;
    previousState: InventoryOrderState | null;
    now?: Date;
  },
) {
  const { changes, nextApplied, previousApplied } = buildInventoryChanges(
    input.previousState,
    input.nextState,
  );

  await applyInventoryChanges(tx, {
    changes,
    orderId: input.orderId,
    reason: input.reason,
    storeId: input.storeId,
  });

  const now = input.now ?? new Date();
  const inventoryAppliedAt = nextApplied
    ? previousApplied
      ? (input.previousState?.inventoryAppliedAt ?? now)
      : now
    : null;

  await tx.order.update({
    data: {
      inventoryAppliedAt,
    },
    where: {
      id_storeId: {
        id: input.orderId,
        storeId: input.storeId,
      },
    },
  });

  return {
    inventoryAppliedAt,
  };
}

export async function adjustProductStock(
  tx: Prisma.TransactionClient,
  input: {
    delta: number;
    productId: string;
    reason: string;
    storeId: string;
  },
) {
  const product = await tx.product.findFirst({
    select: {
      id: true,
      name: true,
      stock: true,
    },
    where: {
      id: input.productId,
      storeId: input.storeId,
    },
  });

  if (!product) {
    throw new InventoryError("Product was not found.");
  }

  if (input.delta < 0 && product.stock < Math.abs(input.delta)) {
    throw new InsufficientStockError({
      available: product.stock,
      productId: product.id,
      productName: product.name,
      requested: Math.abs(input.delta),
    });
  }

  if (input.delta === 0) {
    return product;
  }

  const updatedProduct = await tx.product.update({
    data: {
      stock: {
        increment: input.delta,
      },
    },
    where: {
      id_storeId: {
        id: input.productId,
        storeId: input.storeId,
      },
    },
  });

  await tx.inventoryMovement.create({
    data: {
      productId: input.productId,
      quantityDelta: input.delta,
      reason: input.reason,
      storeId: input.storeId,
    },
  });

  return updatedProduct;
}
