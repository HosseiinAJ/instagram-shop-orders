"use client";

import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

export type OrderItemRowValue = {
  productId?: string | null;
  productName: string;
  quantity: string;
  unitPrice: string;
};

export type OrderProductOption = {
  id: string;
  isActive: boolean;
  name: string;
  price: string;
  lowStockThreshold: number | null;
  stock: number;
};

type OrderItemsEditorProps = {
  initialItems: OrderItemRowValue[];
  products: OrderProductOption[];
};

type EditableOrderItemRow = OrderItemRowValue & {
  rowId: string;
};

function createRowId() {
  return globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
}

function formatRial(value: number | string) {
  const numberValue = Number(value.toString());

  if (!Number.isFinite(numberValue)) {
    return "۰ تومان";
  }

  return `${new Intl.NumberFormat("fa-IR").format(numberValue)} تومان`;
}

const emptyRow = (rowId = createRowId()): EditableOrderItemRow => ({
  productId: null,
  productName: "",
  quantity: "1",
  rowId,
  unitPrice: "",
});

function normalizeMoney(value: string) {
  const numberValue = Number(value);

  return Number.isFinite(numberValue) && numberValue >= 0 ? numberValue : 0;
}

function normalizeQuantity(value: string) {
  const numberValue = Number(value);

  return Number.isFinite(numberValue) && numberValue > 0 ? Math.trunc(numberValue) : 1;
}

function getProductLabel(product: OrderProductOption) {
  const stockLabel = product.stock === 0 ? "ناموجود" : `${formatStockCount(product.stock)} موجود`;

  return `${product.name} - ${stockLabel}`;
}

function getProductAvailability(product: OrderProductOption) {
  if (!product.isActive) {
    return {
      className: "bg-accent-soft text-destructive",
      label: "بایگانی‌شده",
    };
  }

  if (product.stock === 0) {
    return {
      className: "bg-accent-soft text-warning",
      label: "ناموجود",
    };
  }

  if (product.lowStockThreshold !== null && product.stock <= product.lowStockThreshold) {
    return {
      className: "bg-primary-soft text-warning",
      label: "کم‌موجودی",
    };
  }

  return {
    className: "bg-primary-soft text-primary",
    label: "آماده",
  };
}

function formatStockCount(value: number) {
  return new Intl.NumberFormat("fa-IR").format(value);
}

