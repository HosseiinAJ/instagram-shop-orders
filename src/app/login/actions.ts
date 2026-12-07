"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { UserRole } from "@/generated/prisma/client";
import { createSession } from "@/lib/auth";
import { attemptPasswordLogin } from "@/lib/login";

function getStringValue(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

export async function loginAction(formData: FormData) {
  const email = getStringValue(formData, "email").toLowerCase();
  const password = getStringValue(formData, "password");
  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip")?.trim() ||
    "local";

  const user = await attemptPasswordLogin({ email, ip, password });
  if (!user) {
    redirect("/login?error=invalid");
  }

  await createSession(user.id);
  redirect(user.role === UserRole.SUPER_ADMIN ? "/super-admin" : "/dashboard");
}
