import {
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  PackageCheck,
  ReceiptText,
  Truck,
} from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BusinessLogo } from "@/components/business-logo";
import {
  formatPersianDate,
  formatPublicOrderNumber,
  formatRial,
  getPaymentStatus,
  orderStatusLabels,
} from "@/lib/order-display";
import { getPublicOrderByToken } from "@/lib/order-public-link";
import { PrintInvoiceButton } from "./_components/print-invoice-button";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  description: "مشاهده امن وضعیت سفارش و فاکتور مشتری.",
  robots: { follow: false, index: false },
  title: "پیگیری سفارش",
};

type PublicOrderPageProps = {
  params: Promise<{ token: string }>;
};

export default async function PublicOrderPage({ params }: PublicOrderPageProps) {
  const { token } = await params;
  const order = await getPublicOrderByToken(token);

  if (!order) {
    notFound();
  }

  const payment = getPaymentStatus(order.status);
  const subtotal = order.items.reduce((sum, item) => sum + Number(item.totalAmount), 0);

  return (
    <main className="public-order-page h-dvh overflow-y-auto px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto grid w-full max-w-3xl gap-4">
        <header className="invoice-surface overflow-hidden rounded-[2rem] border border-white/90 bg-white/90">
          <div className="h-1.5 bg-primary" />
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex items-center gap-4">
              <BusinessLogo
                className="size-16 sm:size-20"
                logoUrl={order.logoUrl}
                storeName={order.storeName}
              />
              <div>
                <p className="text-xs font-bold text-muted">فاکتور و وضعیت سفارش</p>
                <h1 className="mt-1 text-xl font-extrabold text-foreground sm:text-2xl">
                  {order.storeName}
                </h1>
              </div>
            </div>
            <div className="rounded-[1.35rem] bg-primary-soft px-4 py-3 sm:text-left" dir="ltr">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Order</p>
              <p className="mt-1 text-lg font-extrabold text-primary">
                #{formatPublicOrderNumber(order.id)}
              </p>
            </div>
          </div>
        </header>

        <section className="invoice-surface grid gap-3 rounded-[2rem] border border-white/90 bg-white/88 p-4 sm:grid-cols-2 sm:p-5">
          <DetailItem
            icon={CalendarDays}
            label="تاریخ سفارش"
            value={formatPersianDate(order.createdAt)}
          />
          <DetailItem icon={ReceiptText} label="مشتری" value={order.customerName} />
          <StatusItem
            icon={CircleDollarSign}
            label="وضعیت پرداخت"
            tone={payment.tone}
            value={payment.label}
          />
          <StatusItem
            icon={PackageCheck}
            label="وضعیت سفارش و ارسال"
            tone={order.status === "CANCELED" ? "danger" : "primary"}
            value={orderStatusLabels[order.status]}
          />
          {order.trackingCode ? (
            <div className="sm:col-span-2">
              <DetailItem
                icon={Truck}
                label="کد رهگیری مرسوله"
                value={order.trackingCode}
                valueDir="ltr"
              />
            </div>
          ) : null}
        </section>

        <section className="invoice-surface overflow-hidden rounded-[2rem] border border-white/90 bg-white/90">
          <div className="flex items-center justify-between border-b border-border/70 px-5 py-4 sm:px-6">
            <h2 className="text-base font-extrabold text-foreground">جزئیات فاکتور</h2>
            <span className="text-xs font-bold text-muted">{order.items.length} قلم</span>
          </div>
          <div className="divide-y divide-border/65">
            {order.items.map((item) => (
              <article
                className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center sm:px-6"
                key={item.id}
              >
                <div>
                  <h3 className="font-extrabold text-foreground">{item.productName}</h3>
                  <p className="mt-1 text-sm font-semibold text-muted">
                    {item.quantity} عدد × {formatRial(item.unitPrice)}
                  </p>
                </div>
                <p className="font-extrabold text-foreground">{formatRial(item.totalAmount)}</p>
              </article>
            ))}
          </div>
          <div className="border-t border-border bg-surface-soft/75 p-5 sm:p-6">
            <PriceRow label="جمع کالاها" value={formatRial(subtotal)} />
            <PriceRow label="هزینه ارسال" value={formatRial(order.shippingCost)} />
            <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
              <span className="font-extrabold text-foreground">مبلغ نهایی</span>
              <strong className="text-xl font-extrabold text-primary">
                {formatRial(order.totalAmount)}
              </strong>
            </div>
          </div>
        </section>

        <footer className="invoice-surface flex flex-col gap-4 rounded-[2rem] border border-white/90 bg-white/88 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-success"
              size={20}
              strokeWidth={2}
            />
            <div>
              <p className="text-sm font-extrabold text-foreground">آخرین به‌روزرسانی</p>
              <p className="mt-1 text-xs font-semibold text-muted">
                {formatPersianDate(order.updatedAt)}
              </p>
            </div>
          </div>
          <PrintInvoiceButton />
        </footer>

        <p className="print-hidden pb-4 text-center text-xs font-semibold leading-6 text-muted">
          این صفحه فقط اطلاعات لازم برای پیگیری سفارش را نمایش می‌دهد و حاوی آدرس یا شماره تماس مشتری
          نیست.
        </p>
      </div>
    </main>
  );
}

type DetailItemProps = {
  icon: React.ComponentType<{ className?: string; size?: number; strokeWidth?: number }>;
  label: string;
  value: string;
  valueDir?: "ltr" | "rtl";
};

function DetailItem({ icon: Icon, label, value, valueDir }: DetailItemProps) {
  return (
    <div className="flex min-h-20 items-center gap-3 rounded-[1.35rem] border border-border/65 bg-surface-soft/65 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white text-primary">
        <Icon aria-hidden="true" size={18} strokeWidth={2} />
      </span>
      <div>
        <p className="text-xs font-bold text-muted">{label}</p>
        <p className="mt-1 text-sm font-extrabold text-foreground" dir={valueDir}>
          {value}
        </p>
      </div>
    </div>
  );
}

function StatusItem({
  icon: Icon,
  label,
  tone,
  value,
}: DetailItemProps & { tone: "danger" | "primary" | "success" | "warning" }) {
  const toneClass = {
    danger: "text-destructive",
    primary: "text-primary",
    success: "text-success",
    warning: "text-warning",
  }[tone];

  return (
    <div className="flex min-h-20 items-center gap-3 rounded-[1.35rem] border border-border/65 bg-surface-soft/65 p-4">
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-2xl bg-white ${toneClass}`}
      >
        <Icon aria-hidden="true" size={18} strokeWidth={2} />
      </span>
      <div>
        <p className="text-xs font-bold text-muted">{label}</p>
        <p className={`mt-1 text-sm font-extrabold ${toneClass}`}>{value}</p>
      </div>
    </div>
  );
}

function PriceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-2 flex items-center justify-between text-sm font-bold text-muted">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
