import {
  Banknote,
  CalendarDays,
  ClipboardList,
  PackageCheck,
  Plus,
  ShoppingBag,
  UsersRound,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard";
import { EmptyState } from "../_components/empty-state";
import { StatusBadge } from "../orders/_components/status-badge";
import { formatPersianDate, formatRial } from "../orders/_lib/order-ui";

export const metadata: Metadata = {
  title: "داشبورد",
  description: "داشبورد مدیریت سفارش‌های فروشگاه اینستاگرامی.",
};

export default async function DashboardPage() {
  const user = await requireUser();

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  const dashboard = await getDashboardData(user.store.id);
  const cards = [
    {
      icon: Banknote,
      label: "فروش امروز",
      value: formatRial(dashboard.todaySales),
      tone: "accent",
    },
    {
      icon: CalendarDays,
      label: "فروش این ماه",
      value: formatRial(dashboard.monthlySales),
      tone: "primary",
    },
    {
      icon: ShoppingBag,
      label: "سفارش‌های جدید",
      value: formatNumber(dashboard.newOrdersCount),
      tone: "success",
    },
    {
      icon: PackageCheck,
      label: "سفارش‌های ارسال‌نشده",
      value: formatNumber(dashboard.pendingShipmentCount),
      tone: "warning",
    },
    {
      icon: UsersRound,
      label: "تعداد مشتری‌ها",
      value: formatNumber(dashboard.totalCustomersCount),
      tone: "soft",
    },
  ];

  return (
    <div className="grid gap-5">
      <section className="relative overflow-hidden rounded-[2.5rem] border border-primary/10 bg-primary p-6 text-white backdrop-blur-2xl sm:p-7">
        <div className="pointer-events-none absolute -left-16 -top-20 size-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -left-6 -top-10 size-48 rounded-full border border-white/10" />
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative z-10">
            <p className="text-sm font-extrabold text-accent-soft">نمای زنده فروشگاه</p>
            <h1 className="mt-2 text-3xl font-extrabold text-white">داشبورد</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
              نمای سریع فروش، سفارش‌های نیازمند پیگیری و آخرین سفارش‌های فروشگاه.
            </p>
          </div>
          <Link
            className="relative z-10 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-extrabold text-white transition duration-200 hover:bg-white hover:text-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
            href="/orders/new"
          >
            <Plus aria-hidden="true" size={18} strokeWidth={2} />
            ثبت سفارش
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              className="group relative overflow-hidden rounded-[2.25rem] border border-white/90 bg-white/86 p-5 backdrop-blur-2xl transition duration-200 hover:-translate-y-1 hover:border-accent/25 hover:bg-white md:last:col-span-2 xl:last:col-span-1"
              key={card.label}
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-6 top-0 h-1 rounded-b-full bg-primary opacity-0 transition duration-200 group-hover:opacity-100"
              />
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-muted">{card.label}</p>
                  <p className="mt-3 text-2xl font-extrabold leading-tight text-foreground">
                    {card.value}
                  </p>
                </div>
                <span
                  className="grid size-12 shrink-0 place-items-center rounded-[1.35rem] border border-white/90 bg-primary-soft text-primary transition duration-200 group-hover:bg-primary group-hover:text-white"
                  data-tone={card.tone}
                >
                  <Icon aria-hidden="true" size={22} strokeWidth={2} />
                </span>
              </div>
            </article>
          );
        })}
      </section>

      <section className="overflow-hidden rounded-[2.5rem] border border-white/90 bg-white/85 shadow-panel backdrop-blur-2xl">
        <div className="flex flex-col gap-4 border-b border-border/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-[1.25rem] bg-primary-soft text-primary shadow-soft">
              <ClipboardList aria-hidden="true" size={20} strokeWidth={2} />
            </span>
            <div>
              <h2 className="text-xl font-extrabold text-foreground">آخرین سفارش‌ها</h2>
              <p className="mt-1 text-sm text-muted">۶ سفارش اخیر فروشگاه شما.</p>
            </div>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/90 bg-white/75 px-4 py-2 text-sm font-extrabold text-foreground shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-white focus:outline-none focus:ring-4 focus:ring-primary/15"
            href="/orders"
          >
            مشاهده همه
          </Link>
        </div>

        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[720px] text-right text-sm">
            <thead className="bg-surface-soft/70 text-muted">
              <tr>
                <th className="px-5 py-4 font-bold">مشتری</th>
                <th className="px-5 py-4 font-bold">مبلغ</th>
                <th className="px-5 py-4 font-bold">وضعیت</th>
                <th className="px-5 py-4 font-bold">تاریخ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {dashboard.recentOrders.map((order) => (
                <tr className="transition duration-200 hover:bg-primary-soft/30" key={order.id}>
                  <td className="px-5 py-4">
                    <Link
                      className="font-extrabold text-foreground transition duration-200 hover:text-primary"
                      href={`/orders/${order.id}`}
                    >
                      {order.customer.fullName}
                    </Link>
                    <p className="mt-1 text-sm font-semibold text-primary" dir="ltr">
                      {order.customer.phone}
                    </p>
                  </td>
                  <td className="px-5 py-4 font-extrabold">{formatRial(order.amount)}</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-5 py-4 text-muted">
                    {formatPersianDate(new Date(order.createdAt))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid divide-y divide-border/70 lg:hidden">
          {dashboard.recentOrders.map((order) => (
            <article className="grid gap-4 p-4" key={order.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    className="text-base font-extrabold text-foreground"
                    href={`/orders/${order.id}`}
                  >
                    {order.customer.fullName}
                  </Link>
                  <p className="mt-1 text-sm font-semibold text-primary" dir="ltr">
                    {order.customer.phone}
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted">مبلغ</p>
                  <p className="mt-1 font-extrabold text-foreground">{formatRial(order.amount)}</p>
                </div>
                <div>
                  <p className="text-muted">تاریخ</p>
                  <p className="mt-1 font-extrabold text-foreground">
                    {formatPersianDate(new Date(order.createdAt))}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        {dashboard.recentOrders.length === 0 ? (
          <EmptyState
            action={
              <Link
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:bg-foreground"
                href="/orders/new"
              >
                <Plus aria-hidden="true" size={18} strokeWidth={2} />
                ثبت سفارش
              </Link>
            }
            description="با ثبت اولین سفارش، آخرین سفارش‌ها اینجا می‌آیند."
            icon={ClipboardList}
            title="هنوز سفارشی ثبت نشده است"
          />
        ) : null}
      </section>
    </div>
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("fa-IR").format(value);
}
