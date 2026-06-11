import { useMemo, useState } from 'react';
import {
  NotebookPen,
  Plus,
  Pencil,
  Trash2,
  X,
  Info,
} from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import { useMonthDailyLogs } from '@/hooks/useFinanceData';
import { saveDailyLog, deleteDailyLog } from '@/db/repo';
import { EXPENSE_CATEGORIES, SUB_LOOKUP, monthName } from '@/lib/constants';
import { formatRupiah } from '@/lib/format';
import { cn, uid, sum, range, clamp } from '@/lib/utils';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { TextInput, Select, Field } from '@/components/ui/TextField';
import { EmptyState } from '@/components/ui/EmptyState';
import { MonthSelect, YearStepper } from '@/components/ui/Pickers';
import { useToast } from '@/components/ui/Toast';
import type { DailyLog } from '@/types';

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** "Rabu, 10 Juni" */
function dayLabel(year: number, month: number, day: number): string {
  const weekday = new Date(year, month - 1, day).toLocaleDateString('id-ID', {
    weekday: 'long',
  });
  return `${weekday}, ${day} ${monthName(month)}`;
}

interface Draft {
  id: string | null; // null = new entry
  day: number;
  sub_id: string;
  note: string;
  amount: number;
}

function blankDraft(year: number, month: number): Draft {
  const now = new Date();
  const isCurrent = now.getFullYear() === year && now.getMonth() + 1 === month;
  return {
    id: null,
    day: isCurrent ? now.getDate() : 1,
    sub_id: '',
    note: '',
    amount: 0,
  };
}

