import {
  BarChart3,
  CalendarRange,
  CheckCircle2,
  Download,
  PackageCheck,
  ReceiptText,
  XCircle,
} from "lucide-react";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getReportsData, InvalidReportDateRangeError } from "@/lib/reports";
import { DateRangeFields } from "../_components/date-range-fields";
import { formatRial } from "../orders/_lib/order-ui";

export const metadata: Metadata = {
  title: "گزارش‌ها",
  description: "گزارش‌های فروش و وضعیت سفارش‌ها.",
};

type ReportsPageProps = {
  searchParams: Promise<{
    dateFrom?: string;
    dateTo?: string;
  }>;
};

type ReportsData = Awaited<ReturnType<typeof getReportsData>>;

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const user = await requireUser();
  const params = await searchParams;

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  let dateRangeError = "";
  let reports: ReportsData;

  try {
    reports = await getReportsData(user.store.id, params);
  } catch (error) {
    if (!(error instanceof InvalidReportDateRangeError)) {
      throw error;
    }

    dateRangeError = "تاریخ شروع نباید بعد از تاریخ پایان باشد.";
    reports = await getReportsData(user.store.id, {});
  }

  const exportHref = buildExportHref({
    dateFrom: reports.dateFrom,
    dateTo: reports.dateTo,
  });
  const cards = [
    {
      icon: BarChart3,
      label: "فروش این ماه",
      value: formatRial(reports.totalSales),
    },
    {
      icon: ReceiptText,
      label: "سفارش‌های فروش",
      value: formatNumber(reports.validSalesOrderCount),
    },
    {
      icon: PackageCheck,
      label: "میانگین ارزش سفارش",
      value: formatRial(reports.averageOrderValue),
    },
    {
      icon: XCircle,
      label: "سفارش‌های لغو شده",
      value: formatNumber(reports.canceledOrdersCount),
    },
    {
      icon: CheckCircle2,
      label: "سفارش‌های تحویل شده",
      value: formatNumber(reports.deliveredOrdersCount),
    },
  ];

  return (
    <div className="grid gap-5">
      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-[1.35rem] bg-primary-soft text-primary shadow-soft">
              <CalendarRange aria-hidden="true" size={22} strokeWidth={2} />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-foreground">گزارش‌ها</h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
                گزارش فروش و وضعیت سفارش‌ها بر اساس بازه انتخاب‌شده محاسبه می‌شود. بازه پیش‌فرض از
                ابتدای ماه جاری تا امروز است.
              </p>
            </div>
          </div>
          <a
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/25"
            href={exportHref}
          >
            <Download aria-hidden="true" size={18} strokeWidth={2} />
            خروجی اکسل
          </a>
        </div>
      </section>

      <form className="grid gap-3 rounded-[2rem] border border-white/80 bg-white/85 p-4 shadow-soft backdrop-blur-2xl md:grid-cols-[1fr_1fr_auto]">
        <DateRangeFields dateFrom={reports.dateFrom} dateTo={reports.dateTo} validateRange />

        <div className="flex items-end gap-2">
          <button
            className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/25"
            type="submit"
          >
            اعمال فیلتر
          </button>
          <a
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-white/80 bg-white/75 px-5 py-3 text-sm font-extrabold text-foreground transition duration-200 hover:border-primary/40 hover:text-primary focus:outline-none focus:ring-4 focus:ring-primary/15 md:flex-none"
            href="/reports"
          >
            حذف فیلترها
          </a>
        </div>
        {dateRangeError ? (
          <p className="text-sm font-bold leading-7 text-destructive md:col-span-3" role="alert">
            {dateRangeError}
          </p>
        ) : null}
      </form>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-soft backdrop-blur-2xl"
              key={card.label}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-muted">{card.label}</p>
                  <p className="mt-3 text-2xl font-extrabold leading-tight text-foreground">
                    {card.value}
                  </p>
                </div>
                <span className="grid size-12 shrink-0 place-items-center rounded-[1.35rem] bg-primary-soft text-primary shadow-soft">
                  <Icon aria-hidden="true" size={22} strokeWidth={2} />
                </span>
              </div>
            </article>
          );
        })}
      </section>

      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-foreground">خروجی سفارش‌های فیلتر شده</h2>
            <p className="mt-2 text-sm leading-7 text-muted">
              فایل اکسل شامل تاریخ، مشتری، شماره تماس، محصولات، مبلغ، هزینه ارسال، وضعیت، آدرس، کد
              رهگیری و یادداشت است.
            </p>
          </div>
          <a
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/80 bg-white/75 px-5 py-3 text-sm font-extrabold text-foreground shadow-soft transition duration-200 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/15"
            href={exportHref}
          >
            <Download aria-hidden="true" size={18} strokeWidth={2} />
            دانلود فایل
          </a>
        </div>
      </section>
    </div>
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("fa-IR").format(value);
}

function buildExportHref(params: { dateFrom: string; dateTo: string }) {
  const searchParams = new URLSearchParams(params);

  return `/api/reports/export?${searchParams.toString()}`;
}
