import "server-only";

import type { Store, User } from "@/generated/prisma/client";
import {
  INPUT_LIMITS,
  isRecord,
  parseLimitedJsonBody,
  readOptionalCardNumber,
  readOptionalPhone,
  readOptionalText,
  readOptionalUrl,
  readRequiredText,
} from "@/lib/input-validation";
import { prisma } from "@/lib/prisma";

type StoreSettingsPayload = {
  address: null | string;
  cardNumber: null | string;
  instagramHandle: null | string;
  logoUrl?: null | string;
  ownerName: string;
  phone: null | string;
  storeName: string;
};

export function serializeStoreSettings(
  user: Pick<User, "email" | "fullName" | "id"> & {
    store: Store;
  },
) {
  return {
    email: user.email,
    owner: {
      fullName: user.fullName,
      id: user.id,
    },
    store: {
      address: user.store.address,
      cardNumber: user.store.cardNumber,
      createdAt: user.store.createdAt.toISOString(),
      id: user.store.id,
      instagramHandle: user.store.instagramHandle,
      logoUrl: user.store.logoUrl,
      name: user.store.name,
      phone: user.store.phone,
      updatedAt: user.store.updatedAt.toISOString(),
    },
  };
}

export function validateStoreSettingsPayload(payload: unknown) {
  const errors: Record<string, string> = {};

  if (!isRecord(payload)) {
    return {
      errors: {
        body: "بدنه درخواست باید یک شیء JSON معتبر باشد.",
      },
      ok: false as const,
    };
  }

  const storeName = readRequiredText(
    payload.storeName,
    "storeName",
    "نام فروشگاه",
    INPUT_LIMITS.storeName,
    errors,
  );
  const ownerName = readRequiredText(
    payload.ownerName,
    "ownerName",
    "نام مالک",
    INPUT_LIMITS.name,
    errors,
  );
  const address = readOptionalText(
    payload.address,
    "address",
    "آدرس",
    INPUT_LIMITS.address,
    errors,
  );
  const cardNumber = readOptionalCardNumber(payload.cardNumber, "cardNumber", errors);
  const instagramHandle = readOptionalText(
    payload.instagramHandle,
    "instagramHandle",
    "آیدی اینستاگرام",
    INPUT_LIMITS.url,
    errors,
  );
  const includesLogoUrl = Object.hasOwn(payload, "logoUrl");
  const logoUrl = includesLogoUrl ? readOptionalUrl(payload.logoUrl, "logoUrl", errors) : undefined;
  const phone = readOptionalPhone(payload.phone, "phone", errors);

  if (Object.keys(errors).length > 0) {
    return {
      errors,
      ok: false as const,
    };
  }

  return {
    data: {
      address: address ?? null,
      cardNumber: cardNumber || null,
      instagramHandle: normalizeInstagramHandle(instagramHandle ?? null),
      ...(includesLogoUrl ? { logoUrl: logoUrl ?? null } : {}),
      ownerName,
      phone: phone || null,
      storeName,
    } satisfies StoreSettingsPayload,
    ok: true as const,
  };
}

export async function updateStoreSettings(
  userId: string,
  storeId: string,
  data: StoreSettingsPayload,
) {
  await prisma.$transaction([
    prisma.user.update({
      data: {
        fullName: data.ownerName,
      },
      where: {
        id: userId,
      },
    }),
    prisma.store.update({
      data: {
        address: data.address,
        cardNumber: data.cardNumber,
        instagramHandle: data.instagramHandle,
        ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl } : {}),
        name: data.storeName,
        phone: data.phone,
      },
      where: {
        id: storeId,
        userId,
      },
    }),
  ]);

  return prisma.user.findUniqueOrThrow({
    include: {
      store: true,
    },
    where: {
      id: userId,
    },
  });
}

export async function parseJsonBody(request: Request) {
  return parseLimitedJsonBody(request);
}

function normalizeInstagramHandle(value: null | string) {
  return value?.replace(/^@+/, "") || null;
}
