# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

FinPlan — an offline-first PWA for **recapping** personal/household finances per month and per year (not a budgeting app; users copy numbers in from any money-tracker). React + TypeScript + Vite + Tailwind + Dexie (IndexedDB) + Zustand + Recharts + vite-plugin-pwa. Zero-account, all data on-device. UI copy is Indonesian.

## Commands

```bash
npm install
npm run dev        # Vite dev server (http://localhost:5173); service worker is OFF in dev
npm run build      # tsc -b (typecheck) && vite build  → dist/
npm run preview    # serve the production build (SW active here, not in dev)
npm test           # vitest run

npx vitest run src/lib/__tests__/calc.test.ts   # single file
npx vitest run -t "remaining"                    # single test by name
npx vitest                                        # watch mode
```

- **Typecheck** = `npm run build` (or `npx tsc -b`). There is **no ESLint config** in the repo despite the `lint` script — don't rely on `npm run lint`.
- **Deploy** (Vercel, project already linked via `.vercel/`): `npx vercel deploy --prod --yes`. Production alias: `finplan-rose.vercel.app`. SPA deep-links work via the `rewrites` in `vercel.json`.

## Architecture (the parts that span multiple files)

**Data lives only in IndexedDB.** There is no backend. The whole app is: master data per year → monthly records → derived summaries.

- **Dexie schema** — `src/db/db.ts`. Stores: `years`, `income_sources`, `loan_items`, `savings_goals` (the four master tables, all `year`-scoped), `monthly_records` (id = `"YYYY-MM"`), `daily_logs` (one row per daily expense entry), `settings`. **Adding/altering a store requires a new `this.version(n).stores({...})` block** (it's currently on v3; v2 added `savings_goals`, v3 added `daily_logs`). After a schema change, also update `src/types/index.ts`, `src/db/repo.ts`, the `BackupPayload` type, and `src/lib/export.ts`.
- **Repository** — `src/db/repo.ts` is the only module that talks to `db`. `saveYearMaster(year, sources, loans, goals)` **replaces the entire master set for a year** in one transaction (delete-all + bulkPut). `exportBackup`/`importBackup`/`resetAll` cover every store — keep them in sync when stores change.
- **Calc engine** — `src/lib/calc.ts` is the single source of truth for all money math and is **pure** (no DB). It's validated by `src/lib/__tests__/calc.test.ts` against the original spreadsheet (Juni → Dana Tersisa `535.800`). The core invariant:
  - `Dana Tersisa (remaining) = income − (expense + investment + loan)`
  - `expense` = sum of the **31 fixed expense sub-categories only** (loans/cicilan are a separate line, never folded into expense). Category totals are **always derived from sub-categories, never stored**.
  - Loans and savings goals track cumulative progress across a year (`loanProgress`, `savingsProgress`).
  - **Daily logs are merged at read time, never stored on `monthly_records`**: `mergeDailyIntoRecords(year, records, logs)` folds daily sums per sub-id on top of the manual monthly expenses (and synthesizes a record for months that only have daily logs). Every read surface (Dashboard, both Overviews, xlsx export) must go through it; `InputMonthly` instead shows the daily sums as a read-only "+ dari catatan harian" baseline and keeps saving only the manual map.
- **Fixed taxonomy** — `src/lib/constants.ts` defines `EXPENSE_CATEGORIES` (8 categories / 31 sub-categories) with stable string ids. This is intentionally **not user-editable** so months stay comparable. `monthly_records.expenses` is a `Record<subId, number>`; everything derives from these ids. The 8 chart colors also live here.
- **Reads vs. writes** — read-only screens (Dashboard, both Overviews) use **live queries** (`src/hooks/useFinanceData.ts`, `useLiveQuery`). `InputMonthly` and `SetupYear` instead **load once via repo, edit local state, and persist on an explicit "Simpan"** — `InputMonthly` saves the year's master AND the month's amounts together via `saveYearMaster` + `saveMonth`. `loading` in the live-query screens also guards against stale data on year switch (`records[0].year !== year`).
- **UI state** — `src/store/app-store.ts` (Zustand) holds only `year`, `month`, `theme`. Theme is applied to `<html>` (`useTheme`, and pre-paint in `main.tsx`); persisted in `localStorage`.
- **Shell & routing** — `src/App.tsx` is `BrowserRouter` + lazy routes inside `AppShell` (sidebar on desktop, bottom nav on mobile, `Suspense` fallback). `ToastProvider` wraps the app.

## Theming & fonts (how to re-skin)

Colors are CSS-variable tokens (HSL triplets) defined in `src/index.css` under `:root` and `.dark`, mapped to Tailwind names via `hsl(var(--…))` in `tailwind.config.js`. To change the **palette**: edit those tokens (and the 8 `EXPENSE_CATEGORIES` colors, the `theme_color`/`background_color` in `vite.config.ts` + `index.html` meta, and regenerate `public/icons/*` + `public/favicon.svg`). To change the **font**: swap the Google Fonts `<link>` in `index.html` and `fontFamily` in `tailwind.config.js`. Use the `.tnum` class for tabular money figures.

## Conventions & gotchas

- **Money** is whole Rupiah (no decimals). Format via `src/lib/format.ts` (`id-ID` locale; `.` thousands separator).
- **`xlsx` is dynamically imported** in `src/lib/export.ts` with CJS interop (`mod.default?.utils ? mod.default : mod`) so it stays out of the main bundle. Don't revert to a static `import * as XLSX`.
- **`tsconfig.node.json` is a composite project** and emits to `node_modules/.tmp` — never commit `vite.config.js` / `vite.config.d.ts` / `*.tsbuildinfo` (they're gitignored).
- **PWA updates**: `vite.config.ts` uses `registerType: 'autoUpdate'` + `skipWaiting`/`clientsClaim`. After deploying theme/font changes, a stale service worker can serve the old shell — verify in a fresh/incognito context, not a previously-cached tab.
- Tests are **excluded from the production typecheck** via `exclude` in `tsconfig.json`, so they may use looser typing.
- See `README.md` for the user-facing feature list.
