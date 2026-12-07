import { ArrowLeft, CircleCheck, Store, UserRoundCheck, UsersRound } from "lucide-react";
import Link from "next/link";
import { UserRole } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export default async function Page() {
  const [owners, active, stores] = await prisma.$transaction([
    prisma.user.count({ where: { role: UserRole.STORE_OWNER } }),
    prisma.user.count({ where: { isActive: true, role: UserRole.STORE_OWNER } }),
    prisma.store.count(),
  ]);
  const cards = [
    { label: "کاربران فروشگاهی", value: owners, icon: UsersRound },
    { label: "کاربران فعال", value: active, icon: CircleCheck },
    { label: "فروشگاه‌ها", value: stores, icon: Store },
  ];
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-accent">کنترل امن و متمرکز</p>
          <h1 className="mt-2 text-3xl font-extrabold">نمای کلی مدیریت کل</h1>
          <p className="mt-2 text-muted">وضعیت کاربران و فروشگاه‌ها را در یک نگاه ببینید.</p>
        </div>
        <Link
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 font-extrabold text-white"
          href="/super-admin/users/new"
        >
          <UserRoundCheck size={18} />
          کاربر جدید
        </Link>
      </header>
      <section className="grid gap-4 sm:grid-cols-3">
        {cards.map(({ icon: Icon, label, value }) => (
          <article
            className="rounded-[2rem] border border-white/80 bg-white/75 p-5 backdrop-blur-2xl"
            key={label}
          >
            <span className="grid size-11 place-items-center rounded-2xl bg-primary-soft text-primary">
              <Icon size={20} />
            </span>
            <p className="mt-5 text-3xl font-extrabold tabular-nums">
              {value.toLocaleString("fa-IR")}
            </p>
            <p className="mt-1 font-bold text-muted">{label}</p>
          </article>
        ))}
      </section>
      <Link
        className="flex min-h-20 items-center justify-between rounded-[2rem] border border-border/70 bg-white/70 px-6 font-extrabold hover:bg-white/85"
        href="/super-admin/users"
      >
        <span>مدیریت کاربران و فروشگاه‌ها</span>
        <ArrowLeft size={20} />
      </Link>
    </div>
  );
}
