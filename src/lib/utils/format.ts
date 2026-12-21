/**
 * Formats an INR currency amount for authorized wholesale display.
 * Never call this for unauthorized guests without going through a gated price component.
 */
export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Formats a compact RAM/Storage label (e.g., "8 GB / 128 GB").
 */
export function formatVariantSpec(ram?: string, storage?: string): string {
  const parts = [ram, storage].filter(Boolean);
  return parts.join(' / ');
}

/**
 * Calculates discount percentage safely when both MRP and wholesale price are provided.
 */
export function calculateDiscountPercent(mrp?: number, price?: number): number | null {
  if (!mrp || !price || mrp <= price || mrp <= 0) {
    return null;
  }
  return Math.round(((mrp - price) / mrp) * 100);
}
