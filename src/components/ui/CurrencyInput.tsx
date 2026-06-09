import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { formatNumber, parseAmount } from '@/lib/format';
import { AMOUNT_MAX } from '@/lib/constants';

export interface CurrencyInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number;
  onChange: (value: number) => void;
  align?: 'left' | 'right';
}

export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ value, onChange, className, align = 'right', ...props }, ref) => {
    const display = value ? formatNumber(value) : '';
    return (
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3 text-sm font-semibold text-muted-foreground">
          Rp
        </span>
        <input
          ref={ref}
          inputMode="numeric"
          value={display}
          onChange={(e) => {
            const n = Math.min(parseAmount(e.target.value), AMOUNT_MAX);
            onChange(n);
          }}
          placeholder="0"
          className={cn(
            'tnum h-11 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm font-semibold tabular-nums outline-none transition',
            'focus:border-primary focus:ring-2 focus:ring-ring/40',
            'placeholder:font-normal placeholder:text-muted-foreground/60',
            align === 'right' ? 'text-right' : 'text-left',
            className,
          )}
          {...props}
        />
      </div>
    );
  },
);
CurrencyInput.displayName = 'CurrencyInput';
