# FinPlan

PWA pengelolaan keuangan pribadi & keluarga — rekap bulanan dan tahunan. Bukan aplikasi
budgeting: FinPlan adalah alat *rekap lanjutan* — kamu menyalin angka dari aplikasi
money-tracker apa pun ke sini untuk melihat gambaran besar keuangan per bulan dan per tahun.

**Prinsip:** sederhana, offline-first, dan datamu 100% milikmu — tidak ada akun, tidak ada
server, tidak ada data yang dikirim ke mana pun (semua tersimpan di IndexedDB perangkat).

## ✨ Fitur

- **Beranda** — sapaan, dana tersisa bulan berjalan + tren (sparkline), kartu ringkasan,
  pengingat bulan yang belum diisi, aksi cepat.
- **Input Bulanan** — rekap 4 bagian: Pemasukan, Cicilan, Investasi & Tabungan, dan
  Pengeluaran (8 kategori / 31 sub-kategori tetap). Total kategori dihitung otomatis;
  preview Dana Tersisa langsung di bar simpan. Sumber pemasukan, cicilan, & target bisa
  **ditambah/dihapus langsung di sini** (atau lewat Atur Tahun).
- **Target Investasi & Tabungan** — buat target per tahun (mis. Dana Darurat → Rp 50jt),
  isi setoran tiap bulan, lalu lihat progres terkumpul vs target + status di Overview Tahunan.
- **Overview Bulanan** — rangkuman satu bulan, donut proporsi pengeluaran, dan detail
  arus kas yang bisa di-collapse.
- **Overview Tahunan** — grafik Pemasukan vs Pengeluaran 12 bulan, tabel ringkasan
  (per bulan + total + rata-rata), ringkasan pengeluaran/pendapatan, progres cicilan, dan
  progres target investasi/tabungan.
- **Atur Tahun** — kelola sumber pemasukan (maks 10), cicilan (maks 10), & target
  investasi/tabungan (maks 12) per tahun. Selalu bisa diakses dari Input atau Pengaturan.
- **Pengaturan** — tema terang/gelap/sistem, backup & restore JSON, ekspor Excel (.xlsx),
  hapus data per tahun, reset aplikasi.
- **PWA** — installable, ikon adaptif, dan berfungsi offline (service worker + Workbox).

## 🧮 Model perhitungan

```
Dana Tersisa = Pendapatan − (Pengeluaran + Investasi + Cicilan)
Pengeluaran  = Σ semua sub-kategori (8 kategori, 31 sub) — TIDAK termasuk cicilan
Total/bulan  = Σ 12 bulan      Rata-rata = Total / 12
Cicilan: Dibayar = Σ pembayaran tiap bulan   Sisa = Total − Dibayar   % = Dibayar / Total
```

Diverifikasi terhadap sampel spreadsheet (Juni): pendapatan 21.000.000, pengeluaran
12.214.200, investasi 7.050.000, cicilan 1.200.000 → **Dana Tersisa 535.800** ✓.

## 🛠️ Teknologi

| Layer | Pilihan |
|-------|---------|
| UI | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS (token warm light/dark via CSS variables) |
| Tipografi | Fraunces (display) + Plus Jakarta Sans (UI & angka tabular) |
| State | Zustand (tahun/bulan/tema) |
| Penyimpanan | IndexedDB via Dexie + `dexie-react-hooks` (live queries) |
| Grafik | Recharts |
| Ikon | lucide-react |
| PWA | vite-plugin-pwa (Workbox) |
| Ekspor | SheetJS (`xlsx`, dimuat dinamis) |

## 🚀 Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc -b && vite build  → dist/
npm run preview    # serve hasil build
npm test           # vitest (unit test untuk kalkulasi & format)
```

## 📁 Struktur

```
src/
├── main.tsx, App.tsx          # entry + routing (lazy per-route)
├── index.css                  # token desain warm (light/dark)
├── types/                     # model domain
├── lib/                       # constants (taksonomi), format Rp, calc, export, utils
├── db/                        # skema Dexie + repository
├── store/ · hooks/            # Zustand + live-query/theme hooks
├── components/
│   ├── ui/                    # Card, Button, CurrencyInput, Dialog, Collapsible, …
│   ├── layout/                # AppShell, Sidebar, BottomNav, PageHeader
│   └── charts/                # DonutChart, IncomeExpenseBars, Sparkline
└── routes/                    # Dashboard, InputMonthly, OverviewMonthly,
                               # OverviewYearly, SetupYear, Settings
```

## 🔒 Privasi & data

Semua data hidup di `IndexedDB` (`finplan`) di perangkatmu. Backup/Restore lewat file JSON,
dan ekspor laporan tahunan ke Excel. Tidak ada telemetry.
