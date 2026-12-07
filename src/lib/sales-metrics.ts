import { OrderStatus, type Prisma } from "../generated/prisma/client.ts";
import { divideCentsRounded, formatCents, parseMoneyToCents } from "./money.ts";
import { calculateOrderAmounts } from "./order-calculations.ts";

export const validSalesStatuses = [
  OrderStatus.PAID,
  OrderStatus.PREPARING,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
] as const;

export type ValidSalesStatus = (typeof validSalesStatuses)[number];

export type SalesOrder = {
  items: Array<{
    quantity: unknown;
    unitPrice: unknown;
  }>;
  shippingCost: unknown;
  status: OrderStatus;
};

export type SalesMetrics = {
  averageOrderValue: string;
  validSalesOrderCount: number;
  totalSales: string;
};

const validSalesStatusSet = new Set<OrderStatus>(validSalesStatuses);

export function isValidSalesStatus(status: OrderStatus): status is ValidSalesStatus {
  return validSalesStatusSet.has(status);
}

export function buildValidSalesOrderWhere(where: Prisma.OrderWhereInput): Prisma.OrderWhereInput {
  return {
    ...where,
    status: {
      in: [...validSalesStatuses],
    },
  };
}

export function summarizeSalesOrders(orders: SalesOrder[]): SalesMetrics {
  const validSalesOrders = orders.filter((order) => isValidSalesStatus(order.status));
  let totalSalesInCents = BigInt(0);

  for (const order of validSalesOrders) {
    const amounts = calculateOrderAmounts(order.items, order.shippingCost);
    totalSalesInCents += parseMoneyToCents(amounts.totalAmount);
  }

  const validSalesOrderCount = validSalesOrders.length;
  const averageOrderValueInCents =
    validSalesOrderCount === 0
      ? BigInt(0)
      : divideCentsRounded(totalSalesInCents, validSalesOrderCount);

  return {
    averageOrderValue: formatCents(averageOrderValueInCents),
    validSalesOrderCount,
    totalSales: formatCents(totalSalesInCents),
  };
}
