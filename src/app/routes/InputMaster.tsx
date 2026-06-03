import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronDown, Save, Loader2 } from 'lucide-react';
import { useAppStore } from '../../stores/app-store';
import { db } from '../../db/db';
import { getMonthlyRecord, saveMonthlyRecord } from '../../db/dbHelpers';
import { formatCurrency } from '../../lib/format';
import { MONTH_NAMES } from '../../lib/constants';
import CurrencyInput from '../../components/shared/CurrencyInput';
import type { MonthlyRecord } from '../../types';

const InputMaster: React.FC = () => {
  const { currentYear, currentMonth, setYear, setMonth } = useAppStore();
  const [record, setRecord] = useState<MonthlyRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Accordion state for sections
  const [sectionsOpen, setSectionsOpen] = useState<Record<string, boolean>>({
    pemasukan: true,
    investasi: true,
    cicilan: true,
    pengeluaran: true,
  });

  // Accordion state for expense categories
  const [expenseCategoriesOpen, setExpenseCategoriesOpen] = useState<Record<string, boolean>>({
    'Tempat Tinggal': true,
    'Transportasi': false,
    'Makanan': false,
    'Pakaian': false,
    'Dana Sosial': false,
    'Kesehatan & Perawatan Diri': false,
    'Pendidikan': false,
    'Hiburan & Lainnya': false,
  });

  // Query years list for dropdown
  const years = useLiveQuery(() => db.years.toArray());

  // Load record on year/month change
  useEffect(() => {
    let isMounted = true;
    async function loadRecord() {
      // Make sure the year config exists
      const config = await db.years.get(String(currentYear));
      if (!config) return;

      const rec = await getMonthlyRecord(currentYear, currentMonth);
      if (isMounted) {
        setRecord(rec);
      }
    }
    loadRecord();
    return () => {
      isMounted = false;
    };
  }, [currentYear, currentMonth]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const toggleSection = (section: string) => {
    setSectionsOpen((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const toggleExpenseCategory = (category: string) => {
    setExpenseCategoriesOpen((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  const handleIncomeChange = (sourceId: string, amount: number) => {
    if (!record) return;
    const nextIncome = record.income.map((item) => {
      if (item.source_id === sourceId) {
        return { ...item, amount };
      }
      return item;
    });
    setRecord({ ...record, income: nextIncome });
  };

  const handleInvestmentChange = (index: number, amount: number) => {
    if (!record) return;
    const nextInvestments = record.investments.map((item, idx) => {
      if (idx === index) {
        return { ...item, amount };
      }
      return item;
    });
    setRecord({ ...record, investments: nextInvestments });
  };

  const handleLoanChange = (loanId: string, amount: number) => {
    if (!record) return;
    const nextLoans = record.loans.map((item) => {
      if (item.loan_id === loanId) {
        return { ...item, amount };
      }
      return item;
    });
    setRecord({ ...record, loans: nextLoans });
  };

  const handleExpenseChange = (categoryName: string, subCategoryName: string, amount: number) => {
    if (!record) return;
    const nextExpenses = record.expenses.map((cat) => {
      if (cat.category === categoryName) {
        const nextItems = cat.items.map((item) => {
          if (item.name === subCategoryName) {
            return { ...item, amount };
          }
          return item;
        });
        const total = nextItems.reduce((sum, item) => sum + item.amount, 0);
        return { ...cat, items: nextItems, total };
      }
      return cat;
    });
    setRecord({ ...record, expenses: nextExpenses });
  };

  const handleSave = async () => {
    if (!record) return;
    setIsSaving(true);
    try {
      await saveMonthlyRecord(record);
      showToast(`Data keuangan ${MONTH_NAMES[currentMonth - 1]} ${currentYear} berhasil disimpan!`);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Gagal menyimpan data';
      showToast(`Gagal menyimpan: ${errorMsg}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (!record) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-fg3 min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin mb-2" />
        <span className="text-sm font-semibold">Memuat formulir input...</span>
      </div>
    );
  }

  // Totals calculations for summary
  const totalIncome = record.income.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalInvestment = record.investments.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalLoans = record.loans.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalExpenses = record.expenses.reduce((sum, item) => sum + (item.total || 0), 0);
  const totalExpensesNonCicilan = totalExpenses; // expenses total doesn't include loans in our model
  const remainingFunds = totalIncome - (totalExpenses + totalInvestment + totalLoans);

  return (
    <div className="flex-1 flex flex-col cnt relative pb-32">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-fg text-bg px-5 py-2.5 rounded-lg text-xs font-bold z-[200] shadow-md transition-all text-center">
          {toastMessage}
        </div>
      )}

      {/* Period Selection */}
      <section className="period theme-transition">
        <div className="period-label">Bulan & Tahun</div>
        <div className="period-row">
          <select 
            className="period-sel bg-surface text-fg border border-border"
            value={currentMonth}
            onChange={(e) => setMonth(parseInt(e.target.value, 10))}
          >
            {MONTH_NAMES.map((name, i) => (
              <option key={i} value={i + 1}>{name}</option>
            ))}
          </select>
          <select 
            className="period-sel bg-surface text-fg border border-border"
            value={currentYear}
            onChange={(e) => setYear(parseInt(e.target.value, 10))}
          >
            {years?.map((y) => (
              <option key={y.id} value={y.year}>{y.year}</option>
            )) || <option value={currentYear}>{currentYear}</option>}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="period-badge theme-transition">
            <span className="period-dot"></span>
            <span>{MONTH_NAMES[currentMonth - 1]} {currentYear}</span>
          </span>
        </div>
      </section>

      {/* Rangkuman */}
      <section className="rangkuman theme-transition">
        <div className="rangkuman-title">Rangkuman</div>
        <div className="rk-row">
          <span className="rk-label">Pendapatan</span>
          <span className="rk-val v-green">{formatCurrency(totalIncome)}</span>
        </div>
        <div className="rk-row">
          <span className="rk-label">Pengeluaran</span>
          <span className="rk-val v-red">{formatCurrency(totalExpenses)}</span>
        </div>
        <div className="rk-row">
          <span className="rk-label">Investasi</span>
          <span className="rk-val v-blue">{formatCurrency(totalInvestment)}</span>
        </div>
        <div className="rk-row">
          <span className="rk-label">Cicilan</span>
          <span className="rk-val v-orange">{formatCurrency(totalLoans)}</span>
        </div>
        <div className="rk-divider"></div>
        <div className="rk-row rk-total">
          <span className="rk-label">Dana Tersisa</span>
          <span className={`rk-val font-extrabold ${remainingFunds < 0 ? 'text-red' : 'text-amber'}`}>
            {formatCurrency(remainingFunds)}
          </span>
        </div>
      </section>

      {/* Form Grid */}
      <div className="form-grid">
        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-4">
          {/* Pemasukan */}
          <div className="sec-card sc-green theme-transition">
            <div 
              className={`sec-hdr ${sectionsOpen.pemasukan ? 'open' : ''} theme-transition`}
              onClick={() => toggleSection('pemasukan')}
            >
              <div className="sec-left">
                <span className="sec-dot"></span>
                <span className="sec-name">Pemasukan</span>
              </div>
              <div className="sec-right">
                <span className="sec-total">{formatCurrency(totalIncome)}</span>
                <ChevronDown className={`chev transition-transform ${!sectionsOpen.pemasukan ? '-rotate-90' : ''}`} />
              </div>
            </div>
            
            {sectionsOpen.pemasukan && (
              <div className="border-t border-border theme-transition">
                {record.income.length === 0 ? (
                  <div className="p-4 text-xs text-center text-fg3">Belum ada konfigurasi pemasukan.</div>
                ) : (
                  record.income.map((item) => (
                    <div key={item.source_id} className="frow theme-transition">
                      <span className="text-xs font-bold text-fg2 flex-1 truncate">{item.name}</span>
                      <CurrencyInput
                        className="fi fi-currency text-right bg-surface text-fg border border-border"
                        value={item.amount}
                        onChange={(val) => handleIncomeChange(item.source_id, val)}
                      />
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Investasi */}
          <div className="sec-card sc-blue theme-transition">
            <div 
              className={`sec-hdr ${sectionsOpen.investasi ? 'open' : ''} theme-transition`}
              onClick={() => toggleSection('investasi')}
            >
              <div className="sec-left">
                <span className="sec-dot"></span>
                <span className="sec-name">Investasi</span>
              </div>
              <div className="sec-right">
                <span className="sec-total">{formatCurrency(totalInvestment)}</span>
                <ChevronDown className={`chev transition-transform ${!sectionsOpen.investasi ? '-rotate-90' : ''}`} />
              </div>
            </div>
            
            {sectionsOpen.investasi && (
              <div className="border-t border-border theme-transition">
                {record.investments.map((item, idx) => (
                  <div key={idx} className="frow theme-transition">
                    <span className="text-xs font-bold text-fg2 flex-1 truncate">{item.name}</span>
                    <CurrencyInput
                      className="fi fi-currency text-right bg-surface text-fg border border-border"
                      value={item.amount}
                      onChange={(val) => handleInvestmentChange(idx, val)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cicilan */}
          <div className="sec-card sc-orange theme-transition">
            <div 
              className={`sec-hdr ${sectionsOpen.cicilan ? 'open' : ''} theme-transition`}
              onClick={() => toggleSection('cicilan')}
            >
              <div className="sec-left">
                <span className="sec-dot"></span>
                <span className="sec-name">Cicilan</span>
              </div>
              <div className="sec-right">
                <span className="sec-total">{formatCurrency(totalLoans)}</span>
                <ChevronDown className={`chev transition-transform ${!sectionsOpen.cicilan ? '-rotate-90' : ''}`} />
              </div>
            </div>
            
            {sectionsOpen.cicilan && (
              <div className="border-t border-border theme-transition">
                {record.loans.length === 0 ? (
                  <div className="p-4 text-xs text-center text-fg3">Belum ada cicilan didaftarkan.</div>
                ) : (
                  record.loans.map((item) => (
                    <div key={item.loan_id} className="frow theme-transition">
                      <span className="text-xs font-bold text-fg2 flex-1 truncate">{item.name}</span>
                      <CurrencyInput
                        className="fi fi-currency text-right bg-surface text-fg border border-border"
                        value={item.amount}
                        onChange={(val) => handleLoanChange(item.loan_id, val)}
                      />
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-4">
          {/* Pengeluaran */}
          <div className="sec-card sc-red theme-transition">
            <div 
              className={`sec-hdr ${sectionsOpen.pengeluaran ? 'open' : ''} theme-transition`}
              onClick={() => toggleSection('pengeluaran')}
            >
              <div className="sec-left">
                <span className="sec-dot"></span>
                <span className="sec-name">Pengeluaran</span>
              </div>
              <div className="sec-right">
                <span className="sec-total">{formatCurrency(totalExpenses)}</span>
                <ChevronDown className={`chev transition-transform ${!sectionsOpen.pengeluaran ? '-rotate-90' : ''}`} />
              </div>
            </div>

            {sectionsOpen.pengeluaran && (
              <div className="border-t border-border theme-transition">
                {record.expenses.map((cat) => (
                  <div key={cat.category} className="cat border-b border-border last:border-b-0 theme-transition">
                    <div 
                      className={`cat-hdr ${expenseCategoriesOpen[cat.category] ? 'open' : ''} flex items-center justify-between p-3.5 bg-surface-alt cursor-pointer transition-all hover:brightness-[0.97]`}
                      onClick={() => toggleExpenseCategory(cat.category)}
                    >
                      <div className="cat-left flex items-center gap-1.5">
                        <span className="cat-name text-xs font-bold text-fg">{cat.category}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="cat-total text-[11px] font-bold text-fg2">{formatCurrency(cat.total || 0)}</span>
                        <ChevronDown className={`cat-chev w-4 h-4 text-fg3 transition-transform ${!expenseCategoriesOpen[cat.category] ? '-rotate-90' : ''}`} />
                      </div>
                    </div>

                    {expenseCategoriesOpen[cat.category] && (
                      <div className="bg-surface transition-all">
                        {cat.items.map((item, idx) => (
                          <div key={idx} className="erow flex items-center justify-between p-2 pl-6 pr-4 gap-2 border-b border-border last:border-b-0 theme-transition">
                            <span className="elbl text-xs text-fg2 truncate">{item.name}</span>
                            <CurrencyInput
                              className="fi fi-currency text-right bg-surface text-fg border border-border !w-[130px] md:!w-[160px]"
                              value={item.amount}
                              onChange={(val) => handleExpenseChange(cat.category, item.name, val)}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Rekapitulasi Pengeluaran Card */}
          <section className="rekap theme-transition">
            <div className="rekap-title">Rekapitulasi Pengeluaran</div>
            {record.expenses.map((cat) => (
              <div key={cat.category} className="rk-row-sm py-1.5 flex justify-between items-center text-xs">
                <span className="rk-label text-fg2 font-medium">{cat.category}</span>
                <span className="rk-val text-fg font-semibold">{formatCurrency(cat.total || 0)}</span>
              </div>
            ))}
            <div className="rk-row-sm rk-grand mt-1.5 pt-2.5 border-t border-border flex justify-between items-center text-xs font-bold theme-transition">
              <span className="rk-label text-fg">Total Pengeluaran Non Cicilan</span>
              <span className="rk-val text-red text-sm font-extrabold">{formatCurrency(totalExpensesNonCicilan)}</span>
            </div>
          </section>
        </div>
      </div>

      {/* Sticky Save Bar */}
      <div className="fixed bottom-[60px] left-1/2 -translate-x-1/2 w-full max-w-[430px] md:max-w-[768px] p-2.5 bg-bg border-t border-border z-40 pb-safe shadow-[0_-2px_10px_rgba(26,39,68,0.04)] theme-transition">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="save-btn w-full py-3.5 bg-primary text-surface font-bold rounded-lg flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition-all text-sm disabled:opacity-75 disabled:cursor-wait dark:text-bg"
        >
          {isSaving ? (
            <span className="spin w-4.5 h-4.5 border-2 border-surface/30 border-t-surface rounded-full animate-spin dark:border-bg/30 dark:border-t-bg"></span>
          ) : (
            <Save className="w-4.5 h-4.5" />
          )}
          {isSaving ? 'Menyimpan...' : 'Simpan Data Bulan Ini'}
        </button>
      </div>
    </div>
  );
};

export default InputMaster;
