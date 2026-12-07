import { getStoreApiContext } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";
import {
  parseJsonBody,
  serializeStoreSettings,
  updateStoreSettings,
  validateStoreSettingsPayload,
} from "@/lib/store-settings";

export async function GET() {
  const auth = await getStoreApiContext();
  if (!auth.context) {
    return Response.json(
      {
        error: {
          message: "Authentication is required.",
        },
      },
      { status: auth.status },
    );
  }

  const user = await prisma.user.findUniqueOrThrow({
    include: { store: true },
    where: { id: auth.context.userId },
  });
  if (!user.store) {
    return Response.json(
      { error: { message: "Store-owner access is required." } },
      { status: 403 },
    );
  }

  return Response.json({
    data: serializeStoreSettings({ ...user, store: user.store }),
  });
}

export async function PUT(request: Request) {
  const auth = await getStoreApiContext();
  if (!auth.context) {
    return Response.json(
      {
        error: {
          message: "Authentication is required.",
        },
      },
      { status: auth.status },
    );
  }

  const user = await prisma.user.findUniqueOrThrow({
    include: { store: true },
    where: { id: auth.context.userId },
  });
  if (!user.store) {
    return Response.json(
      { error: { message: "Store-owner access is required." } },
      { status: 403 },
    );
  }

  const payload = await parseJsonBody(request);
  if (!payload.ok) {
    return Response.json(
      {
        error: {
          fields: payload.errors,
          message: payload.message,
        },
      },
      { status: payload.status },
    );
  }

  const validation = validateStoreSettingsPayload(payload.data);

  if (!validation.ok) {
    return Response.json(
      {
        error: {
          fields: validation.errors,
          message: "اطلاعات فروشگاه معتبر نیست.",
        },
      },
      { status: 400 },
    );
  }

  const updatedUser = await updateStoreSettings(user.id, user.store.id, validation.data);

  if (!updatedUser.store) {
    return Response.json(
      {
        error: {
          message: "The authenticated user does not have a store.",
        },
      },
      { status: 403 },
    );
  }

  return Response.json({
    data: serializeStoreSettings({ ...updatedUser, store: updatedUser.store }),
  });
}
