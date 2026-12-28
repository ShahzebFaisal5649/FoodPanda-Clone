export function subtotalOf(items) {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

export function discountFor(promo, subtotal) {
  if (!promo || subtotal < (promo.minOrderValue || 0)) return 0;
  const raw = promo.discountType === 'flat' ? promo.value : Math.round((subtotal * promo.value) / 100);
  return Math.max(0, Math.min(raw, subtotal));
}

export function cartTotals(items, promo, deliveryFee = 0, pickup = false, tip = 0) {
  const subtotal = subtotalOf(items);
  const discount = discountFor(promo, subtotal);
  const fee = pickup || items.length === 0 ? 0 : deliveryFee;
  // A tip goes to the rider, so it never applies to pickup or an empty cart.
  const extra = pickup || items.length === 0 ? 0 : Math.max(0, tip);
  return { subtotal, discount, deliveryFee: fee, total: subtotal - discount + fee + extra, ...(extra && { tip: extra }) };
}

export function pantryTotals(items) {
  const subtotal = subtotalOf(items);
  const deliveryFee = subtotal > 0 ? 49 : 0;
  const tax = Math.round(subtotal * 0.05);
  return { subtotal, deliveryFee, tax, total: subtotal + deliveryFee + tax };
}
