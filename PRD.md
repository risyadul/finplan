# PRD: FinPlan — Personal Financial Management PWA

**Version:** 1.0
**Tanggal:** 3 Juni 2026
**Referensi:** Template Financial Management ala Rumah Ramai

---

## 1. Ringkasan Produk

FinPlan adalah Progressive Web App (PWA) untuk pengelolaan keuangan pribadi dan keluarga. Aplikasi ini bukan tool budgeting, melainkan alat pengelolaan lanjutan dari pencatatan keuangan harian — pengguna merekap data dari aplikasi money tracker apa pun ke FinPlan untuk mendapatkan gambaran besar kondisi keuangan bulanan dan tahunan.

**Prinsip utama:** Simpel, fleksibel, dan konsisten dipakai jangka panjang.

---

## 2. Target Pengguna

| Segmen | Deskripsi |
|--------|-----------|
| **Primer** | Individu usia 22-40 tahun yang sudah punya kebiasaan mencatat keuangan harian via aplikasi (Money Manager, Wallet, dll) dan butuh alat rekap bulanan/tahunan |
| **Sekunder** | Pasangan/keluarga yang ingin memantau keuangan rumah tangga bersama |

---

## 3. Masalah yang Diselesaikan

1. Aplikasi money tracker harian tidak memberikan gambaran besar keuangan tahunan
2. Spreadsheet manual sulit diakses dari mobile dan rawan rusak formula
3. Tidak ada cara mudah membandingkan kondisi keuangan antar bulan
4. Progres cicilan/utang sulit dipantau secara visual
5. Data keuangan tersebar di banyak tempat, tidak terpusat

---

## 4. Arsitektur & Teknologi

### 4.1 Stack

| Layer | Teknologi | Alasan |
|-------|-----------|--------|
| **Frontend** | React + TypeScript + Vite | Type safety, fast build, ecosystem matang |
| **UI** | Tailwind CSS + shadcn/ui | Utility-first, komponen accessible, dark mode built-in |
| **State** | Zustand | Ringan, tidak perlu boilerplate Redux |
| **Storage** | IndexedDB (via Dexie.js) | Offline-first, kapasitas besar, structured query |
| **Charts** | Recharts | Deklaratif, integrasi React native |
| **PWA** | Vite PWA Plugin (Workbox) | Service worker, installable, offline support |
| **Export** | xlsx (SheetJS) | Export data ke Excel |

### 4.2 Arsitektur Data

```
finplan-db (IndexedDB)
├── years          // konfigurasi per tahun
├── income_sources // sumber pendapatan (master)
├── loan_items     // item cicilan (master)
├── monthly_records // data keuangan per bulan
└── settings       // preferensi user
```

### 4.3 Prinsip Arsitektur

- **Offline-first:** Semua data di IndexedDB, tidak ada backend/server
- **Zero-account:** Tidak perlu login, langsung pakai
- **Data ownership:** User punya 100% datanya, bisa export/import kapan saja
- **No telemetry:** Tidak ada tracking, analytics, atau data yang dikirim keluar

---

## 5. Fitur & Spesifikasi

### 5.1 Setup Tahun (≈ Overview 1 Tahun — bagian konfigurasi)

**Tujuan:** Mengatur fondasi data keuangan untuk satu tahun.

**User flow:**
1. User memilih/membuat tahun → form setup muncul
2. Mengisi daftar sumber pendapatan (maks 10)
3. Mengisi daftar cicilan: nama, total nominal, periode mulai, estimasi lunas
4. Klik simpan → data master tahun tersimpan

**Data model — `years`:**

| Field | Type | Deskripsi |
|-------|------|-----------|
| `id` | string | Format: `"2026"` |
| `year` | number | Tahun (2026) |
| `created_at` | timestamp | Waktu dibuat |

**Data model — `income_sources`:**

| Field | Type | Deskripsi |
|-------|------|-----------|
| `id` | string (auto) | UUID |
| `year` | number | Tahun terkait |
| `name` | string | Nama sumber (Gaji, Freelance, Bisnis, dll) |
| `order` | number | Urutan tampil |

**Data model — `loan_items`:**

| Field | Type | Deskripsi |
|-------|------|-----------|
| `id` | string (auto) | UUID |
| `year` | number | Tahun terkait |
| `name` | string | Nama cicilan (KPR, Motor, dll) |
| `total_amount` | number | Total yang harus dibayar |
| `start_month` | number | Bulan mulai (1-12) |
| `start_year` | number | Tahun mulai |
| `est_paid_month` | number | Estimasi bulan lunas (1-12) |
| `est_paid_year` | number | Estimasi tahun lunas |
| `order` | number | Urutan tampil |

