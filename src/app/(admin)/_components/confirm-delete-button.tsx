"use client";

import { AlertTriangle, Archive, Trash2, X } from "lucide-react";
import { useState } from "react";
import { createPortal, useFormStatus } from "react-dom";

type ConfirmDeleteButtonProps = {
  action: () => Promise<void>;
  buttonClassName?: string;
  buttonLabel?: string;
  description: string;
  mode?: "archive" | "delete";
  title: string;
};

export function ConfirmDeleteButton({
  action,
  buttonClassName,
  buttonLabel,
  description,
  mode = "delete",
  title,
}: ConfirmDeleteButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ActionIcon = mode === "archive" ? Archive : Trash2;

  return (
    <>
      <button
        aria-label={buttonLabel ?? title}
        className={
          buttonClassName ??
          "inline-grid size-11 cursor-pointer place-items-center rounded-full border border-destructive/20 bg-white/78 text-destructive shadow-soft transition duration-200 hover:-translate-y-0.5 hover:bg-accent-soft focus:outline-none focus:ring-4 focus:ring-destructive/20"
        }
        onClick={() => setIsOpen(true)}
        type="button"
      >
        <ActionIcon aria-hidden="true" size={18} strokeWidth={2} />
        {buttonLabel ? <span>{buttonLabel}</span> : null}
      </button>

      {isOpen
        ? createPortal(
            <div
              aria-modal="true"
              className="fixed inset-0 z-[100] grid place-items-center bg-foreground/38 px-4 py-6 backdrop-blur-md"
              role="dialog"
            >
              <div className="w-full max-w-md overflow-hidden rounded-[2.25rem] border border-white/90 bg-white/95 p-5 shadow-panel">
                <div
                  className={`pointer-events-none mx-auto -mt-5 mb-5 h-px w-4/5 bg-gradient-to-l from-transparent to-transparent ${mode === "archive" ? "via-warning/35" : "via-destructive/35"}`}
                />
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={`grid size-11 shrink-0 place-items-center rounded-[1.25rem] shadow-soft ${mode === "archive" ? "bg-primary-soft text-warning" : "bg-accent-soft text-destructive"}`}
                    >
                      <AlertTriangle aria-hidden="true" size={20} strokeWidth={2} />
                    </span>
                    <div>
                      <h2 className="text-lg font-extrabold text-foreground">{title}</h2>
                      <p className="mt-2 text-sm leading-7 text-muted">{description}</p>
                    </div>
                  </div>
                  <button
                    aria-label="بستن"
                    className="inline-grid size-10 cursor-pointer place-items-center rounded-full bg-surface-soft text-muted transition duration-200 hover:bg-white hover:text-foreground focus:outline-none focus:ring-4 focus:ring-primary/15"
                    onClick={() => setIsOpen(false)}
                    type="button"
                  >
                    <X aria-hidden="true" size={18} strokeWidth={2} />
                  </button>
                </div>

                <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-white/90 bg-white px-5 py-2 text-sm font-extrabold text-foreground shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/15"
                    onClick={() => setIsOpen(false)}
                    type="button"
                  >
                    انصراف
                  </button>
                  <form action={action}>
                    <ConfirmSubmitButton mode={mode} />
                  </form>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function ConfirmSubmitButton({ mode }: { mode: "archive" | "delete" }) {
  const { pending } = useFormStatus();
  const isArchive = mode === "archive";
  const ActionIcon = isArchive ? Archive : Trash2;

  return (
    <button
      className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-extrabold text-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:bg-foreground focus:outline-none focus:ring-4 sm:w-auto ${isArchive ? "bg-warning focus:ring-warning/20" : "bg-destructive focus:ring-destructive/20"}`}
      disabled={pending}
      type="submit"
    >
      <ActionIcon aria-hidden="true" size={17} strokeWidth={2} />
      {pending
        ? isArchive
          ? "در حال بایگانی..."
          : "در حال حذف..."
        : isArchive
          ? "بایگانی"
          : "حذف"}
    </button>
  );
}
