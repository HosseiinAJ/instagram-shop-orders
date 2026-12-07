import "server-only";

import { OrderStatus, type Prisma } from "@/generated/prisma/client";
import {
  compareDateParts,
  formatGregorianDate,
  getCurrentJalaliMonthGregorianRange,
  gregorianDatePartsToLocalDate,
  parseGregorianDate,
} from "@/lib/jalali-date";
import { prisma } from "@/lib/prisma";
import { assertReportExportSize, REPORT_EXPORT_MAX_ORDERS } from "@/lib/report-export-policy";
import { buildReportOrderWhere } from "@/lib/report-filters";
import { buildValidSalesOrderWhere, summarizeSalesOrders } from "@/lib/sales-metrics";

export type ReportDateRangeInput = {
  dateFrom?: string;
  dateTo?: string;
};

export class InvalidReportDateRangeError extends Error {
  constructor() {
    super("Report start date must be before or equal to end date.");
    this.name = "InvalidReportDateRangeError";
  }
}

export function getReportDateRange(input: ReportDateRangeInput) {
  const defaultRange = getCurrentJalaliMonthGregorianRange();
  const fromParts = parseGregorianDate(input.dateFrom ?? "") ?? defaultRange.from;
  const toParts = parseGregorianDate(input.dateTo ?? "") ?? defaultRange.to;

  if (compareDateParts(fromParts, toParts) > 0) {
    throw new InvalidReportDateRangeError();
  }

  return {
    from: startOfDay(gregorianDatePartsToLocalDate(fromParts)),
    fromInput: formatGregorianDate(fromParts),
    to: endOfDay(gregorianDatePartsToLocalDate(toParts)),
    toInput: formatGregorianDate(toParts),
  };
}

export async function getReportsData(storeId: string, input: ReportDateRangeInput) {
  const range = getReportDateRange(input);
  const where = buildReportOrderWhere(storeId, range);
  const salesWhere = buildValidSalesOrderWhere(where) satisfies Prisma.OrderWhereInput;

  const [salesOrders, canceledOrdersCount, deliveredOrdersCount] = await prisma.$transaction([
    prisma.order.findMany({
      select: {
        items: { select: { quantity: true, unitPrice: true } },
        shippingCost: true,
        status: true,
      },
      where: salesWhere,
    }),
    prisma.order.count({
      where: {
        ...where,
        status: OrderStatus.CANCELED,
      },
    }),
    prisma.order.count({
      where: {
        ...where,
        status: OrderStatus.DELIVERED,
      },
    }),
  ]);

  const salesMetrics = summarizeSalesOrders(salesOrders);

  return {
    averageOrderValue: salesMetrics.averageOrderValue,
    canceledOrdersCount,
    dateFrom: range.fromInput,
    dateTo: range.toInput,
    deliveredOrdersCount,
    totalSales: salesMetrics.totalSales,
    validSalesOrderCount: salesMetrics.validSalesOrderCount,
  };
}

export async function getOrdersForReportExport(storeId: string, input: ReportDateRangeInput) {
  const range = getReportDateRange(input);

  const orders = await prisma.order.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      address: true,
      createdAt: true,
      customer: {
        select: {
          fullName: true,
          phone: true,
        },
      },
      id: true,
      items: {
        select: { productName: true, quantity: true, unitPrice: true },
      },
      notes: true,
      shippingCost: true,
      status: true,
      storeId: true,
      trackingCode: true,
    },
    take: REPORT_EXPORT_MAX_ORDERS + 1,
    where: buildReportOrderWhere(storeId, range),
  });

  assertReportExportSize(orders.length);

  return orders;
}

function startOfDay(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);

  return result;
}

function endOfDay(date: Date) {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);

  return result;
}
