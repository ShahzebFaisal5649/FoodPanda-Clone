export function formatCurrency(amount) {
  if (typeof amount !== 'number') return '₨\u00a00';
  return `₨\u00a0${Math.round(amount).toLocaleString('en-PK')}`;
}
