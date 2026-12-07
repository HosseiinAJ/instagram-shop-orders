import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { OrderStatus, PrismaClient } from "../src/generated/prisma/client.ts";
import { buildReportExportWorkbook } from "../src/lib/report-export.ts";
import {
  assertReportExportSize,
  REPORT_EXPORT_MAX_ORDERS,
  ReportExportLimitExceededError,
} from "../src/lib/report-export-policy.ts";
import { buildReportOrderWhere } from "../src/lib/report-filters.ts";
import { sanitizeSpreadsheetText } from "../src/lib/spreadsheet-safety.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required for report export tests.");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const marker = `report-export-test-${Date.now()}`;
let storeAId = "";
let storeAOrderId = "";
let storeBOrderId = "";

before(async () => {
  const [ownerA, ownerB] = await Promise.all([
    prisma.user.create({
      data: {
        email: `${marker}-a@example.com`,
        fullName: "مالک الف",
        passwordHash: marker,
        store: { create: { name: "فروشگاه الف" } },
      },
      include: { store: true },
    }),
    prisma.user.create({
      data: {
        email: `${marker}-b@example.com`,
        fullName: "مالک ب",
        passwordHash: marker,
        store: { create: { name: "فروشگاه ب" } },
      },
      include: { store: true },
    }),
  ]);

  assert(ownerA.store && ownerB.store);
  storeAId = ownerA.store.id;

  const [customerA, customerB] = await Promise.all([
    prisma.customer.create({
      data: { fullName: "مشتری الف", phone: `${marker}-a`, storeId: ownerA.store.id },
    }),
    prisma.customer.create({
      data: { fullName: "مشتری ب", phone: `${marker}-b`, storeId: ownerB.store.id },
    }),
  ]);

  const [orderA, orderB] = await Promise.all([
    prisma.order.create({
      data: {
        address: "آدرس الف",
        customerId: customerA.id,
        storeId: ownerA.store.id,
        totalAmount: "100",
      },
    }),
    prisma.order.create({
      data: {
        address: "آدرس ب",
        customerId: customerB.id,
        storeId: ownerB.store.id,
        totalAmount: "200",
      },
    }),
  ]);

  storeAOrderId = orderA.id;
  storeBOrderId = orderB.id;
});

after(async () => {
  await prisma.user.deleteMany({ where: { email: { startsWith: marker } } });
  await prisma.$disconnect();
});

test("sanitizes every dangerous spreadsheet string prefix", () => {
  const unsafeValues = [
    '=HYPERLINK("https://example.com")',
    "+CMD",
    "-CMD",
    "@SUM(A1:A2)",
    "\tCMD",
    "\rCMD",
    "\nCMD",
  ];

  for (const value of unsafeValues) {
    assert.equal(sanitizeSpreadsheetText(value), `'${value}`);
  }
  assert.equal(sanitizeSpreadsheetText("متن معمولی فارسی"), "متن معمولی فارسی");
});

test("builds an Excel workbook with safe strings and native numbers and dates", () => {
  const createdAt = new Date("2026-07-20T08:30:00.000Z");
  const workbook = buildReportExportWorkbook(
    [
      {
        address: "-آدرس مخرب",
        createdAt,
        customer: {
          fullName: '=HYPERLINK("https://example.com")',
          phone: "+CMD",
        },
        items: [{ productName: "@محصول", quantity: 2, unitPrice: "100000" }],
        notes: "متن معمولی فارسی",
        shippingCost: "50000",
        status: OrderStatus.PAID,
        trackingCode: "@TRACK",
      },
    ],
    createdAt,
  );
  const worksheet = workbook.getWorksheet("گزارش سفارش‌ها");

  assert(worksheet);
  assert.equal(worksheet.getCell("B2").value, '\'=HYPERLINK("https://example.com")');
  assert.equal(worksheet.getCell("C2").value, "'+CMD");
  assert.equal(worksheet.getCell("D2").value, "'@محصول × 2");
  assert.equal(worksheet.getCell("H2").value, "'-آدرس مخرب");
  assert.equal(worksheet.getCell("I2").value, "'@TRACK");
  assert.equal(worksheet.getCell("J2").value, "متن معمولی فارسی");
  for (const cellAddress of ["B2", "C2", "D2", "H2", "I2"]) {
    assert.equal(worksheet.getCell(cellAddress).formula, undefined);
  }
  assert(worksheet.getCell("A2").value instanceof Date);
  assert.equal(worksheet.getCell("E2").value, 250000);
  assert.equal(worksheet.getCell("F2").value, 50000);
});

test("report export remains scoped to the authenticated store", async () => {
  const now = Date.now();
  const orders = await prisma.order.findMany({
    select: { id: true, storeId: true },
    where: buildReportOrderWhere(storeAId, {
      from: new Date(now - 24 * 60 * 60 * 1000),
      to: new Date(now + 24 * 60 * 60 * 1000),
    }),
  });

  assert(orders.some((order) => order.id === storeAOrderId));
  assert(!orders.some((order) => order.id === storeBOrderId));
  assert(orders.every((order) => order.storeId === storeAId));
});

test("rejects exports beyond the maximum size", () => {
  assert.doesNotThrow(() => assertReportExportSize(REPORT_EXPORT_MAX_ORDERS));
  assert.throws(
    () => assertReportExportSize(REPORT_EXPORT_MAX_ORDERS + 1),
    ReportExportLimitExceededError,
  );
});
