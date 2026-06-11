import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ToastProvider } from '@/components/ui/Toast';
import { useTheme } from '@/hooks/useTheme';
import { lazy } from 'react';

const Dashboard = lazy(() => import('@/routes/Dashboard'));
const DailyLog = lazy(() => import('@/routes/DailyLog'));
const InputMonthly = lazy(() => import('@/routes/InputMonthly'));
const OverviewMonthly = lazy(() => import('@/routes/OverviewMonthly'));
const OverviewYearly = lazy(() => import('@/routes/OverviewYearly'));
const SetupYear = lazy(() => import('@/routes/SetupYear'));
const SettingsPage = lazy(() => import('@/routes/Settings'));

/** Keeps the <html> dark class in sync with the chosen theme. */
function ThemeManager() {
  useTheme();
  return null;
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <ThemeManager />
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/daily" element={<DailyLog />} />
            <Route path="/input" element={<InputMonthly />} />
            <Route path="/monthly" element={<OverviewMonthly />} />
            <Route path="/yearly" element={<OverviewYearly />} />
            <Route path="/setup" element={<SetupYear />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Dashboard />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
