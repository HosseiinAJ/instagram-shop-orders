import assert from "node:assert/strict";
import test from "node:test";
import { orderItemsToRows } from "../src/lib/order-form-values.ts";

test("order edit rows preserve catalog product IDs", () => {
  const rows = orderItemsToRows([
    {
      productId: "product-1",
      productName: "Catalog product",
      quantity: 2,
      unitPrice: "1234567.00",
    },
    {
      productId: null,
      productName: "Custom item",
      quantity: 1,
      unitPrice: "1000.00",
    },
  ]);

  assert.deepEqual(rows, [
    {
      productId: "product-1",
      productName: "Catalog product",
      quantity: "2",
      unitPrice: "1234567.00",
    },
    {
      productId: null,
      productName: "Custom item",
      quantity: "1",
      unitPrice: "1000.00",
    },
  ]);
});
