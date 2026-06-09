import {
  Children,
  cloneElement,
  isValidElement,
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type ReactNode,
  type ReactElement,
} from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const baseInput =
  'h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/40 placeholder:text-muted-foreground';

/**
 * Labelled field wrapper. Generates an id and associates the visible <label>
 * with its single control via htmlFor/id (injected through cloneElement), so
 * the label is the control's accessible name and clicking it focuses the input.
 */
export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  const generatedId = useId();
  let controlId = generatedId;
  let control: ReactNode = children;

  if (isValidElement(children)) {
    const child = children as ReactElement<{ id?: string }>;
    controlId = child.props.id ?? generatedId;
    control = cloneElement(child, { id: controlId });
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={controlId} className="block text-sm font-semibold text-foreground">
        {label}
      </label>
      {Children.count(children) > 1 ? children : control}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(baseInput, className)} {...props} />
  ),
);
TextInput.displayName = 'TextInput';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <div className="relative">
      <select
        ref={ref}
        className={cn(baseInput, 'appearance-none pr-9 font-medium', className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  ),
);
Select.displayName = 'Select';
