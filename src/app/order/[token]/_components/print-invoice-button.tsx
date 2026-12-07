"use client";

import { Printer } from "lucide-react";

export function PrintInvoiceButton() {
  return (
    <button
      className="print-hidden inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white transition hover:bg-foreground focus:outline-none focus:ring-4 focus:ring-primary/20 sm:w-auto"
      onClick={() => window.print()}
      type="button"
    >
      <Printer aria-hidden="true" size={18} strokeWidth={2} />
      چاپ یا ذخیره فاکتور
    </button>
  );
}
