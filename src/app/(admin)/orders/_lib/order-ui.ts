import { OrderStatus } from "@/generated/prisma/client";

export {
  formatPersianDate,
  formatRial,
  orderStatusLabels,
  orderStatusOptions,
} from "@/lib/order-display";

export function getStatusBadgeClass(status: OrderStatus) {
  switch (status) {
    case OrderStatus.NEW:
      return "bg-accent-soft text-accent";
    case OrderStatus.PENDING_PAYMENT:
      return "bg-accent-soft text-warning";
    case OrderStatus.PAID:
      return "bg-primary-soft text-primary";
    case OrderStatus.PREPARING:
      return "bg-primary-soft text-success";
    case OrderStatus.SHIPPED:
      return "bg-primary-soft text-primary";
    case OrderStatus.DELIVERED:
      return "bg-primary-soft text-success";
    case OrderStatus.CANCELED:
      return "bg-accent-soft text-destructive";
  }
}

export function itemsToText(
  items: Array<{
    productName: string;
    quantity: number;
    unitPrice: { toString(): string } | number | string;
  }>,
) {
  return items
    .map((item) => `${item.productName} | ${item.quantity} | ${item.unitPrice.toString()}`)
    .join("\n");
}

export function parseItemsText(itemsText: string) {
  return itemsText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [rawName, rawQuantity, rawUnitPrice] = line.split("|").map((part) => part.trim());

      return {
        productName: rawName || "آیتم سفارش",
        quantity: rawQuantity || "",
        unitPrice: rawUnitPrice || "",
      };
    });
}
