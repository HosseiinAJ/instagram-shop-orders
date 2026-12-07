import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  createPublicOrderToken,
  hashPublicOrderToken,
  isValidPublicOrderToken,
} from "@/lib/public-order-token";

export class OrderPublicLinkNotFoundError extends Error {
  constructor() {
    super("Order was not found for this store.");
    this.name = "OrderPublicLinkNotFoundError";
  }
}

export async function getOrderPublicLinkState(orderId: string, storeId: string) {
  const order = await prisma.order.findUnique({
    select: {
      publicLinks: {
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
        take: 1,
        where: { disabledAt: null },
      },
    },
    where: { id_storeId: { id: orderId, storeId } },
  });

  if (!order) {
    throw new OrderPublicLinkNotFoundError();
  }

  const activeLink = order.publicLinks[0];
  return activeLink
    ? { active: true as const, createdAt: activeLink.createdAt }
    : { active: false as const };
}

export async function createOrderPublicLinkForStore(orderId: string, storeId: string) {
  const token = createPublicOrderToken();
  const tokenHash = hashPublicOrderToken(token);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        select: { id: true },
        where: { id_storeId: { id: orderId, storeId } },
      });

      if (!order) {
        throw new OrderPublicLinkNotFoundError();
      }

      const activeLink = await tx.orderPublicLink.findFirst({
        select: { id: true },
        where: { disabledAt: null, orderId, storeId },
      });

      if (activeLink) {
        return { created: false as const };
      }

      await tx.orderPublicLink.create({
        data: { orderId, storeId, tokenHash },
      });

      return { created: true as const };
    });

    return result.created ? { created: true as const, token } : result;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { created: false as const };
    }

    throw error;
  }
}

export async function disableOrderPublicLinkForStore(orderId: string, storeId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      select: { id: true },
      where: { id_storeId: { id: orderId, storeId } },
    });

    if (!order) {
      throw new OrderPublicLinkNotFoundError();
    }

    const result = await tx.orderPublicLink.updateMany({
      data: { disabledAt: new Date() },
      where: { disabledAt: null, orderId, storeId },
    });

    return result.count > 0;
  });
}

export async function getPublicOrderByToken(token: string) {
  if (!isValidPublicOrderToken(token)) {
    return null;
  }

  const publicLink = await prisma.orderPublicLink.findUnique({
    select: {
      disabledAt: true,
      order: {
        select: {
          createdAt: true,
          customer: { select: { fullName: true } },
          id: true,
          items: {
            orderBy: { id: "asc" },
            select: {
              id: true,
              productName: true,
              quantity: true,
              totalAmount: true,
              unitPrice: true,
            },
          },
          shippingCost: true,
          status: true,
          store: { select: { logoUrl: true, name: true } },
          totalAmount: true,
          trackingCode: true,
          updatedAt: true,
        },
      },
    },
    where: { tokenHash: hashPublicOrderToken(token) },
  });

  if (!publicLink) {
    return null;
  }

  if (publicLink.disabledAt) {
    return null;
  }

  const order = publicLink.order;
  return {
    createdAt: order.createdAt,
    customerName: order.customer.fullName,
    id: order.id,
    items: order.items.map((item) => ({
      id: item.id,
      productName: item.productName,
      quantity: item.quantity,
      totalAmount: item.totalAmount.toString(),
      unitPrice: item.unitPrice.toString(),
    })),
    logoUrl: order.store.logoUrl,
    shippingCost: order.shippingCost.toString(),
    status: order.status,
    storeName: order.store.name,
    totalAmount: order.totalAmount.toString(),
    trackingCode: order.trackingCode,
    updatedAt: order.updatedAt,
  };
}
