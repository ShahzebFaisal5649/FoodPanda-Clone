/** Current unit price for a stored label such as "Large + Extra Sauce". */
export function currentPrice(item, label = '-') {
  const [chosen, extras = ''] = label.split(' + ');
  const variant = (item.variants || []).reduce((sum, v) => sum + (v.options.find((o) => chosen.split(', ').includes(o.label))?.priceDelta || 0), 0);
  const addons = extras.split(', ').reduce((sum, name) => sum + ((item.addons || []).find((a) => a.name === name)?.price || 0), 0);
  return item.price + variant + addons;
}

/** Matches an order's lines against what is on sale now. */
export function matchReorder(order, catalogue) {
  const lines = [];
  let missing = 0;
  for (const line of order.items) {
    const item = catalogue.find((c) => c.id === line.menuItemId && c.name === line.name);
    if (item) lines.push({ item, qty: line.qty, variantLabel: line.variantLabel || '-', price: currentPrice(item, line.variantLabel) });
    else missing += 1;
  }
  return { lines, missing };
}
