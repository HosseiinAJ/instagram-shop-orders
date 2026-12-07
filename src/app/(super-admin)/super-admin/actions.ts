"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/authorization";
import { normalizeEmail, normalizePhone } from "@/lib/input-validation";
import {
  createStoreOwner,
  InvalidSuperAdminOperationError,
  resetUserPassword,
  type StoreOwnerInput,
  setUserActive,
  UserEmailConflictError,
  updateStoreOwner,
} from "@/lib/super-admin";

function value(data: FormData, key: string) {
  const item = data.get(key);
  return typeof item === "string" ? item.trim() : "";
}

function ownerInput(data: FormData): StoreOwnerInput {
  return {
    email: normalizeEmail(value(data, "email")),
    fullName: value(data, "fullName"),
    password: value(data, "password") || undefined,
    phone: normalizePhone(value(data, "phone")),
    storeAddress: value(data, "storeAddress"),
    storeInstagramHandle: value(data, "storeInstagramHandle"),
    storeName: value(data, "storeName"),
    storePhone: normalizePhone(value(data, "storePhone")),
  };
}

export async function createUserAction(data: FormData) {
  const actor = await requireSuperAdmin();
  const input = ownerInput(data);
  if (!input.email || !input.fullName || !input.storeName || !input.password)
    redirect("/super-admin/users/new?error=validation");
  let user: Awaited<ReturnType<typeof createStoreOwner>>;
  try {
    user = await createStoreOwner(actor.id, input);
  } catch (error) {
    if (
      error instanceof InvalidSuperAdminOperationError ||
      error instanceof UserEmailConflictError
    ) {
      redirect("/super-admin/users/new?error=validation");
    }

    throw error;
  }
  revalidatePath("/super-admin");
  redirect(`/super-admin/users/${user.id}?created=1`);
}

export async function updateUserAction(id: string, data: FormData) {
  const actor = await requireSuperAdmin();
  const input = ownerInput(data);
  if (!input.email || !input.fullName || !input.storeName)
    redirect(`/super-admin/users/${id}/edit?error=validation`);
  try {
    await updateStoreOwner(actor.id, id, input);
  } catch (error) {
    if (
      error instanceof InvalidSuperAdminOperationError ||
      error instanceof UserEmailConflictError
    ) {
      redirect(`/super-admin/users/${id}/edit?error=validation`);
    }

    throw error;
  }
  revalidatePath("/super-admin");
  redirect(`/super-admin/users/${id}?saved=1`);
}

export async function toggleUserActiveAction(id: string, isActive: boolean) {
  const actor = await requireSuperAdmin();
  if (actor.id === id) notFound();
  await setUserActive(actor.id, id, isActive);
  revalidatePath(`/super-admin/users/${id}`);
  revalidatePath("/super-admin/users");
}

export async function resetPasswordAction(id: string, data: FormData) {
  const actor = await requireSuperAdmin();
  const password = value(data, "password");
  if (password.length < 12) redirect(`/super-admin/users/${id}?error=password`);
  await resetUserPassword(actor.id, id, password);
  redirect(`/super-admin/users/${id}?passwordReset=1`);
}
