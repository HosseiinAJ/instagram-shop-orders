const MONEY_SCALE = BigInt(100);

export function parseMoneyToCents(value: string) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
    throw new Error("Amount must be a non-negative number.");
  }

  const [whole, fraction = ""] = value.split(".");

  return BigInt(whole) * MONEY_SCALE + BigInt(fraction.padEnd(2, "0"));
}

export function formatCents(value: bigint) {
  const whole = value / MONEY_SCALE;
  const fraction = String(value % MONEY_SCALE).padStart(2, "0");

  return `${whole}.${fraction}`;
}

export function divideCentsRounded(totalCents: bigint, divisor: number) {
  if (!Number.isSafeInteger(divisor) || divisor <= 0) {
    return BigInt(0);
  }

  const divisorBigInt = BigInt(divisor);

  return (totalCents + divisorBigInt / BigInt(2)) / divisorBigInt;
}
