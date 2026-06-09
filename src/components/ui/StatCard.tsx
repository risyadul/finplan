import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { formatRupiah } from '@/lib/format';

type Tone = 'default' | 'primary' | 'positive' | 'negative';

export interface StatCardProps {
  label: string;
  value: number | string;
  icon?: ReactNode;
  tone?: Tone;
  sub?: ReactNode;
  emphasis?: boolean;
  className?: string;
}

const TONE_TEXT: Record<Tone, string> = {
  default: 'text-foreground',
  primary: 'text-primary',
  positive: 'text-positive',
  negative: 'text-negative',
};

export function StatCard({
  label,
  value,
  icon,
  tone = 'default',
  sub,
  emphasis = false,
  className,
}: StatCardProps) {
  const valueStr = typeof value === 'number' ? formatRupiah(value) : value;
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-card p-4 shadow-soft',
        emphasis && 'border-primary/30 bg-gradient-to-br from-primary/10 via-card to-card',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.7rem] font-bold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        {icon && <span className="text-muted-foreground/80">{icon}</span>}
      </div>
      <div
        className={cn(
          'mt-2 break-words font-display text-lg font-bold leading-tight tnum sm:text-xl',
          TONE_TEXT[tone],
        )}
      >
        {valueStr}
      </div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}
