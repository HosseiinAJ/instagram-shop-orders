import {
  AtSign,
  CheckCircle2,
  CreditCard,
  MapPin,
  Phone,
  Save,
  Settings,
  UserRound,
} from "lucide-react";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { updateStoreSettingsAction } from "./actions";
import { LogoUploadPanel } from "./logo-upload-panel";

export const metadata: Metadata = {
  title: "تنظیمات",
  description: "تنظیمات فروشگاه و حساب کاربری.",
};

type SettingsPageProps = {
  searchParams: Promise<{
    error?: string;
    saved?: string;
  }>;
};

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const user = await requireUser();
  const params = await searchParams;

  if (!user.store) {
    throw new Error("Authenticated user does not have a store.");
  }

  return (
    <div className="grid gap-5">
      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
        <div className="flex items-start gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-[1.35rem] bg-primary-soft text-primary shadow-soft">
            <Settings aria-hidden="true" size={22} strokeWidth={2} />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground">تنظیمات فروشگاه</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
              اطلاعات پایه فروشگاه و مالک حساب را برای نمایش داخلی و پیام‌های سفارش نگهداری کنید.
            </p>
          </div>
        </div>
      </section>

      {params.saved ? (
        <div className="flex items-center gap-2 rounded-[1.35rem] border border-primary/15 bg-primary-soft px-4 py-3 text-sm font-extrabold text-primary shadow-soft">
          <CheckCircle2 aria-hidden="true" size={18} strokeWidth={2} />
          تغییرات ذخیره شد.
        </div>
      ) : null}

      {params.error ? (
        <div
          className="rounded-[1.35rem] border border-destructive/20 bg-accent-soft/70 px-4 py-3 text-sm font-bold leading-7 text-destructive"
          role="alert"
        >
          اطلاعات واردشده معتبر نیست. شماره کارت باید ۱۶ رقم باشد و فیلدهای الزامی را کامل کنید.
        </div>
      ) : null}

      <LogoUploadPanel initialLogoUrl={user.store.logoUrl} storeName={user.store.name} />

      <form action={updateStoreSettingsAction} className="grid gap-5">
        <section className="grid gap-4 rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-soft backdrop-blur-2xl md:grid-cols-2">
          <Field
            defaultValue={user.store.name}
            icon={Settings}
            label="نام فروشگاه"
            name="storeName"
            required
          />
          <Field
            defaultValue={user.fullName}
            icon={UserRound}
            label="نام مالک"
            name="ownerName"
            required
          />
          <Field
            defaultValue={user.store.phone ?? ""}
            dir="ltr"
            icon={Phone}
            inputMode="tel"
            label="شماره تماس"
            name="phone"
            placeholder="09120000000"
            type="tel"
          />
          <Field
            defaultValue={user.store.instagramHandle ?? ""}
            dir="ltr"
            icon={AtSign}
            label="نام کاربری اینستاگرام"
            name="instagramHandle"
            placeholder="test.shop"
          />
          <Field
            autoComplete="cc-number"
            defaultValue={user.store.cardNumber ?? ""}
            dir="ltr"
            icon={CreditCard}
            inputMode="numeric"
            label="شماره کارت برای پیام پرداخت"
            maxLength={19}
            name="cardNumber"
            placeholder="6037 0000 0000 0000"
          />
          <label className="block md:col-span-2">
            <span className="flex items-center gap-2 text-sm font-bold text-foreground">
              <MapPin aria-hidden="true" className="text-primary" size={17} strokeWidth={2} />
              آدرس
            </span>
            <textarea
              className="mt-2 min-h-28 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
              defaultValue={user.store.address ?? ""}
              name="address"
            />
          </label>
        </section>

        <div className="flex justify-end">
          <button
            className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/25"
            type="submit"
          >
            <Save aria-hidden="true" size={18} strokeWidth={2} />
            ذخیره تنظیمات
          </button>
        </div>
      </form>
    </div>
  );
}

type FieldProps = {
  autoComplete?: string;
  defaultValue: string;
  dir?: "ltr" | "rtl";
  icon: React.ComponentType<{ className?: string; size?: number; strokeWidth?: number }>;
  inputMode?: "decimal" | "email" | "numeric" | "search" | "tel" | "text" | "url";
  label: string;
  maxLength?: number;
  name: string;
  placeholder?: string;
  required?: boolean;
  type?: string;
};

function Field({
  autoComplete,
  defaultValue,
  dir,
  icon: Icon,
  inputMode,
  label,
  maxLength,
  name,
  placeholder,
  required,
  type = "text",
}: FieldProps) {
  return (
    <label className="block">
      <span className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Icon aria-hidden="true" className="text-primary" size={17} strokeWidth={2} />
        {label}
      </span>
      <input
        autoComplete={autoComplete}
        className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
        defaultValue={defaultValue}
        dir={dir}
        inputMode={inputMode}
        maxLength={maxLength}
        name={name}
        placeholder={placeholder}
        required={required}
        type={type}
      />
    </label>
  );
}
