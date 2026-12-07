"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { validateProductPayload } from "@/app/api/products/_lib/products-api";
import { requireStoreContext } from "@/lib/authorization";
import { adjustProductStock, InsufficientStockError, InventoryError } from "@/lib/inventory";
import { prisma } from "@/lib/prisma";
import { archiveProductForStore, reactivateProductForStore } from "@/lib/product-lifecycle";

function readString(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

async function getStoreId() {
  return (await requireStoreContext()).storeId;
}

function buildProductInput(formData: FormData) {
  const validation = validateProductPayload({
    isActive: formData.get("isActive") === "on",
    lowStockThreshold: readString(formData, "lowStockThreshold"),
    name: readString(formData, "name"),
    price: readString(formData, "price"),
    stock: readString(formData, "stock"),
  });

  if (!validation.ok) {
    return null;
  }

  return validation.data;
}

export async function createProductAction(formData: FormData) {
  const storeId = await getStoreId();
  const input = buildProductInput(formData);

  if (!input) {
    redirect("/products/new?error=validation");
  }

  await prisma.product.create({
    data: {
      isActive: input.isActive,
      lowStockThreshold: input.lowStockThreshold,
      name: input.name,
      price: input.price,
      stock: input.stock,
      storeId,
    },
  });

  revalidatePath("/products");
  redirect("/products");
}

export async function updateProductAction(id: string, formData: FormData) {
  const storeId = await getStoreId();
  const input = buildProductInput(formData);

  if (!input) {
    redirect(`/products/${id}/edit?error=validation`);
  }

  const existingProduct = await prisma.product.findFirst({
    select: {
      id: true,
    },
    where: {
      id,
      storeId,
    },
  });

  if (!existingProduct) {
    notFound();
  }

  await prisma.product.update({
    data: {
      isActive: input.isActive,
      lowStockThreshold: input.lowStockThreshold,
      name: input.name,
      price: input.price,
      stock: input.stock,
    },
    where: {
      id_storeId: {
        id,
        storeId,
      },
    },
  });

  revalidatePath("/products");
  redirect("/products");
}

export async function adjustProductStockAction(id: string, formData: FormData) {
  const storeId = await getStoreId();
  const adjustment = Number(readString(formData, "stockAdjustment"));

  if (!Number.isInteger(adjustment) || adjustment === 0) {
    redirect(`/products/${id}/edit?error=stock-adjustment-validation`);
  }

  try {
    const product = await prisma.$transaction(async (tx) =>
      adjustProductStock(tx, {
        delta: adjustment,
        productId: id,
        reason: "manual-adjustment",
        storeId,
      }),
    );

    revalidatePath("/products");
    revalidatePath(`/products/${id}/edit`);
    redirect(`/products/${product.id}/edit`);
  } catch (error) {
    if (error instanceof InsufficientStockError || error instanceof InventoryError) {
      if (error instanceof InventoryError && error.message === "Product was not found.") {
        notFound();
      }

      redirect(`/products/${id}/edit?error=stock-adjustment-insufficient`);
    }

    throw error;
  }
}

export async function archiveProductAction(id: string) {
  const storeId = await getStoreId();
  const archived = await archiveProductForStore(id, storeId);

  if (!archived) {
    notFound();
  }

  revalidatePath("/products");
  revalidatePath("/orders/new");
  redirect("/products?status=archived");
}

export async function reactivateProductAction(id: string) {
  const storeId = await getStoreId();
  const reactivated = await reactivateProductForStore(id, storeId);

  if (!reactivated) {
    notFound();
  }

  revalidatePath("/products");
  revalidatePath("/orders/new");
  redirect("/products?status=reactivated");
}