export default function DailyLogPage() {
  const { show } = useToast();
  const { year, month, setYear, setMonth } = useAppStore();
  const data = useMonthDailyLogs(year, month);

  const [draft, setDraft] = useState<Draft>(() => blankDraft(year, month));
  const [saving, setSaving] = useState(false);

  // The stamp on the query result makes the stale check exact even when the
  // previous month's result was an empty array (see useMonthDailyLogs).
  const stale = !!data && (data.year !== year || data.month !== month);
  const loading = data === undefined || stale;
  const logs: DailyLog[] = !data || stale ? [] : data.logs;

  const total = sum(logs.map((l) => l.amount));

  const byDay = useMemo(() => {
    const map = new Map<number, DailyLog[]>();
    logs.forEach((l) => {
      const list = map.get(l.day);
      if (list) list.push(l);
      else map.set(l.day, [l]);
    });
    return [...map.entries()].sort((a, b) => b[0] - a[0]); // newest day first
  }, [logs]);

  const editing = draft.id !== null;
  const maxDay = daysInMonth(year, month);

  function resetDraft() {
    setDraft(blankDraft(year, month));
  }

  // Switching month/year always discards the draft — an in-progress edit kept
  // across a switch would silently re-date its entry into the new month.
  function switchMonth(m: number) {
    setMonth(m);
    setDraft(blankDraft(year, m));
  }
  function switchYear(y: number) {
    setYear(y);
    setDraft(blankDraft(y, month));
  }

  function startEdit(log: DailyLog) {
    setDraft({
      id: log.id,
      day: log.day,
      sub_id: log.sub_id,
      note: log.note,
      amount: log.amount,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit() {
    if (!draft.sub_id) {
      show('Pilih kategori dulu ya.', 'error');
      return;
    }
    if (draft.amount <= 0) {
      show('Nominal harus lebih dari 0.', 'error');
      return;
    }
    setSaving(true);
    try {
      const existing = editing ? logs.find((l) => l.id === draft.id) : undefined;
      await saveDailyLog({
        id: draft.id ?? uid(),
        year,
        month,
        day: clamp(draft.day, 1, maxDay),
        sub_id: draft.sub_id,
        note: draft.note.trim(),
        amount: draft.amount,
        created_at: existing?.created_at ?? Date.now(),
      });
      show(editing ? 'Catatan diperbarui ✓' : 'Catatan ditambahkan ✓');
      resetDraft();
    } catch {
      show('Gagal menyimpan catatan. Coba lagi.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(log: DailyLog) {
    try {
      await deleteDailyLog(log.id);
      if (draft.id === log.id) resetDraft();
      show('Catatan dihapus.');
    } catch {
      show('Gagal menghapus catatan.', 'error');
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Catatan Harian" subtitle="Pengeluaran kecil sehari-hari" />

      <Card className="mb-4 flex items-center gap-2 p-2">
        <MonthSelect className="flex-1" month={month} onChange={switchMonth} />
        <YearStepper year={year} onChange={switchYear} />
      </Card>

      {/* Add / edit form */}
      <Card className="mb-4 p-4">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit();
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <NotebookPen className="h-5 w-5 text-primary" />
              {editing ? 'Ubah catatan' : 'Tambah catatan'}
            </h2>
            {editing && (
              <button
                type="button"
                onClick={resetDraft}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
                Batal ubah
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal">
              <Select
                value={draft.day}
                onChange={(e) => setDraft((d) => ({ ...d, day: Number(e.target.value) }))}
              >
                {range(maxDay).map((i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1} {monthName(month)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Nominal">
              <CurrencyInput
                value={draft.amount}
                onChange={(v) => setDraft((d) => ({ ...d, amount: v }))}
              />
            </Field>
          </div>

          <Field label="Kategori">
            <Select
              value={draft.sub_id}
              onChange={(e) => setDraft((d) => ({ ...d, sub_id: e.target.value }))}
            >
              <option value="" disabled>
                Pilih kategori…
              </option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <optgroup key={cat.id} label={cat.name}>
                  {cat.subs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </Field>

          <Field label="Catatan (opsional)">
            <TextInput
              placeholder="mis. Kopi, parkir, jajan"
              value={draft.note}
              maxLength={80}
              onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
            />
          </Field>

          <Button type="submit" className="w-full" disabled={saving}>
            <Plus className="h-4 w-4" />
            {editing ? 'Simpan perubahan' : 'Tambah'}
          </Button>

          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Total catatan harian otomatis terhitung di rekap & overview bulan{' '}
            {monthName(month)}, per sub-kategori.
          </p>
        </form>
      </Card>

      {/* Month total */}
      <Card className="mb-4 flex items-center justify-between p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Total harian · {monthName(month)} {year}
          </p>
          <p className="tnum font-display text-xl font-extrabold">{formatRupiah(total)}</p>
        </div>
        <span className="text-xs text-muted-foreground">{logs.length} catatan</span>
      </Card>

      {/* Entries grouped by day */}
      {loading ? (
        <div className="space-y-3" role="status" aria-busy="true">
          <span className="sr-only">Memuat…</span>
          {[0, 1].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : byDay.length === 0 ? (
        <EmptyState
          icon={<NotebookPen className="h-7 w-7" />}
          title="Belum ada catatan"
          description={`Catat pengeluaran harianmu di ${monthName(month)} ${year} — nanti otomatis masuk ke rekap bulanan.`}
        />
      ) : (
        <div className="space-y-3">
          {byDay.map(([day, items]) => (
            <Card key={day} className="p-0">
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                <span className="text-sm font-bold">{dayLabel(year, month, day)}</span>
                <span className="tnum text-sm font-semibold text-muted-foreground">
                  {formatRupiah(sum(items.map((l) => l.amount)))}
                </span>
              </div>
              <div className="divide-y divide-border/60">
                {items.map((log) => {
                  const lookup = SUB_LOOKUP[log.sub_id];
                  return (
                    <div key={log.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: lookup?.category.color ?? '#999' }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {log.note || lookup?.sub.name || 'Pengeluaran'}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {lookup ? `${lookup.category.name} · ${lookup.sub.name}` : 'Kategori tidak dikenal'}
                        </span>
                      </span>
                      <span className="tnum shrink-0 text-sm font-semibold">
                        {formatRupiah(log.amount)}
                      </span>
                      <span className="flex shrink-0 items-center">
                        <button
                          type="button"
                          aria-label={`Ubah ${log.note || lookup?.sub.name || 'catatan'}`}
                          className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                            draft.id === log.id && 'bg-primary/12 text-primary',
                          )}
                          onClick={() => startEdit(log)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${log.note || lookup?.sub.name || 'catatan'}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-negative/10 hover:text-negative"
                          onClick={() => handleDelete(log)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
