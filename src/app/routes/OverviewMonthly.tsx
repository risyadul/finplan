import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ChevronRight, 
  PlusCircle, 
  CalendarDays
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useAppStore } from '../../stores/app-store';
import { db } from '../../db/db';
import { getMonthlyRecord } from '../../db/dbHelpers';
import { formatCurrency } from '../../lib/format';
import { MONTH_NAMES } from '../../lib/constants';
import type { MonthlyRecord } from '../../types';

// Palette for the 8 expense categories
const CATEGORY_COLORS: Record<string, string> = {
  'Tempat Tinggal': '#3b82f6', // blue
  'Transportasi': '#06b6d4',   // cyan
  'Makanan': '#10b981',        // green
  'Pakaian': '#ec4899',        // pink
  'Dana Sosial': '#8b5cf6',    // purple
  'Kesehatan & Perawatan Diri': '#ef4444', // red
  'Pendidikan': '#f59e0b',     // amber
  'Hiburan & Lainnya': '#64748b', // slate
};

const OverviewMonthly: React.FC = () => {
  const { currentYear, currentMonth, setMonth, setYear } = useAppStore();
  const navigate = useNavigate();
  
  const [record, setRecord] = useState<MonthlyRecord | null>(null);
  const [recordExists, setRecordExists] = useState<boolean>(false);
  
  // Track open state for accordions
  const [accordions, setAccordions] = useState<Record<string, boolean>>({
    pemasukan: true,
    pengeluaran: false,
    rekap: false,
    investasi: false,
    cicilan: false,
  });

  const [activeCategoryDetail, setActiveCategoryDetail] = useState<string | null>(null);

  // Load record on year/month change
  useEffect(() => {
    let isMounted = true;
    async function loadRecord() {
      // Check if config exists
      const config = await db.years.get(String(currentYear));
      if (!config) return;

      const recordId = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
      const existing = await db.monthly_records.get(recordId);
      
      if (existing) {
        const fullRecord = await getMonthlyRecord(currentYear, currentMonth);
        if (isMounted) {
          setRecord(fullRecord);
          setRecordExists(true);
        }
      } else {
        if (isMounted) {
          setRecord(null);
          setRecordExists(false);
        }
      }
    }
    loadRecord();
    return () => {
      isMounted = false;
    };
  }, [currentYear, currentMonth]);

  const toggleAccordion = (name: string) => {
    setAccordions(prev => ({ ...prev, [name]: !prev[name] }));
  };

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setMonth(12);
      setYear(currentYear - 1);
    } else {
      setMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setMonth(1);
      setYear(currentYear + 1);
    } else {
      setMonth(currentMonth + 1);
    }
  };

  // If no record exists yet, render empty state
  if (!recordExists) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-bg">
        <div className="illust relative w-[180px] height-[180px] mb-8 flex items-center justify-center">
          {/* Calendar Onboarding Mockup */}
          <div className="cal w-[110px] h-[120px] bg-surface border border-border rounded-xl flex flex-col overflow-hidden shadow-md relative z-10 theme-transition">
            <div className="h-8 bg-red flex items-center justify-center gap-1.5 px-2">
              <div className="w-2 h-2 rounded-full bg-white/30"></div>
              <div className="w-2 h-2 rounded-full bg-white/30"></div>
            </div>
            <div className="grid grid-cols-4 gap-1.5 p-3 flex-1">
              <div className="w-full aspect-square rounded bg-surface-alt border border-border"></div>
              <div className="w-full aspect-square rounded bg-surface-alt border border-border"></div>
              <div className="w-full aspect-square rounded bg-surface-alt border border-border"></div>
              <div className="w-full aspect-square rounded bg-red opacity-60"></div>
            </div>
          </div>
          {/* Deco circles */}
          <div className="absolute w-48 h-48 rounded-full bg-red/5 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-0"></div>
        </div>

        <h2 className="empty-heading text-lg font-bold text-fg mb-2">Belum ada data bulan ini</h2>
        <p className="empty-sub text-xs text-fg2 mb-6 max-w-xs leading-relaxed">
          Rekap data keuangan kamu dari aplikasi money tracker ke sini untuk bulan {MONTH_NAMES[currentMonth - 1]} {currentYear}.
        </p>
        
        <button
          onClick={() => navigate('/input')}
          className="empty-primary px-6 py-3.5 bg-primary text-white font-bold rounded-lg hover:brightness-110 active:scale-[0.99] transition-all text-sm flex items-center justify-center gap-2 dark:text-bg"
        >
          <PlusCircle className="w-4 h-4" />
          Input Data {MONTH_NAMES[currentMonth - 1]} {currentYear}
        </button>
      </div>
    );
  }

  if (!record) return null;

  // Calculation metrics
  const totalIncome = record.income.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalInvestment = record.investments.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalLoans = record.loans.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalExpenses = record.expenses.reduce((sum, item) => sum + (item.total || 0), 0);
  const totalExpensesNonCicilan = totalExpenses;
  const remainingFunds = totalIncome - (totalExpenses + totalInvestment + totalLoans);

  // Prepare chart data
  const chartData = record.expenses
    .filter((cat) => (cat.total || 0) > 0)
    .map((cat) => ({
      name: cat.category,
      value: cat.total || 0,
      color: CATEGORY_COLORS[cat.category] || '#64748b',
    }));

  const hasChartData = chartData.length > 0;

  return (
    <div className="flex-1 flex flex-col cnt relative pb-16">
      {/* Month Navigator */}
      <section className="mnav flex items-center justify-center gap-3 py-1 mb-3">
        <button 
          onClick={handlePrevMonth}
          className="mnav-btn w-9 h-9 flex items-center justify-center border border-border rounded-lg bg-surface text-fg2 hover:border-primary hover:text-fg transition-all"
          aria-label="Bulan Sebelumnya"
        >
          &lt;
        </button>
        <div className="mnav-center flex items-center gap-1.5 px-4 py-2 border border-border rounded-lg bg-surface hover:border-primary transition-all theme-transition">
          <CalendarDays className="w-4 h-4 text-fg3" />
          <span className="mnav-month text-sm font-bold text-fg">{MONTH_NAMES[currentMonth - 1]} {currentYear}</span>
        </div>
        <button 
          onClick={handleNextMonth}
          className="mnav-btn w-9 h-9 flex items-center justify-center border border-border rounded-lg bg-surface text-fg2 hover:border-primary hover:text-fg transition-all"
          aria-label="Bulan Berikutnya"
        >
          &gt;
        </button>
      </section>

      {/* Rangkuman Card */}
      <section className="rk-card theme-transition">
        <div className="rk-title">Rangkuman</div>
        <div className="flex flex-col gap-2.5">
          <div className="rk-row">
            <div className="rk-row-left">
              <div className="rk-ico g bg-green-bg text-green font-bold">💰</div>
              <span className="rk-lbl text-xs font-semibold">Pendapatan</span>
            </div>
            <span className="rk-val vg text-sm font-bold">{formatCurrency(totalIncome)}</span>
          </div>

          <div className="rk-row">
            <div className="rk-row-left">
              <div className="rk-ico r bg-red-bg text-red font-bold">💸</div>
              <span className="rk-lbl text-xs font-semibold">Pengeluaran</span>
            </div>
            <span className="rk-val vr text-sm font-bold">{formatCurrency(totalExpenses)}</span>
          </div>

          <div className="rk-row">
            <div className="rk-row-left">
              <div className="rk-ico b bg-blue-bg text-blue font-bold">📈</div>
              <span className="rk-lbl text-xs font-semibold">Investasi</span>
            </div>
            <span className="rk-val vb text-sm font-bold">{formatCurrency(totalInvestment)}</span>
          </div>

          <div className="rk-row">
            <div className="rk-row-left">
              <div className="rk-ico o bg-orange-bg text-orange font-bold">🏦</div>
              <span className="rk-lbl text-xs font-semibold">Cicilan</span>
            </div>
            <span className="rk-val vo text-sm font-bold">{formatCurrency(totalLoans)}</span>
          </div>

          <div className="rk-divider my-1.5 border-t border-border"></div>

          <div className="rk-row-big flex items-center justify-between py-1.5">
            <span className="text-xs font-bold text-fg">Dana Tersisa</span>
            <span className={`rk-val font-extrabold text-lg ${remainingFunds < 0 ? 'text-red' : 'text-amber'}`}>
              {formatCurrency(remainingFunds)}
            </span>
          </div>
        </div>
      </section>

      {/* Donut Chart Card */}
      {hasChartData && (
        <section className="donut-card theme-transition">
          <div className="rk-title">Proporsi Pengeluaran</div>
          
          <div className="donut-wrap relative flex justify-center py-2 min-h-[190px]">
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            {/* Inner Center Label */}
            <div className="donut-center absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
              <div className="donut-center-val text-[11px] font-bold text-fg3 uppercase tracking-wider">Total</div>
              <div className="donut-center-lbl text-sm font-extrabold text-fg mt-0.5">{formatCurrency(totalExpenses)}</div>
            </div>
          </div>

          {/* Custom Legend */}
          <div className="legend grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-border">
            {record.expenses.map((cat) => {
              const amount = cat.total || 0;
              const percent = totalExpenses > 0 ? ((amount / totalExpenses) * 100).toFixed(0) : '0';
              const color = CATEGORY_COLORS[cat.category] || '#64748b';
              return (
                <div 
                  key={cat.category}
                  className="leg-item flex items-start gap-2 p-1 rounded-md transition-all hover:bg-surface-alt"
                  onClick={() => toggleAccordion('pengeluaran')}
                >
                  <span className="leg-dot w-2.5 h-2.5 rounded-sm flex-shrink-0 mt-1" style={{ backgroundColor: color }}></span>
                  <div className="leg-info min-w-0">
                    <div className="leg-name text-[10px] font-semibold text-fg2 truncate leading-tight">{cat.category}</div>
                    <div className="leg-val text-[10px] font-bold text-fg leading-none font-mono">
                      {formatCurrency(amount)} ({percent}%)
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Accordion Detail Arus Kas */}
      <div className="flex flex-col gap-3.5 mt-2">
        {/* Pemasukan */}
        <div className="sec-card sc-green theme-transition">
          <div 
            className={`sec-hdr ${accordions.pemasukan ? 'open' : ''} theme-transition`}
            onClick={() => toggleAccordion('pemasukan')}
          >
            <div className="sec-left">
              <span className="sec-dot"></span>
              <span className="sec-name">Pemasukan</span>
            </div>
            <div className="sec-right">
              <span className="sec-total">{formatCurrency(totalIncome)}</span>
              <ChevronRight className={`chev transition-transform ${accordions.pemasukan ? 'rotate-90' : ''}`} />
            </div>
          </div>
          
          {accordions.pemasukan && (
            <div className="border-t border-border bg-surface-alt/25 theme-transition">
              {record.income.map((item, idx) => (
                <div key={item.source_id || idx} className="frow py-2.5 px-4 flex justify-between items-center text-xs border-b border-border last:border-b-0">
                  <span className="font-semibold text-fg2 truncate">{item.name}</span>
                  <span className="font-bold text-fg font-mono">{formatCurrency(item.amount || 0)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pengeluaran */}
        <div className="sec-card sc-red theme-transition">
          <div 
            className={`sec-hdr ${accordions.pengeluaran ? 'open' : ''} theme-transition`}
            onClick={() => toggleAccordion('pengeluaran')}
          >
            <div className="sec-left">
              <span className="sec-dot"></span>
              <span className="sec-name">Pengeluaran</span>
            </div>
            <div className="sec-right">
              <span className="sec-total">{formatCurrency(totalExpenses)}</span>
              <ChevronRight className={`chev transition-transform ${accordions.pengeluaran ? 'rotate-90' : ''}`} />
            </div>
          </div>
          
          {accordions.pengeluaran && (
            <div className="border-t border-border bg-surface-alt/25 theme-transition flex flex-col">
              {record.expenses.map((cat) => (
                <div key={cat.category} className="cat border-b border-border last:border-b-0 theme-transition">
                  <div 
                    className={`cat-hdr ${activeCategoryDetail === cat.category ? 'open' : ''} flex items-center justify-between p-3 bg-surface-alt/40 cursor-pointer`}
                    onClick={() => setActiveCategoryDetail(prev => prev === cat.category ? null : cat.category)}
                  >
                    <span className="cat-name text-xs font-bold text-fg flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: CATEGORY_COLORS[cat.category] || '#64748b' }}></span>
                      {cat.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="cat-total text-[11px] font-bold text-fg2">{formatCurrency(cat.total || 0)}</span>
                      <ChevronRight className={`cat-chev w-4 h-4 text-fg3 transition-transform ${activeCategoryDetail === cat.category ? 'rotate-90' : ''}`} />
                    </div>
                  </div>

                  {activeCategoryDetail === cat.category && (
                    <div className="bg-surface py-1">
                      {cat.items.map((item, idx) => (
                        <div key={idx} className="erow flex justify-between items-center py-2 pl-6 pr-4 border-b border-border last:border-b-0 text-xs">
                          <span className="elbl text-fg2 truncate">{item.name}</span>
                          <span className="font-bold text-fg font-mono">{formatCurrency(item.amount || 0)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Rekapitulasi Pengeluaran */}
        <div className="sec-card sc-red theme-transition">
          <div 
            className={`sec-hdr ${accordions.rekap ? 'open' : ''} theme-transition`}
            onClick={() => toggleAccordion('rekap')}
          >
            <div className="sec-left">
              <span className="sec-dot bg-red-bg border border-red"></span>
              <span className="sec-name">Rekap Kategori</span>
            </div>
            <div className="sec-right">
              <span className="sec-total">{formatCurrency(totalExpensesNonCicilan)}</span>
              <ChevronRight className={`chev transition-transform ${accordions.rekap ? 'rotate-90' : ''}`} />
            </div>
          </div>
          
          {accordions.rekap && (
            <div className="border-t border-border bg-surface-alt/25 p-4 theme-transition flex flex-col gap-1.5">
              {record.expenses.map((cat) => (
                <div key={cat.category} className="flex justify-between items-center text-xs">
                  <span className="text-fg2 font-medium">{cat.category}</span>
                  <span className="text-fg font-semibold font-mono">{formatCurrency(cat.total || 0)}</span>
                </div>
              ))}
              <div className="border-t border-border mt-2 pt-2.5 flex justify-between items-center text-xs font-bold font-mono">
                <span className="text-fg">Total Pengeluaran Non Cicilan</span>
                <span className="text-red text-sm font-extrabold">{formatCurrency(totalExpensesNonCicilan)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Investasi */}
        <div className="sec-card sc-blue theme-transition">
          <div 
            className={`sec-hdr ${accordions.investasi ? 'open' : ''} theme-transition`}
            onClick={() => toggleAccordion('investasi')}
          >
            <div className="sec-left">
              <span className="sec-dot"></span>
              <span className="sec-name">Investasi</span>
            </div>
            <div className="sec-right">
              <span className="sec-total">{formatCurrency(totalInvestment)}</span>
              <ChevronRight className={`chev transition-transform ${accordions.investasi ? 'rotate-90' : ''}`} />
            </div>
          </div>
          
          {accordions.investasi && (
            <div className="border-t border-border bg-surface-alt/25 theme-transition">
              {record.investments.length === 0 ? (
                <div className="p-4 text-xs text-center text-fg3">Tidak ada instrumen investasi.</div>
              ) : (
                record.investments.map((item, idx) => (
                  <div key={idx} className="frow py-2.5 px-4 flex justify-between items-center text-xs border-b border-border last:border-b-0">
                    <span className="font-semibold text-fg2 truncate">{item.name}</span>
                    <span className="font-bold text-fg font-mono">{formatCurrency(item.amount || 0)}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Cicilan */}
        <div className="sec-card sc-orange theme-transition">
          <div 
            className={`sec-hdr ${accordions.cicilan ? 'open' : ''} theme-transition`}
            onClick={() => toggleAccordion('cicilan')}
          >
            <div className="sec-left">
              <span className="sec-dot"></span>
              <span className="sec-name">Cicilan</span>
            </div>
            <div className="sec-right">
              <span className="sec-total">{formatCurrency(totalLoans)}</span>
              <ChevronRight className={`chev transition-transform ${accordions.cicilan ? 'rotate-90' : ''}`} />
            </div>
          </div>
          
          {accordions.cicilan && (
            <div className="border-t border-border bg-surface-alt/25 theme-transition">
              {record.loans.length === 0 ? (
                <div className="p-4 text-xs text-center text-fg3">Tidak ada data cicilan.</div>
              ) : (
                record.loans.map((item, idx) => (
                  <div key={item.loan_id || idx} className="frow py-2.5 px-4 flex justify-between items-center text-xs border-b border-border last:border-b-0">
                    <span className="font-semibold text-fg2 truncate">{item.name}</span>
                    <span className="font-bold text-fg font-mono">{formatCurrency(item.amount || 0)}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Floating CTA Link to input */}
      <div className="mt-6 flex justify-center">
        <button
          onClick={() => navigate('/input')}
          className="px-5 py-3 border border-primary text-primary hover:bg-primary/5 active:scale-[0.99] font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all"
        >
          ✏️ Edit Data Bulan Ini
        </button>
      </div>
    </div>
  );
};

export default OverviewMonthly;
