import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

type Tone = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
}

interface ToastCtxValue {
  show: (message: string, tone?: Tone) => void;
}

const ToastCtx = createContext<ToastCtxValue | null>(null);

let counter = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const show = useCallback((message: string, tone: Tone = 'success') => {
    const id = ++counter;
    setToasts((t) => [...t, { id, message, tone }]);
    const timer = setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
      timers.current.delete(timer);
    }, 2600);
    timers.current.add(timer);
  }, []);

  useEffect(() => {
    const set = timers.current;
    return () => {
      set.forEach(clearTimeout);
      set.clear();
    };
  }, []);

  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-8">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold shadow-lift animate-slide-up"
          >
            <span
              className={cn(
                t.tone === 'error' && 'text-negative',
                t.tone === 'success' && 'text-positive',
                t.tone === 'info' && 'text-primary',
              )}
            >
              {t.tone === 'success' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : t.tone === 'error' ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <Info className="h-4 w-4" />
              )}
            </span>
            <span className="text-foreground">{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast(): ToastCtxValue {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
