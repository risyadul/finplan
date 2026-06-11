import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  TrendingDown,
  PiggyBank,
  CreditCard,
  Plus,
  BarChart3,
  ArrowRight,
  Sprout,
} from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import { useYearRecords, useYearStatus, useYearDailyLogs } from '@/hooks/useFinanceData';
import { summarizeMonth, monthHasData, mergeDailyIntoRecords } from '@/lib/calc';
import { monthName } from '@/lib/constants';
import { formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Sparkline } from '@/components/charts/Sparkline';
import { InstallBanner } from '@/components/InstallApp';
import type { MonthlyRecord } from '@/types';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 19) return 'Selamat sore';
  return 'Selamat malam';
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { year, setMonth } = useAppStore();
  const records = useYearRecords(year);
  const dailyLogs = useYearDailyLogs(year);
  const status = useYearStatus(year);

  const byMonth = useMemo(() => {
    const m = new Map<number, MonthlyRecord>();
    mergeDailyIntoRecords(year, records ?? [], dailyLogs?.logs ?? []).forEach((r) =>
      m.set(r.month, r),
    );
    return m;
  }, [year, records, dailyLogs]);

  const now = new Date();
  const thisYear = now.getFullYear();
  const upto = year === thisYear ? now.getMonth() + 1 : 12;
  const currentMonth = year === thisYear ? now.getMonth() + 1 : 1;

  const filledMonths = useMemo(() => {
    const list: number[] = [];
    for (let mo = 1; mo <= 12; mo++) if (monthHasData(byMonth.get(mo))) list.push(mo);
    return list;
  }, [byMonth]);

  const displayMonth = monthHasData(byMonth.get(currentMonth))
    ? currentMonth
    : (filledMonths[filledMonths.length - 1] ?? currentMonth);
  const summary = summarizeMonth(byMonth.get(displayMonth));

  const sparkValues = filledMonths.map((mo) => summarizeMonth(byMonth.get(mo)).remaining);

  const missing = useMemo(() => {
    const list: number[] = [];
    for (let mo = 1; mo <= upto; mo++) if (!monthHasData(byMonth.get(mo))) list.push(mo);
    return list;
  }, [byMonth, upto]);

  const loading =
    records === undefined ||
    dailyLogs === undefined ||
    status === undefined ||
    (!!records[0] && records[0].year !== year) ||
    dailyLogs.year !== year;
  const hasData = filledMonths.length > 0;
  const configured = (status?.sources ?? 0) > 0 || (status?.loans ?? 0) > 0;

  function goInput(mo: number) {
    setMonth(mo);
    navigate('/input');
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={`${greeting()} 👋`}
        subtitle={`Ringkasan keuanganmu — ${monthName(displayMonth)} ${year}`}
      />

      <InstallBanner />

      {loading ? (
        <div className="space-y-4">
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-24 animate-pulse rounded-2xl bg-muted" />
            <div className="h-24 animate-pulse rounded-2xl bg-muted" />
          </div>
        </div>
      ) : !hasData && !configured ? (
        <EmptyState
          icon={<Sprout className="h-7 w-7" />}
          title="Selamat datang di FinPlan!"
          description="Mulai dengan mengatur sumber pemasukan dan cicilan untuk tahun ini, lalu rekap keuangan tiap bulan."
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={() => navigate('/setup')}>
                Atur Tahun {year}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" onClick={() => navigate('/input')}>
                Langsung input
              </Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Hero: Dana Tersisa */}
          <Card className="overflow-hidden p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Dana tersisa · {monthName(displayMonth)}
                </p>
                <p
                  className={cn(
                    'mt-1 font-display text-3xl font-extrabold tnum sm:text-4xl',
                    summary.remaining < 0 ? 'text-negative' : 'text-foreground',
                  )}
                >
                  {formatRupiah(summary.remaining)}
                </p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/12 text-primary">
                <PiggyBank className="h-5 w-5" />
              </span>
            </div>
            {sparkValues.length >= 2 && (
              <div className="mt-3">
                <Sparkline
                  values={sparkValues}
                  color={summary.remaining < 0 ? 'hsl(var(--negative))' : 'hsl(var(--primary))'}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Tren dana tersisa {sparkValues.length} bulan terakhir
                </p>
              </div>
            )}
          </Card>

          <div className="grid grid-cols-2 gap-3">
            <StatCard
              label="Pendapatan"
              value={summary.income}
              tone="positive"
              icon={<Wallet className="h-4 w-4" />}
            />
            <StatCard
              label="Pengeluaran"
              value={summary.expense}
              tone="negative"
              icon={<TrendingDown className="h-4 w-4" />}
            />
            <StatCard
              label="Investasi"
              value={summary.investment}
              icon={<Sprout className="h-4 w-4" />}
            />
            <StatCard
              label="Cicilan"
              value={summary.loan}
              icon={<CreditCard className="h-4 w-4" />}
            />
          </div>

          {/* Missing months */}
          {missing.length > 0 && (
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">Belum diisi</h3>
                <span className="text-xs text-muted-foreground">
                  {missing.length} bulan
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {missing.map((mo) => (
                  <button
                    key={mo}
                    onClick={() => goInput(mo)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border bg-background px-3 py-1.5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {monthName(mo)}
                  </button>
                ))}
              </div>
            </Card>
          )}

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" onClick={() => goInput(currentMonth)} className="h-auto py-3">
              <Plus className="h-4 w-4" />
              Input {monthName(currentMonth)}
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/yearly')}
              className="h-auto py-3"
            >
              <BarChart3 className="h-4 w-4" />
              Overview {year}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
