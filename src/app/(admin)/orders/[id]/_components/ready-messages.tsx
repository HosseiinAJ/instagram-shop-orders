"use client";

import { CheckCircle2, Copy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { ReadyMessage } from "@/lib/ready-message";

type ReadyMessagesProps = {
  message: ReadyMessage;
};

export function ReadyMessages({ message }: ReadyMessagesProps) {
  const [copyState, setCopyState] = useState<"error" | "idle" | "success">("idle");

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message.body);
      setCopyState("success");
    } catch {
      setCopyState("error");
    }

    window.setTimeout(() => setCopyState("idle"), 2200);
  }

  return (
    <section className="relative rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-[1.25rem] bg-primary-soft text-primary shadow-soft">
          <Copy aria-hidden="true" size={20} strokeWidth={2} />
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-foreground">پیام آماده برای همین مرحله</h2>
          <p className="mt-2 text-sm leading-7 text-muted">
            پیام متناسب با وضعیت فعلی سفارش را کپی و برای مشتری ارسال کنید.
          </p>
        </div>
      </div>

      {message.needsCardNumber ? (
        <div className="mt-5 flex flex-col gap-3 rounded-[1.35rem] border border-warning/20 bg-surface-soft px-4 py-3 text-sm font-bold leading-7 text-warning sm:flex-row sm:items-center sm:justify-between">
          <span>برای کامل‌شدن پیام پرداخت، شماره کارت فروشگاه را ثبت کنید.</span>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-4 py-2 text-white focus:outline-none focus:ring-4 focus:ring-primary/20"
            href="/settings"
          >
            ثبت شماره کارت
          </Link>
        </div>
      ) : null}

      <div className="mt-5">
        <article className="rounded-[1.5rem] border border-border/70 bg-white/75 p-4 backdrop-blur-xl">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-extrabold text-foreground">{message.title}</h3>
            <button
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/25"
              onClick={copyMessage}
              type="button"
            >
              <Copy aria-hidden="true" size={17} strokeWidth={2} />
              کپی
            </button>
          </div>
          <p className="mt-4 whitespace-pre-line rounded-[1.25rem] bg-surface-soft/70 p-4 text-sm font-semibold leading-8 text-foreground">
            {message.body}
          </p>
        </article>
      </div>

      <div
        aria-live="polite"
        className={`pointer-events-none fixed bottom-5 left-5 z-50 inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-white shadow-panel transition duration-200 ${
          copyState === "error" ? "bg-destructive" : "bg-foreground"
        } ${copyState !== "idle" ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
        role="status"
      >
        <CheckCircle2 aria-hidden="true" size={18} strokeWidth={2} />
        {copyState === "error" ? "کپی پیام انجام نشد" : "پیام کپی شد"}
      </div>
    </section>
  );
}
