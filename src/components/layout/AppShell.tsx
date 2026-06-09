import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';

function RouteFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="animate-fade-in space-y-4"
    >
      <span className="sr-only">Memuat…</span>
      <div className="h-9 w-44 animate-pulse rounded-lg bg-muted" />
      <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      <div className="h-40 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}

export function AppShell() {
  return (
    <div className="grain min-h-dvh">
      <Sidebar />
      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-5 lg:max-w-5xl lg:px-10 lg:pb-12 lg:pt-10">
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