**Aturan:**
- Sumber pendapatan maksimal 10 item per tahun
- Cicilan maksimal 10 item per tahun
- Nama sumber/cicilan tidak boleh duplikat dalam satu tahun
- Data master bisa diedit kapan saja (nama sumber income/cicilan yang berubah otomatis ter-reflect di semua bulan)

---

### 5.2 Input Bulanan (≈ Input Master)

**Tujuan:** Merekap data keuangan satu bulan dari aplikasi money tracker ke FinPlan.

**User flow:**
1. User memilih bulan dan tahun
2. Jika data bulan tersebut sudah ada → tampilkan data untuk diedit
3. Jika belum ada → form kosong dengan kategori pre-filled dari master
4. User mengisi 4 bagian: Pemasukan, Investasi, Cicilan, Pengeluaran
5. Klik Simpan → data tersimpan, bisa diedit lagi kapan saja

**Data model — `monthly_records`:**

| Field | Type | Deskripsi |
|-------|------|-----------|
| `id` | string | Format: `"2026-06"` |
| `year` | number | Tahun |
| `month` | number | Bulan (1-12) |
| `income` | IncomeEntry[] | Array pemasukan |
| `investments` | InvestmentEntry[] | Array investasi |
| `loans` | LoanPaymentEntry[] | Array pembayaran cicilan |
| `expenses` | ExpenseCategory[] | Array pengeluaran per kategori |
| `updated_at` | timestamp | Terakhir diubah |

**Sub-types:**

```typescript
interface IncomeEntry {
  source_id: string    // referensi ke income_sources.id
  name: string         // snapshot nama (untuk history)
  amount: number
}

interface InvestmentEntry {
  name: string         // Saham, Reksadana, Emas, dll
  amount: number
}

interface LoanPaymentEntry {
  loan_id: string      // referensi ke loan_items.id
  name: string         // snapshot nama
  amount: number       // pembayaran bulan ini
}

interface ExpenseCategory {
  category: string     // Fixed: Tempat Tinggal, Transportasi, Makanan, Pakaian,
                       //        Dana Sosial, Kesehatan & Perawatan Diri,
                       //        Pendidikan, Hiburan & Lainnya
  items: ExpenseItem[]
  total: number        // auto-calculated: Σ items[].amount
}

interface ExpenseItem {
  name: string         // Sub-kategori fixed per kategori (lihat tabel di bawah)
  amount: number
}
```

**Kategori pengeluaran default (sesuai template asli, 8 kategori + 31 sub-kategori):**

| # | Kategori | Sub-kategori |
|---|----------|-------------|
| 1 | **Tempat Tinggal** | Perawatan dan Kebersihan, Asuransi Tempat Tinggal, Listrik Air & Gas, TV Kabel Internet & Telepon, Asisten Rumah Tangga, Peralatan & Perlengkapan Rumah Tangga |
| 2 | **Transportasi** | Perawatan dan Perbaikan, Bensin, e-Money & Parkir, Transportasi Online & Umum, Asuransi Kendaraan |
| 3 | **Makanan** | Belanja / Biaya Makan di Rumah, Biaya Makan di Luar |
| 4 | **Pakaian** | Baju & Sepatu, Aksesoris & Perhiasan, Laundry |
| 5 | **Dana Sosial** | Donasi, Keluarga |
| 6 | **Kesehatan & Perawatan Diri** | Biaya / Asuransi Kesehatan, Biaya Obat-obatan, Biaya Kesehatan Gigi, Perawatan Diri |
| 7 | **Pendidikan** | Biaya Pendidikan, Biaya Kursus, Buku & Alat Tulis |
| 8 | **Hiburan & Lainnya** | Biaya Langganan / Membership, Biaya Hobi & Hiburan, Hewan Peliharaan, Biaya Liburan, Elektronik, Lainnya |

**Aturan:**
- Investasi maksimal 6 item per bulan
- Pengeluaran: user hanya mengisi nominal di **sub-kategori**, total per kategori **dihitung otomatis** dari sub-kategori
- Rekapitulasi pengeluaran menampilkan total per kategori + **Total Pengeluaran Non Cicilan**
- Data bisa disimpan parsial (tidak semua field wajib diisi)
- Tidak ada mekanisme "reset" — data langsung in-place, bisa diedit kapan saja
- Bulan yang sudah diisi ditandai visual (checkmark/badge)
- Kategori dan sub-kategori pengeluaran bersifat fixed (tidak bisa ditambah/hapus user) untuk menjaga konsistensi data antar bulan

