/**
 * AUD-022: Single source of truth for stock status thresholds across the app.
 */
export const LOW_STOCK_THRESHOLD = 10;

export type DbAvailabilityStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export function deriveDbStockStatus(stockQuantity: number): DbAvailabilityStatus {
  if (stockQuantity <= 0) return 'OUT_OF_STOCK';
  if (stockQuantity <= LOW_STOCK_THRESHOLD) return 'LOW_STOCK';
  return 'IN_STOCK';
}
