import {
  getAuthenticatedStoreId,
  jsonData,
  jsonError,
  parseJsonBody,
  serializeProduct,
  validateProductPayload,
} from "@/app/api/products/_lib/products-api";
import { prisma } from "@/lib/prisma";
import { archiveProductForStore } from "@/lib/product-lifecycle";

type ProductRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: Request, { params }: ProductRouteContext) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const { id } = await params;
  const product = await prisma.product.findFirst({
    where: {
      id,
      storeId,
    },
  });

  if (!product) {
    return jsonError("محصولی با این شناسه در فروشگاه شما پیدا نشد.", 404);
  }

  return jsonData({
    product: serializeProduct(product),
  });
}

export async function PUT(request: Request, { params }: ProductRouteContext) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const { id } = await params;
  const payload = await parseJsonBody(request);
  if (!payload.ok) {
    return jsonError(payload.message, payload.status, payload.errors);
  }

  const validation = validateProductPayload(payload.data);

  if (!validation.ok) {
    return jsonError("اطلاعات محصول معتبر نیست.", 400, validation.errors);
  }

  const existingProduct = await prisma.product.findFirst({
    select: {
      id: true,
    },
    where: {
      id_storeId: { id, storeId },
      storeId,
    },
  });

  if (!existingProduct) {
    return jsonError("محصولی با این شناسه در فروشگاه شما پیدا نشد.", 404);
  }

  const product = await prisma.product.update({
    data: {
      isActive: validation.data.isActive,
      lowStockThreshold: validation.data.lowStockThreshold,
      name: validation.data.name,
      price: validation.data.price,
      stock: validation.data.stock,
    },
    where: {
      id_storeId: { id, storeId },
    },
  });

  return jsonData({
    product: serializeProduct(product),
  });
}

export async function DELETE(_request: Request, { params }: ProductRouteContext) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const { id } = await params;
  const archived = await archiveProductForStore(id, storeId);

  if (!archived) {
    return jsonError("محصولی با این شناسه در فروشگاه شما پیدا نشد.", 404);
  }

  return jsonData({
    archived: true,
    id,
  });
}