---

### 5.3 Overview Per Bulan (≈ Overview Per Bulan)

**Tujuan:** Melihat ringkasan kondisi keuangan satu bulan tertentu.

```
┌─────────────────────────────────────────┐
│  Juni 2026                    [< >]     │
├─────────────────────────────────────────┤
│                                         │
│  RANGKUMAN                              │
│  Pendapatan       Rp 21.000.000        │
│  Pengeluaran      Rp 13.414.200        │
│  Investasi        Rp  7.050.000        │
│  Cicilan          Rp  1.200.000        │
│  ───────────────────────────────────    │
│  Dana Tersisa     Rp    535.800        │
│                                         │
│  [Donut Chart: Proporsi Pengeluaran]    │
│                                         │
│  ARUS KAS                               │
│                                         │
│  Pemasukan              ▼               │
│  ┌─────────────────────────────────┐    │
│  │ Gaji Aduy     Rp 16.000.000    │    │
│  │ Gaji Nuyuy    Rp  5.000.000    │    │
│  └─────────────────────────────────┘    │
│                                         │
│  Pengeluaran            ▼               │
│  ┌─────────────────────────────────┐    │
│  │ Tempat Tinggal  Rp    771.000  │    │
│  │  ├ Perawatan    Rp     50.000  │    │
│  │  ├ Listrik dll  Rp    246.000  │    │
│  │  └ TV/Internet  Rp    475.000  │    │
│  │ Transportasi    Rp  1.167.000  │    │
│  │ Makanan         Rp  4.000.000  │    │
│  │ ...                             │    │
│  └─────────────────────────────────┘    │
│                                         │
│  Rekapitulasi Pengeluaran       ▼       │
│  ┌─────────────────────────────────┐    │
│  │ Tempat Tinggal     Rp  771.000 │    │
│  │ Transportasi     Rp 1.167.000  │    │
│  │ Makanan          Rp 4.000.000  │    │
│  │ Pakaian          Rp   200.000  │    │
│  │ Dana Sosial      Rp 2.200.000  │    │
│  │ Kesehatan & PD   Rp 2.931.500  │    │
│  │ Pendidikan       Rp   300.000  │    │
│  │ Hiburan & Lain   Rp   644.700  │    │
│  │ ─────────────────────────────── │    │
│  │ Total Non Cicilan Rp12.214.200 │    │
│  └─────────────────────────────────┘    │
│                                         │
│  Investasi               ▼              │
│  ┌─────────────────────────────────┐    │
│  │ Dana Darurat    Rp  1.600.000  │    │
│  │ Zakat mal       Rp    400.000  │    │
│  │ Tab. Jk Pendek  Rp  2.000.000  │    │
│  │ Tab. Jk Panjang Rp  1.500.000  │    │
│  │ Anak            Rp  1.200.000  │    │
│  │ Qurban          Rp    350.000  │    │
│  └─────────────────────────────────┘    │
│                                         │
│  Cicilan                 ▼              │
│  ┌─────────────────────────────────┐    │
│  │ Rumah           Rp  1.200.000  │    │
│  └─────────────────────────────────┘    │
└─────────────────────────────────────────┘
```

**Kalkulasi:**
- `Pendapatan` = Σ income[].amount
- `Pengeluaran` = Σ expenses[].items[].amount (semua sub-kategori)
- `Investasi` = Σ investments[].amount
- `Cicilan` = Σ loans[].amount
- `Dana Tersisa` = Pendapatan − (Pengeluaran + Investasi + Cicilan)
- `Total Pengeluaran Non Cicilan` = Σ per-kategori pengeluaran (tanpa cicilan)

**Aturan:**
- Navigasi bulan via tombol prev/next atau dropdown
- Bulan tanpa data menampilkan state kosong dengan CTA ke Input Bulanan
- Sisa negatif ditampilkan merah, positif hijau
- Donut chart menampilkan proporsi per kategori pengeluaran
- Semua section (Detail) bisa di-collapse/expand

---

### 5.4 Overview 1 Tahun (≈ Overview 1 Tahun — bagian ringkasan)

**Tujuan:** Gambaran besar keuangan selama satu tahun penuh.

**Tampilan:**

