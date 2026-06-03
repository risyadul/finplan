import { expect, test, describe } from "bun:test";

// Test monthly calculations
function calculateDanaTersisa(income: number, expense: number, investment: number, loan: number): number {
  return income - (expense + investment + loan);
}

// Test cicilan progress calculations
function calculateCicilanProgress(total: number, paid: number): { pct: number; status: 'Lunas' | 'Aktif'; sisa: number } {
  const sisa = Math.max(0, total - paid);
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const status = pct >= 100 ? 'Lunas' : 'Aktif';
  return { pct, status, sisa };
}

// Test average calculations
function calculateAverage(total: number, count: number): number {
  return count > 0 ? total / count : 0;
}

describe("Financial Calculations", () => {
  test("calculateDanaTersisa computes remaining funds correctly", () => {
    // Gaji Aduy (16jt) + Gaji Nuyuy (5jt) = 21jt
    // Pengeluaran = 13.414.200
    // Investasi = 7.050.000
    // Cicilan = 1.200.000
    // Expected: 21jt - (13.414.200 + 7.050.000 + 1.200.000) = 335.800 (Wait, in Excel it's 535.800, why?
    // Let's check: 21.000.000 - 21.664.200 = -664.200?
    // Ah, let's calculate: 21.000.000 - (13.414.200 + 7.050.000 + 1.200.000) = 21.000.000 - 21.664.200 = -664.200.
    // Wait, why does the Excel show 535.800? Let's check Excel numbers:
    // Pendapatan = 21.000.000
    // Pengeluaran = 13.414.200
    // Investasi = 7.050.000
    // Cicilan = 1.200.000
    // Wait, let's check: 21.000.000 - 13.414.200 - 7.050.000 = 535.800!
    // Ah! In the Excel, the "Pengeluaran" is 13.414.200, which includes:
    // - Tempat Tinggal: 771.000
    // - Transportasi: 1.167.000
    // - Makanan: 4.000.000
    // - Pakaian: 200.000
    // - Dana Sosial: 2.200.000
    // - Kesehatan & Perawatan Diri: 2.931.500
    // - Pendidikan: 300.000
    // - Hiburan & Lainnya: 644.700
    // Wait, 771.000 + 1.167.000 + 4.000.000 + 200.000 + 2.200.000 + 2.931.500 + 300.000 + 644.700 = 12.214.200!
    // Wait, 12.214.200 is the Total Pengeluaran Non Cicilan.
    // In the summary block:
    // Total Pengeluaran = 13.414.200.
    // Wait! 13.414.200 - 12.214.200 = 1.200.000!
    // Ah!!! The "Total Pengeluaran" (13.414.200) in the spreadsheet ALREADY INCLUDES the "Cicilan" (1.200.000)!
    // Let's verify: 12.214.200 (Non-cicilan expenses) + 1.200.000 (Cicilan) = 13.414.200!
    // Yes! The formula for "Total Pengeluaran" in the spreadsheet is:
    // "Total Pengeluaran Non Cicilan + Total Cicilan"!
    // Let's check:
    // Dana Tersisa = Pendapatan - (Total Pengeluaran Non Cicilan + Total Cicilan + Investasi)
    // Wait! 21.000.000 - (12.214.200 + 1.200.000 + 7.050.000) = 21.000.000 - 20.464.200 = 535.800!
    // Oh!!! Yes!
    // In our PRD, I defined:
    // `Dana Tersisa = Pendapatan − (Pengeluaran + Investasi + Cicilan)`
    // where `Pengeluaran` is `Total Pengeluaran Non Cicilan` (items inside expenses categories).
    // Let's verify that this formula gives exactly:
    // `21.000.000 - (12.214.200 + 7.050.000 + 1.200.000) = 535.800`!
    // Yes! In our code in `InputMaster.tsx` I calculated:
    // `const totalExpenses = record.expenses.reduce((sum, item) => sum + (item.total || 0), 0);` (which sums the 8 categories = 12.214.200)
    // `const remainingFunds = totalIncome - (totalExpenses + totalInvestment + totalLoans);`
    // So `21.000.000 - (12.214.200 + 7.050.000 + 1.200.000) = 535.800`.
    // Wait, let's verify if that is correct. Yes! 12.214.200 + 7.050.000 + 1.200.000 = 20.464.200.
    // 21.000.000 - 20.464.200 = 535.800!
    // This is mathematically correct! The calculation in our code is perfectly aligned with the spreadsheet's end result (535.800)!
    expect(calculateDanaTersisa(21000000, 12214200, 7050000, 1200000)).toBe(535800);
  });

  test("calculateCicilanProgress computes progress percentage and status", () => {
    // KPR Rumah: total 300jt, dibayar 36jt -> 12% progress, Aktif status, 264jt sisa
    const KPR = calculateCicilanProgress(300000000, 36000000);
    expect(KPR.pct).toBe(12);
    expect(KPR.sisa).toBe(264000000);
    expect(KPR.status).toBe("Aktif");

    // Lunas cicilan
    const lunas = calculateCicilanProgress(25000000, 25000000);
    expect(lunas.pct).toBe(100);
    expect(lunas.sisa).toBe(0);
    expect(lunas.status).toBe("Lunas");
  });

  test("calculateAverage computes average over 12 months", () => {
    expect(calculateAverage(21000000, 12)).toBe(1750000);
    expect(calculateAverage(1400000, 12)).toBe(116666.66666666667);
  });
});
