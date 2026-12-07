import Link from "next/link";
import type { OrderStatus } from "@/generated/prisma/client";
import { orderItemsToRows } from "@/lib/order-form-values";
import { SelectBox } from "../../_components/select-box";
import { formatRial, itemsToText, orderStatusOptions } from "../_lib/order-ui";
import {
  type OrderItemRowValue,
  OrderItemsEditor,
  type OrderProductOption,
} from "./order-items-editor";
import { OrderSubmitButton } from "./order-submit-button";

type OrderFormValues = {
  address?: string | null;
  customerFullName?: string | null;
  customerPhone?: string | null;
  itemRows?: OrderItemRowValue[];
  itemsText?: string | null;
  notes?: string | null;
  shippingCost?: string | null;
  status?: OrderStatus;
  totalAmount?: string | null;
  trackingCode?: string | null;
};

type OrderFormProps = {
  action: (formData: FormData) => Promise<void>;
  error?: string;
  mode: "create" | "edit";
  products: OrderProductOption[];
  submitLabel: string;
  values?: OrderFormValues;
};

function itemsTextToRows(itemsText?: string | null): OrderItemRowValue[] {
  if (!itemsText) {
    return [];
  }

  return itemsText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [productName, quantity = "1", unitPrice = ""] = line
        .split("|")
        .map((part) => part.trim());

      return {
        productId: null,
        productName,
        quantity,
        unitPrice,
      };
    });
}

export function OrderForm({ action, error, mode, products, submitLabel, values }: OrderFormProps) {
  return (
    <form action={action} className="grid gap-5">
      {error ? (
        <div
          className="rounded-[1.35rem] border border-destructive/20 bg-accent-soft/70 px-4 py-3 text-sm font-bold leading-7 text-destructive"
          role="alert"
        >
          {getOrderFormErrorMessage(error)}
        </div>
      ) : null}

      <section className="rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-panel backdrop-blur-2xl">
        <h1 className="text-2xl font-extrabold text-foreground">
          {mode === "create" ? "ثبت سفارش جدید" : "ویرایش سفارش"}
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          اطلاعات مشتری و آیتم‌های سفارش را وارد کنید. اگر شماره تماس قبلا ثبت شده باشد، همان مشتری
          استفاده می‌شود.
        </p>
      </section>

      <section className="grid gap-4 rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-soft backdrop-blur-2xl lg:grid-cols-2">
        <label className="block">
          <span className="text-sm font-bold text-foreground">نام کامل مشتری</span>
          <input
            className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
            defaultValue={values?.customerFullName ?? ""}
            name="customerFullName"
            required
          />
        </label>

        <label className="block">
          <span className="text-sm font-bold text-foreground">شماره تماس</span>
          <input
            className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-left text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
            defaultValue={values?.customerPhone ?? ""}
            dir="ltr"
            inputMode="tel"
            name="customerPhone"
            placeholder="09120000000"
            required
            type="tel"
          />
        </label>

        <label className="block lg:col-span-2">
          <span className="text-sm font-bold text-foreground">آدرس</span>
          <textarea
            className="mt-2 min-h-28 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
            defaultValue={values?.address ?? ""}
            name="address"
            required
          />
        </label>
      </section>

      <OrderItemsEditor
        initialItems={values?.itemRows ?? itemsTextToRows(values?.itemsText)}
        products={products}
      />

      <section className="grid gap-4 rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-soft backdrop-blur-2xl md:grid-cols-2 xl:grid-cols-3">
        <label className="block">
          <span className="text-sm font-bold text-foreground">هزینه ارسال</span>
          <input
            className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-left text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
            defaultValue={values?.shippingCost ?? "0"}
            dir="ltr"
            inputMode="decimal"
            min="0"
            name="shippingCost"
            step="1"
            type="number"
          />
        </label>

        <SelectBox
          id="orderStatus"
          isClearable={false}
          label="وضعیت"
          menuPlacement="auto"
          name="status"
          options={orderStatusOptions}
          value={values?.status}
        />

        <label className="block">
          <span className="text-sm font-bold text-foreground">کد رهگیری</span>
          <input
            className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-left text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
            defaultValue={values?.trackingCode ?? ""}
            dir="ltr"
            name="trackingCode"
          />
        </label>

        <label className="block md:col-span-2 xl:col-span-3">
          <span className="text-sm font-bold text-foreground">یادداشت</span>
          <textarea
            className="mt-2 min-h-28 w-full rounded-[1.35rem] border-white/80 bg-white/75 text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
            defaultValue={values?.notes ?? ""}
            name="notes"
          />
        </label>

        <p className="rounded-[1.25rem] border border-primary/10 bg-primary-soft px-4 py-3 text-sm font-bold leading-7 text-primary md:col-span-2 xl:col-span-3">
          مبلغ نهایی از جمع قیمت محصولات و هزینه ارسال محاسبه می‌شود و قابل تغییر دستی نیست.
        </p>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/80 bg-white/75 px-5 py-3 text-sm font-extrabold text-foreground shadow-soft transition duration-200 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/15"
          href="/orders"
        >
          بازگشت
        </Link>
        <OrderSubmitButton label={submitLabel} />
      </div>
    </form>
  );
}

export function buildOrderFormValues(order: {
  address: string;
  customer: {
    fullName: string;
    phone: string;
  };
  items: Array<{
    productId?: string | null;
    productName: string;
    quantity: number;
    unitPrice: { toString(): string };
  }>;
  notes: string | null;
  shippingCost: { toString(): string };
  status: OrderStatus;
  totalAmount: { toString(): string };
  trackingCode: string | null;
}) {
  return {
    address: order.address,
    customerFullName: order.customer.fullName,
    customerPhone: order.customer.phone,
    itemRows: orderItemsToRows(order.items),
    itemsText: itemsToText(order.items),
    notes: order.notes,
    shippingCost: order.shippingCost.toString(),
    status: order.status,
    totalAmount: order.totalAmount.toString(),
    trackingCode: order.trackingCode,
  };
}

export function OrderAmountPreview({ value }: { value: string }) {
  return <span dir="rtl">{formatRial(value)}</span>;
}

function getOrderFormErrorMessage(error?: string) {
  switch (error) {
    case "stock":
      return "موجودی برخی از محصولات کافی نیست. تعداد یا محصول انتخابی را تغییر دهید.";
    default:
      return "اطلاعات سفارش کامل نیست. نام مشتری، شماره تماس، آدرس و حداقل یک آیتم لازم است.";
  }
}
