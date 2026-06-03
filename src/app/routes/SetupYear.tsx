import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2, HelpCircle, Save } from 'lucide-react';
import { getYearConfig, setupNewYear, hasYearConfig } from '../../db/dbHelpers';
import { formatCurrency, parseCurrency } from '../../lib/format';
import { MONTH_NAMES } from '../../lib/constants';

interface LocalCicilan {
  id: string;
  name: string;
  total_amount: number;
  start_month: number;
  start_year: number;
  est_paid_month: number;
  est_paid_year: number;
}

const SetupYear: React.FC = () => {
  const { year: urlYear } = useParams<{ year: string }>();
  const navigate = useNavigate();
  const initialYear = urlYear ? parseInt(urlYear, 10) : 2026;

  const [year, setYear] = useState<number>(isNaN(initialYear) ? 2026 : initialYear);
  const [incomeSources, setIncomeSources] = useState<string[]>(Array(10).fill(''));
  const [loans, setLoans] = useState<LocalCicilan[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load existing configuration if editing an existing year
  useEffect(() => {
    let isMounted = true;
    async function loadConfig() {
      const exists = await hasYearConfig(year);
      if (exists) {
        const data = await getYearConfig(year);
        if (isMounted) {
          // Map income sources
          const sources = Array(10).fill('');
          data.incomeSources.forEach((src, idx) => {
            if (idx < 10) sources[idx] = src.name;
          });
          setIncomeSources(sources);

          // Map loan items
          const mappedLoans: LocalCicilan[] = data.loanItems.map(item => ({
            id: item.id,
            name: item.name,
            total_amount: item.total_amount,
            start_month: item.start_month,
            start_year: item.start_year,
            est_paid_month: item.est_paid_month,
            est_paid_year: item.est_paid_year,
          }));
          setLoans(mappedLoans);
        }
      }
    }
    loadConfig();
    return () => {
      isMounted = false;
    };
  }, [year]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleYearChange = (val: number) => {
    const nextYear = Math.max(2020, Math.min(2099, val));
    setYear(nextYear);
  };

  const handleIncomeChange = (index: number, value: string) => {
    const nextSources = [...incomeSources];
    nextSources[index] = value;
    setIncomeSources(nextSources);
  };

  const addLoan = () => {
    if (loans.length >= 10) {
      showToast('Maksimal 10 cicilan aktif');
      return;
    }
    const newId = Math.random().toString(36).substring(2, 9);
    const newLoan: LocalCicilan = {
      id: newId,
      name: '',
      total_amount: 0,
      start_month: 1, // January
      start_year: year,
      est_paid_month: 12, // December
      est_paid_year: year + 5 // Default 5 years estimate
    };
    setLoans([...loans, newLoan]);
  };

  const removeLoan = (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      setTimeout(() => {
        setConfirmDeleteId(prev => prev === id ? null : prev);
      }, 3000);
      return;
    }
    setLoans(loans.filter(l => l.id !== id));
    setConfirmDeleteId(null);
  };

  const updateLoanField = <K extends keyof LocalCicilan>(id: string, field: K, value: LocalCicilan[K]) => {
    setLoans(
      loans.map(l => {
        if (l.id === id) {
          return { ...l, [field]: value };
        }
        return l;
      })
    );
  };

  const handleSave = async () => {
    // Collect non-empty income sources
    const validSources = incomeSources.map(s => s.trim()).filter(s => s !== '');
    
    // Check duplicates in sources
    const uniqueSources = new Set(validSources);
    if (uniqueSources.size !== validSources.length) {
      showToast('Nama sumber pendapatan tidak boleh duplikat');
      return;
    }

    // Validate loan entries
    const validLoans = loans.filter(l => l.name.trim() !== '');
    for (const loan of validLoans) {
      if (loan.total_amount <= 0) {
        showToast(`Nominal cicilan "${loan.name}" harus lebih dari 0`);
        return;
      }
      // Check date validity
      if (loan.start_year > loan.est_paid_year || (loan.start_year === loan.est_paid_year && loan.start_month > loan.est_paid_month)) {
        showToast(`Periode cicilan "${loan.name}" tidak valid (Mulai sesudah Est. Lunas)`);
        return;
      }
    }

    // Save to IndexedDB
    try {
      await setupNewYear(year, validSources, validLoans);
      showToast('Konfigurasi tahun berhasil disimpan!');
      setTimeout(() => {
        navigate('/');
      }, 1000);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan database';
      showToast(`Gagal menyimpan: ${errorMsg}`);
    }
  };

  const handleSkip = () => {
    // If skipping, setup default values for 2026 or chosen year
    const defaultSources = ['Gaji Pokok', 'Freelance'];
    setupNewYear(year, defaultSources, [])
      .then(() => {
        navigate('/');
      })
      .catch(() => {
        navigate('/');
      });
  };

  const filledIncomesCount = incomeSources.filter(s => s.trim() !== '').length;
  const filledLoansCount = loans.filter(l => l.name.trim() !== '').length;

  return (
    <div className="flex-1 flex flex-col pb-40">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-fg text-bg px-5 py-2.5 rounded-lg text-xs font-bold z-[200] shadow-md transition-all text-center max-w-[90%] break-words">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="sticky top-0 z-40 flex items-center gap-2.5 px-4 h-[var(--hdr-h)] bg-bg border-b border-border theme-transition">
        <button 
          onClick={() => navigate(-1)} 
          className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-surface text-fg transition-all"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="text-base font-bold text-fg flex-1">Setup Tahun Baru</div>
      </div>

      {/* Steps Indicator */}
      <div className="flex items-center gap-2.5 px-4 py-3 mb-1 animate-[fadeUp_0.35s_ease_both]">
        <div className="flex gap-1.5 flex-1">
          <div className="h-1 rounded-sm flex-1 bg-primary"></div>
          <div className={`h-1 rounded-sm flex-1 ${filledIncomesCount > 0 ? 'bg-green' : 'bg-border'}`}></div>
          <div className={`h-1 rounded-sm flex-1 ${filledLoansCount > 0 ? 'bg-green' : 'bg-border'}`}></div>
        </div>
        <span className="text-[11px] font-semibold text-fg3 whitespace-nowrap">Langkah 1 / 3</span>
      </div>

      {/* Content Form */}
      <div className="px-4 flex flex-col gap-5 overflow-y-auto">
        {/* Year Stepper */}
        <section className="text-center my-4 animate-[fadeUp_0.35s_ease_both]">
          <div className="text-xs font-semibold text-fg2 mb-2">Tahun yang ingin dikelola</div>
          <div className="inline-flex items-center bg-surface border border-border rounded-lg overflow-hidden shadow-sm theme-transition">
            <button 
              onClick={() => handleYearChange(year - 1)}
              className="w-12 h-12 flex items-center justify-center border-none text-xl font-bold hover:bg-surface-alt active:bg-border text-fg"
            >
              −
            </button>
            <input 
              type="text" 
              className="w-24 h-12 border-l border-r border-border text-center text-2xl font-extrabold text-fg bg-transparent focus:outline-none focus:bg-surface-alt font-mono"
              value={year}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                if (!isNaN(parsed)) setYear(parsed);
              }}
              onBlur={() => {
                if (isNaN(year) || year < 2020 || year > 2099) setYear(2026);
              }}
              inputMode="numeric"
              maxLength={4}
            />
            <button 
              onClick={() => handleYearChange(year + 1)}
              className="w-12 h-12 flex items-center justify-center border-none text-xl font-bold hover:bg-surface-alt active:bg-border text-fg"
            >
              +
            </button>
          </div>
          <div className="text-[11px] text-fg3 mt-2">Pilih tahun target pengelolaan keuangan</div>
        </section>

        {/* Income Sources Card */}
        <section className="bg-surface rounded-lg shadow border border-border border-l-4 border-l-green overflow-hidden flex flex-col transition-all theme-transition">
          <div className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-fg flex items-center gap-2">
                <span>💰</span> Sumber Pendapatan
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-green-bg text-green">
                {filledIncomesCount}/10
              </span>
            </div>
            <p className="text-[11px] text-fg3 mt-0.5">Maksimal 10 sumber pendapatan di tahun ini</p>
          </div>
          
          <div className="px-4 py-2 flex flex-col gap-2.5">
            {incomeSources.map((source, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="w-5 text-right text-xs font-bold text-fg3 font-mono">{idx + 1}.</span>
                <div className="relative flex-1 flex items-center">
                  <input
                    type="text"
                    className={`w-full px-3 py-2 border rounded-md text-sm font-medium bg-surface text-fg focus:outline-none transition-all ${
                      source.trim() !== '' 
                        ? 'border-green focus:border-green focus:ring-2 focus:ring-green/10' 
                        : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/10'
                    }`}
                    value={source}
                    onChange={(e) => handleIncomeChange(idx, e.target.value)}
                    placeholder={`contoh: ${['Gaji Pokok', 'Freelance', 'Hasil Bisnis', 'Bonus Tahunan', 'Sewa Properti', 'Investasi', 'Komisi Penjualan', 'Royalti', 'Pensiunan', 'Lainnya'][idx]}`}
                  />
                  {source.trim() !== '' && (
                    <span className="absolute right-3 text-green text-xs font-bold">✓</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2 p-4 pt-2 text-[11px] text-fg3 leading-relaxed border-t border-border mt-2">
            <HelpCircle className="w-4 h-4 flex-shrink-0 text-fg3 mt-0.5" />
            <span>Sumber yang kamu isi di sini akan muncul otomatis saat input bulanan. Kosongkan baris yang tidak digunakan.</span>
          </div>
        </section>

        {/* Active Loans Card */}
        <section className="bg-surface rounded-lg shadow border border-border border-l-4 border-l-orange overflow-hidden flex flex-col transition-all theme-transition">
          <div className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-fg flex items-center gap-2">
                <span>🏦</span> Daftar Cicilan
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-orange-bg text-orange">
                {loans.length}/10
              </span>
            </div>
            <p className="text-[11px] text-fg3 mt-0.5">Maksimal 10 cicilan aktif</p>
          </div>

          <div className="px-4 py-2 flex flex-col gap-3">
            {loans.length === 0 ? (
              <div className="text-center py-6 text-xs text-fg3 leading-relaxed">
                Belum ada cicilan didaftarkan.<br />Ketuk tombol di bawah untuk menambahkan cicilan.
              </div>
            ) : (
              loans.map((loan) => (
                <div 
                  key={loan.id} 
                  className="bg-surface-alt border border-border rounded-lg p-3.5 relative flex flex-col gap-3 shadow-sm transition-all theme-transition"
                >
                  {/* Delete button */}
                  <button
                    onClick={() => removeLoan(loan.id)}
                    className={`absolute top-2 right-2 w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                      confirmDeleteId === loan.id 
                        ? 'bg-red text-white text-[10px] font-extrabold w-14' 
                        : 'bg-transparent text-red hover:bg-red-bg'
                    }`}
                  >
                    {confirmDeleteId === loan.id ? 'Hapus?' : <Trash2 className="w-4 h-4" />}
                  </button>

                  <div className="flex flex-col gap-1 pr-14">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-fg3">Nama Cicilan</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-border rounded-md text-sm font-medium bg-surface text-fg focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary"
                      value={loan.name}
                      onChange={(e) => updateLoanField(loan.id, 'name', e.target.value)}
                      placeholder="contoh: KPR Rumah"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-fg3">Total Nominal Cicilan</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-border rounded-md text-sm font-bold bg-surface text-fg text-right focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary font-mono"
                      value={loan.total_amount > 0 ? formatCurrency(loan.total_amount) : ''}
                      onChange={(e) => updateLoanField(loan.id, 'total_amount', parseCurrency(e.target.value))}
                      placeholder="Rp 0"
                      inputMode="numeric"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-fg3">Mulai</label>
                      <div className="grid grid-cols-2 gap-1">
                        <select
                          className="px-2 py-1.5 border border-border rounded-md text-xs font-semibold bg-surface text-fg focus:outline-none"
                          value={loan.start_month}
                          onChange={(e) => updateLoanField(loan.id, 'start_month', parseInt(e.target.value, 10))}
                        >
                          {MONTH_NAMES.map((name, i) => (
                            <option key={i} value={i + 1}>{name.substring(0, 3)}</option>
                          ))}
                        </select>
                        <select
                          className="px-2 py-1.5 border border-border rounded-md text-xs font-semibold bg-surface text-fg focus:outline-none"
                          value={loan.start_year}
                          onChange={(e) => updateLoanField(loan.id, 'start_year', parseInt(e.target.value, 10))}
                        >
                          {Array.from({ length: 20 }, (_, idx) => year - 5 + idx).map(yr => (
                            <option key={yr} value={yr}>{yr}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-fg3">Est. Lunas</label>
                      <div className="grid grid-cols-2 gap-1">
                        <select
                          className="px-2 py-1.5 border border-border rounded-md text-xs font-semibold bg-surface text-fg focus:outline-none"
                          value={loan.est_paid_month}
                          onChange={(e) => updateLoanField(loan.id, 'est_paid_month', parseInt(e.target.value, 10))}
                        >
                          {MONTH_NAMES.map((name, i) => (
                            <option key={i} value={i + 1}>{name.substring(0, 3)}</option>
                          ))}
                        </select>
                        <select
                          className="px-2 py-1.5 border border-border rounded-md text-xs font-semibold bg-surface text-fg focus:outline-none"
                          value={loan.est_paid_year}
                          onChange={(e) => updateLoanField(loan.id, 'est_paid_year', parseInt(e.target.value, 10))}
                        >
                          {Array.from({ length: 30 }, (_, idx) => year + idx).map(yr => (
                            <option key={yr} value={yr}>{yr}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}

            <button
              onClick={addLoan}
              className="flex items-center justify-center gap-1.5 w-full py-2.5 border-2 border-dashed border-border rounded-lg text-xs font-bold text-fg2 hover:text-primary hover:border-primary hover:bg-primary/5 transition-all"
            >
              + Tambah Cicilan
            </button>
          </div>

          <div className="flex gap-2 p-4 pt-2 text-[11px] text-fg3 leading-relaxed border-t border-border mt-2">
            <HelpCircle className="w-4 h-4 flex-shrink-0 text-fg3 mt-0.5" />
            <span>Kalkulasi sisa cicilan akan otomatis disesuaikan di ringkasan tahunan.</span>
          </div>
        </section>
      </div>

      {/* Sticky Bottom Actions */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] p-4 bg-bg border-t border-border z-40 flex flex-col gap-2 pb-safe shadow-[0_-2px_10px_rgba(26,39,68,0.04)] theme-transition">
        <button
          onClick={handleSave}
          className="w-full py-4 bg-primary text-surface font-bold rounded-lg flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition-all text-sm dark:text-bg"
        >
          <Save className="w-4.5 h-4.5" />
          Simpan Setup
        </button>
        <button
          onClick={handleSkip}
          className="w-full text-center text-xs font-bold text-fg3 hover:text-fg2 py-2"
        >
          Lewati untuk sekarang →
        </button>
      </div>
    </div>
  );
};

export default SetupYear;
