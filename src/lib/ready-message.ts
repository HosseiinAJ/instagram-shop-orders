import { OrderStatus } from "../generated/prisma/client.ts";

export type ReadyMessage = {
  body: string;
  id: string;
  needsCardNumber: boolean;
  title: string;
};

export function buildReadyMessage(input: {
  cardNumber?: null | string;
  customerName: string;
  status: OrderStatus;
  totalAmount: string;
  trackingCode?: null | string;
}): ReadyMessage {
  const greeting = `سلام ${input.customerName} عزیز،`;

  switch (input.status) {
    case OrderStatus.NEW:
    case OrderStatus.PENDING_PAYMENT: {
      const paymentLines = input.cardNumber
        ? [
            `شماره کارت: ${formatCardNumber(input.cardNumber)}`,
            "لطفاً بعد از پرداخت، رسید را بفرستید.",
          ]
        : ["لطفاً بعد از پرداخت، رسید را بفرستید."];

      return {
        body: `${greeting} سفارش شما ثبت شد ✅
مبلغ قابل پرداخت: ${input.totalAmount}
${paymentLines.join("\n")}`,
        id: "payment-pending",
        needsCardNumber: !input.cardNumber,
        title: "درخواست پرداخت",
      };
    }
    case OrderStatus.PAID:
    case OrderStatus.PREPARING:
      return {
        body: `${greeting} پرداخت سفارش شما تایید شد ✅
سفارش شما در حال آماده‌سازی است.`,
        id: "preparing",
        needsCardNumber: false,
        title: "تایید پرداخت و آماده‌سازی",
      };
    case OrderStatus.SHIPPED:
      return {
        body: `${greeting} سفارش شما ارسال شد ✅${
          input.trackingCode ? `\nکد رهگیری: ${input.trackingCode}` : ""
        }`,
        id: "shipped",
        needsCardNumber: false,
        title: "اطلاع‌رسانی ارسال",
      };
    case OrderStatus.DELIVERED:
      return {
        body: `${greeting} امیدوارم سفارشتون به‌خوبی رسیده باشه.
اگر راضی بودید خوشحال می‌شیم نظرتون رو برامون بفرستید.`,
        id: "delivered-follow-up",
        needsCardNumber: false,
        title: "پیگیری تحویل",
      };
    case OrderStatus.CANCELED:
      return {
        body: `${greeting} سفارش شما لغو شد.
اگر برای ثبت سفارش تازه یا پیگیری بازپرداخت سوالی دارید، به ما پیام بدهید.`,
        id: "canceled",
        needsCardNumber: false,
        title: "اطلاع‌رسانی لغو سفارش",
      };
  }
}

export function formatCardNumber(value: string) {
  return value.replace(/\D/g, "").replace(/(\d{4})(?=\d)/g, "$1 ");
}