```
┌───────────────────────────────────────────────────────┐
│  OVERVIEW SATU TAHUN 2026                  [▼ Tahun]  │
├───────────────────────────────────────────────────────┤
│                                                       │
│  [Bar Chart: Pemasukan vs Pengeluaran                 │
│   per bulan, 12 bar groups]                           │
│                                                       │
│  RINGKASAN                                            │
│  ┌──────────┬──────┬──────┬─────┬───────┬──────────┐  │
│  │ Kategori │ Jan  │ Feb  │ ... │ Total │ Rata-rata│  │
│  │Pendapatan│ 21jt │  0   │     │  21jt │  1.75jt  │  │
│  │Pengeluarn│1.4jt │  0   │     │ 1.4jt │  116rb   │  │
│  │Investasi │6.7jt │  0   │     │ 6.7jt │  558rb   │  │
│  │Dana Sisa │ 13jt │  0   │     │  13jt │  1.07jt  │  │
│  └──────────┴──────┴──────┴─────┴───────┴──────────┘  │
│                                                       │
│  RINGKASAN PENGELUARAN                                │
│  ┌──────────────────┬──────┬──────┬─────┬──────────┐  │
│  │ Kategori         │ Jan  │ Feb  │Total│ Rata-rata│  │
│  │ Tempat Tinggal   │771rb │  0   │     │          │  │
│  │ Transportasi     │1.1jt │  0   │     │          │  │
│  │ Makanan          │ 4jt  │  0   │     │          │  │
│  │ Pakaian          │200rb │  0   │     │          │  │
│  │ Dana Sosial      │2.2jt │  0   │     │          │  │
│  │ Kesehatan & PD   │2.9jt │  0   │     │          │  │
│  │ Pendidikan       │300rb │  0   │     │          │  │
│  │ Hiburan & Lain   │644rb │  0   │     │          │  │
│  └──────────────────┴──────┴──────┴─────┴──────────┘  │
│                                                       │
│  RINGKASAN PENDAPATAN                                 │
│  ┌──────────┬──────┬──────┬─────┬───────┬──────────┐  │
│  │ Sumber   │ Jan  │ Feb  │ ... │ Total │ Rata-rata│  │
│  │Gaji Aduy │ 16jt │  0   │     │  16jt │          │  │
│  │Gaji Nuyuy│  5jt │  0   │     │   5jt │          │  │
│  └──────────┴──────┴──────┴─────┴───────┴──────────┘  │
│                                                       │
│  RINGKASAN CICILAN                                    │
│  ┌──────┬───────┬───────┬──────┬────┬──────┬───────┐  │
│  │Nama  │ Total │Dibayar│ Sisa │ %  │Status│Progres│  │
│  │Rumah │ 300jt │  36jt │264jt │12% │ Aktif│████░  │  │
│  │Motor │  25jt │  25jt │  0   │100%│Lunas │██████ │  │
│  └──────┴───────┴───────┴──────┴────┴──────┴───────┘  │
│  * Kolom tambahan: Mulai, Est. Lunas                  │
│                                                       │
└───────────────────────────────────────────────────────┘
```

**Kalkulasi:**
- `Ringkasan per bulan`: Data diambil otomatis dari monthly_records
- `Total` = Σ semua bulan per baris
- `Rata-rata` = Total / 12
- `Ringkasan Pengeluaran`: Total per kategori (8 kategori) per bulan
- `Dibayar` (cicilan) = Σ monthly_records[bulan].loans[loan_id].amount
- `Sisa` (cicilan) = Total − Dibayar
- `%` (cicilan) = (Dibayar / Total) × 100%
- `Status` = Dibayar ≥ Total ? "Lunas" : "Aktif"

**Aturan:**
- Data diambil otomatis dari seluruh monthly_records tahun tersebut
- Bar chart: sumbu X = bulan, sumbu Y = nominal, 2 series (pemasukan & pengeluaran)
- Semua tabel memiliki kolom per bulan (Jan–Des) + Total + Rata-rata
- Tabel cicilan: progress bar visual + status Lunas/Aktif
- Bulan tanpa data ditampilkan sebagai 0 atau dash (—)

---

### 5.5 Dashboard (Home)

**Tujuan:** Landing page yang memberikan snapshot cepat kondisi keuangan terkini.

**Tampilan:**

