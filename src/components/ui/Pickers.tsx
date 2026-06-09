import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTHS_ID, YEAR_MIN, YEAR_MAX } from '@/lib/constants';
import { cn, clamp } from '@/lib/utils';
import { Select } from './TextField';

const iconBtn =
  'flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function YearStepper({
  year,
  onChange,
  min = YEAR_MIN,
  max = YEAR_MAX,
  className,
}: {
  year: number;
  onChange: (year: number) => void;
  min?: number;
  max?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-soft',
        className,
      )}
    >
      <button
        type="button"
        className={iconBtn}
        aria-label="Tahun sebelumnya"
        onClick={() => onChange(clamp(year - 1, min, max))}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span
        aria-live="polite"
        className="min-w-[3.25rem] text-center font-display text-sm font-bold tnum"
      >
        {year}
      </span>
      <button
        type="button"
        className={iconBtn}
        aria-label="Tahun berikutnya"
        onClick={() => onChange(clamp(year + 1, min, max))}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export function MonthNavigator({
  year,
  month,
  onChange,
  className,
}: {
  year: number;
  month: number;
  onChange: (year: number, month: number) => void;
  className?: string;
}) {
  const prev = () => (month === 1 ? onChange(year - 1, 12) : onChange(year, month - 1));
  const next = () => (month === 12 ? onChange(year + 1, 1) : onChange(year, month + 1));
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-1.5 shadow-soft',
        className,
      )}
    >
      <button type="button" className={iconBtn} aria-label="Bulan sebelumnya" onClick={prev}>
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span aria-live="polite" className="font-display text-sm font-bold">
        {MONTHS_ID[month - 1]} {year}
      </span>
      <button type="button" className={iconBtn} aria-label="Bulan berikutnya" onClick={next}>
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export function MonthSelect({
  month,
  onChange,
  className,
}: {
  month: number;
  onChange: (month: number) => void;
  className?: string;
}) {
  return (
    <Select
      aria-label="Pilih bulan"
      value={month}
      onChange={(e) => onChange(Number(e.target.value))}
      className={className}
    >
      {MONTHS_ID.map((m, i) => (
        <option key={i} value={i + 1}>
          {m}
        </option>
      ))}
    </Select>
  );
}
