import { expect, test, describe } from "bun:test";
import { formatCurrency, parseCurrency, formatCompactCurrency } from "../format";

describe("Currency Formatter", () => {
  test("formatCurrency formats numbers correctly to IDR", () => {
    expect(formatCurrency(0)).toBe("Rp 0");
    expect(formatCurrency(15000)).toBe("Rp 15.000");
    expect(formatCurrency(15000000)).toBe("Rp 15.000.000");
  });

  test("parseCurrency extracts raw numbers from formatted strings", () => {
    expect(parseCurrency("Rp 15.000.000")).toBe(15000000);
    expect(parseCurrency("Rp 0")).toBe(0);
    expect(parseCurrency("15000")).toBe(15000);
    expect(parseCurrency("abc")).toBe(0);
  });

  test("formatCompactCurrency formats to compact Indonesian terms", () => {
    expect(formatCompactCurrency(0)).toBe("0");
    expect(formatCompactCurrency(535800)).toBe("535,8 rb");
    expect(formatCompactCurrency(15000000)).toBe("15 jt");
    expect(formatCompactCurrency(1500000)).toBe("1,5 jt");
    expect(formatCompactCurrency(1000000000)).toBe("1 M");
  });
});
