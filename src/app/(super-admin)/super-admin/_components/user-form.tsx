import { ArrowRight, Save } from "lucide-react";
import Link from "next/link";

type Values = {
  email?: string;
  fullName?: string;
  phone?: string | null;
  store?: {
    address: string | null;
    instagramHandle: string | null;
    name: string;
    phone: string | null;
  } | null;
};

export function UserForm({
  action,
  isNew,
  values = {},
}: {
  action: (data: FormData) => Promise<void>;
  isNew: boolean;
  values?: Values;
}) {
  const field =
    "min-h-12 w-full rounded-2xl border border-border bg-white/85 px-4 text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";
  return (
    <form
      action={action}
      className="space-y-6 rounded-[2rem] border border-white/80 bg-white/75 p-5 backdrop-blur-2xl sm:p-7"
    >
      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="mb-4 text-lg font-extrabold">اطلاعات کاربر</legend>
        <Field
          label="نام و نام خانوادگی"
          name="fullName"
          required
          value={values.fullName}
          className={field}
        />
        <Field
          label="ایمیل"
          name="email"
          required
          type="email"
          value={values.email}
          className={field}
        />
        <Field
          label="شماره تماس کاربر"
          name="phone"
          type="tel"
          value={values.phone}
          className={field}
        />
        {isNew ? (
          <Field
            label="رمز عبور اولیه"
            name="password"
            required
            type="password"
            hint="حداقل ۱۲ نویسه"
            minLength={12}
            className={field}
          />
        ) : null}
      </fieldset>
      <div className="h-px bg-border/70" />
      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="mb-4 text-lg font-extrabold">اطلاعات فروشگاه</legend>
        <Field
          label="نام فروشگاه"
          name="storeName"
          required
          value={values.store?.name}
          className={field}
        />
        <Field
          label="شماره تماس فروشگاه"
          name="storePhone"
          type="tel"
          value={values.store?.phone}
          className={field}
        />
        <Field
          label="شناسه اینستاگرام"
          name="storeInstagramHandle"
          value={values.store?.instagramHandle}
          className={field}
        />
        <Field
          label="آدرس فروشگاه"
          name="storeAddress"
          value={values.store?.address}
          className={field}
        />
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <button
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 font-extrabold text-white transition hover:opacity-90"
          type="submit"
        >
          <Save size={18} />
          {isNew ? "ساخت کاربر و فروشگاه" : "ذخیره تغییرات"}
        </button>
        <Link
          className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border bg-white/70 px-5 font-bold text-muted hover:text-foreground"
          href="/super-admin/users"
        >
          <ArrowRight size={18} />
          انصراف
        </Link>
      </div>
    </form>
  );
}

function Field({
  className,
  hint,
  label,
  minLength,
  name,
  required,
  type = "text",
  value,
}: {
  className: string;
  hint?: string;
  label: string;
  minLength?: number;
  name: string;
  required?: boolean;
  type?: string;
  value?: null | string;
}) {
  return (
    <label className="grid gap-2 text-sm font-extrabold">
      {label}
      {required ? <span className="sr-only"> الزامی</span> : null}
      <input
        autoComplete={type === "password" ? "new-password" : undefined}
        className={className}
        defaultValue={value ?? ""}
        minLength={minLength}
        name={name}
        required={required}
        type={type}
      />
      {hint ? <span className="text-xs font-medium text-muted">{hint}</span> : null}
    </label>
  );
}
