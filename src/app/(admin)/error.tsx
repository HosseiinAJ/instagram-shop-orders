"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

type AdminErrorProps = {
  error: Error;
  reset: () => void;
};

export default function AdminError({ error, reset }: AdminErrorProps) {
  return (
    <section className="rounded-[2rem] border border-destructive/20 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-[1.35rem] bg-accent-soft text-destructive shadow-soft">
          <AlertTriangle aria-hidden="true" size={22} strokeWidth={2} />
        </span>
        <div>
          <h1 className="text-xl font-extrabold text-foreground">خطا در نمایش اطلاعات</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
            بارگذاری این بخش کامل نشد. دوباره تلاش کنید یا چند لحظه بعد صفحه را باز کنید.
          </p>
          <p className="mt-2 text-xs font-semibold text-muted">{error.message}</p>
          <button
            className="mt-5 inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/25"
            onClick={reset}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={17} strokeWidth={2} />
            تلاش دوباره
          </button>
        </div>
      </div>
    </section>
  );
}
