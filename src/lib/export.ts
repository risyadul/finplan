import * as XLSX from 'xlsx';
import { db } from '../db/db';
import { getYearConfig, getYearlyRecords } from '../db/dbHelpers';
import { MONTH_NAMES } from './constants';
import type { YearConfig, IncomeSource, LoanItem, MonthlyRecord } from '../types';

interface ExportBackupFormat {
  version: number;
  exportedAt: number;
  years: YearConfig[];
  incomeSources: IncomeSource[];
  loanItems: LoanItem[];
  monthlyRecords: MonthlyRecord[];
}

/**
 * Exports all database contents to a structured JSON file
 */
export async function exportDbToJson(): Promise<void> {
  const years = await db.years.toArray();
  const incomeSources = await db.income_sources.toArray();
  const loanItems = await db.loan_items.toArray();
  const monthlyRecords = await db.monthly_records.toArray();

  const backupData: ExportBackupFormat = {
    version: 1,
    exportedAt: Date.now(),
    years,
    incomeSources,
    loanItems,
    monthlyRecords
  };

  const jsonString = JSON.stringify(backupData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `finplan-backup-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Imports database content from a validated JSON backup string
 */
export async function importDbFromJson(jsonString: string): Promise<{ success: boolean; message: string }> {
  try {
    const parsed = JSON.parse(jsonString) as unknown;
    
    // Safety check structure
    if (!parsed || typeof parsed !== 'object') {
      return { success: false, message: 'Format backup tidak valid (Bukan JSON object)' };
    }

    const doc = parsed as Partial<ExportBackupFormat>;
    
    const yearsData = doc.years;
    const incomeSourcesData = doc.incomeSources;
    const loanItemsData = doc.loanItems;
    const monthlyRecordsData = doc.monthlyRecords;
    
    if (doc.version !== 1 || 
        !Array.isArray(yearsData) || 
        !Array.isArray(incomeSourcesData) || 
        !Array.isArray(loanItemsData) || 
        !Array.isArray(monthlyRecordsData)) {
      return { success: false, message: 'Format data backup tidak didukung atau rusak' };
    }

    // Write back to DB inside a transaction
    await db.transaction('rw', [db.years, db.income_sources, db.loan_items, db.monthly_records], async () => {
      // Clean up existing tables
      await db.years.clear();
      await db.income_sources.clear();
      await db.loan_items.clear();
      await db.monthly_records.clear();

      // Bulk add
      if (yearsData.length > 0) await db.years.bulkAdd(yearsData);
      if (incomeSourcesData.length > 0) await db.income_sources.bulkAdd(incomeSourcesData);
      if (loanItemsData.length > 0) await db.loan_items.bulkAdd(loanItemsData);
      if (monthlyRecordsData.length > 0) await db.monthly_records.bulkAdd(monthlyRecordsData);
    });

    return { success: true, message: 'Restore data backup berhasil!' };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'JSON parse error';
    return { success: false, message: `Gagal membaca file: ${errorMsg}` };
  }
}

/**
 * Exports yearly overview summary tables to a formatted .xlsx Excel file
 */
export async function exportYearToExcel(year: number): Promise<void> {
  const { config, incomeSources, loanItems } = await getYearConfig(year);
  if (!config) {
    throw new Error(`Data konfigurasi untuk tahun ${year} tidak ditemukan`);
  }

  const records = await getYearlyRecords(year);

  // Create empty workbook
  const wb = XLSX.utils.book_new();

  // --- SHEET 1: Ringkasan ---
  const ringkasanHeaders = ['Kategori', ...MONTH_NAMES.map(m => m.substring(0, 3)), 'Total', 'Rata-rata'];
  const ringkasanRows = [
    { name: 'Pendapatan', vals: [] as number[] },
    { name: 'Pengeluaran', vals: [] as number[] },
    { name: 'Investasi', vals: [] as number[] },
    { name: 'Dana Tersisa', vals: [] as number[] },
  ];

  for (let m = 1; m <= 12; m++) {
    const rec = records.find(r => r.month === m);
    const inc = rec ? rec.income.reduce((sum, item) => sum + (item.amount || 0), 0) : 0;
    const exp = rec ? rec.expenses.reduce((sum, item) => sum + (item.total || 0), 0) : 0;
    const inv = rec ? rec.investments.reduce((sum, item) => sum + (item.amount || 0), 0) : 0;
    const lns = rec ? rec.loans.reduce((sum, item) => sum + (item.amount || 0), 0) : 0;
    const sisa = inc - (exp + inv + lns);

    ringkasanRows[0].vals.push(inc);
    ringkasanRows[1].vals.push(exp);
    ringkasanRows[2].vals.push(inv);
    ringkasanRows[3].vals.push(sisa);
  }

  const ringkasanData = [
    ringkasanHeaders,
    ...ringkasanRows.map(row => {
      const total = row.vals.reduce((s, v) => s + v, 0);
      return [
        row.name,
        ...row.vals,
        total,
        total / 12
      ];
    })
  ];
  const wsRingkasan = XLSX.utils.aoa_to_sheet(ringkasanData);
  XLSX.utils.book_append_sheet(wb, wsRingkasan, 'Ringkasan');

  // --- SHEET 2: Pengeluaran ---
  const expenseCategories = [
    'Tempat Tinggal',
    'Transportasi',
    'Makanan',
    'Pakaian',
    'Dana Sosial',
    'Kesehatan & Perawatan Diri',
    'Pendidikan',
    'Hiburan & Lainnya'
  ];

  const expenseData = [
    ['Kategori', ...MONTH_NAMES.map(m => m.substring(0, 3)), 'Total', 'Rata-rata'],
    ...expenseCategories.map(catName => {
      const vals: number[] = [];
      for (let m = 1; m <= 12; m++) {
        const rec = records.find(r => r.month === m);
        const cat = rec?.expenses.find(e => e.category === catName);
        vals.push(cat ? (cat.total || 0) : 0);
      }
      const total = vals.reduce((s, v) => s + v, 0);
      return [catName, ...vals, total, total / 12];
    })
  ];
  const wsExpense = XLSX.utils.aoa_to_sheet(expenseData);
  XLSX.utils.book_append_sheet(wb, wsExpense, 'Pengeluaran');

  // --- SHEET 3: Pendapatan ---
  const incomeHeaders = ['Sumber', ...MONTH_NAMES.map(m => m.substring(0, 3)), 'Total', 'Rata-rata'];
  const incomeData = [
    incomeHeaders,
    ...incomeSources.map(source => {
      const vals: number[] = [];
      for (let m = 1; m <= 12; m++) {
        const rec = records.find(r => r.month === m);
        const inc = rec?.income.find(i => i.source_id === source.id);
        vals.push(inc ? (inc.amount || 0) : 0);
      }
      const total = vals.reduce((s, v) => s + v, 0);
      return [source.name, ...vals, total, total / 12];
    })
  ];
  const wsIncome = XLSX.utils.aoa_to_sheet(incomeData);
  XLSX.utils.book_append_sheet(wb, wsIncome, 'Pendapatan');

  // --- SHEET 4: Cicilan ---
  const cicilanHeaders = ['Nama Cicilan', 'Total Nominal', 'Terbayar', 'Sisa', 'Persen', 'Status', 'Mulai', 'Est. Lunas'];
  const cicilanData = [
    cicilanHeaders,
    ...loanItems.map(loan => {
      let dibayar = 0;
      records.forEach(rec => {
        const p = rec.loans.find(l => l.loan_id === loan.id);
        if (p) dibayar += (p.amount || 0);
      });
      const sisa = Math.max(0, loan.total_amount - dibayar);
      const pct = loan.total_amount > 0 ? Math.min(100, Math.round((dibayar / loan.total_amount) * 100)) : 0;
      const status = pct >= 100 ? 'Lunas' : 'Aktif';
      
      const startMName = MONTH_NAMES[loan.start_month - 1]?.substring(0, 3) || '';
      const endMName = MONTH_NAMES[loan.est_paid_month - 1]?.substring(0, 3) || '';

      return [
        loan.name,
        loan.total_amount,
        dibayar,
        sisa,
        `${pct}%`,
        status,
        `${startMName} ${loan.start_year}`,
        `${endMName} ${loan.est_paid_year}`
      ];
    })
  ];
  const wsCicilan = XLSX.utils.aoa_to_sheet(cicilanData);
  XLSX.utils.book_append_sheet(wb, wsCicilan, 'Cicilan');

  // Write file
  XLSX.writeFile(wb, `finplan-overview-${year}.xlsx`);
}
