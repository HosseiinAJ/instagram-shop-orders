import {
  createOrderForStore,
  getAuthenticatedStoreId,
  jsonData,
  jsonError,
  orderInclude,
  parseJsonBody,
  parseOrderFilters,
  serializeOrder,
  validateOrderPayload,
} from "@/app/api/orders/_lib/orders-api";
import { InventoryError } from "@/lib/inventory";
import { OrderPricingError } from "@/lib/order-pricing";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const orders = await prisma.order.findMany({
    include: orderInclude,
    orderBy: {
      createdAt: "desc",
    },
    where: parseOrderFilters(request, storeId),
  });

  return jsonData({
    orders: orders.map(serializeOrder),
  });
}

export async function POST(request: Request) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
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
    const order = await createOrderForStore(storeId, validation.data);

    return jsonData(
      {
        order: serializeOrder(order),
      },
      201,
    );
  } catch (error) {
    if (error instanceof OrderPricingError) {
      return jsonError("اطلاعات سفارش معتبر نیست.", 400, { [error.field]: error.message });
    }

    if (error instanceof InventoryError) {
      return jsonError("موجودی برخی از محصولات کافی نیست.", 409);
    }

    throw error;
  }
}
