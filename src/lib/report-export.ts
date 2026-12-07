import ExcelJS from "exceljs";
import { OrderStatus } from "../generated/prisma/client.ts";
import { calculateOrderAmounts } from "./order-calculations.ts";
import { sanitizeSpreadsheetText, sanitizeWorksheetStrings } from "./spreadsheet-safety.ts";

const reportStatusLabels: Record<OrderStatus, string> = {
  [OrderStatus.CANCELED]: "لغو شده",
  [OrderStatus.DELIVERED]: "تحویل شده",
  [OrderStatus.NEW]: "جدید",
  [OrderStatus.PAID]: "پرداخت شده",
  [OrderStatus.PENDING_PAYMENT]: "در انتظار پرداخت",
  [OrderStatus.PREPARING]: "در حال آماده‌سازی",
  [OrderStatus.SHIPPED]: "ارسال شده",
};

type ReportExportOrder = {
  address: string;
  createdAt: Date;
  customer: {
    fullName: string;
    phone: string;
  };
  items: Array<{
    productName: string;
    quantity: unknown;
    unitPrice: unknown;
  }>;
  notes: null | string;
  shippingCost: unknown;
  status: OrderStatus;
  trackingCode: null | string;
};

export function buildReportExportWorkbook(orders: ReportExportOrder[], generatedAt = new Date()) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Instagram Shop Orders";
  workbook.created = generatedAt;

  const worksheet = workbook.addWorksheet("گزارش سفارش‌ها", {
    views: [{ rightToLeft: true }],
  });

  worksheet.columns = [
    { header: "تاریخ", key: "date", style: { numFmt: "yyyy/mm/dd" }, width: 18 },
    { header: "نام مشتری", key: "customerName", width: 24 },
    { header: "شماره تماس", key: "phone", width: 18 },
    { header: "محصولات", key: "products", width: 32 },
    { header: "مبلغ کل", key: "totalAmount", width: 16 },
    { header: "هزینه ارسال", key: "shippingCost", width: 16 },
    { header: "وضعیت", key: "status", width: 18 },
    { header: "آدرس", key: "address", width: 36 },
    { header: "کد رهگیری", key: "trackingCode", width: 20 },
    { header: "یادداشت", key: "notes", width: 32 },
  ];

  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(1).alignment = { horizontal: "right", vertical: "middle" };

  for (const order of orders) {
    const amounts = calculateOrderAmounts(order.items, order.shippingCost);

    worksheet.addRow({
      address: order.address,
      customerName: order.customer.fullName,
      date: order.createdAt,
      notes: order.notes ?? "",
      phone: order.customer.phone,
      products: order.items
        .map((item) => `${sanitizeSpreadsheetText(item.productName)} × ${item.quantity}`)
        .join("، "),
      shippingCost: Number(amounts.shippingCost),
      status: reportStatusLabels[order.status],
      totalAmount: Number(amounts.totalAmount),
      trackingCode: order.trackingCode ?? "",
    });
  }

  worksheet.eachRow((row) => {
    row.alignment = { horizontal: "right", vertical: "middle", wrapText: true };
  });
  sanitizeWorksheetStrings(worksheet);

  return workbook;
}
