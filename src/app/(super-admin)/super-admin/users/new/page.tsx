import { UserForm } from "../../_components/user-form";
import { createUserAction } from "../../actions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const error = (await searchParams).error;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-bold text-accent">حساب فروشگاهی تازه</p>
        <h1 className="mt-2 text-3xl font-extrabold">ساخت کاربر و فروشگاه</h1>
        <p className="mt-2 text-muted">حساب مالک و فروشگاه وابسته در یک عملیات امن ساخته می‌شوند.</p>
      </header>
      {error ? (
        <p
          className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 font-bold text-destructive"
          role="alert"
        >
          فیلدهای الزامی را کامل و رمز عبور معتبر وارد کنید.
        </p>
      ) : null}
      <UserForm action={createUserAction} isNew />
    </div>
  );
}
