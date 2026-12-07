import type { Prisma } from "../generated/prisma/client.ts";

export function buildReportOrderWhere(
  storeId: string,
  range: {
    from: Date;
    to: Date;
  },
) {
  return {
    createdAt: {
      gte: range.from,
      lte: range.to,
    },
    storeId,
  } satisfies Prisma.OrderWhereInput;
}
