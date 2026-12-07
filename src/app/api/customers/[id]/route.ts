import {
  customerInclude,
  getAuthenticatedStoreId,
  jsonData,
  jsonError,
  parseJsonBody,
  serializeCustomer,
  validateCustomerPayload,
} from "@/app/api/customers/_lib/customers-api";
import { prisma } from "@/lib/prisma";

type CustomerRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: Request, { params }: CustomerRouteContext) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const { id } = await params;
  const customer = await prisma.customer.findFirst({
    include: customerInclude,
    where: {
      id,
      storeId,
    },
  });

  if (!customer) {
    return jsonError("مشتری پیدا نشد.", 404);
  }

  return jsonData({
    customer: serializeCustomer(customer),
  });
}

export async function PUT(request: Request, { params }: CustomerRouteContext) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const { id } = await params;
  const payload = await parseJsonBody(request);
  if (!payload.ok) {
    return jsonError(payload.message, payload.status, payload.errors);
  }

  const validation = validateCustomerPayload(payload.data);

  if (!validation.ok) {
    return jsonError("اطلاعات مشتری معتبر نیست.", 400, validation.errors);
  }

  const existingCustomer = await prisma.customer.findFirst({
    select: {
      id: true,
    },
    where: {
      id_storeId: { id, storeId },
      storeId,
    },
  });

  if (!existingCustomer) {
    return jsonError("مشتری پیدا نشد.", 404);
  }

  const phoneOwner = await prisma.customer.findUnique({
    where: {
      storeId_phone: {
        phone: validation.data.phone,
        storeId,
      },
    },
  });

  if (phoneOwner && phoneOwner.id !== id) {
    return jsonError("شماره تماس مشتری در این فروشگاه تکراری است.", 409, {
      phone: "شماره تماس باید در هر فروشگاه یکتا باشد.",
    });
  }

  const customer = await prisma.customer.update({
    data: {
      address: validation.data.address,
      fullName: validation.data.fullName,
      notes: validation.data.notes,
      phone: validation.data.phone,
    },
    include: customerInclude,
    where: {
      id_storeId: { id, storeId },
    },
  });

  return jsonData({
    customer: serializeCustomer(customer),
  });
}

export async function DELETE(_request: Request, { params }: CustomerRouteContext) {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const { id } = await params;
  const customer = await prisma.customer.findFirst({
    select: {
      _count: {
        select: {
          orders: true,
        },
      },
      id: true,
    },
    where: {
      id,
      storeId,
    },
  });

  if (!customer) {
    return jsonError("مشتری پیدا نشد.", 404);
  }

  if (customer._count.orders > 0) {
    return jsonError("این مشتری سفارش ثبت‌شده دارد و قابل حذف نیست.", 409);
  }

  await prisma.customer.delete({
    where: {
      id_storeId: { id, storeId },
    },
  });

  return jsonData({
    deleted: true,
    id,
  });
}
