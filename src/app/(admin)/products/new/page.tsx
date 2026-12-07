import type { Metadata } from "next";
import { ProductForm } from "../_components/product-form";
import { createProductAction } from "../actions";

export const metadata: Metadata = {
  title: "افزودن محصول",
  description: "ثبت محصول جدید برای فروشگاه.",
};

type NewProductPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function NewProductPage({ searchParams }: NewProductPageProps) {
  const params = await searchParams;

  return (
    <ProductForm
      action={createProductAction}
      error={params.error}
      mode="create"
      submitLabel="ثبت محصول"
      values={{
        isActive: true,
      }}
    />
  );
}
