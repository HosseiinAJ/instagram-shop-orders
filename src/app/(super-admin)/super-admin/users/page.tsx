import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { UserRole } from "@/generated/prisma/client";
import { formatJalaliDisplayDate } from "@/lib/jalali-date";
import { prisma } from "@/lib/prisma";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim() ?? "";
  const users = await prisma.user.findMany({
    include: { store: true },
    orderBy: { createdAt: "desc" },
    where: {
      role: UserRole.STORE_OWNER,
      ...(q
        ? {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
              { store: { is: { name: { contains: q, mode: "insensitive" } } } },
            ],
          }
        : {}),
    },
  });
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">کاربران و فروشگاه‌ها</h1>
          <p className="mt-2 text-muted">حساب‌های فروشگاهی را جست‌وجو و مدیریت کنید.</p>
        </div>
        <Link
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 font-extrabold text-white"
          href="/super-admin/users/new"
        >
          <Plus size={18} />
          کاربر جدید
        </Link>
      </header>
      <form className="relative max-w-2xl">
        <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-muted" size={19} />
        <input
          aria-label="جست‌وجوی کاربران"
          className="min-h-12 w-full rounded-full border border-border bg-white/80 pr-12 pl-5 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          defaultValue={q}
          name="q"
          placeholder="نام، ایمیل، تلفن یا نام فروشگاه"
        />
      </form>
      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/75 backdrop-blur-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-right">
            <thead>
              <tr className="text-sm text-muted">
                <th className="p-4">کاربر</th>
                <th className="p-4">تلفن</th>
                <th className="p-4">فروشگاه</th>
                <th className="p-4">نقش</th>
                <th className="p-4">وضعیت</th>
                <th className="p-4">تاریخ عضویت</th>
                <th className="p-4">
                  <span className="sr-only">عملیات</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr className="border-t border-border/60" key={user.id}>
                  <td className="p-4">
                    <p className="font-extrabold">{user.fullName}</p>
                    <p className="mt-1 text-sm text-muted" dir="ltr">
                      {user.email}
                    </p>
                  </td>
                  <td className="p-4" dir="ltr">
                    {user.phone ?? user.store?.phone ?? "—"}
                  </td>
                  <td className="p-4 font-bold">{user.store?.name ?? "—"}</td>
                  <td className="p-4">مالک فروشگاه</td>
                  <td className="p-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-extrabold ${user.isActive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}
                    >
                      {user.isActive ? "فعال" : "غیرفعال"}
                    </span>
                  </td>
                  <td className="p-4 text-sm">{formatJalaliDisplayDate(user.createdAt)}</td>
                  <td className="p-4">
                    <Link
                      className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-bold hover:bg-primary-soft"
                      href={`/super-admin/users/${user.id}`}
                    >
                      مشاهده
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {users.length === 0 ? (
          <p className="p-10 text-center font-bold text-muted">کاربری با این مشخصات پیدا نشد.</p>
        ) : null}
      </section>
    </div>
  );
}
