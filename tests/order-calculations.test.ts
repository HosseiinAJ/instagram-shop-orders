import assert from "node:assert/strict";
import test from "node:test";
import { calculateOrderAmounts, InvalidOrderAmountError } from "../src/lib/order-calculations.ts";

test("calculates item totals and the order total", () => {
  const result = calculateOrderAmounts(
    [
      { quantity: 2, unitPrice: "125.50" },
      { quantity: 3, unitPrice: "10" },
    ],
    "20.25",
  );

  assert.deepEqual(result, {
    items: [
      { quantity: 2, totalAmount: "251.00", unitPrice: "125.50" },
      { quantity: 3, totalAmount: "30.00", unitPrice: "10.00" },
    ],
    shippingCost: "20.25",
    totalAmount: "301.25",
  });
});

test("rejects negative and invalid values and orders without items", () => {
  const invalidCases = [
    () => calculateOrderAmounts([{ quantity: -1, unitPrice: 10 }], 0),
    () => calculateOrderAmounts([{ quantity: 1, unitPrice: -10 }], 0),
    () => calculateOrderAmounts([{ quantity: 1, unitPrice: Number.NaN }], 0),
    () => calculateOrderAmounts([{ quantity: 1, unitPrice: 10 }], -1),
    () => calculateOrderAmounts([{ quantity: 1, unitPrice: "10000000000" }], 0),
    () => calculateOrderAmounts([], 0),
  ];

  for (const calculate of invalidCases) {
    assert.throws(calculate, InvalidOrderAmountError);
  }
});

test("ignores manipulated client item and order totals", () => {
  const clientPayload = {
    items: [{ quantity: 2, totalAmount: "1.00", unitPrice: "100.00" }],
    shippingCost: "15.00",
    totalAmount: "2.00",
  };

  const result = calculateOrderAmounts(clientPayload.items, clientPayload.shippingCost);

  assert.equal(result.items[0]?.totalAmount, "200.00");
  assert.equal(result.totalAmount, "215.00");
});

test("recalculates totals when an order is updated", () => {
  const created = calculateOrderAmounts([{ quantity: 1, unitPrice: "100.00" }], "10.00");
  const updated = calculateOrderAmounts([{ quantity: 4, unitPrice: "75.50" }], "25.00");

  assert.equal(created.totalAmount, "110.00");
  assert.equal(updated.items[0]?.totalAmount, "302.00");
  assert.equal(updated.totalAmount, "327.00");
});
