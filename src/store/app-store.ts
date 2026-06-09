import { create } from 'zustand';
import type { ThemePref } from '@/types';

const THEME_KEY = 'finplan-theme';

export function readStoredTheme(): ThemePref {
  if (typeof localStorage === 'undefined') return 'system';
  const t = localStorage.getItem(THEME_KEY);
  return t === 'light' || t === 'dark' || t === 'system' ? t : 'system';
}

interface AppState {
  year: number;
  month: number;
  theme: ThemePref;
  setYear: (year: number) => void;
  setMonth: (month: number) => void;
  setYearMonth: (year: number, month: number) => void;
  setTheme: (theme: ThemePref) => void;
}

const now = new Date();

export const useAppStore = create<AppState>((set) => ({
  year: now.getFullYear(),
  month: now.getMonth() + 1,
  theme: readStoredTheme(),
  setYear: (year) => set({ year }),
  setMonth: (month) => set({ month }),
  setYearMonth: (year, month) => set({ year, month }),
  setTheme: (theme) => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore storage failures (private mode) */
    }
    set({ theme });
  },
}));
