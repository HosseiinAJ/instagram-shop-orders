export const MAX_JSON_PAYLOAD_BYTES = 64 * 1024;

export const INPUT_LIMITS = {
  address: 500,
  email: 254,
  name: 120,
  notes: 2_000,
  phone: 64,
  productName: 120,
  storeName: 120,
  trackingCode: 100,
  url: 2_048,
} as const;

export const MAX_MONEY_AMOUNT = 9_999_999_999;

export type ValidationResult<T> =
  | {
      data: T;
      ok: true;
    }
  | {
      errors: Record<string, string>;
      ok: false;
    };

export type JsonBodyResult =
  | {
      data: unknown;
      ok: true;
    }
  | {
      errors: Record<string, string>;
      message: string;
      ok: false;
      status: number;
    };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function parseLimitedJsonBody(request: Request): Promise<JsonBodyResult> {
  const contentLength = request.headers.get("content-length");
  const byteLength = contentLength ? Number(contentLength) : null;

  if (
    byteLength !== null &&
    (!Number.isFinite(byteLength) || byteLength > MAX_JSON_PAYLOAD_BYTES)
  ) {
    return oversizedPayloadError();
  }

  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).length > MAX_JSON_PAYLOAD_BYTES) {
      return oversizedPayloadError();
    }

    return {
      data: JSON.parse(body),
      ok: true,
    };
  } catch {
    return {
      errors: {
        body: "بدنه درخواست باید JSON معتبر باشد.",
      },
      message: "بدنه درخواست معتبر نیست.",
      ok: false,
      status: 400,
    };
  }
}

export function readRequiredText(
  value: unknown,
  field: string,
  label: string,
  maxLength: number,
  errors: Record<string, string>,
) {
  const stringValue = readOptionalText(value, field, label, maxLength, errors);

  if (!stringValue && !errors[field]) {
    errors[field] = `${label} الزامی است.`;
  }

  return stringValue ?? "";
}

export function readOptionalText(
  value: unknown,
  field: string,
  label: string,
  maxLength: number,
  errors: Record<string, string>,
) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (typeof value !== "string") {
    errors[field] = `${label} باید متن معتبر باشد.`;
    return undefined;
  }

  const stringValue = value.trim();

  if (!stringValue) {
    return undefined;
  }

  if (stringValue.length > maxLength) {
    errors[field] = `${label} نباید بیشتر از ${maxLength} نویسه باشد.`;
    return undefined;
  }

  return stringValue;
}

export function readRequiredEmail(value: unknown, field: string, errors: Record<string, string>) {
  const email = normalizeEmail(readOptionalText(value, field, "ایمیل", INPUT_LIMITS.email, errors));

  if (!email) {
    errors[field] = "ایمیل الزامی است.";
    return "";
  }

  if (!isValidEmail(email)) {
    errors[field] = "ایمیل معتبر نیست.";
    return "";
  }

  return email;
}

export function readOptionalPhone(value: unknown, field: string, errors: Record<string, string>) {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  if (typeof value !== "string") {
    errors[field] = "شماره تماس باید متن معتبر باشد.";
    return "";
  }

  const phone = normalizePhone(value);

  if (phone && phone.length > INPUT_LIMITS.phone) {
    errors[field] = `شماره تماس نباید بیشتر از ${INPUT_LIMITS.phone} نویسه باشد.`;
    return "";
  }

  return phone;
}

export function readRequiredPhone(value: unknown, field: string, errors: Record<string, string>) {
  const phone = readOptionalPhone(value, field, errors);

  if (!phone) {
    errors[field] = "شماره تماس الزامی است.";
  }

  return phone ?? "";
}

export function readOptionalCardNumber(
  value: unknown,
  field: string,
  errors: Record<string, string>,
) {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  if (typeof value !== "string") {
    errors[field] = "شماره کارت باید متن معتبر باشد.";
    return "";
  }

  const cardNumber = normalizeDigits(value).replace(/[\s-]/g, "");

  if (!/^\d{16}$/.test(cardNumber)) {
    errors[field] = "شماره کارت باید دقیقا ۱۶ رقم باشد.";
    return "";
  }

  return cardNumber;
}

export function readOptionalUrl(value: unknown, field: string, errors: Record<string, string>) {
  const url = readOptionalText(value, field, "آدرس URL", INPUT_LIMITS.url, errors);

  if (url && !isValidHttpUrl(url)) {
    errors[field] = "آدرس URL باید معتبر و با http یا https باشد.";
    return undefined;
  }

  return url;
}

export function normalizeEmail(value: string | undefined) {
  return value?.trim().toLowerCase() ?? "";
}

export function normalizePhone(value: string | undefined) {
  if (!value) {
    return "";
  }

  const normalizedDigits = normalizeDigits(value.trim());

  return normalizedDigits.replace(/[\s\-().]/g, "");
}

export function normalizeDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

export function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function oversizedPayloadError(): JsonBodyResult {
  return {
    errors: {
      body: `حجم درخواست نباید بیشتر از ${MAX_JSON_PAYLOAD_BYTES} بایت باشد.`,
    },
    message: "حجم درخواست بیش از حد مجاز است.",
    ok: false,
    status: 413,
  };
}
