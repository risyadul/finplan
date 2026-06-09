// Indonesian Rupiah formatting helpers. Indonesian locale uses "." as the
// thousands separator and "," as the decimal separator.

const groupFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

/** 15000000 -> "15.000.000" */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return groupFormatter.format(Math.round(value));
}

/** 15000000 -> "Rp 15.000.000". Negatives -> "-Rp 15.000.000". */
export function formatRupiah(value: number, withSymbol = true): string {
  const rounded = Math.round(value || 0);
  const sign = rounded < 0 ? '-' : '';
  const body = formatNumber(Math.abs(rounded));
  return withSymbol ? `${sign}Rp ${body}` : `${sign}${body}`;
}

/**
 * Compact Indonesian money: 21000000 -> "21 jt", 535800 -> "536 rb",
 * 1200000000 -> "1,2 M". Used in tight spaces (cards, chart axes).
 */
export function formatCompact(value: number): string {
  const n = Math.round(value || 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  const fmt = (v: number, suffix: string) => {
    const rounded = Math.round(v * 10) / 10;
    const str = rounded
      .toLocaleString('id-ID', { maximumFractionDigits: 1 })
      .replace(',0', '');
    return `${sign}${str} ${suffix}`;
  };
  if (abs >= 1_000_000_000) return fmt(abs / 1_000_000_000, 'M');
  if (abs >= 1_000_000) return fmt(abs / 1_000_000, 'jt');
  if (abs >= 1_000) return fmt(abs / 1_000, 'rb');
  return `${sign}${abs}`;
}

/** Parse user input ("Rp 1.500.000", "1500000") -> 1500000. */
export function parseAmount(input: string): number {
  if (!input) return 0;
  const digits = input.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const n = parseInt(digits, 10);
  return Number.isFinite(n) ? n : 0;
}

/** 0.1234 -> "12%". value is a ratio 0..1. */
export function formatPercent(ratio: number, fractionDigits = 0): string {
  const pct = (ratio || 0) * 100;
  return `${pct.toLocaleString('id-ID', { maximumFractionDigits: fractionDigits })}%`;
}
