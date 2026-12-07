import { prisma } from "./prisma.ts";

const orderProductSelect = {
  id: true,
  isActive: true,
  lowStockThreshold: true,
  name: true,
  price: true,
  stock: true,
} as const;

export async function archiveProductForStore(id: string, storeId: string) {
  return setProductActiveForStore(id, storeId, false);
}

export async function reactivateProductForStore(id: string, storeId: string) {
  return setProductActiveForStore(id, storeId, true);
}

export function listOrderProductsForStore(storeId: string, existingProductIds: string[] = []) {
  return prisma.product.findMany({
    orderBy: {
      name: "asc",
    },
    select: orderProductSelect,
    where: {
      storeId,
      ...(existingProductIds.length > 0
        ? {
            OR: [{ isActive: true }, { id: { in: existingProductIds } }],
          }
        : { isActive: true }),
    },
  });
}

async function setProductActiveForStore(id: string, storeId: string, isActive: boolean) {
  const result = await prisma.product.updateMany({
    data: { isActive },
    where: { id, storeId },
  });

  return result.count === 1;
}
