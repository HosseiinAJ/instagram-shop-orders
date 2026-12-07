import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { listOrderProductsForStore } from "@/lib/product-lifecycle";
import { OrderForm } from "../_components/order-form";
import { createOrderAction } from "../actions";

export const metadata: Metadata = {
  title: "ثبت سفارش",
  description: "ثبت سفارش جدید برای فروشگاه اینستاگرامی.",
};

type NewOrderPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function NewOrderPage({ searchParams }: NewOrderPageProps) {
  const [params, user] = await Promise.all([searchParams, requireUser()]);

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  const products = await listOrderProductsForStore(user.store.id);

  return (
    <OrderForm
      action={createOrderAction}
      error={params.error}
      mode="create"
      products={products.map((product) => ({
        id: product.id,
        isActive: product.isActive,
        lowStockThreshold: product.lowStockThreshold,
        name: product.name,
        price: product.price.toString(),
        stock: product.stock,
      }))}
      submitLabel="ثبت سفارش"
      values={{
        status: "NEW",
      }}
    />
  );
}
