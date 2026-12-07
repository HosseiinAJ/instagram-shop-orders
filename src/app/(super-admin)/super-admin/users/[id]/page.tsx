import {
  CalendarDays,
  Edit3,
  KeyRound,
  Mail,
  Phone,
  Store,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserRole } from "@/generated/prisma/client";
import { formatJalaliDisplayDate } from "@/lib/jalali-date";
import { prisma } from "@/lib/prisma";
import { resetPasswordAction, toggleUserActiveAction } from "../../actions";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    created?: string;
    error?: string;
    passwordReset?: string;
    saved?: string;
  }>;
}) {
  const { id } = await params;
  const [query, user] = await Promise.all([
    searchParams,
    prisma.user.findFirst({ include: { store: true }, where: { id, role: UserRole.STORE_OWNER } }),
  ]);
  if (!user?.store) notFound();
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold">{user.fullName}</h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${user.isActive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}
            >
              {user.isActive ? "فعال" : "غیرفعال"}
            </span>
          </div>
          <p className="mt-2 text-muted">مالک {user.store.name}</p>
        </div>
        <Link
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 font-extrabold text-white"
          href={`/super-admin/users/${id}/edit`}
        >
          <Edit3 size={18} />
          ویرایش اطلاعات
        </Link>
      </header>
      {query.created || query.saved || query.passwordReset ? (
        <p aria-live="polite" className="rounded-2xl bg-success/10 p-4 font-bold text-success">
          تغییرات با موفقیت ذخیره شد.
        </p>
      ) : null}
      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-[2rem] border border-white/80 bg-white/75 p-6 backdrop-blur-2xl">
          <h2 className="text-lg font-extrabold">اطلاعات حساب</h2>
          <dl className="mt-5 grid gap-4">
            <Info icon={Mail} label="ایمیل" value={user.email} ltr />
            <Info icon={Phone} label="تلفن" value={user.phone ?? "ثبت نشده"} ltr />
            <Info
              icon={CalendarDays}
              label="تاریخ ساخت"
              value={formatJalaliDisplayDate(user.createdAt)}
            />
          </dl>
        </article>
        <article className="rounded-[2rem] border border-white/80 bg-white/75 p-6 backdrop-blur-2xl">
          <h2 className="text-lg font-extrabold">اطلاعات فروشگاه</h2>
          <dl className="mt-5 grid gap-4">
            <Info icon={Store} label="نام فروشگاه" value={user.store.name} />
            <Info icon={Phone} label="تلفن فروشگاه" value={user.store.phone ?? "ثبت نشده"} ltr />
            <Info
              icon={Store}
              label="اینستاگرام"
              value={user.store.instagramHandle ? `@${user.store.instagramHandle}` : "ثبت نشده"}
            />
          </dl>
        </article>
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <form
          action={toggleUserActiveAction.bind(null, id, !user.isActive)}
          className="rounded-[2rem] border border-border/70 bg-white/65 p-6"
        >
          <h2 className="font-extrabold">وضعیت دسترسی</h2>
          <p className="mt-2 text-sm leading-7 text-muted">
            با غیرفعال‌سازی، نشست‌های فعلی بسته و ورود بعدی مسدود می‌شود.
          </p>
          <button
            className={`mt-5 inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-extrabold ${user.isActive ? "border border-destructive/30 text-destructive" : "bg-success text-white"}`}
            type="submit"
          >
            {user.isActive ? <ToggleLeft size={20} /> : <ToggleRight size={20} />}
            {user.isActive ? "غیرفعال کردن" : "فعال کردن"}
          </button>
        </form>
        <form
          action={resetPasswordAction.bind(null, id)}
          className="rounded-[2rem] border border-border/70 bg-white/65 p-6"
        >
          <h2 className="font-extrabold">بازنشانی رمز عبور</h2>
          <p className="mt-2 text-sm leading-7 text-muted">
            رمز تازه حداقل ۱۲ نویسه باشد؛ همه نشست‌های کاربر بسته می‌شوند.
          </p>
          {query.error ? (
            <p className="mt-3 text-sm font-bold text-destructive" role="alert">
              رمز عبور کوتاه است.
            </p>
          ) : null}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              aria-label="رمز عبور جدید"
              autoComplete="new-password"
              className="min-h-12 flex-1 rounded-2xl border border-border bg-white px-4 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              minLength={12}
              name="password"
              required
              type="password"
            />
            <button
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 font-extrabold text-white"
              type="submit"
            >
              <KeyRound size={18} />
              ثبت رمز جدید
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function Info({
  icon: Icon,
  label,
  ltr,
  value,
}: {
  icon: typeof Mail;
  label: string;
  ltr?: boolean;
  value: string;
}) {
  return (
    <div className="flex gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Icon size={18} />
      </span>
      <div>
        <dt className="text-xs font-bold text-muted">{label}</dt>
        <dd className="mt-1 font-extrabold" dir={ltr ? "ltr" : undefined}>
          {value}
        </dd>
      </div>
    </div>
  );
}
