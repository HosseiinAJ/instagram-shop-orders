import { ArrowRight, PenLine, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getOrderPublicLinkState } from "@/lib/order-public-link";
import { prisma } from "@/lib/prisma";
import { buildReadyMessage } from "@/lib/ready-message";
import { ConfirmDeleteButton } from "../../_components/confirm-delete-button";
import { EmptyState } from "../../_components/empty-state";
import { StatusBadge } from "../_components/status-badge";
import { formatPersianDate, formatRial } from "../_lib/order-ui";
import { deleteOrderAction } from "../actions";
import { PublicOrderLinkCard } from "./_components/public-order-link-card";
import { ReadyMessages } from "./_components/ready-messages";

export const metadata: Metadata = {
  title: "جزئیات سفارش",
  description: "مشاهده جزئیات سفارش فروشگاه.",
};

type OrderDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const user = await requireUser();
  const { id } = await params;

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  const order = await prisma.order.findFirst({
    include: {
      customer: true,
      items: true,
    },
    where: {
      id,
      storeId: user.store.id,
    },
  });

  if (!order) {
    notFound();
  }

  const publicLinkState = await getOrderPublicLinkState(order.id, user.store.id);

  return (
    <div className="grid gap-5">
      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Link
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white/70 px-3 py-2 text-sm font-extrabold text-muted shadow-soft transition duration-200 hover:text-foreground focus:outline-none focus:ring-4 focus:ring-primary/15"
              href="/orders"
            >
              <ArrowRight aria-hidden="true" size={17} strokeWidth={2} />
              بازگشت به سفارش‌ها
            </Link>
            <h1 className="mt-4 text-2xl font-extrabold text-foreground">
              سفارش {order.customer.fullName}
            </h1>
            <p className="mt-2 text-sm text-muted">{formatPersianDate(order.createdAt)}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/80 bg-white/75 px-4 py-2 text-sm font-extrabold text-foreground shadow-soft transition duration-200 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/20"
              href={`/orders/${order.id}/edit`}
            >
              <PenLine aria-hidden="true" size={17} strokeWidth={2} />
              ویرایش
            </Link>
            <ConfirmDeleteButton
              action={deleteOrderAction.bind(null, order.id)}
              buttonClassName="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-destructive/20 bg-white/75 px-4 py-2 text-sm font-extrabold text-destructive shadow-soft transition duration-200 hover:bg-accent-soft focus:outline-none focus:ring-4 focus:ring-destructive/20"
              buttonLabel="حذف"
              description="این سفارش و آیتم‌های آن حذف می‌شود و امکان بازگردانی از پنل وجود ندارد."
              title="حذف سفارش؟"
            />
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <InfoCard label="مشتری" value={order.customer.fullName} />
        <InfoCard dir="ltr" label="شماره تماس" value={order.customer.phone} />
        <InfoCard label="مبلغ کل" value={formatRial(order.totalAmount)} />
        <InfoCard label="هزینه ارسال" value={formatRial(order.shippingCost)} />
        <InfoCard label="کد رهگیری" value={order.trackingCode || "ثبت نشده"} />
        <InfoCard label="تاریخ ثبت" value={formatPersianDate(order.createdAt)} />
      </section>

      <PublicOrderLinkCard initialActive={publicLinkState.active} orderId={order.id} />

      <ReadyMessages
        message={buildReadyMessage({
          cardNumber: user.store.cardNumber,
          customerName: order.customer.fullName,
          status: order.status,
          totalAmount: formatRial(order.totalAmount),
          trackingCode: order.trackingCode,
        })}
      />

      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-soft backdrop-blur-2xl">
        <h2 className="text-lg font-extrabold text-foreground">آدرس</h2>
        <p className="mt-3 text-sm leading-7 text-muted">{order.address}</p>
      </section>

      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/85 shadow-panel backdrop-blur-2xl">
        <div className="border-b border-border/70 px-5 py-4">
          <h2 className="text-lg font-extrabold text-foreground">آیتم‌های سفارش</h2>
        </div>
        <div className="divide-y divide-border/70">
          {order.items.map((item) => (
            <div className="grid gap-3 px-5 py-4 md:grid-cols-[1fr_6rem_9rem_9rem]" key={item.id}>
              <p className="font-extrabold text-foreground">{item.productName}</p>
              <p className="text-sm text-muted">تعداد: {item.quantity}</p>
              <p className="text-sm font-bold text-muted">{formatRial(item.unitPrice)}</p>
              <p className="text-sm font-extrabold text-foreground">
                {formatRial(item.totalAmount)}
              </p>
            </div>
          ))}
        </div>
        {order.items.length === 0 ? (
          <EmptyState
            description="برای این سفارش آیتمی ثبت نشده است."
            icon={Trash2}
            title="آیتمی وجود ندارد"
          />
        ) : null}
      </section>

      {order.notes ? (
        <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-soft backdrop-blur-2xl">
          <h2 className="text-lg font-extrabold text-foreground">یادداشت</h2>
          <p className="mt-3 text-sm leading-7 text-muted">{order.notes}</p>
        </section>
      ) : null}
    </div>
  );
}

function InfoCard({ dir, label, value }: { dir?: "ltr" | "rtl"; label: string; value: string }) {
  return (
    <article className="rounded-[1.5rem] border border-white/80 bg-white/80 p-4 shadow-soft backdrop-blur-2xl">
      <p className="text-sm font-bold text-muted">{label}</p>
      <p className="mt-2 text-base font-extrabold text-foreground" dir={dir}>
        {value}
      </p>
    </article>
  );
}
