import type {
  MonthlyRecord,
  MonthSummary,
  IncomeSource,
  LoanItem,
  SavingsGoal,
  IncomeEntry,
  LoanPaymentEntry,
  InvestmentEntry,
  DailyLog,
  ExpenseMap,
} from '@/types';
import { EXPENSE_CATEGORIES, ALL_SUB_IDS } from './constants';
import { sum, monthKey, uid } from './utils';

// ---- Single-month math -----------------------------------------------------

export function monthIncome(rec?: MonthlyRecord): number {
  return rec ? sum(rec.income.map((i) => i.amount)) : 0;
}
export function monthExpense(rec?: MonthlyRecord): number {
  // Sum only the 31 known sub-categories so this always equals Σ categoryTotals.
  return rec ? sum(ALL_SUB_IDS.map((id) => rec.expenses[id] ?? 0)) : 0;
}
export function monthInvestment(rec?: MonthlyRecord): number {
  return rec ? sum(rec.investments.map((i) => i.amount)) : 0;
}
export function monthLoan(rec?: MonthlyRecord): number {
  return rec ? sum(rec.loans.map((l) => l.amount)) : 0;
}

export function summarizeMonth(rec?: MonthlyRecord): MonthSummary {
  const income = monthIncome(rec);
  const expense = monthExpense(rec);
  const investment = monthInvestment(rec);
  const loan = monthLoan(rec);
  return {
    income,
    expense,
    investment,
    loan,
    remaining: income - (expense + investment + loan),
  };
}

export function categoryTotal(
  rec: MonthlyRecord | undefined,
  categoryId: string,
): number {
  if (!rec) return 0;
  const cat = EXPENSE_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return 0;
  return sum(cat.subs.map((s) => rec.expenses[s.id] ?? 0));
}

export function categoryTotals(rec?: MonthlyRecord): Record<string, number> {
  return Object.fromEntries(
    EXPENSE_CATEGORIES.map((c) => [c.id, categoryTotal(rec, c.id)]),
  );
}

/** Does this month have any meaningful data entered? */
export function monthHasData(rec?: MonthlyRecord): boolean {
  if (!rec) return false;
  const s = summarizeMonth(rec);
  return s.income > 0 || s.expense > 0 || s.investment > 0 || s.loan > 0;
}

// ---- Daily logs (catatan harian) --------------------------------------------

/** Sum daily entries per sub-category id. Unknown sub-ids are ignored. */
export function dailyExpenseMap(logs: DailyLog[]): ExpenseMap {
  const map: ExpenseMap = {};
  for (const log of logs) {
    if (!ALL_SUB_IDS.includes(log.sub_id)) continue;
    map[log.sub_id] = (map[log.sub_id] ?? 0) + (Number.isFinite(log.amount) ? log.amount : 0);
  }
  return map;
}

/**
 * Fold daily logs into the year's monthly records at read time: each month's
 * effective expenses = manual entries + sum of its daily logs per sub-id.
 * Months that only have daily logs get a synthetic record so summaries,
 * aggregates, and `monthHasData` all see them. Pure — returns new records.
 */
export function mergeDailyIntoRecords(
  year: number,
  records: MonthlyRecord[],
  logs: DailyLog[],
): MonthlyRecord[] {
  if (!logs.length) return records;

  const logsByMonth = new Map<number, DailyLog[]>();
  for (const log of logs) {
    if (log.year !== year) continue;
    const list = logsByMonth.get(log.month);
    if (list) list.push(log);
    else logsByMonth.set(log.month, [log]);
  }
  if (!logsByMonth.size) return records;

  const merged = records.map((rec) => {
    const monthLogs = logsByMonth.get(rec.month);
    if (!monthLogs) return rec;
    logsByMonth.delete(rec.month);
    return { ...rec, expenses: addExpenseMaps(rec.expenses, dailyExpenseMap(monthLogs)) };
  });

  // Months with daily logs but no saved monthly record yet.
  for (const [month, monthLogs] of logsByMonth) {
    merged.push({
      id: monthKey(year, month),
      year,
      month,
      income: [],
      investments: [],
      loans: [],
      expenses: dailyExpenseMap(monthLogs),
      updated_at: 0,
    });
  }
  return merged;
}

function addExpenseMaps(a: ExpenseMap, b: ExpenseMap): ExpenseMap {
  const out: ExpenseMap = { ...a };
  for (const [id, v] of Object.entries(b)) {
    out[id] = (out[id] ?? 0) + v;
  }
  return out;
}

// ---- Year aggregation ------------------------------------------------------

export interface CategoryRow {
  categoryId: string;
  name: string;
  color: string;
  months: number[]; // length 12
  total: number;
  average: number;
}

export interface SourceRow {
  id: string;
  name: string;
  months: number[];
  total: number;
  average: number;
}

export interface YearAggregates {
  byMonth: (MonthlyRecord | undefined)[]; // length 12
  byMonthSummary: MonthSummary[]; // length 12
  totals: MonthSummary;
  averages: MonthSummary;
  expenseByCategory: CategoryRow[];
  incomeBySource: SourceRow[];
}

const EMPTY_SUMMARY: MonthSummary = {
  income: 0,
  expense: 0,
  investment: 0,
  loan: 0,
  remaining: 0,
};

