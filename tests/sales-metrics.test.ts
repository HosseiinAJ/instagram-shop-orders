import assert from "node:assert/strict";
import test from "node:test";
import { OrderStatus } from "../src/generated/prisma/client.ts";
import { summarizeSalesOrders } from "../src/lib/sales-metrics.ts";

test("valid sales orders are included and canceled, unpaid, and non-sales orders are excluded", () => {
  const result = summarizeSalesOrders([
    {
      items: [{ quantity: 1, unitPrice: "100.00" }],
      shippingCost: "0.00",
      status: OrderStatus.PAID,
    },
    {
      items: [{ quantity: 2, unitPrice: "50.00" }],
      shippingCost: "0.00",
      status: OrderStatus.PREPARING,
    },
    {
      items: [{ quantity: 1, unitPrice: "999.00" }],
      shippingCost: "0.00",
      status: OrderStatus.CANCELED,
    },
    {
      items: [{ quantity: 1, unitPrice: "999.00" }],
      shippingCost: "0.00",
      status: OrderStatus.PENDING_PAYMENT,
    },
    {
      items: [{ quantity: 1, unitPrice: "999.00" }],
      shippingCost: "0.00",
      status: OrderStatus.NEW,
    },
  ]);

  assert.equal(result.validSalesOrderCount, 2);
  assert.equal(result.totalSales, "200.00");
  assert.equal(result.averageOrderValue, "100.00");
});

test("zero valid sales orders returns zero safely", () => {
  const result = summarizeSalesOrders([
    {
      items: [{ quantity: 1, unitPrice: "100.00" }],
      shippingCost: "0.00",
      status: OrderStatus.CANCELED,
    },
    {
      items: [{ quantity: 1, unitPrice: "100.00" }],
      shippingCost: "0.00",
      status: OrderStatus.PENDING_PAYMENT,
    },
    {
      items: [{ quantity: 1, unitPrice: "100.00" }],
      shippingCost: "0.00",
      status: OrderStatus.NEW,
    },
  ]);

  assert.equal(result.validSalesOrderCount, 0);
  assert.equal(result.totalSales, "0.00");
  assert.equal(result.averageOrderValue, "0.00");
});

test("numerator and denominator use the same filtered sales dataset", () => {
  const result = summarizeSalesOrders([
    {
      items: [{ quantity: 1, unitPrice: "10.00" }],
      shippingCost: "0.00",
      status: OrderStatus.PAID,
    },
    {
      items: [{ quantity: 1, unitPrice: "40.00" }],
      shippingCost: "0.00",
      status: OrderStatus.PREPARING,
    },
    {
      items: [{ quantity: 1, unitPrice: "1000.00" }],
      shippingCost: "0.00",
      status: OrderStatus.CANCELED,
    },
    {
      items: [{ quantity: 1, unitPrice: "1000.00" }],
      shippingCost: "0.00",
      status: OrderStatus.PENDING_PAYMENT,
    },
  ]);

  assert.equal(result.validSalesOrderCount, 2);
  assert.equal(result.totalSales, "50.00");
  assert.equal(result.averageOrderValue, "25.00");
});
