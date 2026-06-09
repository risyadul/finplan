import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Wallet, CreditCard, Target, Save, Info } from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import {
  listIncomeSources,
  listLoanItems,
  listSavingsGoals,
  saveYearMaster,
} from '@/db/repo';
import {
  MAX_INCOME_SOURCES,
  MAX_LOANS,
  MAX_SAVINGS_GOALS,
  MONTHS_ID,
  SUGGESTED_INCOME_SOURCES,
} from '@/lib/constants';
import { uid } from '@/lib/utils';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, TextInput, Select } from '@/components/ui/TextField';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { YearStepper } from '@/components/ui/Pickers';
import { useToast } from '@/components/ui/Toast';
import type { IncomeSource, LoanItem, SavingsGoal } from '@/types';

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

function newLoan(year: number): LoanDraft {
  return {
    id: uid(),
    name: '',
    total_amount: 0,
    start_month: 1,
    start_year: year,
    est_paid_month: 12,
    est_paid_year: year,
  };
}

export default function SetupYear() {
  const navigate = useNavigate();
  const { show } = useToast();
  const { year, setYear } = useAppStore();

  const [sources, setSources] = useState<SourceDraft[]>([]);
  const [loans, setLoans] = useState<LoanDraft[]>([]);
  const [goals, setGoals] = useState<GoalDraft[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const [s, l, g] = await Promise.all([
        listIncomeSources(year),
        listLoanItems(year),
        listSavingsGoals(year),
      ]);
      if (!active) return;
      setSources(
        s.length ? s.map((x) => ({ id: x.id, name: x.name })) : [{ id: uid(), name: '' }],
      );
      setLoans(
        l.map((x) => ({
          id: x.id,
          name: x.name,
          total_amount: x.total_amount,
          start_month: x.start_month,
          start_year: x.start_year,
          est_paid_month: x.est_paid_month,
          est_paid_year: x.est_paid_year,
        })),
      );
      setGoals(g.map((x) => ({ id: x.id, name: x.name, target_amount: x.target_amount })));
    })();
    return () => {
      active = false;
    };
  }, [year]);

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
      show('Pengaturan tahun tersimpan ✓');
      navigate('/input');
    } catch {
      show('Gagal menyimpan. Coba lagi.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="animate-fade-in pb-4">
      <PageHeader
        title="Atur Tahun"
        subtitle="Sumber pemasukan, cicilan, & target untuk setahun"
        action={<YearStepper year={year} onChange={setYear} />}
      />

      <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/8 p-3.5 text-sm text-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          Atur daftarnya di sini sekali, lalu nama-namanya muncul otomatis saat input
          bulanan. Kamu juga bisa tambah/hapus langsung dari layar Input.
        </p>
      </div>

      {/* Income sources */}
      <section className="mb-6">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <Wallet className="h-5 w-5 text-secondary" />
            Sumber Pemasukan
          </h2>
          <span className="text-xs text-muted-foreground">
            {sources.length}/{MAX_INCOME_SOURCES}
          </span>
        </div>
        <Card className="space-y-2.5 p-4">
          {sources.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2">
              <TextInput
                className="min-w-0 flex-1"
                aria-label={`Sumber pemasukan ${i + 1}`}
                value={s.name}
                placeholder={SUGGESTED_INCOME_SOURCES[i] ?? 'mis. Gaji, Bisnis'}
                onChange={(e) =>
                  setSources((arr) =>
                    arr.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)),
                  )
                }
              />
              <button
                type="button"
                aria-label={`Hapus sumber ${i + 1}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-negative/10 hover:text-negative"
                onClick={() => setSources((arr) => arr.filter((x) => x.id !== s.id))}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {sources.length < MAX_INCOME_SOURCES && (
            <Button
              variant="ghost"
              className="w-full border border-dashed border-border"
              onClick={() => setSources((arr) => [...arr, { id: uid(), name: '' }])}
            >
              <Plus className="h-4 w-4" />
              Tambah sumber
            </Button>
          )}
        </Card>
      </section>

      {/* Loans */}
      <section className="mb-6">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <CreditCard className="h-5 w-5 text-primary" />
            Cicilan
          </h2>
          <span className="text-xs text-muted-foreground">
            {loans.length}/{MAX_LOANS}
          </span>
        </div>
        <div className="space-y-3">
          {loans.map((l, idx) => (
            <Card key={l.id} className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Cicilan {idx + 1}
                </span>
                <button
                  type="button"
                  aria-label={`Hapus cicilan ${idx + 1}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-negative/10 hover:text-negative"
                  onClick={() => setLoans((arr) => arr.filter((x) => x.id !== l.id))}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nama cicilan">
                  <TextInput
                    value={l.name}
                    placeholder="mis. KPR Rumah, Motor"
                    onChange={(e) =>
                      setLoans((arr) =>
                        arr.map((x) => (x.id === l.id ? { ...x, name: e.target.value } : x)),
                      )
                    }
                  />
                </Field>
                <Field label="Total cicilan">
                  <CurrencyInput
                    value={l.total_amount}
                    onChange={(v) =>
                      setLoans((arr) =>
                        arr.map((x) => (x.id === l.id ? { ...x, total_amount: v } : x)),
                      )
                    }
                  />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Mulai">
                  <Select
                    value={l.start_month}
                    onChange={(e) =>
                      setLoans((arr) =>
                        arr.map((x) =>
                          x.id === l.id ? { ...x, start_month: Number(e.target.value) } : x,
                        ),
                      )
                    }
                  >
                    {MONTHS_ID.map((m, i) => (
                      <option key={i} value={i + 1}>
                        {m} {l.start_year}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Estimasi lunas">
                  <Select
                    value={l.est_paid_month}
                    onChange={(e) =>
                      setLoans((arr) =>
                        arr.map((x) =>
                          x.id === l.id ? { ...x, est_paid_month: Number(e.target.value) } : x,
                        ),
                      )
                    }
                  >
                    {MONTHS_ID.map((m, i) => (
                      <option key={i} value={i + 1}>
                        {m} {l.est_paid_year}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </Card>
          ))}
          {loans.length < MAX_LOANS && (
            <Button
              variant="ghost"
              className="w-full border border-dashed border-border"
              onClick={() => setLoans((arr) => [...arr, newLoan(year)])}
            >
              <Plus className="h-4 w-4" />
              Tambah cicilan
            </Button>
          )}
        </div>
      </section>

      {/* Savings goals */}
      <section className="mb-6">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <Target className="h-5 w-5 text-positive" />
            Target Investasi &amp; Tabungan
          </h2>
          <span className="text-xs text-muted-foreground">
            {goals.length}/{MAX_SAVINGS_GOALS}
          </span>
        </div>
        <div className="space-y-3">
          {goals.map((g, idx) => (
            <Card key={g.id} className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Target {idx + 1}
                </span>
                <button
                  type="button"
                  aria-label={`Hapus target ${idx + 1}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-negative/10 hover:text-negative"
                  onClick={() => setGoals((arr) => arr.filter((x) => x.id !== g.id))}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nama target">
                  <TextInput
                    value={g.name}
                    placeholder="mis. Dana Darurat, Qurban"
                    onChange={(e) =>
                      setGoals((arr) =>
                        arr.map((x) => (x.id === g.id ? { ...x, name: e.target.value } : x)),
                      )
                    }
                  />
                </Field>
                <Field label="Target nominal" hint="Kosongkan (0) jika tanpa target">
                  <CurrencyInput
                    value={g.target_amount}
                    onChange={(v) =>
                      setGoals((arr) =>
                        arr.map((x) => (x.id === g.id ? { ...x, target_amount: v } : x)),
                      )
                    }
                  />
                </Field>
              </div>
            </Card>
          ))}
          {goals.length < MAX_SAVINGS_GOALS && (
            <Button
              variant="ghost"
              className="w-full border border-dashed border-border"
              onClick={() =>
                setGoals((arr) => [...arr, { id: uid(), name: '', target_amount: 0 }])
              }
            >
              <Plus className="h-4 w-4" />
              Tambah target
            </Button>
          )}
        </div>
      </section>

      {/* sticky save */}
      <div className="sticky bottom-24 z-10 lg:bottom-4">
        <Button size="lg" className="w-full shadow-lift" onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4" />
          Simpan & lanjut input
        </Button>
      </div>
    </div>
  );
}
