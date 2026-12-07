import "server-only";

import { notFound } from "next/navigation";
import { canAccessStore, canAccessSuperAdmin } from "@/lib/access-policy";
import { getCurrentUser, requireUser } from "@/lib/auth";

export type StoreContext = {
  storeId: string;
  userId: string;
};

export async function requireStoreContext(): Promise<StoreContext> {
  const user = await requireUser();

  if (!user.store || !canAccessStore(user.role, user.store.id, user.store.id)) {
    notFound();
  }

  return { storeId: user.store.id, userId: user.id };
}

export async function getStoreApiContext() {
  const user = await getCurrentUser();

  if (!user) {
    return { context: null, status: 401 as const };
  }

  if (!user.store || !canAccessStore(user.role, user.store.id, user.store.id)) {
    return { context: null, status: 403 as const };
  }

  return {
    context: { storeId: user.store.id, userId: user.id } satisfies StoreContext,
    status: null,
  };
}

export async function requireSuperAdmin() {
  const user = await requireUser();

  if (!canAccessSuperAdmin(user.role) || user.store) {
    notFound();
  }

  return user;
}

export async function getSuperAdminApiContext() {
  const user = await getCurrentUser();
  if (!user) return { user: null, status: 401 as const };
  if (!canAccessSuperAdmin(user.role) || user.store) return { user: null, status: 403 as const };
  return { user, status: null };
}
