import { useEffect } from 'react';
import { useAppStore } from '@/store/app-store';
import type { ThemePref } from '@/types';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function resolveDark(pref: ThemePref): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia(DARK_QUERY).matches;
}

/** Apply the resolved theme to <html> by toggling the `dark` class. */
export function applyTheme(pref: ThemePref): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', resolveDark(pref));
}

export function useTheme() {
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (theme !== 'system') return;
    const mq = window.matchMedia(DARK_QUERY);
    const handler = () => applyTheme('system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme]);

  return { theme, setTheme, isDark: resolveDark(theme) };
}
