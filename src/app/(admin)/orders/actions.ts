"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { OrderStatus } from "@/generated/prisma/client";
import { requireStoreContext } from "@/lib/authorization";
import { InventoryError } from "@/lib/inventory";
import { OrderPricingError } from "@/lib/order-pricing";
import {
  createOrderForStore,
  deleteOrderForStore,
  OrderInputValidationError,
  replaceOrderForStore,
} from "@/lib/order-workflow";
import { parseItemsText } from "./_lib/order-ui";

function readString(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function readStatus(formData: FormData) {
  const status = readString(formData, "status");

  return Object.values(OrderStatus).includes(status as OrderStatus)
    ? (status as OrderStatus)
    : OrderStatus.NEW;
}

function readFormRows(formData: FormData) {
  const productNames = formData
    .getAll("itemProductName")
    .map((value) => (typeof value === "string" ? value.trim() : ""));

  if (productNames.length === 0) {
    return null;
  }

  const productIds = formData.getAll("itemProductId");
  const quantities = formData.getAll("itemQuantity");
  const unitPrices = formData.getAll("itemUnitPrice");

  return productNames
    .map((productName, index) => {
      const quantity = typeof quantities[index] === "string" ? quantities[index] : "";
      const unitPrice = typeof unitPrices[index] === "string" ? unitPrices[index] : "";
      const productId = productIds[index];

      return {
        productId: typeof productId === "string" && productId.trim() ? productId.trim() : undefined,
        productName,
        quantity,
        unitPrice,
      };
    })
    .filter((item) => item.productId || item.productName);
}

async function getStoreId() {
  return (await requireStoreContext()).storeId;
}

function buildOrderInput(formData: FormData) {
  const address = readString(formData, "address");
  const customerFullName = readString(formData, "customerFullName");
  const customerPhone = readString(formData, "customerPhone");
  const rawItems =
    readFormRows(formData) ??
    parseItemsText(readString(formData, "itemsText")).map((item) => ({
      ...item,
      productId: undefined,
    }));

  if (!customerFullName || !customerPhone || !address || rawItems.length === 0) {
    return null;
  }

  return {
    address,
    customer: {
      address,
      fullName: customerFullName,
      notes: readString(formData, "notes") || undefined,
      phone: customerPhone,
    },
    items: rawItems,
    notes: readString(formData, "notes") || undefined,
    shippingCost: readString(formData, "shippingCost") || 0,
    status: readStatus(formData),
    trackingCode: readString(formData, "trackingCode") || undefined,
  };
}

export async function createOrderAction(formData: FormData) {
  const storeId = await getStoreId();
  const input = buildOrderInput(formData);

  if (!input) {
    redirect("/orders/new?error=validation");
  }

  try {
    const order = await createOrderForStore(storeId, input);

    revalidatePath("/orders");
    revalidatePath("/products");
    redirect(`/orders/${order.id}`);
  } catch (error) {
    if (error instanceof InventoryError) {
      redirect("/orders/new?error=stock");
    }

    if (error instanceof OrderPricingError || error instanceof OrderInputValidationError) {
      redirect("/orders/new?error=validation");
    }

    throw error;
  }
}

export async function updateOrderAction(id: string, formData: FormData) {
  const storeId = await getStoreId();
  const input = buildOrderInput(formData);

  if (!input) {
    redirect(`/orders/${id}/edit?error=validation`);
  }

  try {
    await replaceOrderForStore(id, storeId, input);

    revalidatePath("/orders");
    revalidatePath(`/orders/${id}`);
    revalidatePath("/products");
    redirect(`/orders/${id}`);
  } catch (error) {
    if (error instanceof InventoryError) {
      redirect(`/orders/${id}/edit?error=stock`);
    }

    if (error instanceof OrderPricingError || error instanceof OrderInputValidationError) {
      redirect(`/orders/${id}/edit?error=validation`);
    }

    if (error instanceof Error && error.message === "Order was not found.") {
      notFound();
    }

    throw error;
  }
}

export async function deleteOrderAction(id: string) {
  const storeId = await getStoreId();

  const deleted = await deleteOrderForStore(id, storeId);

  if (!deleted) {
    notFound();
  }

  revalidatePath("/orders");
  redirect("/orders");
}
