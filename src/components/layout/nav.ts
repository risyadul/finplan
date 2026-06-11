import {
  Home,
  NotebookPen,
  Wallet,
  CalendarDays,
  BarChart3,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Beranda', icon: Home },
  { to: '/daily', label: 'Harian', icon: NotebookPen },
  { to: '/input', label: 'Input', icon: Wallet },
  { to: '/monthly', label: 'Bulanan', icon: CalendarDays },
  { to: '/yearly', label: 'Tahunan', icon: BarChart3 },
  { to: '/settings', label: 'Atur', icon: Settings },
];
