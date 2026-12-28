import { unitPrice } from '../../../shared/pricing.js';

/** Matches an order's lines against what is on sale now. */
export function matchReorder(order, catalogue) {
  const lines = [];
  let missing = 0;
  for (const line of order.items) {
    const item = catalogue.find((c) => c.id === line.menuItemId && c.name === line.name);
    const price = item ? unitPrice(item, line.variantLabel || '-') : null;
    if (price == null) missing += 1;
    else lines.push({ item, qty: line.qty, variantLabel: line.variantLabel || '-', price });
  }
  return { lines, missing };
}
