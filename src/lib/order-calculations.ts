import { formatCents, parseMoneyToCents } from "./money.ts";

export type OrderCalculationItem = {
  quantity: unknown;
  unitPrice: unknown;
};

export type CalculatedOrderItem = {
  quantity: number;
  totalAmount: string;
  unitPrice: string;
};

export class InvalidOrderAmountError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = "InvalidOrderAmountError";
    this.field = field;
  }
}

const MAX_MONEY_IN_CENTS = BigInt("999999999999");

export function calculateOrderAmounts(items: OrderCalculationItem[], shippingCost: unknown) {
  if (items.length === 0) {
    throw new InvalidOrderAmountError("items", "At least one order item is required.");
  }

  const normalizedShippingCost = parseMoney(shippingCost, "shippingCost");
  let itemsTotalInCents = BigInt(0);
  const calculatedItems: CalculatedOrderItem[] = items.map((item, index) => {
    const quantity = parseQuantity(item.quantity, `items.${index}.quantity`);
    const unitPriceInCents = parseMoney(item.unitPrice, `items.${index}.unitPrice`);
    const totalAmountInCents = unitPriceInCents * BigInt(quantity);

    if (totalAmountInCents > MAX_MONEY_IN_CENTS) {
      throw new InvalidOrderAmountError(`items.${index}.totalAmount`, "Item total is too large.");
    }

    itemsTotalInCents += totalAmountInCents;

    return {
      quantity,
      totalAmount: formatCents(totalAmountInCents),
      unitPrice: formatCents(unitPriceInCents),
    };
  });

  const totalAmountInCents = itemsTotalInCents + normalizedShippingCost;

  if (totalAmountInCents > MAX_MONEY_IN_CENTS) {
    throw new InvalidOrderAmountError("totalAmount", "Order total is too large.");
  }

  return {
    items: calculatedItems,
    shippingCost: formatCents(normalizedShippingCost),
    totalAmount: formatCents(totalAmountInCents),
  };
}

function parseQuantity(value: unknown, field: string) {
  const quantity = typeof value === "number" ? value : Number(readNumericString(value));

  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new InvalidOrderAmountError(field, "Quantity must be a positive integer.");
  }

  return quantity;
}

function parseMoney(value: unknown, field: string) {
  const numeric = readNumericString(value);

  if (!/^\d+(?:\.\d{1,2})?$/.test(numeric)) {
    throw new InvalidOrderAmountError(field, "Amount must be a non-negative number.");
  }

  const amountInCents = parseMoneyToCents(numeric);

  if (amountInCents > MAX_MONEY_IN_CENTS) {
    throw new InvalidOrderAmountError(field, "Amount is too large.");
  }

  return amountInCents;
}

function readNumericString(value: unknown) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }

  if (typeof value === "string") {
    return value.trim();
  }

  if (value && typeof value === "object" && "toString" in value) {
    return String(value).trim();
  }

  return "";
}
