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
