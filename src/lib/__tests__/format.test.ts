import { describe, it, expect } from 'vitest';
import { formatRupiah, formatNumber, parseAmount, formatCompact } from '../format';

describe('formatRupiah', () => {
  it('formats with thousands separators', () =>
    expect(formatRupiah(15_000_000)).toBe('Rp 15.000.000'));
  it('handles negatives', () => expect(formatRupiah(-535_800)).toBe('-Rp 535.800'));
  it('zero', () => expect(formatRupiah(0)).toBe('Rp 0'));
});

describe('formatNumber', () => {
  it('Indonesian grouping uses dots', () =>
    expect(formatNumber(21_000_000)).toBe('21.000.000'));
});

describe('parseAmount', () => {
  it('parses a formatted rupiah string', () =>
    expect(parseAmount('Rp 1.500.000')).toBe(1_500_000));
  it('parses plain digits', () => expect(parseAmount('250000')).toBe(250_000));
  it('non-numeric → 0', () => expect(parseAmount('abc')).toBe(0));
  it('empty → 0', () => expect(parseAmount('')).toBe(0));
});

describe('formatCompact', () => {
  it('millions → jt', () => expect(formatCompact(21_000_000)).toBe('21 jt'));
  it('billions → M', () => expect(formatCompact(1_200_000_000)).toBe('1,2 M'));
  it('thousands → rb', () => expect(formatCompact(250_000)).toBe('250 rb'));
});
