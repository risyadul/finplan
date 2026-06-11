import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  Target,
  CreditCard,
  TrendingDown,
  Plus,
  Trash2,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import {
  getMonth,
  saveMonth,
  saveYearMaster,
  listIncomeSources,
  listLoanItems,
  listSavingsGoals,
  listDailyLogs,
} from '@/db/repo';
import { dailyExpenseMap } from '@/lib/calc';
import {
  EXPENSE_CATEGORIES,
  MAX_INCOME_SOURCES,
  MAX_LOANS,
  MAX_SAVINGS_GOALS,
  monthName,
} from '@/lib/constants';
import { uid, cn, sum, monthKey } from '@/lib/utils';
import { formatRupiah } from '@/lib/format';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { TextInput } from '@/components/ui/TextField';
import { Collapsible } from '@/components/ui/Collapsible';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { MonthSelect, YearStepper } from '@/components/ui/Pickers';
import { useToast } from '@/components/ui/Toast';
import type { ReactNode } from 'react';
import type {
  MonthlyRecord,
  IncomeSource,
  LoanItem,
  SavingsGoal,
} from '@/types';

interface SourceDraft {
  id: string;
  name: string;
}
interface LoanDraft {
  id: string;
  name: string;
  total_amount: number;
  start_month: number;
  start_year: number;
  est_paid_month: number;
  est_paid_year: number;
}
interface GoalDraft {
  id: string;
  name: string;
  target_amount: number;
}
type AmountMap = Record<string, number>;

function SectionLabel({
  icon,
  title,
  total,
  count,
}: {
  icon: ReactNode;
  title: string;
  total: number;
  count?: string;
}) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        {icon}
        {title}
        {count && <span className="text-xs font-medium text-muted-foreground">{count}</span>}
      </h2>
      <span className="tnum text-sm font-semibold text-muted-foreground">
        {formatRupiah(total)}
      </span>
    </div>
  );
}

