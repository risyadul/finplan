import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, Sprout, CreditCard, TrendingDown, CalendarX2, PencilLine } from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import { useYearRecords, useMonthDailyLogs } from '@/hooks/useFinanceData';
import { summarizeMonth, monthHasData, categoryTotal, mergeDailyIntoRecords } from '@/lib/calc';
import { EXPENSE_CATEGORIES, SUB_LOOKUP, monthName } from '@/lib/constants';
import { formatRupiah, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Collapsible } from '@/components/ui/Collapsible';
import { MonthNavigator } from '@/components/ui/Pickers';
import { DonutChart } from '@/components/charts/DonutChart';
import type { MonthlyRecord } from '@/types';

function Line({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={cn('tnum text-sm font-semibold', color)}>{formatRupiah(value)}</span>
    </div>
  );
}

export default function OverviewMonthly() {
  const navigate = useNavigate();
  const { year, month, setYearMonth, setMonth } = useAppStore();
  const records = useYearRecords(year);
  const dailyLogs = useMonthDailyLogs(year, month);

  // Effective record = saved monthly record + daily logs folded in per sub-id.
  const rec: MonthlyRecord | undefined = useMemo(() => {
    const base = records?.find((r) => r.month === month);
    return mergeDailyIntoRecords(year, base ? [base] : [], dailyLogs?.logs ?? []).find(
      (r) => r.month === month,
    );
  }, [records, dailyLogs, year, month]);
  const stale =
    (!!records && !!records[0] && records[0].year !== year) ||
    (!!dailyLogs && (dailyLogs.year !== year || dailyLogs.month !== month));
  const loading = records === undefined || dailyLogs === undefined || stale;
  const summary = summarizeMonth(rec);

  const catData = useMemo(
    () =>
      EXPENSE_CATEGORIES.map((c) => ({
        name: c.name,
        value: categoryTotal(rec, c.id),
        color: c.color,
      })).filter((d) => d.value > 0),
    [rec],
  );

  return (
    <div className="animate-fade-in">
      <PageHeader title="Overview Bulanan" subtitle="Ringkasan satu bulan" />

      <MonthNavigator
        className="mb-5"
        year={year}
        month={month}
        onChange={(y, m) => setYearMonth(y, m)}
      />

      {loading ? (
        <div className="space-y-4">
          <div className="h-44 animate-pulse rounded-2xl bg-muted" />
          <div className="h-60 animate-pulse rounded-2xl bg-muted" />
        </div>
      ) : !monthHasData(rec) ? (
        <EmptyState
          icon={<CalendarX2 className="h-7 w-7" />}
          title={`Belum ada data ${monthName(month)} ${year}`}
          description="Rekap pemasukan dan pengeluaran bulan ini supaya muncul ringkasannya di sini."
          action={
            <Button
              onClick={() => {
                setMonth(month);
                navigate('/input');
              }}
            >
              <PencilLine className="h-4 w-4" />
              Isi {monthName(month)}
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Rangkuman */}
          <Card className="p-5">
            <h3 className="mb-1 font-display text-base font-bold">Rangkuman</h3>
            <Line label="Pendapatan" value={summary.income} color="text-positive" />
            <Line label="Pengeluaran" value={summary.expense} />
            <Line label="Investasi" value={summary.investment} />
            <Line label="Cicilan" value={summary.loan} />
            <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
              <span className="font-display text-base font-bold">Dana Tersisa</span>
              <span
                className={cn(
                  'tnum font-display text-xl font-extrabold',
                  summary.remaining < 0 ? 'text-negative' : 'text-positive',
                )}
              >
                {formatRupiah(summary.remaining)}
              </span>
            </div>
          </Card>

          {/* Donut */}
          {summary.expense > 0 && (
            <Card className="p-5">
              <h3 className="mb-2 font-display text-base font-bold">Proporsi Pengeluaran</h3>
              <DonutChart data={catData} total={summary.expense} />
              <div className="mt-3 space-y-1.5">
                {catData
                  .slice()
                  .sort((a, b) => b.value - a.value)
                  .map((d) => (
                    <div key={d.name} className="flex items-center gap-2 text-sm">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: d.color }}
                      />
                      <span className="min-w-0 flex-1 truncate text-muted-foreground">{d.name}</span>
                      <span className="tnum font-medium">{formatRupiah(d.value)}</span>
                      <span className="w-10 text-right text-xs text-muted-foreground">
                        {formatPercent(d.value / summary.expense)}
                      </span>
                    </div>
                  ))}
              </div>
            </Card>
          )}

          {/* Arus Kas detail */}
          <div className="space-y-2.5">
            <Collapsible
              defaultOpen={false}
              title={
                <span className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-secondary" />
                  Pemasukan
                </span>
              }
              right={<span className="tnum text-sm font-semibold">{formatRupiah(summary.income)}</span>}
            >
              <div className="divide-y divide-border">
                {rec!.income.filter((i) => i.amount > 0).length === 0 && (
                  <p className="py-2 text-sm text-muted-foreground">Tidak ada pemasukan.</p>
                )}
                {rec!.income
                  .filter((i) => i.amount > 0)
                  .map((i) => (
                    <div key={i.source_id} className="flex justify-between py-2 text-sm">
                      <span>{i.name}</span>
                      <span className="tnum font-medium">{formatRupiah(i.amount)}</span>
                    </div>
                  ))}
              </div>
            </Collapsible>

            <Collapsible
              defaultOpen={false}
              title={
                <span className="flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-negative" />
                  Pengeluaran (detail)
                </span>
              }
              right={<span className="tnum text-sm font-semibold">{formatRupiah(summary.expense)}</span>}
            >
              <div className="space-y-3">
                {EXPENSE_CATEGORIES.map((cat) => {
                  const total = categoryTotal(rec, cat.id);
                  if (total === 0) return null;
                  return (
                    <div key={cat.id}>
                      <div className="flex items-center justify-between text-sm font-semibold">
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          {cat.name}
                        </span>
                        <span className="tnum">{formatRupiah(total)}</span>
                      </div>
                      <div className="mt-1 space-y-1 pl-4">
                        {cat.subs
                          .filter((s) => (rec!.expenses[s.id] ?? 0) > 0)
                          .map((s) => (
                            <div
                              key={s.id}
                              className="flex justify-between text-xs text-muted-foreground"
                            >
                              <span>{SUB_LOOKUP[s.id]?.sub.name}</span>
                              <span className="tnum">{formatRupiah(rec!.expenses[s.id] ?? 0)}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Collapsible>

            <Collapsible
              defaultOpen={false}
              title={
                <span className="flex items-center gap-2">
                  <Sprout className="h-4 w-4 text-positive" />
                  Investasi
                </span>
              }
              right={<span className="tnum text-sm font-semibold">{formatRupiah(summary.investment)}</span>}
            >
              <div className="divide-y divide-border">
                {rec!.investments.filter((i) => i.amount > 0).length === 0 && (
                  <p className="py-2 text-sm text-muted-foreground">Tidak ada investasi.</p>
                )}
                {rec!.investments
                  .filter((i) => i.amount > 0)
                  .map((i) => (
                    <div key={i.id} className="flex justify-between py-2 text-sm">
                      <span>{i.name || 'Tanpa nama'}</span>
                      <span className="tnum font-medium">{formatRupiah(i.amount)}</span>
                    </div>
                  ))}
              </div>
            </Collapsible>

            <Collapsible
              defaultOpen={false}
              title={
                <span className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary" />
                  Cicilan
                </span>
              }
              right={<span className="tnum text-sm font-semibold">{formatRupiah(summary.loan)}</span>}
            >
              <div className="divide-y divide-border">
                {rec!.loans.filter((l) => l.amount > 0).length === 0 && (
                  <p className="py-2 text-sm text-muted-foreground">Tidak ada cicilan.</p>
                )}
                {rec!.loans
                  .filter((l) => l.amount > 0)
                  .map((l) => (
                    <div key={l.loan_id} className="flex justify-between py-2 text-sm">
                      <span>{l.name}</span>
                      <span className="tnum font-medium">{formatRupiah(l.amount)}</span>
                    </div>
                  ))}
              </div>
            </Collapsible>
          </div>
        </div>
      )}
    </div>
  );
}
