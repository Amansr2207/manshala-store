import type { Product } from '../types/product';

export interface DynamicPriceResult {
  basePrice: number;
  unitPrice: number;
  totalPrice: number;
  hasDiscount: boolean;
  bulkApplied: boolean;
  bulkPercentOff: number;
}

export function getDynamicPricing(
  product: Product,
  quantity: number,
  selectedSize?: string
): DynamicPriceResult {
  const hasSizePrice =
    Boolean(selectedSize) &&
    product.sizePrices?.[selectedSize as string] !== undefined;

  const basePrice = hasSizePrice
    ? (product.sizePrices?.[selectedSize as string] ?? product.price)
    : product.price;

  let unitPrice = hasSizePrice
    ? basePrice
    : (product.discountPrice ?? basePrice);

  const rule = product.bulkDiscount;
  const bulkApplied = Boolean(rule && quantity >= rule.minQty);

  if (bulkApplied && rule) {
    unitPrice = Math.round(unitPrice * (1 - rule.percentOff / 100));
  }

  return {
    basePrice,
    unitPrice,
    totalPrice: unitPrice * quantity,
    hasDiscount: unitPrice < basePrice,
    bulkApplied,
    bulkPercentOff: bulkApplied && rule ? rule.percentOff : 0,
  };
}