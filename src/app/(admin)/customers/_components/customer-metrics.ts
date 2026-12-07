import type { OrderStatus } from "@/generated/prisma/client";
import { formatJalaliDisplayDate } from "@/lib/jalali-date";
import { isValidSalesStatus } from "@/lib/sales-metrics";

export type CustomerOrderSummary = {
  createdAt: Date;
  id: string;
  status: OrderStatus;
  totalAmount: {
    toString(): string;
  };
};

export function getCustomerMetrics(orders: CustomerOrderSummary[]) {
  const totalSpent = orders
    .filter((order) => isValidSalesStatus(order.status))
    .reduce((sum, order) => sum + Number(order.totalAmount.toString()), 0);
  const lastOrderDate = orders[0]?.createdAt ?? null;

  return {
    lastOrderDate,
    ordersCount: orders.length,
    totalSpent,
  };
}

export function formatRial(value: { toString(): string } | number | string) {
  const numberValue = Number(value.toString());

  if (!Number.isFinite(numberValue)) {
    return "۰ تومان";
  }

  return `${new Intl.NumberFormat("fa-IR").format(numberValue)} تومان`;
}

export function formatPersianDate(date: Date | null) {
  if (!date) {
    return "بدون سفارش";
  }

  return formatJalaliDisplayDate(date);
}
