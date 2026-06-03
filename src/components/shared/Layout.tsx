import React, { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, Pencil, Calendar, BarChart3, Settings } from 'lucide-react';
import { useAppStore } from '../../stores/app-store';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { MONTH_NAMES } from '../../lib/constants';

export const Layout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const { currentYear, currentMonth, theme, setMonth, setYear } = useAppStore();
  
  // Check if year config exists
  const years = useLiveQuery(() => db.years.toArray());
  const hasCurrentYear = useLiveQuery(() => db.years.get(String(currentYear)), [currentYear]);

  // Sync theme with HTML class
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');

    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
  }, [theme]);

  // Listen to system theme changes
  useEffect(() => {
    if (theme !== 'system') return;
    
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      const root = window.document.documentElement;
      root.classList.remove('light', 'dark');
      root.classList.add(mediaQuery.matches ? 'dark' : 'light');
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  // Redirect to setup if no years exist and we aren't already on setup route
  useEffect(() => {
    if (years !== undefined && years.length === 0 && !location.pathname.startsWith('/setup')) {
      navigate(`/setup/${currentYear}`);
    }
  }, [years, location.pathname, navigate, currentYear]);

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setMonth(12);
      setYear(currentYear - 1);
    } else {
      setMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setMonth(1);
      setYear(currentYear + 1);
    } else {
      setMonth(currentMonth + 1);
    }
  };

  const activeTabClass = "bg-primary/10 text-primary";
  const inactiveTabClass = "text-fg3 hover:text-fg2";

  // Hide header and nav on setup screens or first launch setup
  const isSetupRoute = location.pathname.startsWith('/setup');

  return (
    <div className="app max-w-[430px] mx-auto min-h-screen bg-bg shadow-md md:shadow-lg flex flex-col relative pb-[var(--nav-h)] theme-transition">
      {/* Header */}
      {!isSetupRoute && (
        <header className="hdr sticky top-0 z-50 flex items-center justify-between px-5 h-[var(--hdr-h)] bg-bg border-b border-border theme-transition">
          <Link to="/" className="logo text-xl font-extrabold tracking-tight text-fg">
            Fin<span className="text-primary">Plan</span>
          </Link>
          
          {/* Active Period / Navigator */}
          <div className="flex items-center gap-1">
            <button 
              onClick={handlePrevMonth}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface text-fg2 font-bold transition-all text-sm"
              aria-label="Bulan Sebelumnya"
            >
              &lt;
            </button>
            <div className="px-2 text-sm font-semibold text-fg text-center min-w-[110px]">
              {MONTH_NAMES[currentMonth - 1]} {currentYear}
            </div>
            <button 
              onClick={handleNextMonth}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface text-fg2 font-bold transition-all text-sm"
              aria-label="Bulan Berikutnya"
            >
              &gt;
            </button>
          </div>
          
          <div className="flex items-center">
            <Link 
              to="/settings" 
              className="w-9 h-9 flex items-center justify-center rounded-lg text-fg2 hover:bg-surface hover:text-fg transition-all"
              aria-label="Pengaturan"
            >
              <Settings className="w-5 h-5" />
            </Link>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        {years !== undefined && years.length === 0 && isSetupRoute ? (
          <Outlet />
        ) : years !== undefined && !hasCurrentYear && !isSetupRoute ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-bg">
            <div className="text-5xl mb-4">📅</div>
            <h2 className="text-xl font-bold text-fg mb-2">Tahun {currentYear} Belum Dikonfigurasi</h2>
            <p className="text-sm text-fg2 mb-6 max-w-xs">
              Kamu perlu melakukan konfigurasi awal sumber pendapatan dan cicilan untuk tahun {currentYear} sebelum memulai rekap data.
            </p>
            <button
              onClick={() => navigate(`/setup/${currentYear}`)}
              className="px-6 py-3 bg-primary text-white font-semibold rounded-lg shadow-sm hover:brightness-110 active:translate-y-0.5 transition-all text-sm"
            >
              Konfigurasi Tahun {currentYear}
            </button>
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      {/* Bottom Nav */}
      {!isSetupRoute && (
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] h-[var(--nav-h)] bg-surface border-t border-border flex items-center justify-around pb-safe z-50 theme-transition shadow-[0_-1px_3px_rgba(26,39,68,0.03)]">
          <Link 
            to="/" 
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ${location.pathname === '/' ? activeTabClass : inactiveTabClass}`}
          >
            <Home className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold">Home</span>
          </Link>
          
          <Link 
            to="/input" 
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ${location.pathname === '/input' ? activeTabClass : inactiveTabClass}`}
          >
            <Pencil className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold">Input</span>
          </Link>
          
          <Link 
            to="/monthly" 
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ${location.pathname === '/monthly' ? activeTabClass : inactiveTabClass}`}
          >
            <Calendar className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold">Bulanan</span>
          </Link>
          
          <Link 
            to="/yearly" 
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ${location.pathname === '/yearly' ? activeTabClass : inactiveTabClass}`}
          >
            <BarChart3 className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold">Tahunan</span>
          </Link>
          
          <Link 
            to="/settings" 
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ${location.pathname === '/settings' ? activeTabClass : inactiveTabClass}`}
          >
            <Settings className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold">Setting</span>
          </Link>
        </nav>
      )}
    </div>
  );
};
