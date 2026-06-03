export interface YearConfig {
  id: string; // "2026"
  year: number;
  created_at: number;
}

export interface IncomeSource {
  id: string;
  year: number;
  name: string;
  order: number;
}

export interface LoanItem {
  id: string;
  year: number;
  name: string;
  total_amount: number;
  start_month: number;
  start_year: number;
  est_paid_month: number;
  est_paid_year: number;
  order: number;
}

export interface IncomeEntry {
  source_id: string;
  name: string;
  amount: number;
}

export interface InvestmentEntry {
  name: string;
  amount: number;
}

export interface LoanPaymentEntry {
  loan_id: string;
  name: string;
  amount: number;
}

export interface ExpenseItem {
  name: string;
  amount: number;
}

export interface ExpenseCategory {
  category: string;
  items: ExpenseItem[];
  total: number;
}

export interface MonthlyRecord {
  id: string; // "2026-06"
  year: number;
  month: number;
  income: IncomeEntry[];
  investments: InvestmentEntry[];
  loans: LoanPaymentEntry[];
  expenses: ExpenseCategory[];
  updated_at: number;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  language: 'id';
  currency: 'IDR';
}
