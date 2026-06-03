import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Circle, AlertCircle, Pencil, BarChart3, Loader2 } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { useAppStore } from '../../stores/app-store';
import { db } from '../../db/db';
import { getYearlyRecords } from '../../db/dbHelpers';
import { formatCompactCurrency } from '../../lib/format';
import { MONTH_NAMES } from '../../lib/constants';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { currentYear, currentMonth, setMonth } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [monthlyData, setMonthlyData] = useState<{
    income: number;
    expense: number;
    sisa: number;
  }>({ income: 0, expense: 0, sisa: 0 });

  const [sparklineData, setSparklineData] = useState<{ name: string; sisa: number }[]>([]);
  const [missingMonths, setMissingMonths] = useState<number[]>([]);

  // Get active year config
  const yearConfig = useLiveQuery(() => db.years.get(String(currentYear)), [currentYear]);

  // Load dashboard data on year/month change
  useEffect(() => {
    let isMounted = true;
    async function loadDashboard() {
      setLoading(true);
      const yearRecords = await getYearlyRecords(currentYear);
      
      if (!isMounted) return;

      // 1. Calculate current month rekap
      const currentRecord = yearRecords.find(r => r.month === currentMonth);
      if (currentRecord) {
        const income = currentRecord.income.reduce((sum, item) => sum + (item.amount || 0), 0);
        const expense = currentRecord.expenses.reduce((sum, item) => sum + (item.total || 0), 0);
        const investments = currentRecord.investments.reduce((sum, item) => sum + (item.amount || 0), 0);
        const loans = currentRecord.loans.reduce((sum, item) => sum + (item.amount || 0), 0);
        const sisa = income - (expense + investments + loans);
        setMonthlyData({ income, expense, sisa });
      } else {
        setMonthlyData({ income: 0, expense: 0, sisa: 0 });
      }

      // 2. Prepare 6-month sisa sparkline
      // Get the last 6 months (up to currentMonth)
      const monthsForSparkline = [];
      for (let i = 5; i >= 0; i--) {
        let m = currentMonth - i;
        let y = currentYear;
        if (m <= 0) {
          m += 12;
          y -= 1;
        }
        monthsForSparkline.push({ month: m, year: y });
      }

      const sparkData = [];
      for (const target of monthsForSparkline) {
        const recordId = `${target.year}-${String(target.month).padStart(2, '0')}`;
        const rec = await db.monthly_records.get(recordId);
        
        let sisa = 0;
        if (rec) {
          const incVal = rec.income.reduce((sum, item) => sum + (item.amount || 0), 0);
          const expVal = rec.expenses.reduce((sum, item) => sum + (item.total || 0), 0);
          const invVal = rec.investments.reduce((sum, item) => sum + (item.amount || 0), 0);
          const loanVal = rec.loans.reduce((sum, item) => sum + (item.amount || 0), 0);
          sisa = incVal - (expVal + invVal + loanVal);
        }
        
        sparkData.push({
          name: MONTH_NAMES[target.month - 1].substring(0, 3),
          sisa
        });
      }
      setSparklineData(sparkData);

      // 3. Find missing months up to the current month in currentYear
      const missing: number[] = [];
      for (let m = 1; m < currentMonth; m++) {
        const exists = yearRecords.some(r => r.month === m);
        if (!exists) {
          missing.push(m);
        }
      }
      setMissingMonths(missing);
      setLoading(false);
    }

    loadDashboard();
    return () => {
      isMounted = false;
    };
  }, [currentYear, currentMonth]);

  const handleFillMonth = (monthNum: number) => {
    setMonth(monthNum);
    navigate('/input');
  };

  if (loading) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center p-8 text-center text-fg3 min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin mb-2" />
        <span className="text-sm font-semibold">Memuat dasbor...</span>
      </div>
    );
  }

  if (!yearConfig) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center p-8 text-center">
        <div className="text-5xl mb-4">🏠</div>
        <h2 className="text-xl font-bold text-fg mb-2">Tahun {currentYear} Belum Dikonfigurasi</h2>
        <p className="text-sm text-fg2 mb-6 max-w-xs leading-relaxed">
          Silakan konfigurasikan tahun {currentYear} terlebih dahulu sebelum memulai pencatatan.
        </p>
        <button
          onClick={() => navigate(`/setup/${currentYear}`)}
          className="px-6 py-3 bg-primary text-white font-semibold rounded-lg shadow-sm hover:brightness-110 active:translate-y-0.5 transition-all text-sm"
        >
          Konfigurasi Tahun {currentYear}
        </button>
      </div>
    );
  }

  return (
    <div className="flex-grow flex flex-col cnt relative pb-16">
      {/* Greeting Header */}
      <section className="greet mb-6 flex flex-col">
        <h1 className="text-2xl font-black tracking-tight text-fg leading-tight">Halo! 👋</h1>
        <p className="text-xs font-semibold text-fg2 mt-0.5">Bulan ini: {MONTH_NAMES[currentMonth - 1]} {currentYear}</p>
      </section>

      {/* Summary Cards (Swipeable / Scrollable row) */}
      <section className="cards flex gap-3 overflow-x-auto scroll-hide -mx-5 px-5 pb-2.5 scroll-smooth snap-x snap-mandatory">
        {/* Card 1: Pendapatan */}
        <div className="scard cg snap-start flex-shrink-0 w-[145px] bg-surface rounded-lg p-3.5 border border-border relative overflow-hidden transition-all shadow-[0_1px_3px_rgba(26,39,68,0.06)] border-t-[3px] border-t-green">
          <div className="scard-lbl text-[9px] font-bold text-green uppercase tracking-wider flex items-center gap-1 mb-2">
            <Circle className="w-1.5 h-1.5 fill-green stroke-none" />
            Pendapatan
          </div>
          <div className="scard-val text-sm font-extrabold text-fg font-mono truncate">{formatCompactCurrency(monthlyData.income)}</div>
        </div>

        {/* Card 2: Pengeluaran */}
        <div className="scard cr snap-start flex-shrink-0 w-[145px] bg-surface rounded-lg p-3.5 border border-border relative overflow-hidden transition-all shadow-[0_1px_3px_rgba(26,39,68,0.06)] border-t-[3px] border-t-red">
          <div className="scard-lbl text-[9px] font-bold text-red uppercase tracking-wider flex items-center gap-1 mb-2">
            <Circle className="w-1.5 h-1.5 fill-red stroke-none" />
            Pengeluaran
          </div>
          <div className="scard-val text-sm font-extrabold text-fg font-mono truncate">{formatCompactCurrency(monthlyData.expense)}</div>
        </div>

        {/* Card 3: Dana Tersisa */}
        <div className="scard ca snap-start flex-shrink-0 w-[145px] bg-surface rounded-lg p-3.5 border border-border relative overflow-hidden transition-all shadow-[0_1px_3px_rgba(26,39,68,0.06)] border-t-[3px] border-t-amber">
          <div className="scard-lbl text-[9px] font-bold text-amber uppercase tracking-wider flex items-center gap-1 mb-2">
            <Circle className="w-1.5 h-1.5 fill-amber stroke-none" />
            Sisa Dana
          </div>
          <div className={`scard-val text-sm font-extrabold font-mono truncate ${monthlyData.sisa < 0 ? 'text-red' : 'text-fg'}`}>
            {formatCompactCurrency(monthlyData.sisa)}
          </div>
        </div>
      </section>

      {/* Sparkline Sisa Dana Trend */}
      <section className="chart-sec bg-surface rounded-lg p-4 border border-border shadow mt-5 transition-all theme-transition">
        <div className="chart-hdr flex items-center justify-between mb-3">
          <span className="chart-t text-xs font-bold text-fg uppercase tracking-wider">Tren Sisa Dana (6 Bln)</span>
          <span className="chart-badge bg-amber-bg text-amber text-[10px] font-bold px-2 py-0.5 rounded-md">
            Rata-rata: {formatCompactCurrency(sparklineData.reduce((sum, item) => sum + item.sisa, 0) / 6)}
          </span>
        </div>
        <div className="chart-wrap h-[120px] w-full mt-2 relative select-none">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparklineData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <defs>
                <linearGradient id="colorSisa" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--amber)" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="var(--amber)" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <Area 
                type="monotone" 
                dataKey="sisa" 
                stroke="var(--amber)" 
                fillOpacity={1} 
                fill="url(#colorSisa)" 
                strokeWidth={2.5} 
              />
            </AreaChart>
          </ResponsiveContainer>
          <div className="chart-months flex justify-between mt-2.5 text-[9px] font-semibold text-fg3 uppercase tracking-wider">
            {sparklineData.map((d, i) => (
              <span key={i}>{d.name}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Missing Months Reminder */}
      {missingMonths.length > 0 && (
        <section className="rem mt-5 animate-[fadeUp_0.35s_ease_both]">
          <div className="rem-card bg-amber-bg border border-amber/20 rounded-lg p-4 transition-all flex flex-col gap-3">
            <div className="rem-hdr flex items-center gap-2">
              <div className="rem-ico w-7 h-7 bg-amber rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-sm">
                <AlertCircle className="w-4 h-4" />
              </div>
              <span className="rem-title text-xs font-extrabold text-fg uppercase tracking-wider">Bulan yang belum diisi</span>
            </div>
            
            <div className="flex flex-col gap-2.5">
              {missingMonths.map((mNum) => (
                <div key={mNum} className="flex items-center justify-between bg-surface border border-border/85 rounded-lg p-3 shadow-sm theme-transition">
                  <span className="text-xs font-bold text-fg">{MONTH_NAMES[mNum - 1]} {currentYear}</span>
                  <button 
                    onClick={() => handleFillMonth(mNum)}
                    className="px-3 py-1.5 bg-amber text-surface rounded-md text-[10px] font-bold shadow-sm hover:brightness-105 active:scale-95 transition-all dark:text-bg"
                  >
                    Isi Sekarang →
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Quick Actions */}
      <section className="mt-6 flex flex-col gap-3.5">
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-fg3">Aksi Cepat</div>
        <div className="grid grid-cols-2 gap-3.5">
          <button 
            onClick={() => navigate('/input')}
            className="flex items-center justify-center gap-1.5 p-4 bg-primary text-surface rounded-lg font-bold shadow-sm hover:brightness-105 active:scale-99 transition-all text-xs dark:text-bg"
          >
            <Pencil className="w-4 h-4" />
            + Input Rekap
          </button>
          <button 
            onClick={() => navigate('/monthly')}
            className="flex items-center justify-center gap-1.5 p-4 bg-surface text-fg border border-border rounded-lg font-bold shadow-sm hover:bg-surface-alt active:scale-99 transition-all text-xs"
          >
            <BarChart3 className="w-4 h-4 text-fg2" />
            Lihat Detail
          </button>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
