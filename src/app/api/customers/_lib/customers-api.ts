import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getStoreApiContext } from "@/lib/authorization";
import {
  INPUT_LIMITS,
  isRecord,
  parseLimitedJsonBody,
  readOptionalText,
  readRequiredPhone,
  readRequiredText,
} from "@/lib/input-validation";

type CustomerWithOrders = Prisma.CustomerGetPayload<{
  include: {
    orders: {
      select: {
        createdAt: true;
        id: true;
        totalAmount: true;
      };
    };
  };
}>;

type CustomerPayload = {
  address?: string;
  fullName: string;
  notes?: string;
  phone: string;
};

export const customerInclude = {
  orders: {
    orderBy: {
      createdAt: "desc",
    },
    select: {
      createdAt: true,
      id: true,
      totalAmount: true,
    },
  },
} satisfies Prisma.CustomerInclude;

export function jsonError(message: string, status: number, fields?: Record<string, string>) {
  return NextResponse.json(
    {
      error: {
        message,
        fields,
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
        auth.status === 401 ? "Authentication is required." : "Store-owner access is required.",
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

export function validateCustomerPayload(payload: unknown) {
  const errors: Record<string, string> = {};

  if (!isRecord(payload)) {
    return {
      errors: {
        body: "Request body must be a JSON object.",
      },
      ok: false as const,
    };
  }

  const fullName = readRequiredText(
    payload.fullName,
    "fullName",
    "نام مشتری",
    INPUT_LIMITS.name,
    errors,
  );
  const phone = readRequiredPhone(payload.phone, "phone", errors);
  const address = readOptionalText(
    payload.address,
    "address",
    "آدرس",
    INPUT_LIMITS.address,
    errors,
  );
  const notes = readOptionalText(payload.notes, "notes", "یادداشت", INPUT_LIMITS.notes, errors);

  if (Object.keys(errors).length > 0) {
    return {
      errors,
      ok: false as const,
    };
  }

  return {
    data: {
      address,
      fullName,
      notes,
      phone,
    } satisfies CustomerPayload,
    ok: true as const,
  };
}

export function serializeCustomer(customer: CustomerWithOrders) {
  const ordersCount = customer.orders.length;
  const totalSpent = customer.orders.reduce(
    (sum, order) => sum + Number(order.totalAmount.toString()),
    0,
  );
  const lastOrderDate = customer.orders[0]?.createdAt ?? null;

  return {
    address: customer.address,
    createdAt: customer.createdAt.toISOString(),
    fullName: customer.fullName,
    id: customer.id,
    lastOrderDate: lastOrderDate?.toISOString() ?? null,
    notes: customer.notes,
    ordersCount,
    phone: customer.phone,
    storeId: customer.storeId,
    totalSpent: totalSpent.toFixed(2),
    updatedAt: customer.updatedAt.toISOString(),
  };
}
