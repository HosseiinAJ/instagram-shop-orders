export function formatRial(value: { toString(): string } | number | string) {
  const numberValue = Number(value.toString());

  if (!Number.isFinite(numberValue)) {
    return "۰ تومان";
  }

  return `${new Intl.NumberFormat("fa-IR").format(numberValue)} تومان`;
}

export function formatStock(value: number | null) {
  if (value === null) {
    return "نامحدود";
  }

  return new Intl.NumberFormat("fa-IR").format(value);
}

export function getProductStatus(product: { isActive: boolean }) {
  return product.isActive
    ? {
        className: "bg-primary-soft text-primary",
        label: "فعال",
      }
    : {
        className: "bg-primary-soft text-muted",
        label: "بایگانی‌شده",
      };
}

export function getStockAlert(product: { lowStockThreshold: number | null; stock: number }) {
  if (product.stock === 0) {
    return {
      className: "bg-accent-soft text-destructive",
      label: "ناموجود",
    };
  }

  if (product.lowStockThreshold !== null && product.stock <= product.lowStockThreshold) {
    return {
      className: "bg-primary-soft text-warning",
      label: "کم‌موجودی",
    };
  }

  return null;
}
