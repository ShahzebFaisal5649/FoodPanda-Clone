const isAmount = (v) => v !== '' && v !== null && Number.isFinite(Number(v)) && Number(v) >= 0;

export function promoError(form, existing = []) {
  const code = form.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,16}$/.test(code)) return 'Code must be 3 to 16 letters or digits';
  if (existing.some((p) => p.code === code)) return 'That code already exists';
  if (!isAmount(form.value) || Number(form.value) === 0) return 'Value must be above zero';
  if (form.discountType === 'percent' && Number(form.value) > 100) return 'A percentage cannot exceed 100';
  if (!isAmount(form.minOrderValue)) return 'Minimum order cannot be negative';
  if (!form.expiresAt) return 'Choose an expiry date';
  return null;
}

export function menuItemError(form) {
  if (!form.name?.trim()) return 'Name is required';
  if (!form.category?.trim()) return 'Category is required';
  if (!isAmount(form.price) || Number(form.price) === 0) return 'Price must be above zero';
  return null;
}

export function restaurantError(form) {
  if (!form.name?.trim()) return 'Name is required';
  if (!String(form.cuisines).trim()) return 'Add at least one cuisine';
  if (![form.deliveryFee, form.minOrder, form.deliveryTimeMins, form.rating].every(isAmount)) return 'Fees, times and rating must be zero or more';
  if (Number(form.rating) > 5) return 'Rating cannot exceed 5';
  return null;
}
