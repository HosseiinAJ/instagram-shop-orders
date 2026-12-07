"use server";

import { revalidatePath } from "next/cache";
import { requireStoreContext } from "@/lib/authorization";
import {
  createOrderPublicLinkForStore,
  disableOrderPublicLinkForStore,
} from "@/lib/order-public-link";

export type PublicLinkActionResult = {
  message: string;
  ok: boolean;
  url?: string;
};

export async function createPublicOrderLinkAction(
  orderId: string,
): Promise<PublicLinkActionResult> {
  const { storeId } = await requireStoreContext();
  const result = await createOrderPublicLinkForStore(orderId, storeId);

  if (!result.created) {
    return {
      message: "این سفارش یک لینک فعال دارد. برای ساخت لینک تازه، ابتدا لینک فعلی را غیرفعال کنید.",
      ok: false,
    };
  }

  revalidatePath(`/orders/${orderId}`);

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  return {
    message: "لینک امن سفارش ساخته شد. آن را کپی و برای مشتری ارسال کنید.",
    ok: true,
    url: new URL(`/order/${result.token}`, baseUrl).toString(),
  };
}

export async function disablePublicOrderLinkAction(
  orderId: string,
): Promise<PublicLinkActionResult> {
  const { storeId } = await requireStoreContext();
  const disabled = await disableOrderPublicLinkForStore(orderId, storeId);

  revalidatePath(`/orders/${orderId}`);

  return {
    message: disabled ? "لینک عمومی غیرفعال شد." : "لینک فعالی برای غیرفعال‌کردن وجود ندارد.",
    ok: disabled,
  };
}
