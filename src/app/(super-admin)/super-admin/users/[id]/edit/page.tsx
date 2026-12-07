import { notFound } from "next/navigation";
import { UserRole } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { UserForm } from "../../../_components/user-form";
import { updateUserAction } from "../../../actions";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const [query, user] = await Promise.all([
    searchParams,
    prisma.user.findFirst({ include: { store: true }, where: { id, role: UserRole.STORE_OWNER } }),
  ]);
  if (!user?.store) notFound();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-bold text-accent">ویرایش حساب فروشگاهی</p>
        <h1 className="mt-2 text-3xl font-extrabold">{user.fullName}</h1>
        <p className="mt-2 text-muted">اطلاعات کاربر و فروشگاه را یک‌جا به‌روزرسانی کنید.</p>
      </header>
      {query.error ? (
        <p className="rounded-2xl bg-destructive/10 p-4 font-bold text-destructive" role="alert">
          اطلاعات واردشده معتبر نیست.
        </p>
      ) : null}
      <UserForm action={updateUserAction.bind(null, id)} isNew={false} values={user} />
    </div>
  );
}
