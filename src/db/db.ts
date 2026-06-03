import Dexie, { type Table } from 'dexie';
import type { YearConfig, IncomeSource, LoanItem, MonthlyRecord } from '../types';

export class FinPlanDatabase extends Dexie {
  years!: Table<YearConfig, string>;
  income_sources!: Table<IncomeSource, string>;
  loan_items!: Table<LoanItem, string>;
  monthly_records!: Table<MonthlyRecord, string>;

  constructor() {
    super('FinPlanDatabase');
    this.version(1).stores({
      years: 'id',
      income_sources: 'id, year',
      loan_items: 'id, year',
      monthly_records: 'id, year, [year+month]',
    });
  }
}

export const db = new FinPlanDatabase();
