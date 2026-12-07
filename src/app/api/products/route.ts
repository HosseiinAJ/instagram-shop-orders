import {
  getAuthenticatedStoreId,
  jsonData,
  jsonError,
  parseJsonBody,
  serializeProduct,
  validateProductPayload,
} from "@/app/api/products/_lib/products-api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const products = await prisma.product.findMany({
    orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
    where: {
      storeId,
    },
  });

  return jsonData({
    products: products.map(serializeProduct),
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

  const validation = validateProductPayload(payload.data);

  if (!validation.ok) {
    return jsonError("اطلاعات محصول معتبر نیست.", 400, validation.errors);
  }

  const product = await prisma.product.create({
    data: {
      isActive: validation.data.isActive,
      lowStockThreshold: validation.data.lowStockThreshold,
      name: validation.data.name,
      price: validation.data.price,
      stock: validation.data.stock,
      storeId,
    },
  });

  return jsonData(
    {
      product: serializeProduct(product),
    },
    201,
  );
}
