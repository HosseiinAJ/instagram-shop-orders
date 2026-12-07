import "server-only";

import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { extname, isAbsolute, join, resolve } from "node:path";
import { prisma } from "@/lib/prisma";
import {
  detectStoreLogoFileType,
  isValidStoreLogoFilename,
  MAX_STORE_LOGO_BYTES,
} from "@/lib/store-logo-file";

const STORE_LOGO_PUBLIC_PREFIX = "/media/store-logos/";

export class StoreLogoValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StoreLogoValidationError";
  }
}

export async function replaceStoreLogoForOwner(userId: string, storeId: string, file: File) {
  const { bytes, extension } = await validateStoreLogo(file);
  const uploadDirectory = getStoreLogoUploadDirectory();
  await mkdir(uploadDirectory, { mode: 0o700, recursive: true });

  const fileName = `${randomBytes(24).toString("hex")}.${extension}`;
  const filePath = join(uploadDirectory, fileName);
  const logoUrl = `${STORE_LOGO_PUBLIC_PREFIX}${fileName}`;

  await writeFile(filePath, bytes, { flag: "wx", mode: 0o600 });

  let previousLogoUrl: null | string = null;
  try {
    const store = await prisma.store.findFirst({
      select: { logoUrl: true },
      where: { id: storeId, userId },
    });

    if (!store) {
      throw new Error("Store was not found for this owner.");
    }

    previousLogoUrl = store.logoUrl;
    await prisma.store.update({
      data: { logoUrl },
      where: { id: storeId, userId },
    });
  } catch (error) {
    await unlink(filePath).catch(() => undefined);
    throw error;
  }

  await deleteManagedStoreLogo(previousLogoUrl).catch(() => undefined);
  return logoUrl;
}

export async function removeStoreLogoForOwner(userId: string, storeId: string) {
  const store = await prisma.store.findFirst({
    select: { logoUrl: true },
    where: { id: storeId, userId },
  });

  if (!store) {
    throw new Error("Store was not found for this owner.");
  }

  await prisma.store.update({
    data: { logoUrl: null },
    where: { id: storeId, userId },
  });
  await deleteManagedStoreLogo(store.logoUrl).catch(() => undefined);
}

export async function readStoreLogo(fileName: string) {
  if (!isValidStoreLogoFilename(fileName)) {
    return null;
  }

  try {
    return await readFile(join(getStoreLogoUploadDirectory(), fileName));
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return null;
    throw error;
  }
}

export function getStoreLogoMimeType(fileName: string) {
  return extname(fileName) === ".png" ? "image/png" : "image/jpeg";
}

async function validateStoreLogo(file: File) {
  if (!(file instanceof File) || file.size === 0) {
    throw new StoreLogoValidationError("یک تصویر برای لوگو انتخاب کنید.");
  }

  if (file.size > MAX_STORE_LOGO_BYTES) {
    throw new StoreLogoValidationError("حجم لوگو نباید بیشتر از ۲ مگابایت باشد.");
  }

  if (file.type !== "image/png" && file.type !== "image/jpeg") {
    throw new StoreLogoValidationError("فقط تصویر PNG یا JPEG قابل بارگذاری است.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength > MAX_STORE_LOGO_BYTES) {
    throw new StoreLogoValidationError("حجم لوگو نباید بیشتر از ۲ مگابایت باشد.");
  }

  const detectedType = detectStoreLogoFileType(bytes);
  if (!detectedType || detectedType.mimeType !== file.type) {
    throw new StoreLogoValidationError("محتوای فایل با یک تصویر PNG یا JPEG معتبر مطابقت ندارد.");
  }

  return { bytes, extension: detectedType.extension };
}

function getStoreLogoUploadDirectory() {
  const configuredPath = process.env.STORE_LOGO_UPLOAD_DIR?.trim();
  if (!configuredPath) return join(process.cwd(), ".data", "store-logos");
  return isAbsolute(configuredPath) ? configuredPath : resolve(process.cwd(), configuredPath);
}

async function deleteManagedStoreLogo(logoUrl: null | string) {
  if (!logoUrl?.startsWith(STORE_LOGO_PUBLIC_PREFIX)) return;

  const fileName = logoUrl.slice(STORE_LOGO_PUBLIC_PREFIX.length);
  if (!isValidStoreLogoFilename(fileName)) return;

  await unlink(join(getStoreLogoUploadDirectory(), fileName)).catch((error: unknown) => {
    if (!isNodeError(error) || error.code !== "ENOENT") throw error;
  });
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
