import { cn, clamp } from '@/lib/utils';

export interface ProgressBarProps {
  value: number; // 0..1
  className?: string;
  color?: string; // CSS color; defaults to primary
  trackClassName?: string;
  ariaLabel?: string;
}

export function ProgressBar({
  value,
  className,
  color,
  trackClassName,
  ariaLabel,
}: ProgressBarProps) {
  const pct = clamp(value, 0, 1) * 100;
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      className={cn(
        'h-2.5 w-full overflow-hidden rounded-full bg-muted',
        trackClassName,
        className,
      )}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{
          width: `${pct}%`,
          backgroundColor: color ?? 'hsl(var(--primary))',
        }}
      />
    </div>
  );
}