export function aggregateYear(
  records: MonthlyRecord[],
  sources: IncomeSource[],
): YearAggregates {
  const byMonth = Array.from({ length: 12 }, (_, i) =>
    records.find((r) => r.month === i + 1),
  );
  const byMonthSummary = byMonth.map(summarizeMonth);

  const totals = byMonthSummary.reduce<MonthSummary>(
    (a, s) => ({
      income: a.income + s.income,
      expense: a.expense + s.expense,
      investment: a.investment + s.investment,
      loan: a.loan + s.loan,
      remaining: a.remaining + s.remaining,
    }),
    { ...EMPTY_SUMMARY },
  );

  const averages: MonthSummary = {
    income: totals.income / 12,
    expense: totals.expense / 12,
    investment: totals.investment / 12,
    loan: totals.loan / 12,
    remaining: totals.remaining / 12,
  };

  const expenseByCategory: CategoryRow[] = EXPENSE_CATEGORIES.map((c) => {
    const months = byMonth.map((r) => categoryTotal(r, c.id));
    const total = sum(months);
    return {
      categoryId: c.id,
      name: c.name,
      color: c.color,
      months,
      total,
      average: total / 12,
    };
  });

  const incomeBySource: SourceRow[] = sources.map((src) => {
    const months = byMonth.map((r) =>
      r ? sum(r.income.filter((i) => i.source_id === src.id).map((i) => i.amount)) : 0,
    );
    const total = sum(months);
    return { id: src.id, name: src.name, months, total, average: total / 12 };
  });

  // Income from sources no longer in the master list still belongs in the year
  // totals, so surface it as a "Lainnya" row to keep the breakdown reconciled.
  const knownIds = new Set(sources.map((s) => s.id));
  const otherMonths = byMonth.map((r) =>
    r ? sum(r.income.filter((i) => !knownIds.has(i.source_id)).map((i) => i.amount)) : 0,
  );
  const otherTotal = sum(otherMonths);
  if (otherTotal > 0) {
    incomeBySource.push({
      id: '__other__',
      name: 'Lainnya',
      months: otherMonths,
      total: otherTotal,
      average: otherTotal / 12,
    });
  }

  return {
    byMonth,
    byMonthSummary,
    totals,
    averages,
    expenseByCategory,
    incomeBySource,
  };
}

// ---- Loan progress ---------------------------------------------------------

export interface LoanProgress {
  loan: LoanItem;
  paid: number;
  remaining: number;
  pct: number; // 0..1
  status: 'Lunas' | 'Aktif';
}

export function loanProgress(
  loans: LoanItem[],
  records: MonthlyRecord[],
): LoanProgress[] {
  return loans.map((loan) => {
    const paid = sum(
      records.flatMap((r) =>
        r.loans.filter((l) => l.loan_id === loan.id).map((l) => l.amount),
      ),
    );
    const remaining = Math.max(loan.total_amount - paid, 0);
    const pct = loan.total_amount > 0 ? Math.min(paid / loan.total_amount, 1) : 0;
    const status: 'Lunas' | 'Aktif' =
      loan.total_amount > 0 && paid >= loan.total_amount ? 'Lunas' : 'Aktif';
    return { loan, paid, remaining, pct, status };
  });
}

// ---- Savings / investment goal progress ------------------------------------

export interface SavingsProgress {
  goal: SavingsGoal;
  saved: number; // accumulated across the year's records
  remaining: number;
  pct: number; // 0..1 (0 when target is open-ended)
  hasTarget: boolean;
  status: 'Tercapai' | 'Berjalan';
}

export function savingsProgress(
  goals: SavingsGoal[],
  records: MonthlyRecord[],
): SavingsProgress[] {
  return goals.map((goal) => {
    const saved = sum(
      records.flatMap((r) =>
        r.investments.filter((i) => i.goal_id === goal.id).map((i) => i.amount),
      ),
    );
    const hasTarget = goal.target_amount > 0;
    const remaining = hasTarget ? Math.max(goal.target_amount - saved, 0) : 0;
    const pct = hasTarget ? Math.min(saved / goal.target_amount, 1) : 0;
    const status: 'Tercapai' | 'Berjalan' =
      hasTarget && saved >= goal.target_amount ? 'Tercapai' : 'Berjalan';
    return { goal, saved, remaining, pct, hasTarget, status };
  });
}

// ---- Builders --------------------------------------------------------------

/** A fresh month record seeded from the year's master data. */
export function blankMonth(
  year: number,
  month: number,
  sources: IncomeSource[],
  loans: LoanItem[],
  goals: SavingsGoal[] = [],
): MonthlyRecord {
  const income: IncomeEntry[] = sources.map((s) => ({
    source_id: s.id,
    name: s.name,
    amount: 0,
  }));
  const loanRows: LoanPaymentEntry[] = loans.map((l) => ({
    loan_id: l.id,
    name: l.name,
    amount: 0,
  }));
  const investments: InvestmentEntry[] = goals.map((g) => ({
    id: uid(),
    goal_id: g.id,
    name: g.name,
    amount: 0,
  }));
  return {
    id: monthKey(year, month),
    year,
    month,
    income,
    investments,
    loans: loanRows,
    expenses: {},
    updated_at: 0,
  };
}
