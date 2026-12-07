import { ClipboardList, Eye, PenLine, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OrderStatus, type Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ConfirmDeleteButton } from "../_components/confirm-delete-button";
import { DateRangeFields } from "../_components/date-range-fields";
import { EmptyState } from "../_components/empty-state";
import { getPageForTotal, getPageFromSearchParam, Pagination } from "../_components/pagination";
import { SelectBox } from "../_components/select-box";
import { StatusBadge } from "./_components/status-badge";
import { formatPersianDate, formatRial, orderStatusOptions } from "./_lib/order-ui";
import { deleteOrderAction } from "./actions";

export const metadata: Metadata = {
  title: "سفارش‌ها",
  description: "مدیریت سفارش‌های فروشگاه اینستاگرامی.",
};

const ORDERS_PAGE_SIZE = 15;

type OrdersPageProps = {
  searchParams: Promise<{
    dateFrom?: string;
    dateTo?: string;
    page?: string;
    search?: string;
    status?: string;
  }>;
};

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const user = await requireUser();
  const params = await searchParams;

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  const where = buildOrderWhere(user.store.id, params);
  const requestedPage = getPageFromSearchParam(params.page);
  const totalOrders = await prisma.order.count({ where });
  const currentPage = getPageForTotal(requestedPage, totalOrders, ORDERS_PAGE_SIZE);
  const orders = await prisma.order.findMany({
    include: {
      customer: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    skip: (currentPage - 1) * ORDERS_PAGE_SIZE,
    take: ORDERS_PAGE_SIZE,
    where,
  });

  return (
    <div className="grid gap-5">
      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-foreground">سفارش‌ها</h1>
            <p className="mt-3 text-sm leading-7 text-muted">
              سفارش‌ها بر اساس فروشگاه شما نمایش داده می‌شوند.
            </p>
          </div>
          <Link
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/25"
            href="/orders/new"
          >
            <Plus aria-hidden="true" size={18} strokeWidth={2} />
            ثبت سفارش
          </Link>
        </div>
      </section>

      <form className="grid gap-3 rounded-[2rem] border border-white/80 bg-white/85 p-4 shadow-soft backdrop-blur-2xl lg:grid-cols-[1fr_12rem_11rem_11rem_auto]">
        <label className="block">
          <span className="text-sm font-bold text-foreground">جست‌وجو</span>
          <span className="mt-2 flex min-h-12 items-center gap-2 rounded-[1.35rem] border border-white/80 bg-white/75 px-3 shadow-soft focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/15">
            <Search aria-hidden="true" className="text-muted" size={18} strokeWidth={2} />
            <input
              className="min-h-11 flex-1 rounded-[1rem] border-0 bg-transparent px-3 py-0 text-foreground placeholder:text-muted/55 focus:ring-0"
              defaultValue={params.search ?? ""}
              name="search"
              placeholder="نام مشتری یا شماره تماس"
            />
          </span>
        </label>

        <SelectBox
          id="statusFilter"
          label="وضعیت"
          name="status"
          options={orderStatusOptions}
          placeholder="همه"
          value={params.status ?? ""}
        />

        <DateRangeFields dateFrom={params.dateFrom} dateTo={params.dateTo} />

        <div className="flex items-end gap-2">
          <button
            className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/25"
            type="submit"
          >
            اعمال
          </button>
          <Link
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-white/80 bg-white/75 px-5 py-3 text-sm font-extrabold text-foreground transition duration-200 hover:border-primary/40 hover:text-primary focus:outline-none focus:ring-4 focus:ring-primary/15 lg:flex-none"
            href="/orders"
          >
            حذف فیلترها
          </Link>
        </div>
      </form>

      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/85 shadow-panel backdrop-blur-2xl">
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[760px] text-right text-sm">
            <thead className="bg-surface-soft/70 text-muted">
              <tr>
                <th className="px-5 py-4 font-bold">مشتری</th>
                <th className="px-5 py-4 font-bold">شماره تماس</th>
                <th className="px-5 py-4 font-bold">مبلغ کل</th>
                <th className="px-5 py-4 font-bold">وضعیت</th>
                <th className="px-5 py-4 font-bold">تاریخ ثبت</th>
                <th className="px-5 py-4 font-bold">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {orders.map((order) => (
                <tr className="transition duration-200 hover:bg-primary-soft/30" key={order.id}>
                  <td className="px-5 py-4 font-extrabold">{order.customer.fullName}</td>
                  <td className="px-5 py-4 font-semibold text-primary" dir="ltr">
                    {order.customer.phone}
                  </td>
                  <td className="px-5 py-4 font-extrabold">{formatRial(order.totalAmount)}</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-5 py-4 text-muted">{formatPersianDate(order.createdAt)}</td>
                  <td className="px-5 py-4">
                    <OrderActions id={order.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid divide-y divide-border/70 lg:hidden">
          {orders.map((order) => (
            <article className="grid gap-4 p-4" key={order.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-foreground">
                    {order.customer.fullName}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-primary" dir="ltr">
                    {order.customer.phone}
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted">مبلغ کل</p>
                  <p className="mt-1 font-extrabold">{formatRial(order.totalAmount)}</p>
                </div>
                <div>
                  <p className="text-muted">تاریخ ثبت</p>
                  <p className="mt-1 font-extrabold">{formatPersianDate(order.createdAt)}</p>
                </div>
              </div>
              <OrderActions id={order.id} />
            </article>
          ))}
        </div>

        {orders.length === 0 ? (
          <EmptyState
            action={
              <Link
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white shadow-soft"
                href="/orders/new"
              >
                <Plus aria-hidden="true" size={18} strokeWidth={2} />
                ثبت سفارش
              </Link>
            }
            description="فیلترها را تغییر دهید یا سفارش جدید ثبت کنید."
            icon={ClipboardList}
            title="سفارشی پیدا نشد"
          />
        ) : null}

        <Pagination
          basePath="/orders"
          currentPage={currentPage}
          pageSize={ORDERS_PAGE_SIZE}
          searchParams={params}
          totalItems={totalOrders}
        />
      </section>
    </div>
  );
}

function OrderActions({ id }: { id: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        aria-label="مشاهده سفارش"
        className="inline-grid size-11 place-items-center rounded-full border border-white/80 bg-white/75 text-primary shadow-soft transition duration-200 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/20"
        href={`/orders/${id}`}
      >
        <Eye aria-hidden="true" size={18} strokeWidth={2} />
      </Link>
      <Link
        aria-label="ویرایش سفارش"
        className="inline-grid size-11 place-items-center rounded-full border border-white/80 bg-white/75 text-foreground shadow-soft transition duration-200 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/20"
        href={`/orders/${id}/edit`}
      >
        <PenLine aria-hidden="true" size={18} strokeWidth={2} />
      </Link>
      <ConfirmDeleteButton
        action={deleteOrderAction.bind(null, id)}
        description="این سفارش و آیتم‌های آن حذف می‌شود و امکان بازگردانی از پنل وجود ندارد."
        title="حذف سفارش؟"
      />
    </div>
  );
}

function buildOrderWhere(
  storeId: string,
  params: Awaited<OrdersPageProps["searchParams"]>,
): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {
    storeId,
  };

  if (params.search?.trim()) {
    const search = params.search.trim();

    where.customer = {
      OR: [
        {
          fullName: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          phone: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    };
  }

  if (params.status && Object.values(OrderStatus).includes(params.status as OrderStatus)) {
    where.status = params.status as OrderStatus;
  }

  const dateFrom = parseDate(params.dateFrom, "start");
  const dateTo = parseDate(params.dateTo, "end");

  if (dateFrom || dateTo) {
    where.createdAt = {
      ...(dateFrom ? { gte: dateFrom } : {}),
      ...(dateTo ? { lte: dateTo } : {}),
    };
  }

  return where;
}

function parseDate(value: string | undefined, mode: "end" | "start") {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  if (mode === "start") {
    date.setHours(0, 0, 0, 0);
  } else {
    date.setHours(23, 59, 59, 999);
  }

  return date;
}