```
┌─────────────────────────────────────────┐
│  FinPlan                    ⚙️           │
├─────────────────────────────────────────┤
│                                         │
│  Halo! 👋                               │
│  Bulan ini: Juni 2026                   │
│                                         │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐│
│  │Pendapatan │ │Pengeluaran│ │Dana Tersisa││
│  │ 21.0 jt   │ │ 13.4 jt   │ │   535 rb   ││
│  └───────────┘ └───────────┘ └───────────┘│
│                                         │
│  [Sparkline: tren Dana Tersisa 6 bulan]   │
│                                         │
│  Bulan yang belum diisi:                │
│  ┌─────────────────────────────────┐    │
│  │ ○ April 2026    [Isi Sekarang] │    │
│  │ ○ Mei 2026      [Isi Sekarang] │    │
│  └─────────────────────────────────┘    │
│                                         │
│  Quick Actions:                         │
│  [+ Input Bulan Ini]  [📊 Overview]     │
│                                         │
└─────────────────────────────────────────┘
```

**Aturan:**
- Menampilkan data bulan berjalan (atau bulan terakhir yang terisi)
- Reminder bulan-bulan yang belum diisi di tahun berjalan
- Quick action mengarah ke Input Bulanan dan Overview

---

### 5.6 Pengaturan

| Fitur | Deskripsi |
|-------|-----------|
| **Export Data** | Export seluruh data ke file JSON (backup) |
| **Import Data** | Import dari file JSON (restore) |
| **Export Excel** | Export overview tahun ke file .xlsx |
| **Hapus Data Tahun** | Hapus semua data satu tahun (dengan konfirmasi ganda) |
| **Tema** | Light / Dark / System |
| **Bahasa** | Indonesia (v1 — single language) |
| **Mata Uang** | Rupiah (v1 — single currency, format: Rp X.XXX.XXX) |
| **Reset Aplikasi** | Hapus semua data (konfirmasi triple) |

---

## 6. Navigasi

**Bottom Navigation (Mobile) / Sidebar (Desktop):**

| Icon | Label | Route | Halaman |
|------|-------|-------|---------|
| 🏠 | Home | `/` | Dashboard |
| ✏️ | Input | `/input` | Input Bulanan |
| 📅 | Bulanan | `/monthly` | Overview Per Bulan |
| 📊 | Tahunan | `/yearly` | Overview 1 Tahun |
| ⚙️ | Setting | `/settings` | Pengaturan |

**Routing tambahan:**
- `/setup/:year` — Setup tahun baru
- `/input/:year/:month` — Input bulan spesifik

---

## 7. Format Angka & Validasi

| Aturan | Detail |
|--------|--------|
| Format mata uang | `Rp` + titik pemisah ribuan, tanpa desimal → `Rp 15.000.000` |
| Input angka | Hanya numerik, auto-format saat blur |
| Nilai minimum | 0 (tidak boleh negatif untuk input) |
| Nilai maksimum | 99.999.999.999 (99,9 miliar) |
| Bulan | Dropdown: Januari–Desember |
| Tahun | Input numerik, range: 2020–2099 |

---

## 8. PWA Requirements

| Aspek | Requirement |
|-------|-------------|
| **Installable** | Manifest lengkap, install prompt di desktop & mobile |
| **Offline** | Seluruh app berfungsi offline (semua data lokal) |
| **Responsive** | Mobile-first, breakpoint: 640px (sm), 1024px (lg) |
| **Performance** | LCP < 1.5s, FID < 100ms, CLS < 0.1 |
| **Icon** | App icon 192x192 dan 512x512 |
| **Splash** | Splash screen saat launch dari home screen |
| **Update** | Notifikasi saat ada versi baru, user memilih kapan update |

---

## 9. Non-Functional Requirements

| Aspek | Requirement |
|-------|-------------|
| **Privasi** | Zero data transmission — semua data di device |
| **Ukuran** | Bundle < 500KB gzipped |
| **Browser** | Chrome 90+, Safari 15+, Firefox 90+, Edge 90+ |
| **Aksesibilitas** | WCAG 2.1 Level AA — keyboard navigation, screen reader, contrast ratio |
| **Performa** | Render 12 bulan data dalam < 200ms |

---

## 10. Batasan v1

Fitur berikut **tidak** termasuk dalam scope v1:

| Fitur | Alasan |
|-------|--------|
| Multi-user / sharing | Kompleksitas backend, v1 fokus single user |
| Sync cloud | Butuh auth & server, bertentangan dengan prinsip zero-account |
| Budgeting / target | Beda domain — ini tool rekap, bukan planner |
| Koneksi ke bank/e-wallet | Butuh API pihak ketiga, regulasi |
| Notifikasi push | Tidak critical untuk rekap bulanan |
| Multi-currency | Mayoritas user Indonesia, single currency cukup |
| Recurring auto-fill | Menambah kompleksitas, user lebih baik input manual untuk awareness |

