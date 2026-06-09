import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type {
  YearConfig,
  IncomeSource,
  LoanItem,
  SavingsGoal,
  MonthlyRecord,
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
