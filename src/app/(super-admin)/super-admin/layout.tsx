import type { Metadata } from "next";
import { logoutAction } from "@/app/(admin)/actions";
import { requireSuperAdmin } from "@/lib/authorization";
import { SuperAdminShell } from "./_components/super-admin-shell";

export const metadata: Metadata = {
  description: "مدیریت کاربران و فروشگاه‌ها",
  robots: {
    follow: false,
    index: false,
  },
  title: "مدیریت کل",
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireSuperAdmin();
  return (
    <SuperAdminShell logout={logoutAction} name={user.fullName}>
      {children}
    </SuperAdminShell>
  );
}
