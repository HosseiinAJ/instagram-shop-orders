import { OrderStatus } from "@/generated/prisma/client";
import { formatJalaliDisplayDate } from "@/lib/jalali-date";

export const orderStatusLabels: Record<OrderStatus, string> = {
  [OrderStatus.NEW]: "جدید",
  [OrderStatus.PENDING_PAYMENT]: "در انتظار پرداخت",
  [OrderStatus.PAID]: "پرداخت شده",
  [OrderStatus.PREPARING]: "در حال آماده‌سازی",
  [OrderStatus.SHIPPED]: "ارسال شده",
  [OrderStatus.DELIVERED]: "تحویل شده",
  [OrderStatus.CANCELED]: "لغو شده",
};

export const orderStatusOptions = Object.entries(orderStatusLabels).map(([value, label]) => ({
  label,
  value: value as OrderStatus,
}));

export function formatRial(value: { toString(): string } | number | string) {
  const numberValue = Number(value.toString());

  if (!Number.isFinite(numberValue)) {
    return "۰ تومان";
  }

  return `${new Intl.NumberFormat("fa-IR").format(numberValue)} تومان`;
}

export function formatPersianDate(date: Date) {
  return formatJalaliDisplayDate(date);
}

export function formatPublicOrderNumber(id: string) {
  return id.slice(-8).toUpperCase();
}

export function getPaymentStatus(status: OrderStatus) {
  if (
    status === OrderStatus.PAID ||
    status === OrderStatus.PREPARING ||
    status === OrderStatus.SHIPPED ||
    status === OrderStatus.DELIVERED
  ) {
    return { label: "پرداخت شده", tone: "success" as const };
  }

  if (status === OrderStatus.CANCELED) {
    return { label: "لغو شده", tone: "danger" as const };
  }

  return { label: "در انتظار پرداخت", tone: "warning" as const };
}
