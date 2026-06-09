import { describe, it, expect } from 'vitest';
import {
  summarizeMonth,
  aggregateYear,
  loanProgress,
  savingsProgress,
  categoryTotal,
  monthHasData,
  blankMonth,
} from '../calc';
import type { MonthlyRecord, LoanItem, IncomeSource, SavingsGoal } from '../../types';

const SRC: IncomeSource[] = [
  { id: 'a', year: 2026, name: 'Gaji Aduy', order: 0 },
  { id: 'b', year: 2026, name: 'Gaji Nuyuy', order: 1 },
];
const LOAN: LoanItem = {
  id: 'rumah',
  year: 2026,
  name: 'Rumah',
  total_amount: 300_000_000,
  start_month: 1,
  start_year: 2026,
  est_paid_month: 12,
  est_paid_year: 2049,
  order: 0,
};

// Juni figures taken verbatim from the source spreadsheet (Input Master).
const june: MonthlyRecord = {
  id: '2026-06',
  year: 2026,
  month: 6,
  income: [
    { source_id: 'a', name: 'Gaji Aduy', amount: 16_000_000 },
    { source_id: 'b', name: 'Gaji Nuyuy', amount: 5_000_000 },
  ],
  investments: [
    { id: 'i1', name: 'Dana Darurat', amount: 1_600_000 },
    { id: 'i2', name: 'Zakat mal', amount: 400_000 },
    { id: 'i3', name: 'Jk Pendek', amount: 2_000_000 },
    { id: 'i4', name: 'Jk Panjang', amount: 1_500_000 },
    { id: 'i5', name: 'Anak', amount: 1_200_000 },
    { id: 'i6', name: 'Qurban', amount: 350_000 },
  ],
  loans: [{ loan_id: 'rumah', name: 'Rumah', amount: 1_200_000 }],
  expenses: {
    tt_perawatan: 50_000,
    tt_listrik: 246_000,
    tt_tv: 475_000,
    tr_perawatan: 167_000,
    tr_bensin: 200_000,
    tr_online: 800_000,
    mk_rumah: 4_000_000,
    pk_baju: 200_000,
    ds_donasi: 200_000,
    ds_keluarga: 2_000_000,
    ks_asuransi: 172_500,
    ks_obat: 1_000_000,
    ks_gigi: 59_000,
    ks_perawatan: 1_700_000,
    pd_biaya: 300_000,
    hb_langganan: 144_700,
    hb_lainnya: 500_000,
  },
  updated_at: 1,
};

describe('summarizeMonth — matches the source spreadsheet (Juni 2026)', () => {
  const s = summarizeMonth(june);
  it('income = 21.000.000', () => expect(s.income).toBe(21_000_000));
  it('expense (non-cicilan) = 12.214.200', () => expect(s.expense).toBe(12_214_200));
  it('investment = 7.050.000', () => expect(s.investment).toBe(7_050_000));
  it('loan = 1.200.000', () => expect(s.loan).toBe(1_200_000));
  it('remaining = 535.800', () => expect(s.remaining).toBe(535_800));
});

describe('categoryTotal derives from sub-categories', () => {
  it('Tempat Tinggal = 771.000', () =>
    expect(categoryTotal(june, 'tempat_tinggal')).toBe(771_000));
  it('Kesehatan & Perawatan Diri = 2.931.500', () =>
    expect(categoryTotal(june, 'kesehatan')).toBe(2_931_500));
  it('unknown category = 0', () => expect(categoryTotal(june, 'nope')).toBe(0));
});

describe('monthHasData', () => {
  it('a blank seeded month is empty', () =>
    expect(monthHasData(blankMonth(2026, 1, SRC, [LOAN]))).toBe(false));
  it('june has data', () => expect(monthHasData(june)).toBe(true));
  it('undefined → false', () => expect(monthHasData(undefined)).toBe(false));
});

describe('aggregateYear & loanProgress', () => {
  const agg = aggregateYear([june], SRC);
  it('total income across the year', () => expect(agg.totals.income).toBe(21_000_000));
  it('average = total / 12', () =>
    expect(agg.averages.income).toBeCloseTo(21_000_000 / 12));
  it('always exposes all 8 expense categories', () =>
    expect(agg.expenseByCategory).toHaveLength(8));
  it('income split by source', () =>
    expect(agg.incomeBySource.find((r) => r.id === 'a')?.total).toBe(16_000_000));

  const lp = loanProgress([LOAN], [june]);
  it('paid = sum of payments', () => expect(lp[0]?.paid).toBe(1_200_000));
  it('remaining = total - paid', () => expect(lp[0]?.remaining).toBe(298_800_000));
  it('status is Aktif until fully paid', () => expect(lp[0]?.status).toBe('Aktif'));
});

describe('savingsProgress (investment/savings goals)', () => {
  const goal: SavingsGoal = {
    id: 'g1',
    year: 2026,
    name: 'Dana Darurat',
    target_amount: 10_000_000,
    order: 0,
  };
  const recs: MonthlyRecord[] = [
    { ...june, investments: [{ id: 'x', goal_id: 'g1', name: 'Dana Darurat', amount: 4_000_000 }] },
    {
      ...june,
      id: '2026-07',
      month: 7,
      investments: [{ id: 'y', goal_id: 'g1', name: 'Dana Darurat', amount: 3_000_000 }],
    },
  ];
  const sp = savingsProgress([goal], recs);
  it('saved = sum of contributions across months', () => expect(sp[0]?.saved).toBe(7_000_000));
  it('remaining = target - saved', () => expect(sp[0]?.remaining).toBe(3_000_000));
  it('pct = saved / target', () => expect(sp[0]?.pct).toBeCloseTo(0.7));
  it('status Berjalan until target reached', () => expect(sp[0]?.status).toBe('Berjalan'));

  it('open-ended goal (target 0) has no target', () => {
    const open: SavingsGoal = { ...goal, id: 'g2', target_amount: 0 };
    const [p] = savingsProgress([open], recs);
    expect(p?.hasTarget).toBe(false);
    expect(p?.pct).toBe(0);
  });
});
