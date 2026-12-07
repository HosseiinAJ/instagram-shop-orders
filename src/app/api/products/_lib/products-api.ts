import { NextResponse } from "next/server";
import type { Product } from "@/generated/prisma/client";
import { getStoreApiContext } from "@/lib/authorization";
import {
  INPUT_LIMITS,
  isRecord,
  MAX_MONEY_AMOUNT,
  parseLimitedJsonBody,
  readRequiredText,
} from "@/lib/input-validation";

type ProductPayload = {
  isActive: boolean;
  lowStockThreshold: number | null;
  name: string;
  price: string;
  stock: number;
};

export function jsonError(message: string, status: number, fields?: Record<string, string>) {
  return NextResponse.json(
    {
      error: {
        fields,
        message,
      },
    },
    { status },
  );
}

export function jsonData<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export async function getAuthenticatedStoreId() {
  const auth = await getStoreApiContext();
  if (!auth.context) {
    return {
      response: jsonError(
        auth.status === 401
          ? "برای انجام این درخواست باید وارد شوید."
          : "دسترسی مالک فروشگاه لازم است.",
        auth.status,
      ),
      storeId: null,
    };
  }

  return {
    response: null,
    storeId: auth.context.storeId,
  };
}

export async function parseJsonBody(request: Request) {
  return parseLimitedJsonBody(request);
}

export function validateProductPayload(payload: unknown) {
  const errors: Record<string, string> = {};

  if (!isRecord(payload)) {
    return {
      errors: {
        body: "بدنه درخواست باید یک شیء JSON معتبر باشد.",
      },
      ok: false as const,
    };
  }

  const name = readRequiredText(
    payload.name,
    "name",
    "نام محصول",
    INPUT_LIMITS.productName,
    errors,
  );
  const price = readMoney(payload.price, "price", errors);
  const stock = readRequiredStock(payload.stock, errors);
  const lowStockThreshold = readOptionalStockThreshold(payload.lowStockThreshold, errors);
  const isActive = typeof payload.isActive === "boolean" ? payload.isActive : true;

  if (Object.keys(errors).length > 0) {
    return {
      errors,
      ok: false as const,
    };
  }

  return {
    data: {
      isActive,
      lowStockThreshold,
      name,
      price,
      stock,
    } satisfies ProductPayload,
    ok: true as const,
  };
}

export function serializeProduct(product: Product) {
  return {
    createdAt: product.createdAt.toISOString(),
    id: product.id,
    isActive: product.isActive,
    lowStockThreshold: product.lowStockThreshold,
    name: product.name,
    price: product.price.toString(),
    stock: product.stock,
    storeId: product.storeId,
    updatedAt: product.updatedAt.toISOString(),
  };
}

function readMoney(value: unknown, field: string, errors: Record<string, string>) {
  const stringValue = typeof value === "number" || typeof value === "string" ? String(value) : "";
  const numberValue = Number(stringValue);

  if (!Number.isFinite(numberValue) || numberValue < 0 || numberValue > MAX_MONEY_AMOUNT) {
    errors[field] = `قیمت باید یک عدد معتبر بین ۰ و ${MAX_MONEY_AMOUNT} باشد.`;
    return "0.00";
  }

  return numberValue.toFixed(2);
}

function readRequiredStock(value: unknown, errors: Record<string, string>) {
  if (value === undefined || value === null || value === "") {
    errors.stock = "موجودی باید یک عدد صحیح نامنفی باشد.";
    return 0;
  }

  const numberValue = Number(value);

  if (!Number.isInteger(numberValue) || numberValue < 0) {
    errors.stock = "موجودی باید یک عدد صحیح نامنفی باشد.";
    return 0;
  }

  return numberValue;
}

function readOptionalStockThreshold(value: unknown, errors: Record<string, string>) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const numberValue = Number(value);

  if (!Number.isInteger(numberValue) || numberValue < 0) {
    errors.lowStockThreshold = "آستانه کم‌موجودی باید یک عدد صحیح نامنفی باشد.";
    return null;
  }

  return numberValue;
}
