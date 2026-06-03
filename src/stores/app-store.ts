import { create } from 'zustand';

interface AppState {
  currentYear: number;
  currentMonth: number;
  theme: 'light' | 'dark' | 'system';
  setYear: (year: number) => void;
  setMonth: (month: number) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
}

export const useAppStore = create<AppState>((set) => {
  // Safe parsing of theme value
  const storedTheme = localStorage.getItem('finplan-theme');
  const initialTheme: 'light' | 'dark' | 'system' = 
    storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system'
      ? storedTheme
      : 'system';

  return {
    currentYear: 2026, // Default as per template reference
    currentMonth: new Date().getMonth() + 1, // Default to current month
    theme: initialTheme,
    setYear: (year) => set({ currentYear: year }),
    setMonth: (month) => set({ currentMonth: month }),
    setTheme: (theme) => {
      localStorage.setItem('finplan-theme', theme);
      set({ theme });
    }
  };
});
