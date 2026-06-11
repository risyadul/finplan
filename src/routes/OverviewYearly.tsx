import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarX2, PencilLine, CheckCircle2, Wallet, TrendingDown, Sprout, PiggyBank } from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import {
  useYearRecords,
  useIncomeSources,
  useLoanItems,
  useSavingsGoals,
  useYearDailyLogs,
} from '@/hooks/useFinanceData';
import {
  aggregateYear,
  loanProgress,
  savingsProgress,
  monthHasData,
  mergeDailyIntoRecords,
} from '@/lib/calc';
import { MONTHS_SHORT, monthName } from '@/lib/constants';
import { formatRupiah, formatCompact, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { YearStepper } from '@/components/ui/Pickers';
import { IncomeExpenseBars } from '@/components/charts/IncomeExpenseBars';

interface MatrixRow {
  id?: string;
  label: string;
  months: number[];
  total: number;
  average: number;
  color?: string;
  strong?: boolean;
}

function cell(v: number): string {
  return v > 0 ? formatCompact(v) : '—';
}

function MatrixTable({ rows }: { rows: MatrixRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border shadow-soft">
      <table className="w-full min-w-[680px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border bg-muted text-xs font-semibold text-muted-foreground">
            <th className="sticky left-0 z-10 bg-muted px-3 py-2.5 text-left">Kategori</th>
            {MONTHS_SHORT.map((m) => (
              <th key={m} className="px-2.5 py-2.5 text-right font-semibold">
                {m}
              </th>
            ))}
            <th className="px-3 py-2.5 text-right">Total</th>
            <th className="px-3 py-2.5 text-right">Rata²</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.id ?? r.label}
              className={cn('border-b border-border/60 last:border-0', r.strong && 'bg-accent')}
            >
              <td
                className={cn(
                  'sticky left-0 z-10 px-3 py-2.5 text-left font-medium',
                  r.strong ? 'bg-accent font-bold' : 'bg-card',
                )}
              >
                <span className="flex items-center gap-1.5">
                  {r.color && (
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />
                  )}
                  {r.label}
                </span>
              </td>
              {r.months.map((v, i) => (
                <td
                  key={i}
                  className={cn('tnum px-2.5 py-2.5 text-right', v <= 0 && 'text-muted-foreground/50')}
                >
                  {cell(v)}
                </td>
              ))}
              <td className="tnum px-3 py-2.5 text-right font-bold">{cell(r.total)}</td>
              <td className="tnum px-3 py-2.5 text-right text-muted-foreground">
                {cell(r.average)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TableSection({ title, rows }: { title: string; rows: MatrixRow[] }) {
  return (
    <section>
      <h2 className="mb-2.5 font-display text-base font-bold">{title}</h2>
      <MatrixTable rows={rows} />
    </section>
  );
}

export default function OverviewYearly() {
  const navigate = useNavigate();
  const { year, setYear, setMonth } = useAppStore();
  const records = useYearRecords(year);
  const dailyLogs = useYearDailyLogs(year);
  const sources = useIncomeSources(year);
  const loans = useLoanItems(year);
  const goals = useSavingsGoals(year);

  const stale =
    (!!records && !!records[0] && records[0].year !== year) ||
    (!!dailyLogs && dailyLogs.year !== year);
  const loading =
    records === undefined ||
    dailyLogs === undefined ||
    sources === undefined ||
    loans === undefined ||
    goals === undefined ||
    stale;

  // Daily logs folded into each month's expenses before any aggregation.
  const effectiveRecords = useMemo(
    () => mergeDailyIntoRecords(year, records ?? [], dailyLogs?.logs ?? []),
    [year, records, dailyLogs],
  );
  const hasData = effectiveRecords.some(monthHasData);

  const agg = useMemo(
    () => aggregateYear(effectiveRecords, sources ?? []),
    [effectiveRecords, sources],
  );
  const progress = useMemo(
    () => loanProgress(loans ?? [], effectiveRecords),
    [loans, effectiveRecords],
  );
  const savings = useMemo(
    () => savingsProgress(goals ?? [], effectiveRecords),
    [goals, effectiveRecords],
  );

  const summaryRows: MatrixRow[] = [
    { label: 'Pendapatan', months: agg.byMonthSummary.map((s) => s.income), total: agg.totals.income, average: agg.averages.income },
    { label: 'Pengeluaran', months: agg.byMonthSummary.map((s) => s.expense), total: agg.totals.expense, average: agg.averages.expense },
    { label: 'Investasi', months: agg.byMonthSummary.map((s) => s.investment), total: agg.totals.investment, average: agg.averages.investment },
    { label: 'Cicilan', months: agg.byMonthSummary.map((s) => s.loan), total: agg.totals.loan, average: agg.averages.loan },
    { label: 'Dana Sisa', months: agg.byMonthSummary.map((s) => s.remaining), total: agg.totals.remaining, average: agg.averages.remaining, strong: true },
  ];
  const expenseRows: MatrixRow[] = agg.expenseByCategory.map((c) => ({
    label: c.name,
    months: c.months,
    total: c.total,
    average: c.average,
    color: c.color,
  }));
  const incomeRows: MatrixRow[] = agg.incomeBySource.map((s) => ({
    id: s.id,
    label: s.name,
    months: s.months,
    total: s.total,
    average: s.average,
  }));

  const barMonths = agg.byMonthSummary.map((s) => ({
    pemasukan: s.income,
    pengeluaran: s.expense,
  }));

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Overview Tahunan"
        subtitle={`Gambaran besar keuangan ${year}`}
        action={<YearStepper year={year} onChange={setYear} />}
      />

      {loading ? (
        <div className="space-y-4">
          <div className="h-72 animate-pulse rounded-2xl bg-muted" />
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        </div>
      ) : !hasData ? (
        <EmptyState
          icon={<CalendarX2 className="h-7 w-7" />}
          title={`Belum ada data di ${year}`}
          description="Isi minimal satu bulan untuk melihat gambaran besar keuangan tahunmu."
          action={
            <Button
              onClick={() => {
                setMonth(new Date().getMonth() + 1);
                navigate('/input');
              }}
            >
              <PencilLine className="h-4 w-4" />
              Mulai input
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Annual totals */}
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              label="Total Pendapatan"
              value={agg.totals.income}
              tone="positive"
              icon={<Wallet className="h-4 w-4" />}
              sub={`~${formatCompact(agg.averages.income)}/bln`}
            />
            <StatCard
              label="Total Pengeluaran"
              value={agg.totals.expense}
              tone="negative"
              icon={<TrendingDown className="h-4 w-4" />}
              sub={`~${formatCompact(agg.averages.expense)}/bln`}
            />
            <StatCard
              label="Total Investasi"
              value={agg.totals.investment}
              icon={<Sprout className="h-4 w-4" />}
              sub={`~${formatCompact(agg.averages.investment)}/bln`}
            />
            <StatCard
              label="Total Dana Sisa"
              value={agg.totals.remaining}
              tone={agg.totals.remaining < 0 ? 'negative' : 'primary'}
              icon={<PiggyBank className="h-4 w-4" />}
              sub={`~${formatCompact(agg.averages.remaining)}/bln`}
            />
          </div>

          {/* Bar chart */}
          <Card className="p-5">
            <h2 className="mb-1 font-display text-base font-bold">Pemasukan vs Pengeluaran</h2>
            <p className="mb-2 text-xs text-muted-foreground">Per bulan sepanjang {year}</p>
            <IncomeExpenseBars months={barMonths} />
          </Card>

          <TableSection title="Ringkasan" rows={summaryRows} />
          <TableSection title="Ringkasan Pengeluaran" rows={expenseRows} />
          {incomeRows.length > 0 && (
            <TableSection title="Ringkasan Pendapatan" rows={incomeRows} />
          )}

          {/* Loan progress */}
          {progress.length > 0 && (
            <section>
              <h2 className="mb-2.5 font-display text-base font-bold">Ringkasan Cicilan</h2>
              <div className="space-y-3">
                {progress.map((p) => (
                  <Card key={p.loan.id} className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{p.loan.name}</span>
                      <Badge tone={p.status === 'Lunas' ? 'positive' : 'primary'}>
                        {p.status === 'Lunas' && <CheckCircle2 className="h-3 w-3" />}
                        {p.status}
                      </Badge>
                    </div>
                    <div className="mt-3">
                      <ProgressBar
                        value={p.pct}
                        color={p.status === 'Lunas' ? 'hsl(var(--positive))' : 'hsl(var(--primary))'}
                        ariaLabel={`Progres ${p.loan.name}`}
                      />
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground">Total</p>
                        <p className="tnum font-semibold">{formatRupiah(p.loan.total_amount)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Dibayar</p>
                        <p className="tnum font-semibold text-positive">{formatRupiah(p.paid)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Sisa</p>
                        <p className="tnum font-semibold">{formatRupiah(p.remaining)}</p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {formatPercent(p.pct)} lunas · {monthName(p.loan.start_month)}{' '}
                      {p.loan.start_year} → {monthName(p.loan.est_paid_month)}{' '}
                      {p.loan.est_paid_year}
                    </p>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Savings / investment goals */}
          {savings.length > 0 && (
            <section>
              <h2 className="mb-2.5 font-display text-base font-bold">
                Target Investasi &amp; Tabungan
              </h2>
              <div className="space-y-3">
                {savings.map((p) => (
                  <Card key={p.goal.id} className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{p.goal.name}</span>
                      {p.hasTarget && (
                        <Badge tone={p.status === 'Tercapai' ? 'positive' : 'secondary'}>
                          {p.status === 'Tercapai' && <CheckCircle2 className="h-3 w-3" />}
                          {p.status}
                        </Badge>
                      )}
                    </div>
                    {p.hasTarget && (
                      <div className="mt-3">
                        <ProgressBar
                          value={p.pct}
                          color={
                            p.status === 'Tercapai'
                              ? 'hsl(var(--positive))'
                              : 'hsl(var(--secondary))'
                          }
                          ariaLabel={`Progres ${p.goal.name}`}
                        />
                      </div>
                    )}
                    <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground">Terkumpul</p>
                        <p className="tnum font-semibold text-positive">{formatRupiah(p.saved)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Target</p>
                        <p className="tnum font-semibold">
                          {p.hasTarget ? formatRupiah(p.goal.target_amount) : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Sisa</p>
                        <p className="tnum font-semibold">
                          {p.hasTarget ? formatRupiah(p.remaining) : '—'}
                        </p>
                      </div>
                    </div>
                    {p.hasTarget && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {formatPercent(p.pct)} dari target tercapai
                      </p>
                    )}
                  </Card>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
