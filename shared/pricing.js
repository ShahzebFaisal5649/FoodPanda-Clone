// Order arithmetic, used by the browser for previews and by the server for the real total.
export const TIPS = [0, 50, 100, 200];

export const subtotalOf = (items) => items.reduce((sum, i) => sum + i.price * i.qty, 0);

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

/**
 * Current unit price of a dish for a choice label such as "Large + Extra Sauce".
 * Returns null when the label names an option the dish does not offer.
 */
export function unitPrice(item, label = '-') {
  const [chosen = '-', extras = ''] = String(label).split(' + ');
  let price = item.price;
  const picks = chosen === '-' ? [] : chosen.split(', ');
  const groups = item.variants || [];
  if (picks.length > groups.length) return null;
  let used = 0;
  for (const group of groups) {
    const option = group.options.find((o) => o.label === picks[used]);
    if (option) { price += option.priceDelta || 0; used += 1; }
    else if (group.required) return null;
  }
  if (used !== picks.length) return null;
  const names = extras ? extras.split(', ') : [];
  if (new Set(names).size !== names.length) return null;
  for (const name of names) {
    const addon = (item.addons || []).find((a) => a.name === name);
    if (!addon) return null;
    price += addon.price;
  }
  return price;
}
