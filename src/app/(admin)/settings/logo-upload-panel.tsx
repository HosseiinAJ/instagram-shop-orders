"use client";

import { ImagePlus, LoaderCircle, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { BusinessLogo } from "@/components/business-logo";
import { MAX_STORE_LOGO_BYTES, STORE_LOGO_ACCEPT } from "@/lib/store-logo-file";
import { type StoreLogoActionState, updateStoreLogoAction } from "./actions";

type LogoUploadPanelProps = {
  initialLogoUrl: null | string;
  storeName: string;
};

export function LogoUploadPanel({ initialLogoUrl, storeName }: LogoUploadPanelProps) {
  const [state, formAction, pending] = useActionState(updateStoreLogoAction, {
    logoUrl: initialLogoUrl,
    message: "",
    status: "idle",
  } satisfies StoreLogoActionState);
  const [previewUrl, setPreviewUrl] = useState<string>();
  const [selectedFileName, setSelectedFileName] = useState("");
  const [clientError, setClientError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset();
      setSelectedFileName("");
      setPreviewUrl(undefined);
    }
  }, [state]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function selectFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setClientError("");

    if (!file) {
      setSelectedFileName("");
      setPreviewUrl(undefined);
      return;
    }

    if (file.type !== "image/png" && file.type !== "image/jpeg") {
      setClientError("فقط فایل PNG یا JPEG قابل انتخاب است.");
      setSelectedFileName("");
      setPreviewUrl(undefined);
      event.target.value = "";
      return;
    }

    if (file.size > MAX_STORE_LOGO_BYTES) {
      setClientError("حجم فایل نباید بیشتر از ۲ مگابایت باشد.");
      setSelectedFileName("");
      setPreviewUrl(undefined);
      event.target.value = "";
      return;
    }

    setSelectedFileName(file.name);
    setPreviewUrl(URL.createObjectURL(file));
  }

  const visibleLogoUrl = previewUrl ?? state.logoUrl;

  return (
    <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 backdrop-blur-2xl">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-[1.35rem] bg-primary-soft text-primary">
          <ImagePlus aria-hidden="true" size={22} strokeWidth={2} />
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-foreground">لوگوی کسب‌وکار</h2>
          <p className="mt-2 text-sm leading-7 text-muted">
            این لوگو در لینک عمومی سفارش و نسخه چاپی فاکتور مشتری نمایش داده می‌شود.
          </p>
        </div>
      </div>

      <form action={formAction} className="mt-5 grid gap-4 sm:grid-cols-[auto_1fr]" ref={formRef}>
        <BusinessLogo className="size-28" logoUrl={visibleLogoUrl ?? null} storeName={storeName} />

        <div className="grid content-start gap-3">
          <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-[1.35rem] border border-border bg-white px-4 py-3 transition hover:border-primary hover:bg-surface-soft focus-within:ring-4 focus-within:ring-primary/15">
            <span className="flex min-w-0 items-center gap-3">
              <UploadCloud
                aria-hidden="true"
                className="shrink-0 text-primary"
                size={20}
                strokeWidth={2}
              />
              <span className="truncate text-sm font-extrabold text-foreground">
                {selectedFileName || "انتخاب تصویر از دستگاه"}
              </span>
            </span>
            <span className="shrink-0 text-xs font-bold text-muted">PNG / JPEG</span>
            <input
              accept={STORE_LOGO_ACCEPT}
              className="sr-only"
              disabled={pending}
              name="logo"
              onChange={selectFile}
              type="file"
            />
          </label>

          <p className="text-xs font-semibold leading-6 text-muted">
            حداکثر حجم فایل ۲ مگابایت است. SVG پذیرفته نمی‌شود.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-extrabold text-white transition hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/20"
              disabled={pending || !selectedFileName || Boolean(clientError)}
              name="intent"
              type="submit"
              value="upload"
            >
              {pending ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
              ) : state.logoUrl ? (
                <RefreshCw aria-hidden="true" size={17} strokeWidth={2} />
              ) : (
                <UploadCloud aria-hidden="true" size={17} strokeWidth={2} />
              )}
              {pending ? "در حال بارگذاری..." : state.logoUrl ? "تعویض لوگو" : "بارگذاری لوگو"}
            </button>

            {state.logoUrl ? (
              <button
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-destructive/25 bg-white px-4 py-2 text-sm font-extrabold text-destructive transition hover:bg-accent-soft focus:outline-none focus:ring-4 focus:ring-destructive/15"
                disabled={pending}
                name="intent"
                type="submit"
                value="remove"
              >
                <Trash2 aria-hidden="true" size={17} strokeWidth={2} />
                حذف لوگو
              </button>
            ) : null}
          </div>

          {clientError || state.message ? (
            <p
              aria-live="polite"
              className={`text-sm font-bold leading-7 ${clientError || state.status === "error" ? "text-destructive" : "text-success"}`}
              role="status"
            >
              {clientError || state.message}
            </p>
          ) : null}
        </div>
      </form>
    </section>
  );
}
