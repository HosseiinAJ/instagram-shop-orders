import { UserRole } from "../generated/prisma/client.ts";

export function canAccessStore(
  role: UserRole,
  authenticatedStoreId: null | string,
  targetStoreId: string,
) {
  return role === UserRole.STORE_OWNER && authenticatedStoreId === targetStoreId;
}

export function canAccessSuperAdmin(role: UserRole) {
  return role === UserRole.SUPER_ADMIN;
}
