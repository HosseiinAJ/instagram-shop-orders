import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listOrderProductsForStore } from "@/lib/product-lifecycle";
import { buildOrderFormValues, OrderForm } from "../../_components/order-form";
import { updateOrderAction } from "../../actions";

export const metadata: Metadata = {
  title: "ویرایش سفارش",
  description: "ویرایش اطلاعات سفارش فروشگاه.",
};

type EditOrderPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function EditOrderPage({ params, searchParams }: EditOrderPageProps) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  const order = await prisma.order.findFirst({
    include: {
      customer: true,
      items: {
        orderBy: {
          id: "asc",
        },
      },
    },
    where: {
      id,
      storeId: user.store.id,
    },
  });

  if (!order) {
    notFound();
  }

  const products = await listOrderProductsForStore(
    user.store.id,
    order.items.flatMap((item) => (item.productId ? [item.productId] : [])),
  );

  return (
    <OrderForm
      action={updateOrderAction.bind(null, order.id)}
      error={query.error}
      mode="edit"
      products={products.map((product) => ({
        id: product.id,
        isActive: product.isActive,
        lowStockThreshold: product.lowStockThreshold,
        name: product.name,
        price: product.price.toString(),
        stock: product.stock,
      }))}
      submitLabel="ذخیره تغییرات"
      values={buildOrderFormValues(order)}
    />
  );
}
