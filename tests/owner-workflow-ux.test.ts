import assert from "node:assert/strict";
import test from "node:test";
import { OrderStatus } from "../src/generated/prisma/client.ts";
import { normalizeDigits, readOptionalCardNumber } from "../src/lib/input-validation.ts";
import { buildReadyMessage, formatCardNumber } from "../src/lib/ready-message.ts";

test("normalizes and validates Persian card numbers", () => {
  const errors: Record<string, string> = {};
  const cardNumber = readOptionalCardNumber("۶۰۳۷-۰۰۰۰ ۰۰۰۰-۰۰۰۰", "cardNumber", errors);

  assert.equal(cardNumber, "6037000000000000");
  assert.deepEqual(errors, {});
  assert.equal(normalizeDigits("۱۲۳٤"), "1234");
  assert.equal(formatCardNumber(cardNumber), "6037 0000 0000 0000");
});

test("rejects incomplete card numbers", () => {
  const errors: Record<string, string> = {};

  assert.equal(readOptionalCardNumber("1234", "cardNumber", errors), "");
  assert.equal(errors.cardNumber, "شماره کارت باید دقیقا ۱۶ رقم باشد.");
});

test("returns only the message relevant to the current order status", () => {
  const payment = buildReadyMessage({
    cardNumber: "6037000000000000",
    customerName: "مریم",
    status: OrderStatus.NEW,
    totalAmount: "۲۵۰٬۰۰۰ تومان",
  });
  const shipped = buildReadyMessage({
    customerName: "مریم",
    status: OrderStatus.SHIPPED,
    totalAmount: "۲۵۰٬۰۰۰ تومان",
    trackingCode: "POST-123",
  });

  assert.equal(payment.id, "payment-pending");
  assert.match(payment.body, /6037 0000 0000 0000/);
  assert.equal(payment.needsCardNumber, false);
  assert.equal(shipped.id, "shipped");
  assert.match(shipped.body, /POST-123/);
  assert.doesNotMatch(shipped.body, /شماره کارت/);
});