export function OrderItemsEditor({ initialItems, products }: OrderItemsEditorProps) {
  const [rows, setRows] = useState<EditableOrderItemRow[]>(
    initialItems.length > 0
      ? initialItems.map((item, index) => ({
          ...item,
          rowId: `initial-${index}`,
        }))
      : [emptyRow("initial-0")],
  );

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product] as const)),
    [products],
  );
  const productsByName = useMemo(
    () =>
      new Map(products.map((product) => [product.name.trim().toLocaleLowerCase("fa-IR"), product])),
    [products],
  );

  const itemsText = rows
    .map((row) => {
      const productName = row.productName.trim();

      if (!productName) {
        return "";
      }

      return `${productName} | ${normalizeQuantity(row.quantity)} | ${normalizeMoney(
        row.unitPrice,
      ).toFixed(2)}`;
    })
    .filter(Boolean)
    .join("\n");

  const orderTotal = rows.reduce(
    (sum, row) => sum + normalizeQuantity(row.quantity) * normalizeMoney(row.unitPrice),
    0,
  );

  function updateRow(index: number, nextRow: EditableOrderItemRow) {
    setRows((currentRows) =>
      currentRows.map((row, rowIndex) => (rowIndex === index ? nextRow : row)),
    );
  }

  function updateProductSelection(index: number, productId: string) {
    const product = productId ? productsById.get(productId) : null;

    updateRow(index, {
      ...rows[index],
      productId: product?.id ?? null,
      productName: product?.name ?? rows[index].productName,
      unitPrice: product ? product.price : rows[index].unitPrice,
    });
  }

  function updateProductName(index: number, productName: string) {
    const product = productsByName.get(productName.trim().toLocaleLowerCase("fa-IR"));

    updateRow(index, {
      ...rows[index],
      productId: product?.id ?? null,
      productName,
      unitPrice: product ? product.price : rows[index].unitPrice,
    });
  }

  function removeRow(index: number) {
    setRows((currentRows) =>
      currentRows.length === 1
        ? currentRows
        : currentRows.filter((_, rowIndex) => rowIndex !== index),
    );
  }

  return (
    <section className="grid gap-5 rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-soft backdrop-blur-2xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-extrabold text-foreground">محصولات سفارش</h2>
          <p className="mt-2 text-sm leading-7 text-muted">
            محصول را از فهرست انتخاب کنید. اگر نام تازه‌ای بنویسید، همان محصول با قیمت و موجودی این
            سفارش ساخته می‌شود.
          </p>
        </div>
        <div className="rounded-full border border-primary/10 bg-primary-soft px-4 py-2 text-sm font-extrabold text-primary">
          جمع آیتم‌ها: {formatRial(orderTotal)}
        </div>
      </div>

      <input name="itemsText" type="hidden" value={itemsText} />

      <div className="grid gap-3">
        {rows.map((row, index) => {
          const rowTotal = normalizeQuantity(row.quantity) * normalizeMoney(row.unitPrice);
          const selectedProduct = row.productId ? productsById.get(row.productId) : null;
          const availability = selectedProduct ? getProductAvailability(selectedProduct) : null;

          return (
            <div
              className="grid gap-3 rounded-[1.75rem] border border-border/60 bg-white/70 p-4 shadow-soft md:grid-cols-[minmax(18rem,1.3fr)_8rem_11rem_3rem]"
              key={row.rowId}
            >
              <div className="grid gap-3">
                <label className="block">
                  <span className="text-xs font-extrabold text-muted">انتخاب محصول</span>
                  <select
                    className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/85 text-foreground shadow-soft focus:border-primary focus:ring-primary"
                    name="itemProductId"
                    onChange={(event) => updateProductSelection(index, event.target.value)}
                    value={row.productId ?? ""}
                  >
                    <option value="">آیتم سفارشی</option>
                    {products.map((product) => (
                      <option
                        disabled={
                          (!product.isActive || product.stock === 0) && row.productId !== product.id
                        }
                        key={product.id}
                        value={product.id}
                      >
                        {getProductLabel(product)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-extrabold text-muted">نام محصول</span>
                  <input
                    className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/85 text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
                    name="itemProductName"
                    onChange={(event) => updateProductName(index, event.target.value)}
                    placeholder="انتخاب یا تایپ محصول"
                    required={index === 0}
                    value={row.productName}
                  />
                </label>

                {selectedProduct ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-muted">
                    <span>موجودی: {formatStockCount(selectedProduct.stock)}</span>
                    <span
                      className={`inline-flex min-h-8 items-center rounded-full px-3 py-1 ${availability?.className ?? ""}`}
                    >
                      {availability?.label}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs font-semibold text-muted">
                    این نام به‌عنوان محصول جدید ذخیره می‌شود.
                  </p>
                )}
              </div>

              <label className="block">
                <span className="text-xs font-extrabold text-muted">تعداد</span>
                <input
                  className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/85 text-left text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
                  dir="ltr"
                  inputMode="numeric"
                  min="1"
                  name="itemQuantity"
                  onChange={(event) =>
                    updateRow(index, {
                      ...row,
                      quantity: event.target.value,
                    })
                  }
                  required={index === 0}
                  type="number"
                  value={row.quantity}
                />
              </label>

              <label className="block">
                <span className="text-xs font-extrabold text-muted">قیمت واحد</span>
                <input
                  className="mt-2 min-h-12 w-full rounded-[1.35rem] border-white/80 bg-white/85 text-left text-foreground placeholder:text-muted/55 shadow-soft focus:border-primary focus:ring-primary"
                  dir="ltr"
                  inputMode="decimal"
                  min="0"
                  name="itemUnitPrice"
                  onChange={(event) =>
                    updateRow(index, {
                      ...row,
                      unitPrice: event.target.value,
                    })
                  }
                  placeholder="0"
                  readOnly={Boolean(selectedProduct)}
                  required={index === 0}
                  step="1"
                  type="number"
                  value={row.unitPrice}
                />
                {selectedProduct ? (
                  <span className="mt-2 block text-xs font-semibold text-muted">
                    قیمت از فهرست محصولات خوانده می‌شود.
                  </span>
                ) : null}
              </label>

              <div className="flex items-end gap-2 md:justify-end">
                <div className="flex min-h-12 flex-1 items-center justify-center rounded-[1.35rem] bg-surface-soft px-3 text-xs font-extrabold text-muted md:hidden">
                  جمع: {formatRial(rowTotal)}
                </div>
                <button
                  aria-label={`حذف ردیف محصول ${index + 1}`}
                  className="inline-grid size-12 shrink-0 cursor-pointer place-items-center rounded-full border border-destructive/15 bg-accent-soft/70 text-destructive shadow-soft transition duration-200 hover:border-destructive/35 hover:bg-accent-soft focus:outline-none focus:ring-4 focus:ring-destructive/15 disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={rows.length === 1}
                  onClick={() => removeRow(index)}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={18} strokeWidth={2} />
                </button>
              </div>

              <div className="hidden text-xs font-extrabold text-muted md:col-span-4 md:block">
                جمع ردیف: {formatRial(rowTotal)}
              </div>
            </div>
          );
        })}
      </div>

      <button
        className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-5 py-3 text-sm font-extrabold text-primary shadow-soft transition duration-200 hover:border-primary/40 hover:bg-white focus:outline-none focus:ring-4 focus:ring-primary/15 sm:w-auto"
        onClick={() => setRows((currentRows) => [...currentRows, emptyRow()])}
        type="button"
      >
        <Plus aria-hidden="true" size={18} strokeWidth={2} />
        افزودن محصول
      </button>
    </section>
  );
}
