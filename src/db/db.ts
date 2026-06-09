import Dexie, { type Table } from 'dexie';
import type {
  YearConfig,
  IncomeSource,
  LoanItem,
  SavingsGoal,
  MonthlyRecord,
  AppSettings,
} from '@/types';

export class FinPlanDB extends Dexie {
  years!: Table<YearConfig, string>;
  income_sources!: Table<IncomeSource, string>;
  loan_items!: Table<LoanItem, string>;
  savings_goals!: Table<SavingsGoal, string>;
  monthly_records!: Table<MonthlyRecord, string>;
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
  }
}

export const db = new FinPlanDB();
