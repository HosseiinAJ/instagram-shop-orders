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

export async function GET() {
  const { response, storeId } = await getAuthenticatedStoreId();

  if (response) {
    return response;
  }

  const customers = await prisma.customer.findMany({
    include: customerInclude,
    orderBy: {
      updatedAt: "desc",
    },
    where: {
      storeId,
    },
  });

  return jsonData({
    customers: customers.map(serializeCustomer),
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

  const validation = validateCustomerPayload(payload.data);

  if (!validation.ok) {
    return jsonError("اطلاعات مشتری معتبر نیست.", 400, validation.errors);
  }

  const existingCustomer = await prisma.customer.findUnique({
    where: {
      storeId_phone: {
        phone: validation.data.phone,
        storeId,
      },
    },
  });

  if (existingCustomer) {
    return jsonError("شماره تماس مشتری در این فروشگاه تکراری است.", 409, {
      phone: "شماره تماس باید در هر فروشگاه یکتا باشد.",
    });
  }

  const customer = await prisma.customer.create({
    data: {
      address: validation.data.address,
      fullName: validation.data.fullName,
      notes: validation.data.notes,
      phone: validation.data.phone,
      storeId,
    },
    include: customerInclude,
  });

  return jsonData(
    {
      customer: serializeCustomer(customer),
    },
    201,
  );
}
