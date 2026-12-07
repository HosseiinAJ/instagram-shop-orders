import { ArrowRight, ClipboardList, Phone, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "../../_components/empty-state";
import { StatusBadge } from "../../orders/_components/status-badge";
import { formatPersianDate, formatRial, getCustomerMetrics } from "../_components/customer-metrics";

export const metadata: Metadata = {
  title: "جزئیات مشتری",
  description: "مشاهده اطلاعات و سفارش‌های قبلی مشتری.",
};

type CustomerDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function CustomerDetailPage({ params }: CustomerDetailPageProps) {
  const user = await requireUser();
  const { id } = await params;

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  const customer = await prisma.customer.findFirst({
    include: {
      orders: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          createdAt: true,
          id: true,
          status: true,
          totalAmount: true,
        },
      },
    },
    where: {
      id,
      storeId: user.store.id,
    },
  });

  if (!customer) {
    notFound();
  }

  const metrics = getCustomerMetrics(customer.orders);

  return (
    <div className="grid gap-5">
      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
        <Link
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white/70 px-3 py-2 text-sm font-extrabold text-muted shadow-soft transition duration-200 hover:text-foreground focus:outline-none focus:ring-4 focus:ring-primary/15"
          href="/customers"
        >
          <ArrowRight aria-hidden="true" size={17} strokeWidth={2} />
          بازگشت به مشتری‌ها
        </Link>

        <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-[1.35rem] bg-primary-soft text-primary shadow-soft">
              <UserRound aria-hidden="true" size={22} strokeWidth={2} />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-foreground">{customer.fullName}</h1>
              <p
                className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-primary"
                dir="ltr"
              >
                {customer.phone}
                <Phone aria-hidden="true" size={16} strokeWidth={2} />
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
                {customer.address || "آدرسی برای این مشتری ثبت نشده است."}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard label="تعداد سفارش" value={String(metrics.ordersCount)} />
        <MetricCard label="مجموع خرید" value={formatRial(metrics.totalSpent)} />
        <MetricCard label="آخرین سفارش" value={formatPersianDate(metrics.lastOrderDate)} />
      </section>

      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-soft backdrop-blur-2xl">
        <h2 className="text-lg font-extrabold text-foreground">یادداشت</h2>
        <p className="mt-3 text-sm leading-7 text-muted">
          {customer.notes || "یادداشتی برای این مشتری ثبت نشده است."}
        </p>
      </section>

      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/85 shadow-panel backdrop-blur-2xl">
        <div className="flex items-center gap-2 border-b border-border/70 px-5 py-4">
          <ClipboardList aria-hidden="true" className="text-primary" size={19} strokeWidth={2} />
          <h2 className="text-lg font-extrabold text-foreground">سفارش‌های قبلی</h2>
        </div>

        <div className="divide-y divide-border/70">
          {customer.orders.map((order) => (
            <Link
              className="grid gap-3 px-5 py-4 transition duration-200 hover:bg-primary-soft/30 md:grid-cols-[1fr_auto_auto_auto] md:items-center"
              href={`/orders/${order.id}`}
              key={order.id}
            >
              <span className="font-extrabold text-foreground">سفارش {order.id.slice(-6)}</span>
              <StatusBadge status={order.status} />
              <span className="text-sm font-bold text-muted">
                {formatPersianDate(order.createdAt)}
              </span>
              <span className="text-sm font-extrabold text-foreground">
                {formatRial(order.totalAmount)}
              </span>
            </Link>
          ))}
        </div>

        {customer.orders.length === 0 ? (
          <EmptyState
            description="سفارش‌های این مشتری بعد از ثبت اینجا دیده می‌شوند."
            icon={ClipboardList}
            title="هنوز سفارشی ثبت نشده"
          />
        ) : null}
      </section>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-[1.5rem] border border-white/80 bg-white/80 p-4 shadow-soft backdrop-blur-2xl">
      <p className="text-sm font-bold text-muted">{label}</p>
      <p className="mt-2 text-base font-extrabold text-foreground">{value}</p>
    </article>
  );
}
