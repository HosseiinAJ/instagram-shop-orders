"use client";

import { CheckCircle2, Copy, ExternalLink, Link2, Link2Off, LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import {
  createPublicOrderLinkAction,
  disablePublicOrderLinkAction,
  type PublicLinkActionResult,
} from "../public-link-actions";

type PublicOrderLinkCardProps = {
  initialActive: boolean;
  orderId: string;
};

export function PublicOrderLinkCard({ initialActive, orderId }: PublicOrderLinkCardProps) {
  const [active, setActive] = useState(initialActive);
  const [publicUrl, setPublicUrl] = useState<string>();
  const [feedback, setFeedback] = useState<PublicLinkActionResult>();
  const [copyState, setCopyState] = useState<"error" | "idle" | "success">("idle");
  const [pending, startTransition] = useTransition();

  function createLink() {
    startTransition(async () => {
      const result = await createPublicOrderLinkAction(orderId);
      setFeedback(result);
      if (result.ok && result.url) {
        setActive(true);
        setPublicUrl(result.url);
      }
    });
  }

  function disableLink() {
    startTransition(async () => {
      const result = await disablePublicOrderLinkAction(orderId);
      setFeedback(result);
      if (result.ok) {
        setActive(false);
        setPublicUrl(undefined);
      }
    });
  }

  async function copyLink() {
    if (!publicUrl) return;

    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopyState("success");
    } catch {
      setCopyState("error");
    }

    window.setTimeout(() => setCopyState("idle"), 2200);
  }

  return (
    <section className="rounded-[2rem] border border-primary/15 bg-primary-soft/45 p-5 backdrop-blur-2xl">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-[1.25rem] bg-primary text-white">
            <Link2 aria-hidden="true" size={20} strokeWidth={2} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-foreground">لینک مشتری و فاکتور</h2>
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                  active ? "bg-success/10 text-success" : "bg-white/80 text-muted"
                }`}
              >
                {active ? "فعال" : "غیرفعال"}
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
              مشتری بدون ورود می‌تواند وضعیت سفارش و فاکتور امن خود را ببیند؛ شماره تماس و آدرس او
              نمایش داده نمی‌شود.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {publicUrl ? (
            <>
              <a
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary/25 bg-white px-4 py-2 text-sm font-extrabold text-primary transition hover:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
                href={publicUrl}
                rel="noreferrer"
                target="_blank"
              >
                <ExternalLink aria-hidden="true" size={17} strokeWidth={2} />
                مشاهده
              </a>
              <button
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-extrabold text-white transition hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/20"
                disabled={pending}
                onClick={copyLink}
                type="button"
              >
                <Copy aria-hidden="true" size={17} strokeWidth={2} />
                کپی لینک
              </button>
            </>
          ) : null}

          {active ? (
            <button
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-destructive/25 bg-white px-4 py-2 text-sm font-extrabold text-destructive transition hover:bg-accent-soft focus:outline-none focus:ring-4 focus:ring-destructive/15"
              disabled={pending}
              onClick={disableLink}
              type="button"
            >
              {pending ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
              ) : (
                <Link2Off aria-hidden="true" size={17} strokeWidth={2} />
              )}
              غیرفعال‌کردن
            </button>
          ) : (
            <button
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-extrabold text-white transition hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/20"
              disabled={pending}
              onClick={createLink}
              type="button"
            >
              {pending ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
              ) : (
                <Link2 aria-hidden="true" size={17} strokeWidth={2} />
              )}
              {pending ? "در حال ساخت..." : "ساخت لینک عمومی"}
            </button>
          )}
        </div>
      </div>

      {publicUrl ? (
        <div className="mt-4 rounded-[1.25rem] border border-primary/15 bg-white/80 p-3">
          <p className="text-xs font-bold leading-6 text-muted">
            این آدرس فقط همین‌جا و هنگام ساخت نمایش داده می‌شود؛ آن را اکنون کپی کنید.
          </p>
          <p
            className="mt-1 overflow-x-auto whitespace-nowrap text-left text-xs font-bold text-foreground"
            dir="ltr"
          >
            {publicUrl}
          </p>
        </div>
      ) : active ? (
        <p className="mt-4 rounded-[1.25rem] border border-border/70 bg-white/65 px-4 py-3 text-xs font-bold leading-6 text-muted">
          به‌دلیل نگهداری‌نشدن توکن خام، لینک قدیمی دوباره قابل نمایش نیست. اگر آن را ندارید، لینک
          فعلی را غیرفعال و یک لینک تازه بسازید.
        </p>
      ) : null}

      {feedback ? (
        <p
          aria-live="polite"
          className={`mt-4 text-sm font-bold leading-7 ${feedback.ok ? "text-success" : "text-destructive"}`}
          role="status"
        >
          {feedback.message}
        </p>
      ) : null}

      <div
        aria-live="polite"
        className={`pointer-events-none fixed bottom-5 left-5 z-50 inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-white transition ${
          copyState === "error" ? "bg-destructive" : "bg-foreground"
        } ${copyState === "idle" ? "translate-y-3 opacity-0" : "translate-y-0 opacity-100"}`}
        role="status"
      >
        <CheckCircle2 aria-hidden="true" size={18} strokeWidth={2} />
        {copyState === "error" ? "کپی لینک انجام نشد" : "لینک کپی شد"}
      </div>
    </section>
  );
}
