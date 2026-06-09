import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CollapsibleProps {
  title: ReactNode;
  defaultOpen?: boolean;
  right?: ReactNode; // e.g. a total amount shown in the header
  children: ReactNode;
  className?: string;
}

export function Collapsible({
  title,
  defaultOpen = true,
  right,
  children,
  className,
}: CollapsibleProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-border bg-card shadow-soft',
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40"
      >
        <span className="flex items-center gap-2 font-display text-sm font-semibold">
          {title}
        </span>
        <span className="flex items-center gap-2">
          {right}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'h-4 w-4 text-muted-foreground transition-transform duration-200',
              open && 'rotate-180',
            )}
          />
        </span>
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="animate-fade-in border-t border-border px-4 py-3"
      >
        {children}
      </div>
    </div>
  );
}
