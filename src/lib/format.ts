const defaultCountFormatter = new Intl.NumberFormat('en-US');

export function formatCount(value: number, options?: Intl.NumberFormatOptions): string {
  if (options) {
    return new Intl.NumberFormat('en-US', options).format(value);
  }
  return defaultCountFormatter.format(value);
}

/** `value` is a ratio: 0.423 renders as "42.3%". */
export function formatPercent(value: number, digits = 1): string {
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

const inrGroupedFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

const LAKH = 100000;
const CRORE = 10000000;

/**
 * Indian-style rupee amount. Below 1,00,000: "₹9,500". Up to below 1,00,00,000: lakh with one
 * decimal ("₹4.2L"). From 1,00,00,000: crore with two decimals ("₹13.50Cr"). Negatives get a
 * leading minus; non-finite input renders as "₹0".
 */
export function formatInr(n: number): string {
  if (!Number.isFinite(n)) {
    return '₹0';
  }
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= CRORE) {
    return `${sign}₹${(abs / CRORE).toFixed(2)}Cr`;
  }
  if (abs >= LAKH) {
    return `${sign}₹${(abs / LAKH).toFixed(1)}L`;
  }
  return `${sign}₹${inrGroupedFormatter.format(Math.round(abs))}`;
}

