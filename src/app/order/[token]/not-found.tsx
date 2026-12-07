import { Link2Off } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: "لینک سفارش در دسترس نیست",
};

export default function PublicOrderNotFound() {
  return (
    <main className="public-order-page grid h-dvh place-items-center overflow-y-auto px-4 py-8">
      <section className="w-full max-w-md rounded-[2rem] border border-white/90 bg-white/90 p-6 text-center sm:p-8">
        <span className="mx-auto grid size-16 place-items-center rounded-[1.5rem] bg-accent-soft text-destructive">
          <Link2Off aria-hidden="true" size={28} strokeWidth={2} />
        </span>
        <h1 className="mt-5 text-xl font-extrabold text-foreground">این لینک در دسترس نیست</h1>
        <p className="mt-3 text-sm font-semibold leading-7 text-muted">
          لینک سفارش نامعتبر یا غیرفعال شده است. برای دریافت لینک تازه با فروشگاه تماس بگیرید.
        </p>
        <Link
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-extrabold text-white focus:outline-none focus:ring-4 focus:ring-primary/20"
          href="/"
        >
          بازگشت به PagePilot
        </Link>
      </section>
    </main>
  );
}
