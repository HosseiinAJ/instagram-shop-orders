import Link from "next/link";

type ProductFormValues = {
  isActive?: boolean;
  lowStockThreshold?: number | null;
  name?: string | null;
  price?: string | null;
  stock?: number | null;
};

type ProductFormProps = {
  action: (formData: FormData) => Promise<void>;
  error?: string;
  mode: "create" | "edit";
  submitLabel: string;
  values?: ProductFormValues;
};

export function ProductForm({ action, error, mode, submitLabel, values }: ProductFormProps) {
  return (
    <form action={action} className="grid gap-5">
      {error ? (
        <div
          className="rounded-[1.35rem] border border-destructive/20 bg-accent-soft/70 px-4 py-3 text-sm font-bold leading-7 text-destructive"
          role="alert"
        >
          نام محصول، قیمت معتبر و موجودی معتبر لازم است. اگر آستانه کم‌موجودی وارد می‌کنید، باید عدد
          صحیح غیرمنفی باشد.
        </div>
      ) : null}

      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
        <h1 className="text-2xl font-extrabold text-foreground">
          {mode === "create" ? "افزودن محصول" : "ویرایش محصول"}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
          محصول‌ها فقط برای فروشگاه شما ثبت می‌شوند و در سفارش‌ها قابل استفاده هستند.
        </p>
      </section>

      <section className="grid gap-4 rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-soft backdrop-blur-2xl md:grid-cols-2">
        {mode === "edit" && values?.stock !== undefined ? (
          <div className="rounded-[1.5rem] border border-border/70 bg-surface-soft/70 px-4 py-3 text-sm font-bold text-foreground md:col-span-2">
            <span className="text-muted">موجودی فعلی:</span>{" "}
            <span className="font-extrabold">
              {new Intl.NumberFormat("fa-IR").format(values.stock ?? 0)}
            </span>
            {values.lowStockThreshold !== undefined && values.lowStockThreshold !== null ? (
              <span className="ms-3 inline-flex min-h-8 items-center rounded-full bg-primary-soft px-3 py-1 text-xs font-extrabold text-warning">
                {values.stock === 0 ? "ناموجود" : "آستانه هشدار: "}
                {values.stock === 0
                  ? ""
                  : new Intl.NumberFormat("fa-IR").format(values.lowStockThreshold ?? 0)}
              </span>
            ) : null}
          </div>
        ) : null}

        <label className="block md:col-span-2">
          <span className="text-sm font-bold text-foreground">نام محصول</span>
          <input
            className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
            defaultValue={values?.name ?? ""}
            name="name"
            required
          />
        </label>

        <label className="block">
          <span className="text-sm font-bold text-foreground">قیمت</span>
          <input
            className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-left text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
            defaultValue={values?.price ?? ""}
            dir="ltr"
            inputMode="decimal"
            min="0"
            name="price"
            required
            step="1"
            type="number"
          />
        </label>

        <label className="block">
          <span className="text-sm font-bold text-foreground">موجودی</span>
          <input
            className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-left text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
            defaultValue={values?.stock ?? ""}
            dir="ltr"
            inputMode="numeric"
            min="0"
            name="stock"
            placeholder="خالی = نامحدود"
            type="number"
          />
        </label>

        <label className="block">
          <span className="text-sm font-bold text-foreground">آستانه کم‌موجودی</span>
          <input
            className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-left text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
            defaultValue={values?.lowStockThreshold ?? ""}
            dir="ltr"
            inputMode="numeric"
            min="0"
            name="lowStockThreshold"
            placeholder="خالی = بدون هشدار"
            type="number"
          />
        </label>

        <label className="flex min-h-12 items-center gap-3 rounded-[1.35rem] border border-white/80 bg-white/75 px-4 py-3 shadow-soft md:col-span-2">
          <input
            className="size-5 rounded border-border text-primary focus:ring-primary"
            defaultChecked={values?.isActive ?? true}
            name="isActive"
            type="checkbox"
          />
          <span>
            <span className="block text-sm font-extrabold text-foreground">محصول فعال باشد</span>
            <span className="mt-1 block text-xs font-semibold text-muted">
              محصول بایگانی‌شده در سوابق باقی می‌ماند اما در سفارش جدید قابل انتخاب نیست.
            </span>
          </span>
        </label>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/80 bg-white/75 px-5 py-3 text-sm font-extrabold text-foreground shadow-soft transition duration-200 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/15"
          href="/products"
        >
          بازگشت
        </Link>
        <button
          className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/25"
          type="submit"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
