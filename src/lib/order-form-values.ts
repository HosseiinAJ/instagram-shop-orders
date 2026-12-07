export function orderItemsToRows(
  items: Array<{
    productId?: string | null;
    productName: string;
    quantity: number;
    unitPrice: { toString(): string } | number | string;
  }>,
) {
  return items.map((item) => ({
    productId: item.productId,
    productName: item.productName,
    quantity: item.quantity.toString(),
    unitPrice: item.unitPrice.toString(),
  }));
}
