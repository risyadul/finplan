// Domain model for FinPlan — mirrors the source financial-management spreadsheet.
// All amounts are whole Rupiah (no decimals). Timestamps are epoch ms.

export type ThemePref = 'light' | 'dark' | 'system';

/** A configured year. id === String(year), e.g. "2026". */
export interface YearConfig {
  id: string;
  year: number;
  created_at: number;
}

/** Master income source for a year (Gaji, Freelance, Bisnis, ...). Max 10/year. */
export interface IncomeSource {
  id: string;
  year: number;
  name: string;
  order: number;
}

/** Master loan/installment for a year (KPR, Motor, ...). Max 10/year. */
export interface LoanItem {
  id: string;
  year: number;
  name: string;
  total_amount: number;
  start_month: number; // 1-12
  start_year: number;
  est_paid_month: number; // 1-12
  est_paid_year: number;
  order: number;
}

/** One income row in a month, referencing a master source (name is a snapshot). */
export interface IncomeEntry {
  source_id: string;
  name: string;
  amount: number;
}

/** A monthly contribution toward a savings/investment goal. */
export interface InvestmentEntry {
  id: string;
  goal_id?: string; // references SavingsGoal.id (optional for legacy data)
  name: string;
  amount: number;
}

/** Master savings/investment target for a year (Dana Darurat, Qurban, ...). */
export interface SavingsGoal {
  id: string;
  year: number;
  name: string;
  target_amount: number; // 0 = no target (open-ended)
  order: number;
}

/** A loan payment made in a month, referencing a master loan. */
export interface LoanPaymentEntry {
  loan_id: string;
  name: string;
  amount: number;
}

/**
 * Expenses for a month, keyed by stable sub-category id (see EXPENSE_CATEGORIES).
 * Category totals are always derived, never stored.
 */
export type ExpenseMap = Record<string, number>;

/**
 * One daily expense entry (catatan harian). Categorised with the same fixed
 * sub-category taxonomy; sums per sub-id are merged into the month's expenses
 * at read time (see mergeDailyIntoRecords) — never stored on MonthlyRecord.
 */
export interface DailyLog {
  id: string;
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  sub_id: string; // EXPENSE_CATEGORIES sub-category id
  note: string;
  amount: number;
  created_at: number;
}

/** A full month of recapped data. id === `${year}-${MM}`, e.g. "2026-06". */
export interface MonthlyRecord {
  id: string;
  year: number;
  month: number; // 1-12
  income: IncomeEntry[];
  investments: InvestmentEntry[];
  loans: LoanPaymentEntry[];
  expenses: ExpenseMap;
  updated_at: number;
}

export interface AppSettings {
  id: 'app';
  theme: ThemePref;
}

/** Derived summary for a single month. */
export interface MonthSummary {
  income: number;
  expense: number; // total non-cicilan expenses
  investment: number;
  loan: number;
  remaining: number; // income - (expense + investment + loan)
}

/** A full backup payload for export/import. */
export interface BackupPayload {
  app: 'finplan';
  version: 1;
  exported_at: number;
  years: YearConfig[];
  income_sources: IncomeSource[];
  loan_items: LoanItem[];
  savings_goals: SavingsGoal[];
  monthly_records: MonthlyRecord[];
  /** Optional for backups made before the daily log feature existed. */
  daily_logs?: DailyLog[];
  settings: AppSettings | null;
}
