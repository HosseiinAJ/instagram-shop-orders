import {
  ArrowRight,
  ArrowUpLeft,
  Check,
  MessageCircleMore,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/app/_components/brand-logo";
import { UserRole } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "ورود",
  description: "ورود امن به پنل مدیریت سفارش‌های فروشگاه اینستاگرامی.",
};

const errorMessages: Record<string, string> = {
  invalid: "امکان ورود وجود ندارد. اطلاعات را بررسی کنید و کمی بعد دوباره تلاش کنید.",
};

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getCurrentUser();

  if (user) {
    redirect(user.role === UserRole.SUPER_ADMIN ? "/super-admin" : "/dashboard");
  }

  const params = await searchParams;
  const errorMessage = params.error ? errorMessages[params.error] : undefined;

  return (
    <main className="login-page relative h-dvh overflow-x-hidden overflow-y-auto px-4 py-5 text-foreground sm:px-6 sm:py-7">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <span className="login-wash login-wash-one" />
        <span className="login-wash login-wash-two" />
      </div>

      <section className="relative mx-auto grid min-h-[calc(100dvh-2.5rem)] w-full max-w-[86rem] overflow-hidden rounded-[2.25rem] border border-white/80 bg-surface/76 backdrop-blur-2xl lg:grid-cols-[minmax(0,1.18fr)_27rem]">
        <div className="login-story relative hidden overflow-hidden bg-primary p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <span className="story-ring story-ring-one" />
            <span className="story-ring story-ring-two" />
          </div>

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-sm font-bold text-white/90 backdrop-blur-xl">
              <Sparkles aria-hidden="true" className="text-accent-soft" size={17} strokeWidth={2} />
              جریان ساده‌تر برای فروش روزانه
            </div>
            <h1 className="mt-8 max-w-2xl text-5xl font-extrabold leading-[1.25] xl:text-6xl">
              از دایرکت شلوغ
              <span className="mt-1 block text-accent-soft">تا سفارشِ مرتب.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-white/66">
              سفارش، مشتری و ارسال را در یک جریان روشن ببینید؛ بدون کاغذهای پراکنده و پیام‌هایی که
              بین دایرکت‌ها گم می‌شوند.
            </p>
          </div>

          <div className="relative z-10 mt-10 grid grid-cols-[minmax(0,1fr)_11rem] items-end gap-4 xl:grid-cols-[minmax(0,1fr)_13rem]">
            <div className="login-preview rounded-[2rem] border border-white/14 bg-white/10 p-5 backdrop-blur-2xl">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-white/55">امروز در فروشگاه</p>
                  <p className="mt-1 text-lg font-extrabold">سفارش‌های تازه</p>
                </div>
                <span className="grid size-11 place-items-center rounded-[1rem] bg-accent text-white">
                  <ShoppingBag aria-hidden="true" size={20} strokeWidth={2} />
                </span>
              </div>

              <div className="mt-5 grid gap-2.5">
                {[
                  { name: "سارا احمدی", status: "آماده ارسال", amount: "۱٬۸۴۰٬۰۰۰" },
                  { name: "نیلوفر کریمی", status: "پرداخت شد", amount: "۹۶۰٬۰۰۰" },
                ].map((order) => (
                  <div
                    className="flex items-center justify-between gap-4 rounded-[1.15rem] bg-white/10 px-4 py-3"
                    key={order.name}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold">{order.name}</p>
                      <p className="mt-1 text-xs font-semibold text-accent-soft">{order.status}</p>
                    </div>
                    <p className="shrink-0 text-sm font-bold tabular-nums">{order.amount}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-3">
              <div className="rounded-[1.65rem] bg-accent p-5 text-white">
                <p className="text-3xl font-extrabold tabular-nums">۱۲</p>
                <p className="mt-1 text-xs font-bold text-white/78">سفارش امروز</p>
                <ArrowUpLeft aria-hidden="true" className="mt-4" size={19} strokeWidth={2} />
              </div>
              <div className="rounded-[1.65rem] border border-white/14 bg-white/10 p-4 backdrop-blur-xl">
                <div className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-full bg-white text-primary">
                    <Check aria-hidden="true" size={16} strokeWidth={2.5} />
                  </span>
                  <p className="text-xs font-extrabold leading-5">همه‌چیز سر جای خودش</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex items-center bg-surface/86 px-5 py-8 sm:px-9 lg:px-10">
          <div className="mx-auto w-full max-w-sm">
            <div className="flex items-center justify-between gap-4">
              <BrandLogo className="h-auto w-40 sm:w-44" priority />
              <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-2 text-xs font-extrabold text-primary">
                <ShieldCheck aria-hidden="true" size={16} strokeWidth={2} />
                ورود امن
              </span>
            </div>

            <p className="mt-9 text-sm font-extrabold text-accent">مدیریت سفارش‌های اینستاگرام</p>
            <h2 className="mt-2 text-4xl font-extrabold leading-tight text-foreground">
              خوش برگشتی.
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted">
              وارد شو و ادامه‌ی سفارش‌های فروشگاهت را از همان‌جایی که بود دنبال کن.
            </p>

            {errorMessage ? (
              <div
                className="mt-5 rounded-[1.25rem] border border-destructive/25 bg-accent-soft/65 px-4 py-3 text-sm font-bold leading-7 text-destructive"
                role="alert"
              >
                {errorMessage}
              </div>
            ) : null}

            <LoginForm />

            <div className="mt-7 border-t border-border/70 pt-5">
              <Link
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-primary/20 bg-white/65 px-4 py-2 text-sm font-extrabold text-primary transition duration-200 hover:border-primary/40 hover:bg-primary-soft focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
                href="/"
              >
                <ArrowRight aria-hidden="true" size={17} strokeWidth={2} />
                بازگشت به صفحه اصلی
              </Link>
              <div className="mt-4 flex items-center justify-center gap-4 text-xs font-bold text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <PackageCheck aria-hidden="true" size={15} strokeWidth={2} />
                  پیگیری ارسال
                </span>
                <span className="size-1 rounded-full bg-border" />
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircleMore aria-hidden="true" size={15} strokeWidth={2} />
                  پیام آماده
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
