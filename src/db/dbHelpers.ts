import { db } from './db';
import type { YearConfig, IncomeSource, LoanItem, MonthlyRecord, IncomeEntry, LoanPaymentEntry } from '../types';
import { EXPENSE_STRUCTURE } from '../lib/constants';

// Helper to generate a simple UUID-like string
export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export async function hasYearConfig(year: number): Promise<boolean> {
  const config = await db.years.get(String(year));
  return !!config;
}

export async function setupNewYear(
  year: number,
  incomeSources: string[],
  loans: { name: string; total_amount: number; start_month: number; start_year: number; est_paid_month: number; est_paid_year: number }[]
): Promise<void> {
  const yearId = String(year);
  
  await db.transaction('rw', [db.years, db.income_sources, db.loan_items], async () => {
    // 1. Save Year Config
    const yearConfig: YearConfig = {
      id: yearId,
      year,
      created_at: Date.now()
    };
    await db.years.put(yearConfig);

    // 2. Save Income Sources
    const existingSources = await db.income_sources.where('year').equals(year).toArray();
    if (existingSources.length > 0) {
      await db.income_sources.bulkDelete(existingSources.map(s => s.id));
    }
    
    const sourceEntities: IncomeSource[] = incomeSources
      .filter(name => name.trim() !== '')
      .map((name, index) => ({
        id: generateId(),
        year,
        name: name.trim(),
        order: index
      }));
    
    if (sourceEntities.length > 0) {
      await db.income_sources.bulkAdd(sourceEntities);
    }

    // 3. Save Loan Items
    const existingLoans = await db.loan_items.where('year').equals(year).toArray();
    if (existingLoans.length > 0) {
      await db.loan_items.bulkDelete(existingLoans.map(l => l.id));
    }

    const loanEntities: LoanItem[] = loans
      .filter(l => l.name.trim() !== '')
      .map((l, index) => ({
        id: generateId(),
        year,
        name: l.name.trim(),
        total_amount: l.total_amount,
        start_month: l.start_month,
        start_year: l.start_year,
        est_paid_month: l.est_paid_month,
        est_paid_year: l.est_paid_year,
        order: index
      }));
    
    if (loanEntities.length > 0) {
      await db.loan_items.bulkAdd(loanEntities);
    }
  });
}

export async function getYearConfig(year: number): Promise<{
  config: YearConfig | undefined;
  incomeSources: IncomeSource[];
  loanItems: LoanItem[];
}> {
  const config = await db.years.get(String(year));
  const incomeSources = await db.income_sources.where('year').equals(year).sortBy('order');
  const loanItems = await db.loan_items.where('year').equals(year).sortBy('order');
  
  return {
    config,
    incomeSources,
    loanItems
  };
}

export async function getMonthlyRecord(year: number, month: number): Promise<MonthlyRecord> {
  const recordId = `${year}-${String(month).padStart(2, '0')}`;
  const existing = await db.monthly_records.get(recordId);
  
  if (existing) {
    // Return existing record but merge with new master structures if they were changed
    const { incomeSources, loanItems } = await getYearConfig(year);
    
    // Merge income entries
    const mergedIncome: IncomeEntry[] = incomeSources.map(source => {
      const found = existing.income.find(i => i.source_id === source.id);
      return {
        source_id: source.id,
        name: source.name,
        amount: found ? found.amount : 0
      };
    });

    // Merge loan entries
    const mergedLoans: LoanPaymentEntry[] = loanItems.map(loan => {
      const found = existing.loans.find(l => l.loan_id === loan.id);
      return {
        loan_id: loan.id,
        name: loan.name,
        amount: found ? found.amount : 0
      };
    });

    return {
      ...existing,
      income: mergedIncome,
      loans: mergedLoans
    };
  }

  // If no existing record, create a new pre-filled one based on current master setup
  const { incomeSources, loanItems } = await getYearConfig(year);
  
  const income: IncomeEntry[] = incomeSources.map(source => ({
    source_id: source.id,
    name: source.name,
    amount: 0
  }));

  const loans: LoanPaymentEntry[] = loanItems.map(loan => ({
    loan_id: loan.id,
    name: loan.name,
    amount: 0
  }));

  // Setup default 6 investment entries (matching Rumah Ramai sample)
  const defaultInvestments = [
    { name: 'Dana Darurat' },
    { name: 'Zakat mal' },
    { name: 'Tabungan goals jk pendek' },
    { name: 'Tabungan goals jk panjang' },
    { name: 'Anak' },
    { name: 'Qurban' }
  ];
  
  const investments = defaultInvestments.map(inv => ({
    name: inv.name,
    amount: 0
  }));

  const expenses = EXPENSE_STRUCTURE.map(cat => ({
    category: cat.category,
    items: cat.items.map(item => ({ name: item.name, amount: 0 })),
    total: 0
  }));

  return {
    id: recordId,
    year,
    month,
    income,
    investments,
    loans,
    expenses,
    updated_at: Date.now()
  };
}

export async function saveMonthlyRecord(record: MonthlyRecord): Promise<void> {
  // Compute totals for each category before saving
  const processedExpenses = record.expenses.map(cat => {
    const total = cat.items.reduce((sum, item) => sum + (item.amount || 0), 0);
    return {
      ...cat,
      total
    };
  });

  const processedRecord: MonthlyRecord = {
    ...record,
    expenses: processedExpenses,
    updated_at: Date.now()
  };

  await db.monthly_records.put(processedRecord);
}

export async function getYearlyRecords(year: number): Promise<MonthlyRecord[]> {
  return db.monthly_records.where('year').equals(year).toArray();
}

export async function deleteYearData(year: number): Promise<void> {
  const yearId = String(year);
  await db.transaction('rw', [db.years, db.income_sources, db.loan_items, db.monthly_records], async () => {
    await db.years.delete(yearId);
    
    const sources = await db.income_sources.where('year').equals(year).toArray();
    await db.income_sources.bulkDelete(sources.map(s => s.id));
    
    const loans = await db.loan_items.where('year').equals(year).toArray();
    await db.loan_items.bulkDelete(loans.map(l => l.id));
    
    const records = await db.monthly_records.where('year').equals(year).toArray();
    await db.monthly_records.bulkDelete(records.map(r => r.id));
  });
}

export async function resetAllDatabase(): Promise<void> {
  await db.transaction('rw', [db.years, db.income_sources, db.loan_items, db.monthly_records], async () => {
    await db.years.clear();
    await db.income_sources.clear();
    await db.loan_items.clear();
    await db.monthly_records.clear();
  });
}
