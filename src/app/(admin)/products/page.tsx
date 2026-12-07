import { ArchiveRestore, CheckCircle2, Edit3, Package, PackagePlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ConfirmDeleteButton } from "../_components/confirm-delete-button";
import { EmptyState } from "../_components/empty-state";
import { getPageForTotal, getPageFromSearchParam, Pagination } from "../_components/pagination";
import { formatRial, formatStock, getProductStatus, getStockAlert } from "./_lib/product-ui";
import { archiveProductAction, reactivateProductAction } from "./actions";

export const metadata: Metadata = {
  title: "محصولات",
  description: "مدیریت محصولات و موجودی فروشگاه.",
};

const PRODUCTS_PAGE_SIZE = 15;

type ProductsPageProps = {
  searchParams: Promise<{
    page?: string;
    status?: string;
  }>;
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const user = await requireUser();
  const params = await searchParams;
  const feedbackMessage =
    params.status === "archived"
      ? "محصول با موفقیت بایگانی شد و دیگر در سفارش‌های جدید قابل انتخاب نیست."
      : params.status === "reactivated"
        ? "محصول دوباره فعال شد و اکنون در سفارش‌های جدید قابل انتخاب است."
        : null;

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  const where = {
    storeId: user.store.id,
  };
  const requestedPage = getPageFromSearchParam(params.page);
  const totalProducts = await prisma.product.count({ where });
  const currentPage = getPageForTotal(requestedPage, totalProducts, PRODUCTS_PAGE_SIZE);
  const products = await prisma.product.findMany({
    orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
    skip: (currentPage - 1) * PRODUCTS_PAGE_SIZE,
    take: PRODUCTS_PAGE_SIZE,
    where,
  });

  return (
    <div className="grid gap-5">
      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-[1.35rem] bg-primary-soft text-primary shadow-soft">
              <Package aria-hidden="true" size={22} strokeWidth={2} />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-foreground">محصولات</h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
                محصول‌ها، قیمت، موجودی و وضعیت فعال بودن کالاهای فروشگاه را مدیریت کنید.
              </p>
            </div>
          </div>
          <Link
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/25"
            href="/products/new"
          >
            <PackagePlus aria-hidden="true" size={18} strokeWidth={2} />
            افزودن محصول
          </Link>
        </div>
      </section>

      {feedbackMessage ? (
        <div
          aria-live="polite"
          className="flex min-h-12 items-center gap-3 rounded-2xl border border-success/20 bg-success/10 px-4 py-3 text-sm font-bold text-success"
          role="status"
        >
          <CheckCircle2 aria-hidden="true" size={19} strokeWidth={2} />
          {feedbackMessage}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/85 shadow-panel backdrop-blur-2xl">
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[720px] text-right text-sm">
            <thead className="bg-surface-soft/70 text-muted">
              <tr>
                <th className="px-5 py-4 font-bold">نام محصول</th>
                <th className="px-5 py-4 font-bold">قیمت</th>
                <th className="px-5 py-4 font-bold">موجودی</th>
                <th className="px-5 py-4 font-bold">وضعیت</th>
                <th className="px-5 py-4 font-bold">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {products.map((product) => {
                const status = getProductStatus(product);
                const stockAlert = getStockAlert(product);
                const archiveAction = archiveProductAction.bind(null, product.id);
                const reactivateAction = reactivateProductAction.bind(null, product.id);

                return (
                  <tr className="transition duration-200 hover:bg-primary-soft/30" key={product.id}>
                    <td className="px-5 py-4 font-extrabold text-foreground">{product.name}</td>
                    <td className="px-5 py-4 font-extrabold">{formatRial(product.price)}</td>
                    <td className="px-5 py-4 text-muted">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-foreground">
                          {formatStock(product.stock)}
                        </span>
                        {stockAlert ? (
                          <span
                            className={`inline-flex min-h-8 items-center rounded-full px-3 py-1 text-xs font-extrabold ${stockAlert.className}`}
                          >
                            {stockAlert.label}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex min-h-9 items-center rounded-full px-3 py-1 text-xs font-extrabold ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <Link
                          aria-label="ویرایش محصول"
                          className="inline-grid size-11 place-items-center rounded-full border border-white/80 bg-white/75 text-primary shadow-soft transition duration-200 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/20"
                          href={`/products/${product.id}/edit`}
                        >
                          <Edit3 aria-hidden="true" size={18} strokeWidth={2} />
                        </Link>
                        {product.isActive ? (
                          <ConfirmDeleteButton
                            action={archiveAction}
                            buttonClassName="inline-grid size-11 cursor-pointer place-items-center rounded-full border border-warning/25 bg-white/75 text-warning transition duration-200 hover:border-warning/50 hover:bg-surface-soft focus:outline-none focus:ring-4 focus:ring-warning/15"
                            description="این محصول بایگانی می‌شود و دیگر در سفارش‌های جدید قابل انتخاب نیست. اطلاعات سفارش‌های قبلی بدون تغییر باقی می‌ماند."
                            mode="archive"
                            title="بایگانی محصول؟"
                          />
                        ) : (
                          <form action={reactivateAction}>
                            <button
                              aria-label="فعال‌سازی دوباره محصول"
                              className="inline-grid size-11 cursor-pointer place-items-center rounded-full border border-success/25 bg-white/75 text-success transition duration-200 hover:border-success/50 hover:bg-success/10 focus:outline-none focus:ring-4 focus:ring-success/15"
                              type="submit"
                            >
                              <ArchiveRestore aria-hidden="true" size={18} strokeWidth={2} />
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid divide-y divide-border/70 lg:hidden">
          {products.map((product) => {
            const status = getProductStatus(product);
            const stockAlert = getStockAlert(product);
            const archiveAction = archiveProductAction.bind(null, product.id);
            const reactivateAction = reactivateProductAction.bind(null, product.id);

            return (
              <article className="grid gap-4 p-4" key={product.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-foreground">{product.name}</h2>
                    <p className="mt-1 text-sm font-extrabold text-primary">
                      {formatRial(product.price)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex min-h-9 shrink-0 items-center rounded-full px-3 py-1 text-xs font-extrabold ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="text-muted">موجودی</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <p className="font-extrabold text-foreground">{formatStock(product.stock)}</p>
                      {stockAlert ? (
                        <span
                          className={`inline-flex min-h-8 items-center rounded-full px-3 py-1 text-xs font-extrabold ${stockAlert.className}`}
                        >
                          {stockAlert.label}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      className="inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-extrabold text-white shadow-soft"
                      href={`/products/${product.id}/edit`}
                    >
                      ویرایش
                    </Link>
                    {product.isActive ? (
                      <ConfirmDeleteButton
                        action={archiveAction}
                        buttonClassName="inline-grid size-11 cursor-pointer place-items-center rounded-full border border-warning/25 bg-white/75 text-warning transition duration-200 focus:outline-none focus:ring-4 focus:ring-warning/15"
                        description="این محصول بایگانی می‌شود و دیگر در سفارش‌های جدید قابل انتخاب نیست. اطلاعات سفارش‌های قبلی بدون تغییر باقی می‌ماند."
                        mode="archive"
                        title="بایگانی محصول؟"
                      />
                    ) : (
                      <form action={reactivateAction}>
                        <button
                          className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-success/25 bg-success/10 px-4 py-2 text-sm font-extrabold text-success focus:outline-none focus:ring-4 focus:ring-success/15"
                          type="submit"
                        >
                          <ArchiveRestore aria-hidden="true" size={18} strokeWidth={2} />
                          فعال‌سازی
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {products.length === 0 ? (
          <EmptyState
            action={
              <Link
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white shadow-soft"
                href="/products/new"
              >
                <PackagePlus aria-hidden="true" size={18} strokeWidth={2} />
                افزودن محصول
              </Link>
            }
            description="اولین محصول فروشگاه را اضافه کنید."
            icon={Package}
            title="محصولی ثبت نشده است"
          />
        ) : null}

        <Pagination
          basePath="/products"
          currentPage={currentPage}
          pageSize={PRODUCTS_PAGE_SIZE}
          searchParams={params}
          totalItems={totalProducts}
        />
      </section>
    </div>
  );
}
