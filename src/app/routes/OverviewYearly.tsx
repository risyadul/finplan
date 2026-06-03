import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAppStore } from '../../stores/app-store';
import { db } from '../../db/db';
import { getYearConfig, getYearlyRecords } from '../../db/dbHelpers';
import { formatCurrency, formatCompactCurrency } from '../../lib/format';
import { MONTH_NAMES } from '../../lib/constants';
import type { YearConfig, IncomeSource, LoanItem, MonthlyRecord } from '../../types';

interface YearlySummaryRow {
  name: string;
  cls: string;
  vals: number[];
  total: number;
  avg: number;
}

interface YearlyExpenseRow {
  name: string;
  vals: number[];
  total: number;
  avg: number;
}

interface YearlyIncomeRow {
  name: string;
  vals: number[];
  total: number;
  avg: number;
}

interface LocalCicilanYearly {
  id: string;
  name: string;
  total_amount: number;
  dibayar: number;
  sisa: number;
  pct: number;
  status: 'Lunas' | 'Aktif';
  mulai: string;
  lunas: string;
}

const OverviewYearly: React.FC = () => {
  const { currentYear, setYear } = useAppStore();
  const [loading, setLoading] = useState(true);
  
  const [yearConfig, setYearConfig] = useState<YearConfig | undefined>(undefined);
  const [incomeSources, setIncomeSources] = useState<IncomeSource[]>([]);
  const [loanItems, setLoanItems] = useState<LoanItem[]>([]);
  const [records, setRecords] = useState<MonthlyRecord[]>([]);

  // Query years list for dropdown selection
  const years = useLiveQuery(() => db.years.toArray());

  // Reload data on year changes
  useEffect(() => {
    let isMounted = true;
    async function loadYearData() {
      setLoading(true);
      const data = await getYearConfig(currentYear);
      const yearRecords = await getYearlyRecords(currentYear);
      
      if (isMounted) {
        setYearConfig(data.config);
        setIncomeSources(data.incomeSources);
        setLoanItems(data.loanItems);
        setRecords(yearRecords);
        setLoading(false);
      }
    }
    loadYearData();
    return () => {
      isMounted = false;
    };
  }, [currentYear]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-fg3 min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin mb-2" />
        <span className="text-sm font-semibold">Memuat rekap tahunan...</span>
      </div>
    );
  }

  if (!yearConfig) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center p-8 text-center">
        <div className="text-5xl mb-4">📊</div>
        <h2 className="text-xl font-bold text-fg mb-2">Tahun {currentYear} Belum Dikonfigurasi</h2>
        <p className="text-sm text-fg2 mb-6 max-w-xs">
          Silakan konfigurasikan tahun {currentYear} terlebih dahulu sebelum melihat rekap data.
        </p>
      </div>
    );
  }

  // --- Prepare 1. Summary Data ---
  const summaryRows: YearlySummaryRow[] = [
    { name: 'Pendapatan', cls: 'v-green', vals: [], total: 0, avg: 0 },
    { name: 'Pengeluaran', cls: 'v-red', vals: [], total: 0, avg: 0 },
    { name: 'Investasi', cls: 'v-blue', vals: [], total: 0, avg: 0 },
    { name: 'Dana Tersisa', cls: 'v-amber', vals: [], total: 0, avg: 0 },
  ];

  for (let m = 1; m <= 12; m++) {
    const monthRecord = records.find(r => r.month === m);
    
    const income = monthRecord ? monthRecord.income.reduce((sum, item) => sum + (item.amount || 0), 0) : 0;
    const expenses = monthRecord ? monthRecord.expenses.reduce((sum, item) => sum + (item.total || 0), 0) : 0;
    const investments = monthRecord ? monthRecord.investments.reduce((sum, item) => sum + (item.amount || 0), 0) : 0;
    const loans = monthRecord ? monthRecord.loans.reduce((sum, item) => sum + (item.amount || 0), 0) : 0;
    const sisa = income - (expenses + investments + loans);

    summaryRows[0].vals.push(income);
    summaryRows[1].vals.push(expenses);
    summaryRows[2].vals.push(investments);
    summaryRows[3].vals.push(sisa);
  }

  summaryRows.forEach(row => {
    row.total = row.vals.reduce((sum, val) => sum + val, 0);
    // Average only counts months that have some data (or divide by 12, matching the spreadsheet)
    row.avg = row.total / 12;
  });

  // --- Prepare 2. Expense Data ---
  const expenseCategories = [
    'Tempat Tinggal',
    'Transportasi',
    'Makanan',
    'Pakaian',
    'Dana Sosial',
    'Kesehatan & Perawatan Diri',
    'Pendidikan',
    'Hiburan & Lainnya'
  ];

  const expenseRows: YearlyExpenseRow[] = expenseCategories.map(catName => {
    const vals: number[] = [];
    for (let m = 1; m <= 12; m++) {
      const monthRecord = records.find(r => r.month === m);
      const cat = monthRecord?.expenses.find(e => e.category === catName);
      vals.push(cat ? (cat.total || 0) : 0);
    }
    const total = vals.reduce((sum, val) => sum + val, 0);
    return {
      name: catName,
      vals,
      total,
      avg: total / 12
    };
  });

  // --- Prepare 3. Income Data ---
  const incomeRows: YearlyIncomeRow[] = incomeSources.map(source => {
    const vals: number[] = [];
    for (let m = 1; m <= 12; m++) {
      const monthRecord = records.find(r => r.month === m);
      const inc = monthRecord?.income.find(i => i.source_id === source.id);
      vals.push(inc ? (inc.amount || 0) : 0);
    }
    const total = vals.reduce((sum, val) => sum + val, 0);
    return {
      name: source.name,
      vals,
      total,
      avg: total / 12
    };
  });

  // --- Prepare 4. Loans Data ---
  const cicilanRows: LocalCicilanYearly[] = loanItems.map(loan => {
    // Total payments made for this loan across the 12 months
    let dibayar = 0;
    records.forEach(rec => {
      const p = rec.loans.find(l => l.loan_id === loan.id);
      if (p) dibayar += (p.amount || 0);
    });

    const sisa = Math.max(0, loan.total_amount - dibayar);
    const pct = loan.total_amount > 0 ? Math.min(100, Math.round((dibayar / loan.total_amount) * 100)) : 0;
    const status = pct >= 100 ? 'Lunas' : 'Aktif';

    // Format months
    const startMName = MONTH_NAMES[loan.start_month - 1]?.substring(0, 3) || '';
    const endMName = MONTH_NAMES[loan.est_paid_month - 1]?.substring(0, 3) || '';

    return {
      id: loan.id,
      name: loan.name,
      total_amount: loan.total_amount,
      dibayar,
      sisa,
      pct,
      status,
      mulai: `${startMName} ${loan.start_year}`,
      lunas: `${endMName} ${loan.est_paid_year}`
    };
  });

  // --- Prepare Chart Data ---
  const chartData = MONTH_NAMES.map((name, i) => ({
    name: name.substring(0, 3),
    Pendapatan: summaryRows[0].vals[i],
    Pengeluaran: summaryRows[1].vals[i],
  }));

  const formatShortValue = (value: number) => {
    if (value === 0) return '—';
    return formatCompactCurrency(value);
  };

  return (
    <div className="flex-grow flex flex-col cnt relative pb-20">
      {/* Header Dropdown Selection */}
      <section className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-fg">Overview Satu Tahun</h2>
        <select 
          className="year-sel bg-primary text-surface px-4 py-1.5 rounded-lg text-xs font-bold focus:outline-none"
          value={currentYear}
          onChange={(e) => setYear(parseInt(e.target.value, 10))}
        >
          {years?.map(y => (
            <option key={y.id} value={y.year}>{y.year}</option>
          )) || <option value={currentYear}>{currentYear}</option>}
        </select>
      </section>

      {/* Bar Chart Component */}
      <section className="card anim d1 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold tracking-wider uppercase text-fg">Perbandingan Bulanan</span>
          <div className="flex items-center gap-3 text-[10px] font-bold text-fg2">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue"></span> Pendapatan
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-red"></span> Pengeluaran
            </div>
          </div>
        </div>
        
        <div className="w-full h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--fg2)', fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis 
                tick={{ fill: 'var(--fg2)', fontSize: 10, fontWeight: 600 }} 
                axisLine={false} 
                tickLine={false}
                tickFormatter={(val) => val >= 1000000 ? `${val / 1000000}jt` : val}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', borderRadius: '8px', color: 'var(--fg)', fontSize: '12px' }}
                formatter={(val: number) => [formatCurrency(val), '']}
              />
              <Bar dataKey="Pendapatan" fill="var(--blue)" radius={[4, 4, 0, 0]} maxBarSize={16} />
              <Bar dataKey="Pengeluaran" fill="var(--red)" radius={[4, 4, 0, 0]} maxBarSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 1. Ringkasan Table Card */}
      <section className="card anim d2">
        <div className="card-hdr border-b border-border bg-surface-alt py-2.5 px-4 text-[10px] font-extrabold tracking-wider text-fg">
          Ringkasan Keuangan
        </div>
        <div className="tbl-wrap overflow-x-auto scroll-hide relative">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-surface-alt/40 border-b border-border">
                <th className="sc text-left font-bold sticky left-0 bg-surface z-10 p-2.5 border-r border-border min-w-[100px]">Kategori</th>
                {MONTH_NAMES.map(m => (
                  <th key={m} className="p-2.5 font-bold font-mono">{m.substring(0, 3)}</th>
                ))}
                <th className="p-2.5 font-bold border-l border-border font-mono">Total</th>
                <th className="p-2.5 font-bold border-l border-border font-mono">Rata-rata</th>
              </tr>
            </thead>
            <tbody>
              {summaryRows.map((row, idx) => (
                <tr key={idx} className={idx % 2 === 1 ? 'bg-surface-alt/25' : ''}>
                  <td className={`sc text-left font-bold sticky left-0 z-10 border-r border-border p-2.5 min-w-[100px] border-b border-border ${
                    idx % 2 === 1 ? 'bg-surface-alt/85' : 'bg-surface'
                  } ${row.name === 'Pendapatan' ? 'text-green' : row.name === 'Pengeluaran' ? 'text-red' : row.name === 'Investasi' ? 'text-blue' : 'text-amber'}`}>
                    {row.name}
                  </td>
                  {row.vals.map((val, mIdx) => (
                    <td key={mIdx} className={`p-2.5 font-semibold font-mono border-b border-border ${row.cls}`}>
                      {formatShortValue(val)}
                    </td>
                  ))}
                  <td className={`p-2.5 font-bold border-l border-b border-border font-mono ${row.cls}`}>
                    {formatShortValue(row.total)}
                  </td>
                  <td className={`p-2.5 font-bold border-l border-b border-border font-mono ${row.cls}`}>
                    {formatShortValue(row.avg)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Ringkasan Pengeluaran Table Card */}
      <section className="card anim d3">
        <div className="card-hdr border-b border-border bg-surface-alt py-2.5 px-4 text-[10px] font-extrabold tracking-wider text-fg">
          Ringkasan Pengeluaran
        </div>
        <div className="tbl-wrap overflow-x-auto scroll-hide relative">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-surface-alt/40 border-b border-border">
                <th className="sc text-left font-bold sticky left-0 bg-surface z-10 p-2.5 border-r border-border min-w-[100px]">Kategori</th>
                {MONTH_NAMES.map(m => (
                  <th key={m} className="p-2.5 font-bold font-mono">{m.substring(0, 3)}</th>
                ))}
                <th className="p-2.5 font-bold border-l border-border font-mono">Total</th>
                <th className="p-2.5 font-bold border-l border-border font-mono">Rata-rata</th>
              </tr>
            </thead>
            <tbody>
              {expenseRows.map((row, idx) => (
                <tr key={idx} className={idx % 2 === 1 ? 'bg-surface-alt/25' : ''}>
                  <td className={`sc text-left font-bold sticky left-0 z-10 border-r border-border p-2.5 min-w-[100px] border-b border-border text-fg ${
                    idx % 2 === 1 ? 'bg-surface-alt/85' : 'bg-surface'
                  }`}>
                    {row.name}
                  </td>
                  {row.vals.map((val, mIdx) => (
                    <td key={mIdx} className="p-2.5 font-medium font-mono text-fg border-b border-border">
                      {formatShortValue(val)}
                    </td>
                  ))}
                  <td className="p-2.5 font-bold border-l border-b border-border font-mono text-fg">
                    {formatShortValue(row.total)}
                  </td>
                  <td className="p-2.5 font-bold border-l border-b border-border font-mono text-fg">
                    {formatShortValue(row.avg)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Ringkasan Pendapatan Table Card */}
      <section className="card anim d4">
        <div className="card-hdr border-b border-border bg-surface-alt py-2.5 px-4 text-[10px] font-extrabold tracking-wider text-fg">
          Ringkasan Pendapatan
        </div>
        <div className="tbl-wrap overflow-x-auto scroll-hide relative">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-surface-alt/40 border-b border-border">
                <th className="sc text-left font-bold sticky left-0 bg-surface z-10 p-2.5 border-r border-border min-w-[100px]">Sumber</th>
                {MONTH_NAMES.map(m => (
                  <th key={m} className="p-2.5 font-bold font-mono">{m.substring(0, 3)}</th>
                ))}
                <th className="p-2.5 font-bold border-l border-border font-mono">Total</th>
                <th className="p-2.5 font-bold border-l border-border font-mono">Rata-rata</th>
              </tr>
            </thead>
            <tbody>
              {incomeRows.length === 0 ? (
                <tr>
                  <td colSpan={15} className="p-4 text-center text-fg3 font-medium">Belum ada data pendapatan.</td>
                </tr>
              ) : (
                incomeRows.map((row, idx) => (
                  <tr key={idx} className={idx % 2 === 1 ? 'bg-surface-alt/25' : ''}>
                    <td className={`sc text-left font-bold sticky left-0 z-10 border-r border-border p-2.5 min-w-[100px] border-b border-border text-fg ${
                      idx % 2 === 1 ? 'bg-surface-alt/85' : 'bg-surface'
                    }`}>
                      {row.name}
                    </td>
                    {row.vals.map((val, mIdx) => (
                      <td key={mIdx} className="p-2.5 font-medium font-mono text-fg border-b border-border">
                        {formatShortValue(val)}
                      </td>
                    ))}
                    <td className="p-2.5 font-bold border-l border-b border-border font-mono text-fg">
                      {formatShortValue(row.total)}
                    </td>
                    <td className="p-2.5 font-bold border-l border-b border-border font-mono text-fg">
                      {formatShortValue(row.avg)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Ringkasan Cicilan (Loan items) */}
      <section className="card anim d5 flex flex-col">
        <div className="card-hdr border-b border-border bg-surface-alt py-2.5 px-4 text-[10px] font-extrabold tracking-wider text-fg">
          Progres Cicilan
        </div>
        
        {cicilanRows.length === 0 ? (
          <div className="p-6 text-center text-xs text-fg3">
            Tidak ada cicilan yang didaftarkan di tahun ini.
          </div>
        ) : (
          <div className="flex flex-col">
            {cicilanRows.map((loan) => (
              <div key={loan.id} className="cic-item p-4 border-b border-border last:border-b-0 theme-transition">
                <div className="cic-top flex items-center justify-between mb-2">
                  <span className="cic-name text-sm font-bold text-fg">{loan.name}</span>
                  <span className={`badge ${loan.status === 'Lunas' ? 'badge-green bg-green' : 'badge-orange bg-orange'} text-[10px] font-bold px-2 py-0.5 rounded text-white`}>
                    {loan.status}
                  </span>
                </div>

                <div className="cic-grid grid grid-cols-3 gap-2.5 mb-2.5 text-xs">
                  <div className="cic-cell flex flex-col">
                    <span className="cic-lbl text-[9px] font-bold text-fg3 uppercase tracking-wider">Total</span>
                    <span className="cic-val text-xs font-bold text-fg font-mono">{formatCurrency(loan.total_amount)}</span>
                  </div>
                  <div className="cic-cell flex flex-col">
                    <span className="cic-lbl text-[9px] font-bold text-fg3 uppercase tracking-wider">Terbayar</span>
                    <span className="cic-val text-xs font-bold text-green font-mono">{formatCurrency(loan.dibayar)}</span>
                  </div>
                  <div className="cic-cell flex flex-col">
                    <span className="cic-lbl text-[9px] font-bold text-fg3 uppercase tracking-wider">Sisa</span>
                    <span className="cic-val text-xs font-bold text-red font-mono">{formatCurrency(loan.sisa)}</span>
                  </div>
                </div>

                {/* Progress bar container */}
                <div className="prog-wrap">
                  <div className="prog-labels flex justify-between text-[10px] font-semibold text-fg3 mb-1">
                    <span className="prog-pct text-fg font-bold">{loan.pct}%</span>
                    <span className="prog-amounts font-mono">Mulai: {loan.mulai} • Est. Lunas: {loan.lunas}</span>
                  </div>
                  <div className="prog-bar h-2 bg-border rounded-full overflow-hidden theme-transition">
                    <div 
                      className={`prog-fill h-full rounded-full transition-all duration-500 ${
                        loan.status === 'Lunas' ? 'pf-green bg-green' : 'pf-orange bg-orange'
                      }`}
                      style={{ width: `${loan.pct}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default OverviewYearly;
