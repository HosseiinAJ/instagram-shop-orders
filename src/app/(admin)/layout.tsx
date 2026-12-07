import type { Metadata } from "next";
import { requireStoreContext } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "./_components/admin-shell";
import { logoutAction } from "./actions";

export const metadata: Metadata = {
  robots: {
    follow: false,
    index: false,
  },
};

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const context = await requireStoreContext();
  const user = await prisma.user.findUniqueOrThrow({
    include: { store: true },
    where: { id: context.userId },
  });

  return (
    <AdminShell
      logout={logoutAction}
      storeName={user.store?.name ?? "فروشگاه"}
      userName={user.fullName}
    >
      {children}
    </AdminShell>
  );
}
