import { NavLink } from 'react-router-dom';
import { Moon, Sun, MonitorSmartphone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV_ITEMS } from './nav';
import { Brand } from './Brand';
import { Segmented } from '@/components/ui/Segmented';
import { useTheme } from '@/hooks/useTheme';
import type { ThemePref } from '@/types';

export function Sidebar() {
  const { theme, setTheme } = useTheme();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card/60 px-4 py-6 backdrop-blur-xl lg:flex">
      <div className="px-2">
        <Brand />
      </div>

      <nav aria-label="Navigasi utama" className="mt-8 flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                isActive
                  ? 'bg-primary/12 text-primary'
                  : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
              )
            }
          >
            <Icon className="h-[1.15rem] w-[1.15rem]" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-4 space-y-3 border-t border-border pt-4">
        <Segmented<ThemePref>
          ariaLabel="Tema"
          className="w-full justify-between"
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'light', label: '', ariaLabel: 'Terang', icon: <Sun className="h-4 w-4" /> },
            { value: 'system', label: '', ariaLabel: 'Sistem', icon: <MonitorSmartphone className="h-4 w-4" /> },
            { value: 'dark', label: '', ariaLabel: 'Gelap', icon: <Moon className="h-4 w-4" /> },
          ]}
        />
        <p className="px-1 text-xs text-muted-foreground">
          Data tersimpan di perangkat ini saja.
        </p>
      </div>
    </aside>
  );
}
