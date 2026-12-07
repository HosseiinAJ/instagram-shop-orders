import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "../../_components/product-form";
import { adjustProductStockAction, updateProductAction } from "../../actions";

export const metadata: Metadata = {
  title: "ویرایش محصول",
  description: "ویرایش اطلاعات محصول فروشگاه.",
};

type EditProductPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function EditProductPage({ params, searchParams }: EditProductPageProps) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  const product = await prisma.product.findFirst({
    where: {
      id,
      storeId: user.store.id,
    },
  });

  if (!product) {
    notFound();
  }

  const updateAction = updateProductAction.bind(null, product.id);

  return (
    <div className="grid gap-5">
      <ProductForm
        action={updateAction}
        error={query.error === "validation" ? "1" : undefined}
        mode="edit"
        submitLabel="ذخیره تغییرات"
        values={{
          isActive: product.isActive,
          lowStockThreshold: product.lowStockThreshold,
          name: product.name,
          price: product.price.toString(),
          stock: product.stock,
        }}
      />

      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-soft backdrop-blur-2xl">
        <h2 className="text-lg font-extrabold text-foreground">تنظیم دستی موجودی</h2>
        <p className="mt-3 text-sm leading-7 text-muted">
          عدد مثبت موجودی را افزایش می‌دهد و عدد منفی آن را کاهش می‌دهد. اگر کاهش از موجودی فعلی بیشتر
          باشد، ثبت نمی‌شود.
        </p>

        {getStockAdjustmentError(query.error) ? (
          <div
            className="mt-4 rounded-[1.35rem] border border-destructive/20 bg-accent-soft/70 px-4 py-3 text-sm font-bold leading-7 text-destructive"
            role="alert"
          >
            {getStockAdjustmentError(query.error)}
          </div>
        ) : null}

        <form
          action={adjustProductStockAction.bind(null, product.id)}
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <label className="block flex-1">
            <span className="text-sm font-bold text-foreground">میزان تغییر</span>
            <input
              className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-left text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
              dir="ltr"
              inputMode="numeric"
              name="stockAdjustment"
              placeholder="+5 یا -3"
              required
              type="number"
            />
          </label>
          <button
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/25"
            type="submit"
          >
            ثبت تغییر
          </button>
        </form>
      </section>
    </div>
  );
}

function getStockAdjustmentError(error?: string) {
  switch (error) {
    case "stock-adjustment-validation":
      return "میزان تغییر موجودی باید یک عدد صحیح غیر صفر باشد.";
    case "stock-adjustment-insufficient":
      return "موجودی فعلی برای این کاهش کافی نیست.";
    default:
      return undefined;
  }
}