export default function InputMonthly() {
  const navigate = useNavigate();
  const { show } = useToast();
  const { year, month, setYear, setMonth } = useAppStore();

  const [ready, setReady] = useState(false);
  const [sources, setSources] = useState<SourceDraft[]>([]);
  const [loans, setLoans] = useState<LoanDraft[]>([]);
  const [goals, setGoals] = useState<GoalDraft[]>([]);
  const [incomeAmt, setIncomeAmt] = useState<AmountMap>({});
  const [loanAmt, setLoanAmt] = useState<AmountMap>({});
  const [goalAmt, setGoalAmt] = useState<AmountMap>({});
  const [expenses, setExpenses] = useState<AmountMap>({});
  // Read-only sums from the daily log (catatan harian), per sub-category.
  const [daily, setDaily] = useState<AmountMap>({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const pendingSwitch = useRef<(() => void) | null>(null);

  useEffect(() => {
    let active = true;
    setReady(false);
    (async () => {
      const [rec, srcs, lns, gls, dls] = await Promise.all([
        getMonth(year, month),
        listIncomeSources(year),
        listLoanItems(year),
        listSavingsGoals(year),
        listDailyLogs(year, month),
      ]);
      if (!active) return;
      setSources(srcs.map((s) => ({ id: s.id, name: s.name })));
      setLoans(
        lns.map((l) => ({
          id: l.id,
          name: l.name,
          total_amount: l.total_amount,
          start_month: l.start_month,
          start_year: l.start_year,
          est_paid_month: l.est_paid_month,
          est_paid_year: l.est_paid_year,
        })),
      );
      setGoals(gls.map((g) => ({ id: g.id, name: g.name, target_amount: g.target_amount })));

      const ia: AmountMap = {};
      rec?.income.forEach((i) => (ia[i.source_id] = i.amount));
      setIncomeAmt(ia);
      const la: AmountMap = {};
      rec?.loans.forEach((l) => (la[l.loan_id] = l.amount));
      setLoanAmt(la);
      const ga: AmountMap = {};
      rec?.investments.forEach((i) => {
        if (i.goal_id) ga[i.goal_id] = i.amount;
      });
      setGoalAmt(ga);
      setExpenses(rec?.expenses ? { ...rec.expenses } : {});
      setDaily(dailyExpenseMap(dls));

      setDirty(false);
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [year, month]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const touch = () => setDirty(true);

  const summary = useMemo(() => {
    const income = sum(sources.map((s) => incomeAmt[s.id] ?? 0));
    const investment = sum(goals.map((g) => goalAmt[g.id] ?? 0));
    const loan = sum(loans.map((l) => loanAmt[l.id] ?? 0));
    // Effective expense = manual input + accumulated daily log per sub-id.
    const expense = sum(
      EXPENSE_CATEGORIES.flatMap((c) =>
        c.subs.map((s) => (expenses[s.id] ?? 0) + (daily[s.id] ?? 0)),
      ),
    );
    return { income, investment, loan, expense, remaining: income - (expense + investment + loan) };
  }, [sources, loans, goals, incomeAmt, loanAmt, goalAmt, expenses, daily]);

  const catTotal = (subs: { id: string }[]) =>
    sum(subs.map((s) => (expenses[s.id] ?? 0) + (daily[s.id] ?? 0)));

  function setExpense(subId: string, v: number) {
    touch();
    setExpenses((e) => {
      const next = { ...e };
      if (v > 0) next[subId] = v;
      else delete next[subId];
      return next;
    });
  }

  function guard(apply: () => void) {
    if (dirty) {
      pendingSwitch.current = apply;
      setSwitchOpen(true);
    } else {
      apply();
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const cleanSources: IncomeSource[] = sources
        .filter((s) => s.name.trim())
        .map((s, i) => ({ id: s.id, year, name: s.name.trim(), order: i }));
      const cleanLoans: LoanItem[] = loans
        .filter((l) => l.name.trim())
        .map((l, i) => ({
          id: l.id,
          year,
          name: l.name.trim(),
          total_amount: l.total_amount,
          start_month: l.start_month,
          start_year: l.start_year,
          est_paid_month: l.est_paid_month,
          est_paid_year: l.est_paid_year,
          order: i,
        }));
      const cleanGoals: SavingsGoal[] = goals
        .filter((g) => g.name.trim())
        .map((g, i) => ({
          id: g.id,
          year,
          name: g.name.trim(),
          target_amount: g.target_amount,
          order: i,
        }));
      await saveYearMaster(year, cleanSources, cleanLoans, cleanGoals);

      const record: MonthlyRecord = {
        id: monthKey(year, month),
        year,
        month,
        income: cleanSources.map((s) => ({
          source_id: s.id,
          name: s.name,
          amount: incomeAmt[s.id] ?? 0,
        })),
        investments: cleanGoals.map((g) => ({
          id: g.id,
          goal_id: g.id,
          name: g.name,
          amount: goalAmt[g.id] ?? 0,
        })),
        loans: cleanLoans.map((l) => ({
          loan_id: l.id,
          name: l.name,
          amount: loanAmt[l.id] ?? 0,
        })),
        expenses,
        updated_at: 0,
      };
      await saveMonth(record);
      setDirty(false);
      show(`${monthName(month)} ${year} tersimpan ✓`);
    } catch {
      show('Gagal menyimpan. Coba lagi.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="animate-fade-in pb-28 lg:pb-24">
      <PageHeader
        title="Input Bulanan"
        subtitle="Rekap keuangan satu bulan"
        action={
          <Button variant="outline" size="sm" onClick={() => guard(() => navigate('/setup'))}>
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Atur Tahun</span>
          </Button>
        }
      />

      <Card className="mb-4 flex items-center gap-2 p-2">
        <MonthSelect month={month} onChange={(m) => guard(() => setMonth(m))} className="flex-1" />
        <YearStepper year={year} onChange={(y) => guard(() => setYear(y))} />
      </Card>

      {!ready ? (
        <div className="space-y-4" role="status" aria-busy="true">
          <span className="sr-only">Memuat…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pemasukan */}
          <section>
            <SectionLabel
              icon={<Wallet className="h-5 w-5 text-secondary" />}
              title="Pemasukan"
              total={summary.income}
            />
            <Card className="space-y-2.5 p-4">
              {sources.map((s, i) => (
                <div key={s.id} className="flex items-center gap-2">
                  <TextInput
                    className="min-w-0 flex-1"
                    aria-label={`Nama sumber ${i + 1}`}
                    placeholder="mis. Gaji, Bisnis"
                    value={s.name}
                    onChange={(e) => {
                      touch();
                      setSources((arr) =>
                        arr.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)),
                      );
                    }}
                  />
                  <CurrencyInput
                    className="max-w-[9.5rem]"
                    aria-label={`Nominal ${s.name || `sumber ${i + 1}`}`}
                    value={incomeAmt[s.id] ?? 0}
                    onChange={(v) => {
                      touch();
                      setIncomeAmt((m) => ({ ...m, [s.id]: v }));
                    }}
                  />
                  <button
                    type="button"
                    aria-label={`Hapus sumber ${i + 1}`}
                    className="flex h-11 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-negative/10 hover:text-negative"
                    onClick={() => {
                      touch();
                      setSources((arr) => arr.filter((x) => x.id !== s.id));
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {sources.length < MAX_INCOME_SOURCES && (
                <Button
                  variant="ghost"
                  className="w-full border border-dashed border-border"
                  onClick={() => {
                    touch();
                    setSources((arr) => [...arr, { id: uid(), name: '' }]);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Tambah sumber
                </Button>
              )}
            </Card>
          </section>

          {/* Cicilan */}
          <section>
            <SectionLabel
              icon={<CreditCard className="h-5 w-5 text-primary" />}
              title="Cicilan"
              total={summary.loan}
            />
            <div className="space-y-2.5">
              {loans.map((l, idx) => (
                <Card key={l.id} className="space-y-3 p-4">
                  <div className="flex items-center gap-2">
                    <TextInput
                      className="min-w-0 flex-1"
                      aria-label={`Nama cicilan ${idx + 1}`}
                      placeholder="mis. KPR Rumah, Motor"
                      value={l.name}
                      onChange={(e) => {
                        touch();
                        setLoans((arr) =>
                          arr.map((x) => (x.id === l.id ? { ...x, name: e.target.value } : x)),
                        );
                      }}
                    />
                    <button
                      type="button"
                      aria-label={`Hapus cicilan ${idx + 1}`}
                      className="flex h-11 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-negative/10 hover:text-negative"
                      onClick={() => {
                        touch();
                        setLoans((arr) => arr.filter((x) => x.id !== l.id));
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="mb-1 block text-xs font-medium text-muted-foreground">
                        Total cicilan
                      </span>
                      <CurrencyInput
                        aria-label={`Total cicilan ${l.name || idx + 1}`}
                        value={l.total_amount}
                        onChange={(v) => {
                          touch();
                          setLoans((arr) =>
                            arr.map((x) => (x.id === l.id ? { ...x, total_amount: v } : x)),
                          );
                        }}
                      />
                    </div>
                    <div>
                      <span className="mb-1 block text-xs font-medium text-muted-foreground">
                        Bayar bulan ini
                      </span>
                      <CurrencyInput
                        aria-label={`Pembayaran ${l.name || idx + 1} bulan ini`}
                        value={loanAmt[l.id] ?? 0}
                        onChange={(v) => {
                          touch();
                          setLoanAmt((m) => ({ ...m, [l.id]: v }));
                        }}
                      />
                    </div>
                  </div>
                </Card>
              ))}
              {loans.length < MAX_LOANS && (
                <Button
                  variant="ghost"
                  className="w-full border border-dashed border-border"
                  onClick={() => {
                    touch();
                    setLoans((arr) => [
                      ...arr,
                      {
                        id: uid(),
                        name: '',
                        total_amount: 0,
                        start_month: 1,
                        start_year: year,
                        est_paid_month: 12,
                        est_paid_year: year,
                      },
                    ]);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Tambah cicilan
                </Button>
              )}
            </div>
          </section>

          {/* Target Investasi & Tabungan */}
          <section>
            <SectionLabel
              icon={<Target className="h-5 w-5 text-positive" />}
              title="Investasi & Tabungan"
              total={summary.investment}
            />
            <div className="space-y-2.5">
              {goals.map((g, idx) => (
                <Card key={g.id} className="space-y-3 p-4">
                  <div className="flex items-center gap-2">
                    <TextInput
                      className="min-w-0 flex-1"
                      aria-label={`Nama target ${idx + 1}`}
                      placeholder="mis. Dana Darurat, Qurban"
                      value={g.name}
                      onChange={(e) => {
                        touch();
                        setGoals((arr) =>
                          arr.map((x) => (x.id === g.id ? { ...x, name: e.target.value } : x)),
                        );
                      }}
                    />
                    <button
                      type="button"
                      aria-label={`Hapus target ${idx + 1}`}
                      className="flex h-11 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-negative/10 hover:text-negative"
                      onClick={() => {
                        touch();
                        setGoals((arr) => arr.filter((x) => x.id !== g.id));
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="mb-1 block text-xs font-medium text-muted-foreground">
                        Target (opsional)
                      </span>
                      <CurrencyInput
                        aria-label={`Target ${g.name || idx + 1}`}
                        value={g.target_amount}
                        onChange={(v) => {
                          touch();
                          setGoals((arr) =>
                            arr.map((x) => (x.id === g.id ? { ...x, target_amount: v } : x)),
                          );
                        }}
                      />
                    </div>
                    <div>
                      <span className="mb-1 block text-xs font-medium text-muted-foreground">
                        Setoran bulan ini
                      </span>
                      <CurrencyInput
                        aria-label={`Setoran ${g.name || idx + 1} bulan ini`}
                        value={goalAmt[g.id] ?? 0}
                        onChange={(v) => {
                          touch();
                          setGoalAmt((m) => ({ ...m, [g.id]: v }));
                        }}
                      />
                    </div>
                  </div>
                </Card>
              ))}
              {goals.length < MAX_SAVINGS_GOALS && (
                <Button
                  variant="ghost"
                  className="w-full border border-dashed border-border"
                  onClick={() => {
                    touch();
                    setGoals((arr) => [...arr, { id: uid(), name: '', target_amount: 0 }]);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Tambah target
                </Button>
              )}
            </div>
          </section>

          {/* Pengeluaran */}
          <section>
            <SectionLabel
              icon={<TrendingDown className="h-5 w-5 text-negative" />}
              title="Pengeluaran"
              total={summary.expense}
            />
            <div className="space-y-2.5">
              {EXPENSE_CATEGORIES.map((cat) => {
                const total = catTotal(cat.subs);
                return (
                  <Collapsible
                    key={cat.id}
                    defaultOpen={false}
                    title={
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        {cat.name}
                      </span>
                    }
                    right={
                      <span
                        className={cn(
                          'tnum text-sm font-semibold',
                          total > 0 ? 'text-foreground' : 'text-muted-foreground',
                        )}
                      >
                        {formatRupiah(total)}
                      </span>
                    }
                  >
                    <div className="space-y-2.5">
                      {cat.subs.map((subItem) => (
                        <div key={subItem.id} className="flex items-center gap-3">
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm text-muted-foreground">
                              {subItem.name}
                            </span>
                            {(daily[subItem.id] ?? 0) > 0 && (
                              <span className="tnum block text-xs font-medium text-primary">
                                + {formatRupiah(daily[subItem.id] ?? 0)} dari catatan harian
                              </span>
                            )}
                          </span>
                          <CurrencyInput
                            className="max-w-[10rem]"
                            aria-label={`Nominal ${subItem.name}`}
                            value={expenses[subItem.id] ?? 0}
                            onChange={(v) => setExpense(subItem.id, v)}
                          />
                        </div>
                      ))}
                    </div>
                  </Collapsible>
                );
              })}
            </div>
          </section>

          {/* Rekapitulasi */}
          <section>
            <h2 className="mb-2.5 font-display text-base font-bold">Rekapitulasi Pengeluaran</h2>
            <Card className="divide-y divide-border p-0">
              {EXPENSE_CATEGORIES.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between px-4 py-2.5">
                  <span className="flex items-center gap-2 text-sm">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
                    {cat.name}
                  </span>
                  <span className="tnum text-sm font-medium">{formatRupiah(catTotal(cat.subs))}</span>
                </div>
              ))}
              <div className="flex items-center justify-between bg-muted/40 px-4 py-3">
                <span className="text-sm font-bold">Total Non Cicilan</span>
                <span className="tnum text-sm font-bold text-primary">
                  {formatRupiah(summary.expense)}
                </span>
              </div>
            </Card>
          </section>
        </div>
      )}

      {ready && (
        <div className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 px-4 lg:bottom-4 lg:left-64">
          <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-2xl border border-border bg-card/95 p-2.5 pl-4 shadow-lift backdrop-blur lg:max-w-5xl">
            <div className="flex-1">
              <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
                Dana Tersisa{dirty ? ' · belum disimpan' : ''}
              </p>
              <p
                className={cn(
                  'tnum font-display text-lg font-bold',
                  summary.remaining < 0 ? 'text-negative' : 'text-foreground',
                )}
              >
                {formatRupiah(summary.remaining)}
              </p>
            </div>
            <Button size="lg" onClick={handleSave} disabled={saving}>
              <Save className="h-4 w-4" />
              Simpan
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={switchOpen}
        onClose={() => {
          pendingSwitch.current = null;
          setSwitchOpen(false);
        }}
        onConfirm={() => {
          const fn = pendingSwitch.current;
          pendingSwitch.current = null;
          setSwitchOpen(false);
          fn?.();
        }}
        title="Perubahan belum disimpan"
        description="Kalau pindah sekarang, perubahan yang belum kamu Simpan akan hilang. Tetap lanjut?"
        confirmLabel="Lanjut tanpa simpan"
        cancelLabel="Batal"
        tone="primary"
      />
    </div>
  );
}
