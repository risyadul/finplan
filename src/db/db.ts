import Dexie, { type Table } from 'dexie';
import type {
  YearConfig,
  IncomeSource,
  LoanItem,
  SavingsGoal,
  MonthlyRecord,
  DailyLog,
  AppSettings,
} from '@/types';

export class FinPlanDB extends Dexie {
  years!: Table<YearConfig, string>;
  income_sources!: Table<IncomeSource, string>;
  loan_items!: Table<LoanItem, string>;
  savings_goals!: Table<SavingsGoal, string>;
  monthly_records!: Table<MonthlyRecord, string>;
  daily_logs!: Table<DailyLog, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('finplan');
    this.version(1).stores({
      years: 'id, year',
      income_sources: 'id, year, order',
      loan_items: 'id, year, order',
      monthly_records: 'id, year, [year+month]',
      settings: 'id',
    });
    // v2 introduces savings/investment goals.
    this.version(2).stores({
      savings_goals: 'id, year, order',
    });
    // v3 introduces daily expense logs (catatan harian).
    this.version(3).stores({
      daily_logs: 'id, year, [year+month]',
    });
  }
}

export const db = new FinPlanDB();
