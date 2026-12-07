import { createHash, randomBytes } from "node:crypto";

const PUBLIC_ORDER_TOKEN_BYTES = 32;
const PUBLIC_ORDER_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function createPublicOrderToken() {
  return randomBytes(PUBLIC_ORDER_TOKEN_BYTES).toString("base64url");
}

export function hashPublicOrderToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function isValidPublicOrderToken(token: string) {
  return PUBLIC_ORDER_TOKEN_PATTERN.test(token);
}
