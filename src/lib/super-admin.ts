import { UserRole } from "../generated/prisma/client.ts";
import {
  INPUT_LIMITS,
  readOptionalPhone,
  readOptionalText,
  readRequiredEmail,
  readRequiredText,
} from "./input-validation.ts";
import { hashPassword } from "./password.ts";
import { prisma } from "./prisma.ts";

export class SuperAdminForbiddenError extends Error {}
export class UserEmailConflictError extends Error {}
export class InvalidSuperAdminOperationError extends Error {}

export type StoreOwnerInput = {
  email: string;
  fullName: string;
  password?: string;
  phone?: string;
  storeAddress?: string;
  storeInstagramHandle?: string;
  storeName: string;
  storePhone?: string;
};

function validateStoreOwnerInput(input: StoreOwnerInput, requirePassword: boolean) {
  const errors: Record<string, string> = {};
  const email = readRequiredEmail(input.email, "email", errors);
  const fullName = readRequiredText(
    input.fullName,
    "fullName",
    "نام مالک",
    INPUT_LIMITS.name,
    errors,
  );
  const phone = readOptionalPhone(input.phone, "phone", errors);
  const storeAddress = readOptionalText(
    input.storeAddress,
    "storeAddress",
    "آدرس فروشگاه",
    INPUT_LIMITS.address,
    errors,
  );
  const storeInstagramHandle = readOptionalText(
    input.storeInstagramHandle,
    "storeInstagramHandle",
    "آیدی اینستاگرام",
    INPUT_LIMITS.url,
    errors,
  )?.replace(/^@+/, "");
  const storeName = readRequiredText(
    input.storeName,
    "storeName",
    "نام فروشگاه",
    INPUT_LIMITS.storeName,
    errors,
  );
  const storePhone = readOptionalPhone(input.storePhone, "storePhone", errors);

  if ((requirePassword || input.password) && (!input.password || input.password.length < 12)) {
    errors.password = "رمز عبور باید حداقل ۱۲ نویسه باشد.";
  }

  if (Object.keys(errors).length > 0) {
    throw new InvalidSuperAdminOperationError(Object.values(errors)[0] ?? "اطلاعات معتبر نیست.");
  }

  return {
    email,
    fullName,
    password: input.password,
    phone,
    storeAddress,
    storeInstagramHandle,
    storeName,
    storePhone,
  };
}

export async function assertSuperAdmin(actorId: string) {
  const actor = await prisma.user.findFirst({
    select: { id: true },
    where: { id: actorId, isActive: true, role: UserRole.SUPER_ADMIN, store: null },
  });
  if (!actor) throw new SuperAdminForbiddenError("Super admin access is required.");
  return actor;
}

export async function createStoreOwner(actorId: string, input: StoreOwnerInput) {
  await assertSuperAdmin(actorId);
  const data = validateStoreOwnerInput(input, true);
  if (!data.password) {
    throw new InvalidSuperAdminOperationError("رمز عبور الزامی است.");
  }

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new UserEmailConflictError("Email already exists.");

  return prisma.user.create({
    data: {
      email: data.email,
      fullName: data.fullName,
      passwordHash: await hashPassword(data.password),
      phone: data.phone || null,
      role: UserRole.STORE_OWNER,
      store: {
        create: {
          address: data.storeAddress || null,
          instagramHandle: data.storeInstagramHandle || null,
          name: data.storeName,
          phone: data.storePhone || null,
        },
      },
    },
    include: { store: true },
  });
}

export async function updateStoreOwner(actorId: string, userId: string, input: StoreOwnerInput) {
  await assertSuperAdmin(actorId);
  const data = validateStoreOwnerInput(input, false);
  const target = await prisma.user.findFirst({
    include: { store: true },
    where: { id: userId, role: UserRole.STORE_OWNER },
  });
  if (!target?.store) throw new InvalidSuperAdminOperationError("Store owner was not found.");
  const emailOwner = await prisma.user.findUnique({ where: { email: data.email } });
  if (emailOwner && emailOwner.id !== userId)
    throw new UserEmailConflictError("Email already exists.");

  await prisma.$transaction([
    prisma.user.update({
      data: { email: data.email, fullName: data.fullName, phone: data.phone || null },
      where: { id: userId, role: UserRole.STORE_OWNER },
    }),
    prisma.store.update({
      data: {
        address: data.storeAddress || null,
        instagramHandle: data.storeInstagramHandle || null,
        name: data.storeName,
        phone: data.storePhone || null,
      },
      where: { id: target.store.id, userId },
    }),
  ]);
}

export async function setUserActive(actorId: string, userId: string, isActive: boolean) {
  await assertSuperAdmin(actorId);
  const target = await prisma.user.findUnique({
    select: { id: true, role: true },
    where: { id: userId },
  });
  if (!target) throw new InvalidSuperAdminOperationError("User was not found.");

  if (target.role === UserRole.SUPER_ADMIN && !isActive) {
    const activeSuperAdmins = await prisma.user.count({
      where: { isActive: true, role: UserRole.SUPER_ADMIN },
    });
    if (activeSuperAdmins <= 1) {
      throw new InvalidSuperAdminOperationError("آخرین سوپر ادمین فعال را نمی‌توان غیرفعال کرد.");
    }
  }

  if (target.role !== UserRole.STORE_OWNER) {
    throw new InvalidSuperAdminOperationError("این عملیات فقط برای مالک فروشگاه پشتیبانی می‌شود.");
  }

  const result = await prisma.user.updateMany({
    data: { isActive },
    where: { id: userId, role: UserRole.STORE_OWNER },
  });
  if (!result.count) throw new InvalidSuperAdminOperationError("User was not found.");
  if (!isActive) await prisma.session.deleteMany({ where: { userId } });
}

export async function resetUserPassword(actorId: string, userId: string, password: string) {
  await assertSuperAdmin(actorId);
  if (password.length < 12)
    throw new InvalidSuperAdminOperationError("رمز عبور باید حداقل ۱۲ نویسه باشد.");
  const target = await prisma.user.findUnique({ select: { role: true }, where: { id: userId } });
  if (!target) throw new InvalidSuperAdminOperationError("User was not found.");
  if (target.role !== UserRole.STORE_OWNER) {
    throw new InvalidSuperAdminOperationError("این عملیات فقط برای مالک فروشگاه پشتیبانی می‌شود.");
  }
  const result = await prisma.user.updateMany({
    data: { passwordHash: await hashPassword(password) },
    where: { id: userId, role: UserRole.STORE_OWNER },
  });
  if (!result.count) throw new InvalidSuperAdminOperationError("User was not found.");
  await prisma.session.deleteMany({ where: { userId } });
}

export function canUserLogIn(user: null | { isActive: boolean }) {
  return Boolean(user?.isActive);
}
