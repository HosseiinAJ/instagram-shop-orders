import "server-only";

import { OrderStatus } from "@/generated/prisma/client";
import { calculateOrderAmounts } from "@/lib/order-calculations";
import { prisma } from "@/lib/prisma";
import { buildValidSalesOrderWhere, summarizeSalesOrders } from "@/lib/sales-metrics";

const pendingShipmentStatuses = [
  OrderStatus.NEW,
  OrderStatus.PENDING_PAYMENT,
  OrderStatus.PAID,
  OrderStatus.PREPARING,
];

export async function getDashboardData(storeId: string) {
  const now = new Date();
  const todayStart = startOfDay(now);
  const tomorrowStart = addDays(todayStart, 1);
  const monthStart = startOfMonth(now);
  const nextMonthStart = addMonths(monthStart, 1);

  const [
    todaySales,
    monthlySales,
    newOrdersCount,
    pendingShipmentCount,
    totalCustomersCount,
    recentOrders,
  ] = await prisma.$transaction([
    prisma.order.findMany({
      select: {
        items: { select: { quantity: true, unitPrice: true } },
        shippingCost: true,
        status: true,
      },
      where: buildValidSalesOrderWhere({
        createdAt: {
          gte: todayStart,
          lt: tomorrowStart,
        },
        storeId,
      }),
    }),
    prisma.order.findMany({
      select: {
        items: { select: { quantity: true, unitPrice: true } },
        shippingCost: true,
        status: true,
      },
      where: buildValidSalesOrderWhere({
        createdAt: {
          gte: monthStart,
          lt: nextMonthStart,
        },
        storeId,
      }),
    }),
    prisma.order.count({
      where: {
        status: OrderStatus.NEW,
        storeId,
      },
    }),
    prisma.order.count({
      where: {
        status: {
          in: pendingShipmentStatuses,
        },
        storeId,
      },
    }),
    prisma.customer.count({
      where: {
        storeId,
      },
    }),
    prisma.order.findMany({
      include: {
        customer: {
          select: {
            fullName: true,
            phone: true,
          },
        },
        items: {
          select: { quantity: true, unitPrice: true },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 6,
      where: {
        storeId,
      },
    }),
  ]);

  return {
    monthlySales: summarizeSalesOrders(monthlySales).totalSales,
    newOrdersCount,
    pendingShipmentCount,
    recentOrders: recentOrders.map((order) => ({
      amount: calculateOrderAmounts(order.items, order.shippingCost).totalAmount,
      createdAt: order.createdAt.toISOString(),
      customer: {
        fullName: order.customer.fullName,
        phone: order.customer.phone,
      },
      id: order.id,
      status: order.status,
    })),
    todaySales: summarizeSalesOrders(todaySales).totalSales,
    totalCustomersCount,
  };
}

function startOfDay(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);

  return result;
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);

  return result;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}
