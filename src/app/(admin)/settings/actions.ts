"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStoreContext } from "@/lib/authorization";
import {
  removeStoreLogoForOwner,
  replaceStoreLogoForOwner,
  StoreLogoValidationError,
} from "@/lib/store-logo";
import { updateStoreSettings, validateStoreSettingsPayload } from "@/lib/store-settings";

export type StoreLogoActionState = {
  logoUrl: null | string;
  message: string;
  status: "error" | "idle" | "success";
};

function readString(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

export async function updateStoreSettingsAction(formData: FormData) {
  const { storeId, userId } = await requireStoreContext();

  const validation = validateStoreSettingsPayload({
    address: readString(formData, "address"),
    cardNumber: readString(formData, "cardNumber"),
    instagramHandle: readString(formData, "instagramHandle"),
    ownerName: readString(formData, "ownerName"),
    phone: readString(formData, "phone"),
    storeName: readString(formData, "storeName"),
  });

  if (!validation.ok) {
    redirect("/settings?error=validation");
  }

  await updateStoreSettings(userId, storeId, validation.data);

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  redirect("/settings?saved=1");
}

export async function updateStoreLogoAction(
  previousState: StoreLogoActionState,
  formData: FormData,
): Promise<StoreLogoActionState> {
  const { storeId, userId } = await requireStoreContext();
  const intent = readString(formData, "intent");

  if (intent === "remove") {
    await removeStoreLogoForOwner(userId, storeId);
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return { logoUrl: null, message: "لوگوی فروشگاه حذف شد.", status: "success" };
  }

  const logo = formData.get("logo");
  if (!(logo instanceof File)) {
    return { ...previousState, message: "یک تصویر برای لوگو انتخاب کنید.", status: "error" };
  }

  try {
    const logoUrl = await replaceStoreLogoForOwner(userId, storeId, logo);
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return { logoUrl, message: "لوگوی فروشگاه با موفقیت ذخیره شد.", status: "success" };
  } catch (error) {
    if (error instanceof StoreLogoValidationError) {
      return { ...previousState, message: error.message, status: "error" };
    }

    return {
      ...previousState,
      message: "بارگذاری لوگو انجام نشد. دوباره تلاش کنید.",
      status: "error",
    };
  }
}
