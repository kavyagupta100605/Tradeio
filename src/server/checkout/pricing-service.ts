export interface PricedLineInput {
  sku: string;
  title: string;
  variantLabel: string | null;
  quantity: number;
  unitPriceRupees: number;
}

export interface PricedLineOutput extends PricedLineInput {
  unitPriceInPaise: number;
  lineTotalInPaise: number;
}

export interface CheckoutTotals {
  currency: 'INR';
  subtotalInPaise: number;
  taxInPaise: number;
  shippingInPaise: number;
  discountInPaise: number;
  totalInPaise: number;
  totalRupees: number;
  lines: PricedLineOutput[];
}

export function rupeesToPaise(rupees: number): number {
  if (!Number.isSafeInteger(rupees) || rupees <= 0) {
    throw new Error('Unit price in rupees must be a positive safe integer.');
  }
  const paise = rupees * 100;
  if (!Number.isSafeInteger(paise)) {
    throw new Error('Price overflow when converting to paise.');
  }
  return paise;
}

/**
 * Pure server-side checkout total calculation in integer paise (no floating point).
 * Shipping and tax rules can be adjusted in one place here later.
 */
export function calculateCheckoutTotals(items: PricedLineInput[]): CheckoutTotals {
  if (items.length === 0) {
    throw new Error('Cannot calculate totals for an empty cart.');
  }

  let subtotalInPaise = 0;
  const lines: PricedLineOutput[] = items.map((item) => {
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new Error(`Invalid quantity for SKU ${item.sku}.`);
    }
    const unitPriceInPaise = rupeesToPaise(item.unitPriceRupees);
    const lineTotalInPaise = unitPriceInPaise * item.quantity;
    if (!Number.isSafeInteger(lineTotalInPaise)) {
      throw new Error(`Line total overflow for SKU ${item.sku}.`);
    }
    subtotalInPaise += lineTotalInPaise;
    return { ...item, unitPriceInPaise, lineTotalInPaise };
  });

  const taxInPaise = 0;
  const shippingInPaise = 0;
  const discountInPaise = 0;
  const totalInPaise = subtotalInPaise + taxInPaise + shippingInPaise - discountInPaise;

  if (!Number.isSafeInteger(totalInPaise) || totalInPaise <= 0) {
    throw new Error('Invalid computed checkout total.');
  }

  return {
    currency: 'INR',
    subtotalInPaise,
    taxInPaise,
    shippingInPaise,
    discountInPaise,
    totalInPaise,
    totalRupees: Math.round(totalInPaise / 100),
    lines,
  };
}
