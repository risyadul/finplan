import { exportBackup, importBackup, type ImportResult } from '@/db/repo';
import type {
  BackupPayload,
  MonthlyRecord,
  IncomeSource,
  LoanItem,
  SavingsGoal,
  DailyLog,
} from '@/types';
import { MONTHS_ID, SUB_LOOKUP } from '@/lib/constants';
import {
  aggregateYear,
  loanProgress,
  savingsProgress,
  mergeDailyIntoRecords,
} from '@/lib/calc';

function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Download a full JSON backup of all data. */
export async function downloadBackupJSON(): Promise<void> {
  const data = await exportBackup();
  const ts = new Date().toISOString().slice(0, 10);
  downloadBlob(
    `finplan-backup-${ts}.json`,
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  );
}

export async function readBackupFile(file: File): Promise<BackupPayload> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('File tidak bisa dibaca (bukan JSON yang valid).');
  }
  if (!parsed || (parsed as BackupPayload).app !== 'finplan') {
    throw new Error('File backup tidak dikenali.');
  }
  return parsed as BackupPayload;
}

export async function restoreBackup(file: File): Promise<ImportResult> {
  const payload = await readBackupFile(file);
  return importBackup(payload, 'replace');
}

/** Export a full year's overview to a multi-sheet .xlsx workbook. */
export async function exportYearXlsx(
  year: number,
  records: MonthlyRecord[],
  sources: IncomeSource[],
  loans: LoanItem[],
  goals: SavingsGoal[] = [],
  dailyLogs: DailyLog[] = [],
): Promise<void> {
  // SheetJS is CommonJS; under Vite the API can land on `.default`, so resolve
  // whichever object actually carries `utils`.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mod: any = await import('xlsx');
  const XLSX: typeof import('xlsx') = mod?.default?.utils ? mod.default : mod;
  // Daily logs are folded into each month's expenses so every sheet reconciles.
  const effectiveRecords = mergeDailyIntoRecords(year, records, dailyLogs);
  const agg = aggregateYear(effectiveRecords, sources);
  const wb = XLSX.utils.book_new();
  const header = ['Kategori', ...MONTHS_ID, 'Total', 'Rata-rata'];

  const summaryRows = [
    ['Pendapatan', ...agg.byMonthSummary.map((s) => s.income), agg.totals.income, Math.round(agg.averages.income)],
    ['Pengeluaran', ...agg.byMonthSummary.map((s) => s.expense), agg.totals.expense, Math.round(agg.averages.expense)],
    ['Investasi', ...agg.byMonthSummary.map((s) => s.investment), agg.totals.investment, Math.round(agg.averages.investment)],
    ['Cicilan', ...agg.byMonthSummary.map((s) => s.loan), agg.totals.loan, Math.round(agg.averages.loan)],
    ['Dana Tersisa', ...agg.byMonthSummary.map((s) => s.remaining), agg.totals.remaining, Math.round(agg.averages.remaining)],
  ];
  const ws1 = XLSX.utils.aoa_to_sheet([[`Overview ${year}`], [], header, ...summaryRows]);
  XLSX.utils.book_append_sheet(wb, ws1, 'Ringkasan');

  const catRows = agg.expenseByCategory.map((c) => [
    c.name,
    ...c.months,
    c.total,
    Math.round(c.average),
  ]);
  const ws2 = XLSX.utils.aoa_to_sheet([['Ringkasan Pengeluaran'], [], header, ...catRows]);
  XLSX.utils.book_append_sheet(wb, ws2, 'Pengeluaran');

  const srcRows = agg.incomeBySource.map((s) => [
    s.name,
    ...s.months,
    s.total,
    Math.round(s.average),
  ]);
  const ws3 = XLSX.utils.aoa_to_sheet([['Ringkasan Pendapatan'], [], header, ...srcRows]);
  XLSX.utils.book_append_sheet(wb, ws3, 'Pendapatan');

  const lp = loanProgress(loans, effectiveRecords);
  const loanRows = lp.map((l) => [
    l.loan.name,
    l.loan.total_amount,
    l.paid,
    l.remaining,
    `${Math.round(l.pct * 100)}%`,
    l.status,
  ]);
  const ws4 = XLSX.utils.aoa_to_sheet([
    ['Ringkasan Cicilan'],
    [],
    ['Nama', 'Total', 'Dibayar', 'Sisa', 'Progres', 'Status'],
    ...loanRows,
  ]);
  XLSX.utils.book_append_sheet(wb, ws4, 'Cicilan');

  const sp = savingsProgress(goals, effectiveRecords);
  const goalRows = sp.map((p) => [
    p.goal.name,
    p.hasTarget ? p.goal.target_amount : 0,
    p.saved,
    p.hasTarget ? p.remaining : 0,
    p.hasTarget ? `${Math.round(p.pct * 100)}%` : '-',
    p.hasTarget ? p.status : 'Tanpa target',
  ]);
  const ws5 = XLSX.utils.aoa_to_sheet([
    ['Ringkasan Target Investasi & Tabungan'],
    [],
    ['Nama', 'Target', 'Terkumpul', 'Sisa', 'Progres', 'Status'],
    ...goalRows,
  ]);
  XLSX.utils.book_append_sheet(wb, ws5, 'Investasi');

  if (dailyLogs.length) {
    const sorted = dailyLogs
      .slice()
      .sort((a, b) => a.month - b.month || a.day - b.day || a.created_at - b.created_at);
    const dailyRows = sorted.map((log) => {
      const lookup = SUB_LOOKUP[log.sub_id];
      return [
        `${log.day} ${MONTHS_ID[log.month - 1]} ${log.year}`,
        lookup?.category.name ?? '-',
        lookup?.sub.name ?? log.sub_id,
        log.note,
        log.amount,
      ];
    });
    const ws6 = XLSX.utils.aoa_to_sheet([
      ['Catatan Harian'],
      [],
      ['Tanggal', 'Kategori', 'Sub-kategori', 'Catatan', 'Nominal'],
      ...dailyRows,
    ]);
    XLSX.utils.book_append_sheet(wb, ws6, 'Harian');
  }

  XLSX.writeFile(wb, `finplan-${year}.xlsx`);
}
