import type { OrderStatus } from "@/generated/prisma/client";
import { getStatusBadgeClass, orderStatusLabels } from "../_lib/order-ui";

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex min-h-8 items-center rounded-full px-3 py-1 text-xs font-extrabold ${getStatusBadgeClass(
        status,
      )}`}
    >
      {orderStatusLabels[status]}
    </span>
  );
}