---

## 11. Halaman & Komponen

### 11.1 Daftar Halaman

| # | Halaman | Komponen Utama |
|---|---------|----------------|
| 1 | Dashboard | SummaryCards, SurplusSparkline, MissingMonthsList, QuickActions |
| 2 | Input Bulanan | MonthYearPicker, IncomeForm, InvestmentForm, LoanForm, ExpenseForm, SaveButton |
| 3 | Overview Per Bulan | MonthNavigator, SummaryCards, ExpenseDonutChart, CollapsibleDetailSections |
| 4 | Overview 1 Tahun | YearPicker, IncomeExpenseBarChart, AnnualSummaryCards, IncomeTable, LoanProgressTable, InvestmentTable |
| 5 | Setup Tahun | YearInput, IncomeSourceList, LoanItemList, SaveButton |
| 6 | Pengaturan | ThemeToggle, ExportButton, ImportButton, ResetButton |

### 11.2 Shared Components

| Komponen | Deskripsi |
|----------|-----------|
| `CurrencyInput` | Input angka dengan auto-format Rp |
| `BottomNav` | Navigasi bawah (mobile) |
| `Sidebar` | Navigasi samping (desktop) |
| `EmptyState` | Placeholder saat data kosong |
| `ConfirmDialog` | Dialog konfirmasi untuk aksi destruktif |
| `PageHeader` | Header halaman dengan judul dan aksi |

---

## 12. Struktur Direktori

```
finplan/
├── public/
│   ├── icons/              # PWA icons
│   └── manifest.json
├── src/
│   ├── app/
│   │   ├── routes/         # Route components (pages)
│   │   ├── layout.tsx      # Root layout dengan nav
│   │   └── router.tsx      # Route definitions
│   ├── components/
│   │   ├── ui/             # shadcn/ui components
│   │   ├── charts/         # Chart components
│   │   ├── forms/          # Form components (Income, Expense, dll)
│   │   └── shared/         # CurrencyInput, EmptyState, dll
│   ├── db/
│   │   ├── schema.ts       # Dexie table definitions
│   │   ├── db.ts           # Database instance
│   │   └── hooks.ts        # React hooks untuk DB operations
│   ├── stores/
│   │   └── app-store.ts    # Zustand store (UI state)
│   ├── lib/
│   │   ├── format.ts       # Currency & date formatting
│   │   ├── calc.ts         # Kalkulasi keuangan
│   │   └── export.ts       # Export/import logic
│   ├── types/
│   │   └── index.ts        # TypeScript interfaces
│   └── main.tsx
├── index.html
├── tailwind.config.ts
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## 13. Milestone

| Phase | Deliverable | Kriteria Selesai |
|-------|-------------|------------------|
| **Phase 1: Foundation** | Project setup, DB schema, types, routing, layout, shared components | App berjalan, navigasi bekerja, DB tersedia |
| **Phase 2: Setup & Input** | Setup Tahun + Input Bulanan (semua form + CRUD) | User bisa setup tahun dan input data bulanan |
| **Phase 3: Overview** | Overview Per Bulan + Overview 1 Tahun + semua chart | User bisa melihat ringkasan dengan chart |
| **Phase 4: Dashboard & Polish** | Dashboard, Pengaturan, Export/Import, tema, PWA manifest | App installable, bisa export/import, dark mode |
| **Phase 5: QA & Launch** | Testing, accessibility audit, performance optimization | Lighthouse PWA score > 90, WCAG AA compliant |

---

## 14. Acceptance Criteria (Global)

- [ ] User bisa setup tahun baru dengan sumber pendapatan dan cicilan
- [ ] User bisa input data keuangan bulanan (pemasukan, investasi, cicilan, pengeluaran)
- [ ] User bisa melihat ringkasan per bulan dengan chart proporsi pengeluaran
- [ ] User bisa melihat overview tahunan dengan perbandingan antar bulan
- [ ] User bisa melihat progres cicilan secara visual
- [ ] Semua data tersimpan lokal (IndexedDB), berfungsi offline
- [ ] App bisa di-install sebagai PWA di mobile dan desktop
- [ ] User bisa export data (JSON backup) dan import kembali
- [ ] User bisa export overview ke Excel (.xlsx)
- [ ] Dark mode berfungsi
- [ ] Responsive: tampilan optimal di mobile (360px+) dan desktop (1024px+)
- [ ] Semua angka ditampilkan dalam format Rupiah yang benar
