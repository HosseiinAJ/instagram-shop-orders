import { NextResponse } from "next/server";
import { OrderStatus, type Prisma } from "@/generated/prisma/client";
import { getStoreApiContext } from "@/lib/authorization";
import { isRecord, parseLimitedJsonBody } from "@/lib/input-validation";
import {
  createOrderForStore,
  deleteOrderForStore,
  normalizeOrderWorkflowInput,
  type OrderWorkflowInput,
  orderInclude,
  replaceOrderForStore,
} from "@/lib/order-workflow";

export { createOrderForStore, deleteOrderForStore, orderInclude, replaceOrderForStore };

type OrderWithRelations = Prisma.OrderGetPayload<{
  include: typeof orderInclude;
}>;

type ValidationResult =
  | {
      data: OrderWorkflowInput;
      ok: true;
    }
  | {
      errors: Record<string, string>;
      ok: false;
    };

const orderStatuses = new Set<string>(Object.values(OrderStatus));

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

export function parseOrderFilters(request: Request, storeId: string): Prisma.OrderWhereInput {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim();
  const status = searchParams.get("status")?.trim();
  const dateFrom = parseDate(searchParams.get("dateFrom"), "start");
  const dateTo = parseDate(searchParams.get("dateTo"), "end");

  const where: Prisma.OrderWhereInput = {
    storeId,
  };

  if (search) {
    where.customer = {
      OR: [
        {
          fullName: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          phone: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    };
  }

  if (status && orderStatuses.has(status)) {
    where.status = status as OrderStatus;
  }

  if (dateFrom || dateTo) {
    where.createdAt = {
      ...(dateFrom ? { gte: dateFrom } : {}),
      ...(dateTo ? { lte: dateTo } : {}),
    };
  }

  return where;
}

export async function parseJsonBody(request: Request) {
  return parseLimitedJsonBody(request);
}

export function validateOrderPayload(payload: unknown): ValidationResult {
  if (!isRecord(payload)) {
    return {
      errors: {
        body: "بدنه درخواست باید یک شیء JSON معتبر باشد.",
      },
      ok: false,
    };
  }

  const customerPayload = isRecord(payload.customer) ? payload.customer : null;
  const customer = {
    address: readLooseString(customerPayload?.address),
    fullName: readLooseString(customerPayload?.fullName),
    notes: readLooseString(customerPayload?.notes),
    phone: readLooseString(customerPayload?.phone),
  };

  const rawItems = Array.isArray(payload.items) ? payload.items : null;

  const items =
    rawItems?.map((rawItem) => {
      const item = isRecord(rawItem) ? rawItem : {};
      const productId = readLooseString(item.productId);
      const quantity = item.quantity;
      const unitPrice = item.unitPrice;
      const productName = readLooseString(item.productName);

      return {
        productId,
        productName,
        quantity,
        unitPrice,
      };
    }) ?? [];

  const status = readLooseString(payload.status) ?? OrderStatus.NEW;
  const input = {
    address: readLooseString(payload.address) || customer.address,
    customer,
    items,
    notes: readLooseString(payload.notes),
    shippingCost: payload.shippingCost ?? 0,
    status,
    trackingCode: readLooseString(payload.trackingCode),
  };

  try {
    return {
      data: normalizeOrderWorkflowInput(input),
      ok: true,
    };
  } catch (error) {
    if (error instanceof Error && "fields" in error) {
      return {
        errors: error.fields as Record<string, string>,
        ok: false,
      };
    }

    throw error;
  }
}

export function serializeOrder(order: OrderWithRelations) {
  return {
    address: order.address,
    createdAt: order.createdAt.toISOString(),
    customer: {
      address: order.customer.address,
      fullName: order.customer.fullName,
      id: order.customer.id,
      notes: order.customer.notes,
      phone: order.customer.phone,
    },
    customerId: order.customerId,
    id: order.id,
    items: order.items.map((item) => ({
      id: item.id,
      product: item.product
        ? {
            id: item.product.id,
            isActive: item.product.isActive,
            lowStockThreshold: item.product.lowStockThreshold,
            name: item.product.name,
            price: item.product.price.toString(),
            stock: item.product.stock,
          }
        : null,
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      totalAmount: item.totalAmount.toString(),
      unitPrice: item.unitPrice.toString(),
    })),
    notes: order.notes,
    shippingCost: order.shippingCost.toString(),
    status: order.status,
    storeId: order.storeId,
    totalAmount: order.totalAmount.toString(),
    trackingCode: order.trackingCode,
    updatedAt: order.updatedAt.toISOString(),
  };
}

function readLooseString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function parseDate(value: string | null, mode: "end" | "start") {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  if (mode === "start" && value.length <= 10) {
    date.setHours(0, 0, 0, 0);
  }

  if (mode === "end" && value.length <= 10) {
    date.setHours(23, 59, 59, 999);
  }

  return date;
}
