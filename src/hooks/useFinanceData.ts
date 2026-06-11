import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type {
  YearConfig,
  IncomeSource,
  LoanItem,
  SavingsGoal,
  MonthlyRecord,
  DailyLog,
} from '@/types';

export function useYears(): YearConfig[] | undefined {
  return useLiveQuery(() => db.years.orderBy('year').reverse().toArray(), []);
}

export function useIncomeSources(year: number): IncomeSource[] | undefined {
  return useLiveQuery(
    () => db.income_sources.where('year').equals(year).sortBy('order'),
    [year],
  );
}

export function useLoanItems(year: number): LoanItem[] | undefined {
  return useLiveQuery(
    () => db.loan_items.where('year').equals(year).sortBy('order'),
    [year],
  );
}

export function useSavingsGoals(year: number): SavingsGoal[] | undefined {
  return useLiveQuery(
    () => db.savings_goals.where('year').equals(year).sortBy('order'),
    [year],
  );
}

export function useYearRecords(year: number): MonthlyRecord[] | undefined {
  return useLiveQuery(
    () => db.monthly_records.where('year').equals(year).toArray(),
    [year],
  );
}

/**
 * Daily-log query results carry the year/month they were queried for. While
 * useLiveQuery re-runs after a year/month switch it keeps returning the
 * previous result — an empty array is indistinguishable from "loaded", so the
 * stamp (not the rows) is what makes the stale check exact.
 */
export interface YearDailyLogs {
  year: number;
  logs: DailyLog[];
}

export interface MonthDailyLogs {
  year: number;
  month: number;
  logs: DailyLog[];
}

export function useYearDailyLogs(year: number): YearDailyLogs | undefined {
  return useLiveQuery(
    async () => ({
      year,
      logs: await db.daily_logs.where('year').equals(year).toArray(),
    }),
    [year],
  );
}

export function useMonthDailyLogs(
  year: number,
  month: number,
): MonthDailyLogs | undefined {
  return useLiveQuery(
    async () => {
      const logs = await db.daily_logs.where('[year+month]').equals([year, month]).toArray();
      return {
        year,
        month,
        logs: logs.sort((a, b) => a.day - b.day || a.created_at - b.created_at),
      };
    },
    [year, month],
  );
}

export interface YearStatus {
  exists: boolean;
  sources: number;
  loans: number;
}

export function useYearStatus(year: number): YearStatus | undefined {
  return useLiveQuery(async () => {
    const [y, sources, loans] = await Promise.all([
      db.years.get(String(year)),
      db.income_sources.where('year').equals(year).count(),
      db.loan_items.where('year').equals(year).count(),
    ]);
    return { exists: !!y, sources, loans };
  }, [year]);
}
