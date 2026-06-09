import { db } from './db';
import type {
  YearConfig,
  IncomeSource,
  LoanItem,
  SavingsGoal,
  MonthlyRecord,
  AppSettings,
  BackupPayload,
} from '@/types';
import { monthKey } from '@/lib/utils';

// ---- Years -----------------------------------------------------------------

export async function ensureYear(year: number): Promise<YearConfig> {
  const id = String(year);
  const existing = await db.years.get(id);
  if (existing) return existing;
  const cfg: YearConfig = { id, year, created_at: Date.now() };
  await db.years.put(cfg);
  return cfg;
}

export async function listYears(): Promise<YearConfig[]> {
  return db.years.orderBy('year').reverse().toArray();
}

export async function deleteYear(year: number): Promise<void> {
  await db.transaction(
    'rw',
    [db.years, db.income_sources, db.loan_items, db.savings_goals, db.monthly_records],
    async () => {
      await db.years.delete(String(year));
      await db.income_sources.where('year').equals(year).delete();
      await db.loan_items.where('year').equals(year).delete();
      await db.savings_goals.where('year').equals(year).delete();
      await db.monthly_records.where('year').equals(year).delete();
    },
  );
}

// ---- Master data (income sources + loans + savings goals) ------------------

export async function listIncomeSources(year: number): Promise<IncomeSource[]> {
  return db.income_sources.where('year').equals(year).sortBy('order');
}

export async function listLoanItems(year: number): Promise<LoanItem[]> {
  return db.loan_items.where('year').equals(year).sortBy('order');
}

export async function listSavingsGoals(year: number): Promise<SavingsGoal[]> {
  return db.savings_goals.where('year').equals(year).sortBy('order');
}

/** Replace the full master set for a year (sources + loans + goals) atomically. */
export async function saveYearMaster(
  year: number,
  sources: IncomeSource[],
  loans: LoanItem[],
  goals: SavingsGoal[] = [],
): Promise<void> {
  await db.transaction(
    'rw',
    [db.years, db.income_sources, db.loan_items, db.savings_goals],
    async () => {
      await ensureYear(year);
      await db.income_sources.where('year').equals(year).delete();
      await db.loan_items.where('year').equals(year).delete();
      await db.savings_goals.where('year').equals(year).delete();
      if (sources.length) await db.income_sources.bulkPut(sources);
      if (loans.length) await db.loan_items.bulkPut(loans);
      if (goals.length) await db.savings_goals.bulkPut(goals);
    },
  );
}

// ---- Monthly records -------------------------------------------------------

export async function getMonth(
  year: number,
  month: number,
): Promise<MonthlyRecord | undefined> {
  return db.monthly_records.get(monthKey(year, month));
}

export async function getYearRecords(year: number): Promise<MonthlyRecord[]> {
  return db.monthly_records.where('year').equals(year).toArray();
}

export async function saveMonth(rec: MonthlyRecord): Promise<void> {
  await db.monthly_records.put({ ...rec, updated_at: Date.now() });
}

export async function deleteMonth(year: number, month: number): Promise<void> {
  await db.monthly_records.delete(monthKey(year, month));
}

// ---- Settings --------------------------------------------------------------

export async function getSettings(): Promise<AppSettings | undefined> {
  return db.settings.get('app');
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await db.settings.put({ ...settings, id: 'app' });
}

// ---- Backup / restore / reset ----------------------------------------------

export async function exportBackup(): Promise<BackupPayload> {
  const [years, income_sources, loan_items, savings_goals, monthly_records, settings] =
    await Promise.all([
      db.years.toArray(),
      db.income_sources.toArray(),
      db.loan_items.toArray(),
      db.savings_goals.toArray(),
      db.monthly_records.toArray(),
      getSettings(),
    ]);
  return {
    app: 'finplan',
    version: 1,
    exported_at: Date.now(),
    years,
    income_sources,
    loan_items,
    savings_goals,
    monthly_records,
    settings: settings ?? null,
  };
}

export async function importBackup(
  payload: BackupPayload,
  mode: 'replace' | 'merge' = 'replace',
): Promise<void> {
  if (!payload || payload.app !== 'finplan') {
    throw new Error('File backup tidak valid.');
  }
  if (payload.version !== 1) {
    throw new Error('Versi file backup tidak didukung.');
  }
  const tables = [
    payload.years,
    payload.income_sources,
    payload.loan_items,
    payload.savings_goals,
    payload.monthly_records,
  ];
  if (tables.some((t) => t !== undefined && !Array.isArray(t))) {
    throw new Error('Struktur file backup tidak valid.');
  }
  await db.transaction(
    'rw',
    [
      db.years,
      db.income_sources,
      db.loan_items,
      db.savings_goals,
      db.monthly_records,
      db.settings,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.years.clear(),
          db.income_sources.clear(),
          db.loan_items.clear(),
          db.savings_goals.clear(),
          db.monthly_records.clear(),
        ]);
      }
      await db.years.bulkPut(payload.years ?? []);
      await db.income_sources.bulkPut(payload.income_sources ?? []);
      await db.loan_items.bulkPut(payload.loan_items ?? []);
      await db.savings_goals.bulkPut(payload.savings_goals ?? []);
      await db.monthly_records.bulkPut(payload.monthly_records ?? []);
      if (payload.settings) await db.settings.put(payload.settings);
    },
  );
}

export async function resetAll(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.years,
      db.income_sources,
      db.loan_items,
      db.savings_goals,
      db.monthly_records,
      db.settings,
    ],
    async () => {
      await Promise.all([
        db.years.clear(),
        db.income_sources.clear(),
        db.loan_items.clear(),
        db.savings_goals.clear(),
        db.monthly_records.clear(),
        db.settings.clear(),
      ]);
    },
  );
}
