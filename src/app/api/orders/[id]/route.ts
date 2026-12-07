import {
  deleteOrderForStore,
  getAuthenticatedStoreId,
  jsonData,
  jsonError,
  orderInclude,
  parseJsonBody,
  replaceOrderForStore,
  serializeOrder,
  validateOrderPayload,
} from "@/app/api/orders/_lib/orders-api";
import { InventoryError } from "@/lib/inventory";
import { OrderPricingError } from "@/lib/order-pricing";
import { prisma } from "@/lib/prisma";

type OrderRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: Request, { params }: OrderRouteContext) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const { id } = await params;
  const order = await prisma.order.findFirst({
    include: orderInclude,
    where: {
      id,
      storeId,
    },
  });

  if (!order) {
    return jsonError("سفارش پیدا نشد.", 404);
  }

  return jsonData({
    order: serializeOrder(order),
  });
}

export async function PUT(request: Request, { params }: OrderRouteContext) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const { id } = await params;
  const existingOrder = await prisma.order.findFirst({
    select: {
      id: true,
    },
    where: {
      id,
      storeId,
    },
  });

  if (!existingOrder) {
    return jsonError("Order was not found.", 404);
  }

  const payload = await parseJsonBody(request);
  if (!payload.ok) {
    return jsonError(payload.message, payload.status, payload.errors);
  }

  const validation = validateOrderPayload(payload.data);

  if (!validation.ok) {
    return jsonError("اطلاعات سفارش معتبر نیست.", 400, validation.errors);
  }

  try {
    const order = await replaceOrderForStore(id, storeId, validation.data);

    return jsonData({
      order: serializeOrder(order),
    });
  } catch (error) {
    if (error instanceof OrderPricingError) {
      return jsonError("اطلاعات سفارش معتبر نیست.", 400, { [error.field]: error.message });
    }

    if (error instanceof InventoryError) {
      return jsonError("موجودی برخی از محصولات کافی نیست.", 409);
    }

    if (error instanceof Error && error.message === "Order was not found.") {
      return jsonError("سفارش پیدا نشد.", 404);
    }

    throw error;
  }
}

export async function DELETE(_request: Request, { params }: OrderRouteContext) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const { id } = await params;
  const deleted = await deleteOrderForStore(id, storeId);

  if (!deleted) {
    return jsonError("سفارش پیدا نشد.", 404);
  }

  return jsonData({
    deleted: true,
    id,
  });
}
