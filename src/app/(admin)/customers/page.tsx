import { Eye, Phone, Search, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validSalesStatuses } from "@/lib/sales-metrics";
import { EmptyState } from "../_components/empty-state";
import { getPageForTotal, getPageFromSearchParam, Pagination } from "../_components/pagination";
import { formatPersianDate, formatRial } from "./_components/customer-metrics";

export const metadata: Metadata = {
  title: "مشتری‌ها",
  description: "مدیریت مشتری‌های فروشگاه اینستاگرامی.",
};

const CUSTOMERS_PAGE_SIZE = 15;

type CustomersPageProps = {
  searchParams: Promise<{
    page?: string;
    search?: string;
  }>;
};

export default async function CustomersPage({ searchParams }: CustomersPageProps) {
  const user = await requireUser();
  const params = await searchParams;
  const search = params.search?.trim();

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  const where = {
    storeId: user.store.id,
    ...(search
      ? {
          OR: [
            {
              fullName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              phone: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };
  const requestedPage = getPageFromSearchParam(params.page);
  const totalCustomers = await prisma.customer.count({ where });
  const currentPage = getPageForTotal(requestedPage, totalCustomers, CUSTOMERS_PAGE_SIZE);
  const customers = await prisma.customer.findMany({
    orderBy: {
      updatedAt: "desc",
    },
    skip: (currentPage - 1) * CUSTOMERS_PAGE_SIZE,
    take: CUSTOMERS_PAGE_SIZE,
    where,
  });
  const customerIds = customers.map((customer) => customer.id);
  const [customerActivity, customerSales] = customerIds.length
    ? await Promise.all([
        prisma.order.groupBy({
          _count: {
            _all: true,
          },
          _max: {
            createdAt: true,
          },
          by: ["customerId"],
          where: {
            customerId: {
              in: customerIds,
            },
            storeId: user.store.id,
          },
        }),
        prisma.order.groupBy({
          _sum: {
            totalAmount: true,
          },
          by: ["customerId"],
          where: {
            customerId: {
              in: customerIds,
            },
            status: {
              in: [...validSalesStatuses],
            },
            storeId: user.store.id,
          },
        }),
      ])
    : [[], []];
  const salesByCustomerId = new Map(
    customerSales.map((metric) => [metric.customerId, metric._sum.totalAmount ?? 0]),
  );
  const metricsByCustomerId = new Map(
    customerActivity.map((metric) => [
      metric.customerId,
      {
        lastOrderDate: metric._max.createdAt,
        ordersCount: metric._count._all,
        totalSpent: salesByCustomerId.get(metric.customerId) ?? 0,
      },
    ]),
  );

  return (
    <div className="grid gap-5">
      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
        <div className="flex items-start gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-[1.35rem] bg-primary-soft text-primary shadow-soft">
            <UserRound aria-hidden="true" size={22} strokeWidth={2} />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground">مشتری‌ها</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
              مشتری‌ها فقط از فروشگاه شما نمایش داده می‌شوند. مجموع خرید فقط سفارش‌های پرداخت‌شده و
              مراحل بعد از آن را حساب می‌کند.
            </p>
          </div>
        </div>
      </section>

      <form className="rounded-[2rem] border border-white/80 bg-white/85 p-4 shadow-soft backdrop-blur-2xl">
        <label className="block text-sm font-bold text-foreground" htmlFor="customerSearch">
          جست‌وجوی مشتری
        </label>
        <span className="mt-2 flex min-h-12 flex-col gap-2 rounded-[1.35rem] border border-white/80 bg-white/75 px-3 py-2 shadow-soft focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/15 sm:flex-row sm:items-center">
          <Search aria-hidden="true" className="text-muted" size={18} strokeWidth={2} />
          <input
            className="min-h-11 flex-1 rounded-[1rem] border-0 bg-transparent px-3 py-0 text-foreground placeholder:text-muted/55 focus:ring-0"
            defaultValue={search ?? ""}
            id="customerSearch"
            name="search"
            placeholder="نام یا شماره تماس"
          />
          <span className="flex w-full gap-2 sm:w-auto">
            <button
              className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-extrabold text-white transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/20 sm:flex-none"
              type="submit"
            >
              اعمال
            </button>
            <Link
              className="inline-flex min-h-10 flex-1 items-center justify-center rounded-full border border-white/80 bg-white/75 px-4 py-2 text-sm font-extrabold text-foreground transition duration-200 hover:border-primary/40 hover:text-primary focus:outline-none focus:ring-4 focus:ring-primary/15 sm:flex-none"
              href="/customers"
            >
              حذف فیلترها
            </Link>
          </span>
        </span>
      </form>

      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/85 shadow-panel backdrop-blur-2xl">
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[760px] text-right text-sm">
            <thead className="bg-surface-soft/70 text-muted">
              <tr>
                <th className="px-5 py-4 font-bold">نام کامل</th>
                <th className="px-5 py-4 font-bold">شماره تماس</th>
                <th className="px-5 py-4 font-bold">تعداد سفارش</th>
                <th className="px-5 py-4 font-bold">مجموع خرید</th>
                <th className="px-5 py-4 font-bold">آخرین سفارش</th>
                <th className="px-5 py-4 font-bold">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {customers.map((customer) => {
                const metrics = metricsByCustomerId.get(customer.id) ?? {
                  lastOrderDate: null,
                  ordersCount: 0,
                  totalSpent: 0,
                };

                return (
                  <tr
                    className="transition duration-200 hover:bg-primary-soft/30"
                    key={customer.id}
                  >
                    <td className="px-5 py-4 font-extrabold">{customer.fullName}</td>
                    <td className="px-5 py-4">
                      <span
                        className="inline-flex items-center gap-2 font-semibold text-primary"
                        dir="ltr"
                      >
                        {customer.phone}
                        <Phone aria-hidden="true" size={15} strokeWidth={2} />
                      </span>
                    </td>
                    <td className="px-5 py-4 font-bold">{metrics.ordersCount}</td>
                    <td className="px-5 py-4 font-extrabold">{formatRial(metrics.totalSpent)}</td>
                    <td className="px-5 py-4 text-muted">
                      {formatPersianDate(metrics.lastOrderDate)}
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        aria-label="مشاهده مشتری"
                        className="inline-grid size-11 place-items-center rounded-full border border-white/80 bg-white/75 text-primary shadow-soft transition duration-200 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/20"
                        href={`/customers/${customer.id}`}
                      >
                        <Eye aria-hidden="true" size={18} strokeWidth={2} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid divide-y divide-border/70 lg:hidden">
          {customers.map((customer) => {
            const metrics = metricsByCustomerId.get(customer.id) ?? {
              lastOrderDate: null,
              ordersCount: 0,
              totalSpent: 0,
            };

            return (
              <article className="grid gap-4 p-4" key={customer.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-foreground">
                      {customer.fullName}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-primary" dir="ltr">
                      {customer.phone}
                    </p>
                  </div>
                  <Link
                    className="inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-extrabold text-white shadow-soft"
                    href={`/customers/${customer.id}`}
                  >
                    مشاهده
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <Metric label="سفارش" value={String(metrics.ordersCount)} />
                  <Metric label="خرید" value={formatRial(metrics.totalSpent)} />
                  <Metric label="آخرین" value={formatPersianDate(metrics.lastOrderDate)} />
                </div>
              </article>
            );
          })}
        </div>

        {customers.length === 0 ? (
          <EmptyState
            description="با ثبت سفارش جدید، مشتری‌ها اینجا دیده می‌شوند."
            icon={UserRound}
            title="مشتری‌ای پیدا نشد"
          />
        ) : null}

        <Pagination
          basePath="/customers"
          currentPage={currentPage}
          pageSize={CUSTOMERS_PAGE_SIZE}
          searchParams={params}
          totalItems={totalCustomers}
        />
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted">{label}</p>
      <p className="mt-1 font-extrabold text-foreground">{value}</p>
    </div>
  );
}
