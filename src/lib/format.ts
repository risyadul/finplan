/**
 * Formats a numeric value into Indonesian Rupiah (Rp) currency format
 */
export function formatCurrency(value: number): string {
  if (isNaN(value)) return 'Rp 0';
  
  // Format with thousands separator
  const formattedValue = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
  
  return `Rp ${formattedValue}`;
}

/**
 * Parses a currency input string (e.g., "Rp 15.000.000" or "15000000") into a raw number
 */
export function parseCurrency(str: string): number {
  // Strip everything except digits
  const clean = str.replace(/[^\d]/g, '');
  if (!clean) return 0;
  
  const parsed = parseInt(clean, 10);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Format a number to compact form (e.g. 15.000.000 -> 15 jt, 535.800 -> 535 rb)
 */
export function formatCompactCurrency(value: number): string {
  if (isNaN(value) || value === 0) return '0';
  
  if (value >= 1000000000) {
    const bValue = value / 1000000000;
    return `${bValue.toFixed(bValue % 1 === 0 ? 0 : 1).replace('.', ',')} M`;
  }
  
  if (value >= 1000000) {
    const mValue = value / 1000000;
    return `${mValue.toFixed(mValue % 1 === 0 ? 0 : 1).replace('.', ',')} jt`;
  }
  
  if (value >= 1000) {
    const kValue = value / 1000;
    return `${kValue.toFixed(kValue % 1 === 0 ? 0 : 1).replace('.', ',')} rb`;
  }
  return String(value);
}
